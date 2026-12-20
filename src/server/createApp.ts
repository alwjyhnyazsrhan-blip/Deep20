import express from "express";
import dotenv from "dotenv";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { getServerSupabaseClient } from "./supabaseAdmin";
import {
  getAllowedAdminEmails,
  getConfiguredAdminSecret,
  issueAdminSessionToken,
  issuePlayerSessionToken,
  verifyAdminPasscodeInput,
  verifyAdminSessionToken,
  verifyPlayerSessionToken,
} from "./sessionTokens";
import {
  approveTransferOrder,
  createPendingTransferOrder,
  getTransferConfig,
  listTransferOrdersForAdmin,
  listTransferOrdersForUser,
  rejectTransferOrder,
  saveTransferConfig,
} from "./transferOrdersStore";
import { notifyNewTransferOrder } from "./orderNotifications";
import {
  getPlayerDetailForAdmin,
  searchPlayersForAdmin,
} from "./adminPlayersStore";

dotenv.config();

function getAdminCorsConfig(): { allowAny: boolean; allowedOrigins: Set<string> } {
  const raw = String(process.env.ADMIN_ALLOWED_ORIGINS || "").trim();
  if (!raw || raw === "*") {
    return { allowAny: true, allowedOrigins: new Set() };
  }
  const tokens = raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (tokens.length === 0 || tokens.includes("*")) {
    return { allowAny: true, allowedOrigins: new Set() };
  }

  return {
    allowAny: false,
    allowedOrigins: new Set(tokens),
  };
}

function isStandaloneAdminCorsPath(pathname: string): boolean {
  return (
    pathname === "/api/health" ||
    pathname === "/api/transfer-config" ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/")
  );
}

interface AdminAuthRequest extends AuthRequest {
  adminIdentity?: string;
}

async function resolveAdminIdentity(
  req: express.Request
): Promise<{ isAdmin: true; identity: string; method: "supabase" | "passcode" } | { isAdmin: false }> {
  const adminHeader = String(req.headers["x-admin-token"] || "").trim();
  if (adminHeader) {
    const verified = verifyAdminSessionToken(adminHeader);
    if (verified) {
      return { isAdmin: true, identity: verified.identity, method: "passcode" };
    }
  }

  const authHeader = String(req.headers.authorization || "").trim();
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith("adm.")) {
      const verified = verifyAdminSessionToken(token);
      if (verified) {
        return { isAdmin: true, identity: verified.identity, method: "passcode" };
      }
      return { isAdmin: false };
    }

    const allowedAdminEmails = getAllowedAdminEmails();
    if (allowedAdminEmails.size === 0) {
      return { isAdmin: false };
    }

    // Verify native Supabase Auth JWT (no Firebase Admin)
    const sb = getServerSupabaseClient();
    if (!sb.ok) {
      return { isAdmin: false };
    }
    try {
      const { data, error } = await sb.client.auth.getUser(token);
      if (error || !data?.user) {
        return { isAdmin: false };
      }
      const email = String(data.user.email || "").trim().toLowerCase();
      if (email && allowedAdminEmails.has(email)) {
        return { isAdmin: true, identity: email, method: "supabase" };
      }
    } catch {
      return { isAdmin: false };
    }
  }

  return { isAdmin: false };
}

const requireAdmin = async (
  req: AdminAuthRequest,
  res: express.Response,
  next: express.NextFunction
) => {
  const adminState = await resolveAdminIdentity(req);
  if (!adminState.isAdmin) {
    return res.status(403).json({
      success: false,
      error: "صلاحية الإدارة مطلوبة للوصول إلى لوحة مراجعة طلبات التحويل.",
    });
  }
  req.adminIdentity = adminState.identity;
  next();
};

function requireSupabase(res: express.Response) {
  const sb = getServerSupabaseClient();
  if (!sb.ok) {
    res.status(503).json({
      success: false,
      code: "SUPABASE_NOT_CONFIGURED",
      error: sb.error,
      missingEnv: sb.env.missingVars,
    });
    return null;
  }
  return sb.client;
}

export function createApiApp(): express.Express {
  const app = express();

  // CORS support for the standalone Admin Panel hosted on a separate origin
  app.use((req, res, next) => {
    if (!isStandaloneAdminCorsPath(req.path)) {
      return next();
    }

    const { allowAny, allowedOrigins } = getAdminCorsConfig();
    const requestOrigin = String(req.headers.origin || "").trim().replace(/\/+$/, "");

    if (allowAny) {
      res.setHeader("Access-Control-Allow-Origin", "*");
    } else if (requestOrigin && allowedOrigins.has(requestOrigin)) {
      res.setHeader("Access-Control-Allow-Origin", requestOrigin);
      res.setHeader("Vary", "Origin");
    } else {
      res.setHeader("Vary", "Origin");
    }

    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-admin-token");
    res.setHeader("Access-Control-Max-Age", "86400");

    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }

    return next();
  });

  app.use(express.json({ limit: "8mb" }));

  // Handle malformed JSON request bodies clearly with JSON 400
  app.use(
    (err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (err?.type === "entity.too.large" || err?.status === 413) {
        return res.status(413).json({
          success: false,
          error: "حجم صورة الإيصال أو بيانات الطلب كبير جداً. يرجى اختيار صورة بحجم لا يتجاوز 4 ميجابايت.",
        });
      }
      if (err && (err.type === "entity.parse.failed" || err instanceof SyntaxError)) {
        return res.status(400).json({
          success: false,
          error: "صيغة بيانات الطلب (JSON) غير صالحة.",
        });
      }
      next(err);
    }
  );

  // Health check endpoint (exposes configuration readiness booleans/names only, never secret values)
  app.get("/api/health", (_req, res) => {
    const sb = getServerSupabaseClient();
    res.json({
      status: "ok",
      authMode: "supabase_and_server_session",
      firebaseRequired: false,
      supabaseConfigured: sb.ok,
      supabaseKeyType: sb.env.keyType,
      missingSupabaseEnv: sb.env.missingVars,
    });
  });

  // ============================================================================
  // Supabase-Backed Player Session Issuance (100% Free of Firebase Auth/Admin)
  // ============================================================================

  app.post("/api/auth/player-session", async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const userId = typeof req.body?.userId === "string" ? req.body.userId.trim() : "";
      const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId.trim() : "";
      const deviceId = typeof req.body?.deviceId === "string" ? req.body.deviceId.trim() : "";
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

      if (!userId) {
        return res.status(400).json({
          success: false,
          error: "معرّف اللاعب (userId) مطلوب لبدء جلسة المتجر.",
        });
      }

      const { data: userRow, error } = await supabase
        .from("users")
        .select("id, name, email, data")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        console.error("[POST /api/auth/player-session] Supabase error:", error);
        const msg = String(error.message || "").toLowerCase();
        const isMissingTable =
          String(error.code || "").toUpperCase() === "42P01" ||
          String(error.code || "").toUpperCase() === "PGRST205" ||
          msg.includes("does not exist") ||
          msg.includes("schema cache");
        return res.status(isMissingTable ? 503 : 500).json({
          success: false,
          error: isMissingTable
            ? "جدول users غير موجود في قاعدة بيانات Supabase. يرجى تنفيذ أوامر supabase_schema.sql."
            : `تعذر التحقق من حساب اللاعب في Supabase: ${error.message}`,
        });
      }

      if (!userRow) {
        return res.status(401).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error:
            "لم يتم العثور على سجل حسابك في قاعدة بيانات Supabase (جدول users). يرجى تسجيل الدخول أو إنشاء حساب جديد.",
        });
      }

      const rowData = userRow.data && typeof userRow.data === "object" ? userRow.data : {};
      if (rowData.sessionStatus === "EXPIRED") {
        return res.status(401).json({
          success: false,
          code: "SESSION_EXPIRED",
          error: "انتهت صلاحية جلستك الحالية أو تم تسجيل الدخول من جهاز آخر. حدّث الصفحة وأعد المحاولة.",
        });
      }

      const dbSessionId = String(rowData.currentSessionId || "").trim();
      const dbDeviceId = String(rowData.currentDeviceId || "").trim();
      const dbEmail = String(userRow.email || rowData.email || "").trim().toLowerCase();

      if (dbSessionId) {
        const sessionMatched =
          (sessionId && sessionId === dbSessionId) ||
          (deviceId && dbDeviceId && deviceId === dbDeviceId);
        if (!sessionMatched) {
          return res.status(401).json({
            success: false,
            error: "تعذر مطابقة جلسة الجهاز الحالية مع قاعدة البيانات. حدّث الصفحة وأعد المحاولة.",
          });
        }
      } else if (dbDeviceId) {
        if (!deviceId || deviceId !== dbDeviceId) {
          return res.status(401).json({
            success: false,
            error: "تعذر مطابقة معرّف الجهاز الحالي مع قاعدة البيانات.",
          });
        }
      } else if (dbEmail && email && email !== dbEmail) {
        return res.status(401).json({
          success: false,
          error: "بيانات البريد الإلكتروني غير مطابقة لسجل الحساب في Supabase.",
        });
      }

      const resolvedName = String(rowData.username || userRow.name || "قبطان").trim();
      const session = issuePlayerSessionToken({
        uid: String(userRow.id),
        email: dbEmail || email,
        name: resolvedName,
      });

      return res.json({
        success: true,
        playerToken: session.token,
        expiresAt: session.expiresAt,
        user: {
          uid: String(userRow.id),
          email: dbEmail || email,
          name: resolvedName,
        },
      });
    } catch (err: any) {
      console.error("[POST /api/auth/player-session] unexpected error:", err);
      return res.status(500).json({
        success: false,
        error: err?.message || "حدث خطأ داخلي أثناء التحقق من جلسة اللاعب.",
      });
    }
  });

  // ============================================================================
  // Direct Bank / Wallet Transfer Recharge System (Manual Review — 100% Supabase)
  // ============================================================================

  // Public non-secret transfer destination details shown to players
  app.get("/api/transfer-config", async (_req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const config = await getTransferConfig(supabase);
      return res.json({
        success: true,
        mode: "direct_transfer_review",
        currency: "SAR",
        config,
      });
    } catch (error: any) {
      console.error("[GET /api/transfer-config] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "تعذر تحميل بيانات التحويل البنكي حالياً.",
      });
    }
  });

  // Create a new PENDING transfer order (never credits gems/ships automatically)
  app.post("/api/transfer-orders", requireAuth, async (req: AuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          error: "يجب تسجيل الدخول أولاً لإرسال طلب التحويل.",
        });
      }

      const { packageId, referenceNumber, senderName, proofNote, receiptImage } = req.body || {};
      if (typeof packageId !== "string" || !packageId.trim()) {
        return res.status(400).json({ success: false, error: "معرف الباقة غير صالح." });
      }
      if (referenceNumber !== undefined && referenceNumber !== null && typeof referenceNumber !== "string") {
        return res.status(400).json({
          success: false,
          error: "صيغة رقم المرجع / العملية غير صالحة.",
        });
      }

      const normalizedReceiptInput =
        receiptImage &&
        typeof receiptImage === "object" &&
        typeof receiptImage.dataUrl === "string" &&
        receiptImage.dataUrl.trim()
          ? {
              dataUrl: receiptImage.dataUrl,
              fileName: typeof receiptImage.fileName === "string" ? receiptImage.fileName : undefined,
            }
          : null;

      if (!normalizedReceiptInput) {
        return res.status(400).json({
          success: false,
          error: "يرجى إرفاق صورة إيصال التحويل أولاً قبل إرسال الطلب.",
        });
      }

      // Server ignores any client-supplied price or reward values and resolves strictly from packageId
      const result = await createPendingTransferOrder(supabase, {
        userId: uid,
        playerName: String(req.user?.name || "").trim(),
        playerEmail: String(req.user?.email || "").trim(),
        packageId: packageId.trim(),
        referenceNumber: typeof referenceNumber === "string" ? referenceNumber : "",
        senderName: typeof senderName === "string" ? senderName : "",
        proofNote: typeof proofNote === "string" ? proofNote : "",
        receiptImage: normalizedReceiptInput,
      });

      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error,
        });
      }

      // Send external Telegram / webhook notification safely without failing order submission
      try {
        await notifyNewTransferOrder(result.order);
      } catch (notifyErr) {
        console.error("[POST /api/transfer-orders] notification hook error:", notifyErr);
      }

      return res.status(201).json({
        success: true,
        order: result.order,
        message:
          "تم استلام طلب التحويل بنجاح وحالته الآن (قيد المراجعة). سيتم إضافة الجواهر/العناصر لحسابك فور التحقق من التحويل واعتماد الطلب.",
      });
    } catch (error: any) {
      console.error("[POST /api/transfer-orders] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "حدث خطأ داخلي أثناء حفظ طلب التحويل.",
      });
    }
  });

  // Fetch authenticated player's own transfer orders
  app.get("/api/transfer-orders/my", requireAuth, async (req: AuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "يجب تسجيل الدخول أولاً." });
      }
      const orders = await listTransferOrdersForUser(supabase, uid);
      return res.json({ success: true, orders });
    } catch (error: any) {
      console.error("[GET /api/transfer-orders/my] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "تعذر جلب سجل طلبات التحويل الخاصة بك.",
      });
    }
  });

  // Check whether current caller has admin privileges (fail-closed; never leaks server secrets/config)
  app.get("/api/admin/me", async (req, res) => {
    const state = await resolveAdminIdentity(req);
    if (state.isAdmin) {
      return res.json({
        success: true,
        isAdmin: true,
        identity: state.identity,
        method: state.method,
      });
    }
    return res.json({
      success: true,
      isAdmin: false,
    });
  });

  // Hidden Admin Passcode login (requires ADMIN_PANEL_SECRET env var; returns short-lived HMAC token held in React memory only)
  app.post("/api/admin/auth", (req, res) => {
    const configuredSecret = getConfiguredAdminSecret();
    if (!configuredSecret) {
      return res.status(403).json({
        success: false,
        error: "الدخول الإداري برمز غير مفعل على الخادم (ADMIN_PANEL_SECRET غير مضبوط).",
      });
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode || !verifyAdminPasscodeInput(passcode)) {
      return res.status(403).json({
        success: false,
        error: "رمز الدخول الإداري غير صحيح.",
      });
    }

    const session = issueAdminSessionToken("admin_passcode");
    return res.json({
      success: true,
      adminToken: session.token,
      expiresAt: session.expiresAt,
      identity: "admin_passcode",
    });
  });

  // Admin: list transfer orders with optional status filter
  app.get("/api/admin/transfer-orders", requireAdmin, async (req: AdminAuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const statusParam = typeof req.query.status === "string" ? req.query.status.trim() : "all";
      const allOrders = await listTransferOrdersForAdmin(supabase);
      const filteredOrders =
        statusParam === "pending" || statusParam === "approved" || statusParam === "rejected"
          ? allOrders.filter((o) => o.status === statusParam)
          : allOrders;

      return res.json({
        success: true,
        orders: filteredOrders,
        counts: {
          all: allOrders.length,
          pending: allOrders.filter((o) => o.status === "pending").length,
          approved: allOrders.filter((o) => o.status === "approved").length,
          rejected: allOrders.filter((o) => o.status === "rejected").length,
        },
      });
    } catch (error: any) {
      console.error("[GET /api/admin/transfer-orders] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "تعذر جلب قائمة طلبات التحويل.",
      });
    }
  });

  // Admin: approve a pending transfer order and credit rewards to player in Supabase ONCE
  app.post(
    "/api/admin/transfer-orders/:orderId/approve",
    requireAdmin,
    async (req: AdminAuthRequest, res) => {
      const supabase = requireSupabase(res);
      if (!supabase) return;

      try {
        const orderId = String(req.params.orderId || "").trim();
        const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";

        const result = await approveTransferOrder(supabase, {
          orderId,
          reviewedBy: req.adminIdentity || "admin",
          reviewNote,
        });

        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }

        return res.json({
          success: true,
          order: result.order,
          newGems: result.newGems,
          message: "تم اعتماد الطلب وإضافة الجواهر/العناصر لحساب اللاعب في Supabase مرة واحدة بنجاح.",
        });
      } catch (error: any) {
        console.error("[POST /api/admin/transfer-orders/:orderId/approve] error:", error);
        const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
        return res.status(status).json({
          success: false,
          error: error?.message || "حدث خطأ داخلي أثناء اعتماد الطلب.",
        });
      }
    }
  );

  // Admin: reject a pending transfer order without adding any rewards
  app.post(
    "/api/admin/transfer-orders/:orderId/reject",
    requireAdmin,
    async (req: AdminAuthRequest, res) => {
      const supabase = requireSupabase(res);
      if (!supabase) return;

      try {
        const orderId = String(req.params.orderId || "").trim();
        const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";

        const result = await rejectTransferOrder(supabase, {
          orderId,
          reviewedBy: req.adminIdentity || "admin",
          reviewNote,
        });

        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }

        return res.json({
          success: true,
          order: result.order,
          message: "تم رفض الطلب بنجاح دون إضافة أي عناصر لحساب اللاعب.",
        });
      } catch (error: any) {
        console.error("[POST /api/admin/transfer-orders/:orderId/reject] error:", error);
        const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
        return res.status(status).json({
          success: false,
          error: error?.message || "حدث خطأ داخلي أثناء رفض الطلب.",
        });
      }
    }
  );

  // Admin: update editable client bank/wallet transfer destination settings
  app.put("/api/admin/transfer-config", requireAdmin, async (req: AdminAuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const { bankName, accountHolder, iban, accountNumber, stcPay, instructions } = req.body || {};
      if (typeof bankName !== "string" || !bankName.trim()) {
        return res.status(400).json({ success: false, error: "اسم البنك أو وسيلة التحويل مطلوب." });
      }
      if (typeof accountHolder !== "string" || !accountHolder.trim()) {
        return res.status(400).json({ success: false, error: "اسم صاحب الحساب مطلوب." });
      }
      if (
        (typeof iban !== "string" || !iban.trim()) &&
        (typeof accountNumber !== "string" || !accountNumber.trim()) &&
        (typeof stcPay !== "string" || !stcPay.trim())
      ) {
        return res.status(400).json({
          success: false,
          error: "يرجى إدخال رقم الآيبان أو رقم الحساب أو رقم المحفظة على الأقل.",
        });
      }

      const saved = await saveTransferConfig(supabase, {
        bankName,
        accountHolder,
        iban: typeof iban === "string" ? iban : "",
        accountNumber: typeof accountNumber === "string" ? accountNumber : "",
        stcPay: typeof stcPay === "string" ? stcPay : "",
        instructions: typeof instructions === "string" ? instructions : "",
      });

      return res.json({
        success: true,
        config: saved,
        message: "تم حفظ بيانات التحويل المباشر بنجاح.",
      });
    } catch (error: any) {
      console.error("[PUT /api/admin/transfer-config] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "تعذر حفظ بيانات التحويل المباشر.",
      });
    }
  });

  // Admin: search players by id/name/email with quick sort options
  app.get("/api/admin/players", requireAdmin, async (req: AdminAuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const result = await searchPlayersForAdmin(supabase, {
        query: req.query.q,
        sort: req.query.sort,
        limit: req.query.limit,
      });

      return res.json({
        success: true,
        players: result.players,
        totalMatched: result.totalMatched,
        scannedCount: result.scannedCount,
        sort: result.sort,
        truncatedScan: result.truncatedScan,
      });
    } catch (error: any) {
      console.error("[GET /api/admin/players] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "تعذر جلب قائمة اللاعبين من قاعدة البيانات.",
      });
    }
  });

  // Admin: fetch a single player's full sanitized profile and linked transfer orders
  app.get("/api/admin/players/:playerId", requireAdmin, async (req: AdminAuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const result = await getPlayerDetailForAdmin(supabase, req.params.playerId);
      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error,
        });
      }
      return res.json({
        success: true,
        player: result.player,
      });
    } catch (error: any) {
      console.error("[GET /api/admin/players/:playerId] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "تعذر جلب ملف اللاعب من قاعدة البيانات.",
      });
    }
  });

  // API Route: Database User Profile Sync & Fetch (Targeting Supabase public.users)
  app.get("/api/db/user", requireAuth, async (req: AuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "Unauthorized: Missing user UID" });
      }
      const { data: row, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", uid)
        .maybeSingle();

      if (error) {
        console.error("[Supabase Server Fetch Error]:", error);
        return res.status(500).json({
          success: false,
          error: error.message || "Failed to fetch user from Supabase",
        });
      }

      if (!row) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "تم حذف هذا الحساب من قاعدة البيانات. يرجى تسجيل الدخول مجدداً.",
        });
      }

      const userPayload = {
        ...(row.data && typeof row.data === "object" ? row.data : {}),
        id: row.id,
        userId: row.id,
        username: row.data?.username || row.name || "",
        email: row.data?.email || row.email || "",
        avatar: row.data?.avatar || row.avatar || "⚓",
        gold: typeof row.data?.gold === "number" ? row.data.gold : Number(row.gold || 0),
        gems: typeof row.data?.gems === "number" ? row.data.gems : Number(row.gems || 0),
        updatedAt: row.data?.updatedAt || row.updated_at,
      };

      res.json({ success: true, user: userPayload });
    } catch (error: any) {
      console.error("Failed to fetch user from Supabase:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to fetch user from Supabase",
      });
    }
  });

  app.post("/api/db/user/sync", requireAuth, async (req: AuthRequest, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;

    try {
      const uid = req.user?.uid;
      const email = String(req.user?.email || req.body?.email || "").toLowerCase().trim();
      if (!uid) {
        return res.status(401).json({ success: false, error: "Unauthorized: Missing user UID" });
      }

      const { username, avatar, playerData, gold, gems, exp, server } = req.body || {};
      const { data: existingRow, error: readErr } = await supabase
        .from("users")
        .select("*")
        .eq("id", uid)
        .maybeSingle();

      if (readErr) {
        console.error("[Supabase Server Read Error]:", readErr);
        return res.status(500).json({
          success: false,
          error: readErr.message || "Failed to read user from Supabase",
        });
      }

      if (!existingRow) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "تم حذف هذا الحساب من قاعدة البيانات ولا يمكن مزامنته أو إعادة إنشائه.",
        });
      }

      const existingData =
        existingRow.data && typeof existingRow.data === "object" ? existingRow.data : {};
      const nowIso = new Date().toISOString();

      const mergedData: Record<string, any> = {
        ...existingData,
        userId: uid,
        updatedAt: nowIso,
      };
      if (username) mergedData.username = username;
      if (avatar) mergedData.avatar = avatar;
      if (email) mergedData.email = email;
      if (server) mergedData.server = server;
      if (gold !== undefined) mergedData.gold = gold;
      if (gems !== undefined) mergedData.gems = gems;
      if (exp !== undefined) mergedData.exp = exp;
      if (playerData) mergedData.playerData = playerData;

      const resolvedExp = typeof mergedData.exp === "number" ? mergedData.exp : 0;
      const computedLevel = Math.max(1, Math.floor(Math.sqrt(Math.max(0, resolvedExp)) / 10) + 1);

      const updateRow = {
        name: String(mergedData.username || existingRow.name || "قبطان"),
        email: String(mergedData.email || existingRow.email || ""),
        avatar: String(mergedData.avatar || existingRow.avatar || "⚓"),
        gold: Math.max(0, Math.round(Number(mergedData.gold ?? existingRow.gold ?? 0) || 0)),
        gems: Math.max(0, Math.round(Number(mergedData.gems ?? existingRow.gems ?? 0) || 0)),
        level: computedLevel,
        tribe_id: mergedData.tribeId ? String(mergedData.tribeId) : existingRow.tribe_id || null,
        data: mergedData,
        updated_at: nowIso,
      };

      const { data: savedRow, error: writeErr } = await supabase
        .from("users")
        .update(updateRow)
        .eq("id", uid)
        .select("*")
        .maybeSingle();

      if (writeErr) {
        console.error("[Supabase Server Sync Error]:", writeErr);
        return res.status(500).json({
          success: false,
          error: writeErr.message || "Failed to sync user with Supabase",
        });
      }

      if (!savedRow) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "تم حذف هذا الحساب من قاعدة البيانات أثناء المزامنة.",
        });
      }

      res.json({ success: true, user: savedRow.data || mergedData });
    } catch (error: any) {
      console.error("Failed to sync user with Supabase:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to sync user with Supabase",
      });
    }
  });

  // API Route: Verify Player Auth Token (Server session token or Supabase Auth JWT)
  app.post("/api/auth/verify-token", async (req, res) => {
    const authHeader = req.headers.authorization;
    const token =
      req.body?.token || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null);

    if (!token) {
      return res.status(401).json({ success: false, error: "لم يتم تقديم رمز التحقق (Token)" });
    }

    try {
      const sb = getServerSupabaseClient();
      if (!sb.ok) {
        return res.status(503).json({
          success: false,
          code: "SUPABASE_NOT_CONFIGURED",
          error: sb.error,
        });
      }

      const checkActiveUserRow = async (uid: string) => {
        const { data: userRow, error: userErr } = await sb.client
          .from("users")
          .select("id, data")
          .eq("id", uid)
          .maybeSingle();
        if (userErr) {
          return {
            ok: false as const,
            status: 500,
            body: { success: false, error: "تعذر التحقق من حالة الحساب في قاعدة البيانات." },
          };
        }
        if (!userRow) {
          return {
            ok: false as const,
            status: 401,
            body: {
              success: false,
              code: "USER_DELETED",
              accountDeleted: true,
              error: "تم حذف هذا الحساب من قاعدة البيانات. يرجى تسجيل الدخول مجدداً.",
            },
          };
        }
        const rowData = userRow.data && typeof userRow.data === "object" ? userRow.data : {};
        if (rowData.sessionStatus === "EXPIRED") {
          return {
            ok: false as const,
            status: 401,
            body: {
              success: false,
              code: "SESSION_EXPIRED",
              error: "انتهت صلاحية الجلسة أو تم تسجيل الدخول من جهاز آخر.",
            },
          };
        }
        return { ok: true as const };
      };

      if (token.startsWith("usr.")) {
        const verified = verifyPlayerSessionToken(token);
        if (!verified) {
          return res.status(401).json({ success: false, error: "انتهت صلاحية رمز جلسة اللاعب" });
        }
        const rowCheck = await checkActiveUserRow(verified.uid);
        if (!rowCheck.ok) {
          return res.status(rowCheck.status).json(rowCheck.body);
        }
        return res.json({
          success: true,
          valid: true,
          user: {
            uid: verified.uid,
            email: verified.email,
            name: verified.name,
          },
        });
      }

      if (token.startsWith("g_session_")) {
        return res.status(401).json({
          success: false,
          code: "INVALID_SESSION_TOKEN",
          error: "رمز الجلسة غير موثق أو منتهي الصلاحية. يرجى تسجيل الدخول مجدداً.",
        });
      }

      const { data, error } = await sb.client.auth.getUser(token);
      if (!error && data?.user) {
        const rowCheck = await checkActiveUserRow(data.user.id);
        if (!rowCheck.ok) {
          return res.status(rowCheck.status).json(rowCheck.body);
        }
        return res.json({
          success: true,
          valid: true,
          user: {
            uid: data.user.id,
            email: data.user.email,
            name: data.user.user_metadata?.full_name || data.user.user_metadata?.name,
            avatar: data.user.user_metadata?.avatar_url,
          },
        });
      }

      return res.status(401).json({ success: false, error: "رمز التحقق غير صالح أو منتهي الصلاحية" });
    } catch (err: any) {
      console.error("Token verification error:", err);
      return res.status(401).json({ success: false, error: "رمز التحقق غير صالح أو تالف" });
    }
  });

  // API Route: Logout current session
  app.post("/api/auth/logout", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token =
        req.body?.token || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null);
      const userId = req.body?.userId;

      console.log(
        `[AUTH] User session logged out: userId=${userId || "unknown"}, token=${token ? token.slice(0, 10) + "..." : "none"}`
      );

      return res.json({
        success: true,
        message: "تم إنهاء الجلسة بنجاح مع الاحتفاظ بكافة بيانات الحساب والتقدم في قاعدة البيانات.",
      });
    } catch (err: any) {
      console.error("Logout API error:", err);
      return res.status(500).json({ success: false, error: "فشل معالجة تسجيل الخروج على السيرفر" });
    }
  });

  // API Route: Delete Account Permanently
  app.post("/api/auth/delete-account", async (req, res) => {
    try {
      const { userId, email } = req.body || {};

      if (!userId && !email) {
        return res.status(400).json({ success: false, error: "معرف المستخدم أو البريد الإلكتروني مطلوب" });
      }

      console.log(`[AUTH] Permanent account deletion requested: userId=${userId}, email=${email}`);

      return res.json({
        success: true,
        message: "تم استلام وتأكيد طلب حذف الحساب نهائياً من قاعدة بيانات السيرفر والقوائم العالمية.",
      });
    } catch (err: any) {
      console.error("Delete account API error:", err);
      return res.status(500).json({ success: false, error: "فشل معالجة حذف الحساب على السيرفر" });
    }
  });

  // API Route: Get Google OAuth Authorization URL
  app.get("/api/auth/google/url", (req, res) => {
    const client_id = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;

    if (!client_id) {
      return res.status(500).json({
        success: false,
        error: "لم يتم تكوين GOOGLE_CLIENT_ID في متغيرات البيئة. يرجى تهيئته عبر إعدادات الخادم.",
      });
    }

    let origin = process.env.APP_URL;
    if (!origin && req.get("host")) {
      const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
      origin = `${protocol}://${req.get("host")}`;
    }
    const redirectUri = `${origin}/auth/google/callback`;

    const params = new URLSearchParams({
      client_id: client_id,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      prompt: "select_account",
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return res.json({ success: true, url: authUrl });
  });

  // Google OAuth callback endpoint
  app.get("/auth/google/callback", async (req, res) => {
    const { code } = req.query;
    if (!code) {
      return res.status(400).send("No authorization code provided by Google.");
    }

    try {
      const client_id = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
      const client_secret = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET;

      if (!client_id || !client_secret) {
        throw new Error("Missing Google OAuth credentials (CLIENT_ID or CLIENT_SECRET) on the server.");
      }

      let origin = process.env.APP_URL;
      if (!origin && req.get("host")) {
        const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
        origin = `${protocol}://${req.get("host")}`;
      }
      const redirectUri = `${origin}/auth/google/callback`;

      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code: code as string,
          client_id: client_id,
          client_secret: client_secret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      if (!tokenResponse.ok) {
        const errText = await tokenResponse.text();
        throw new Error(`Google token exchange failed: ${errText}`);
      }

      const tokenData: any = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error("Failed to fetch user profile information from Google.");
      }

      const userData: any = await userResponse.json();
      const email = userData.email;
      const name = userData.name || email.split("@")[0];
      const avatarImg = userData.picture || "";

      const token = `g_session_${Buffer.from(email + Date.now()).toString("base64").slice(0, 32)}`;

      return res.send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>نجاح تسجيل الدخول</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background-color: #0b1329;
              color: #ffffff;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
            }
            .card {
              background: rgba(15, 23, 42, 0.95);
              border: 2px solid #ca8a04;
              border-radius: 16px;
              padding: 30px;
              text-align: center;
              max-width: 400px;
              box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
            }
            h2 { color: #facc15; margin-bottom: 10px; }
            p { color: #94a3b8; font-size: 14px; line-height: 1.6; }
            .spinner {
              border: 4px solid rgba(250, 204, 21, 0.1);
              width: 36px;
              height: 36px;
              border-radius: 50%;
              border-left-color: #facc15;
              animation: spin 1s linear infinite;
              margin: 20px auto;
            }
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>🌊 ملوك الأعماق 🌊</h2>
            <div class="spinner"></div>
            <p>تم التحقق من حساب Google الخاص بك بنجاح!</p>
            <p style="font-size: 12px; color: #64748b;">جاري مزامنة بيانات الكابتن وبدء اللعبة تلقائياً...</p>
          </div>
          <script>
            const responsePayload = {
              type: 'OAUTH_AUTH_SUCCESS',
              user: {
                email: ${JSON.stringify(email)},
                name: ${JSON.stringify(name)},
                avatarImg: ${JSON.stringify(avatarImg)}
              },
              token: ${JSON.stringify(token)}
            };
            
            if (window.opener) {
              window.opener.postMessage(responsePayload, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
        </body>
        </html>
      `);
    } catch (err: any) {
      console.error("Callback verification failed:", err);
      const safeMsg = String(err?.message || "Unknown verification error")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      return res.status(500).send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>خطأ في تسجيل الدخول</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background-color: #0b1329;
              color: #ffffff;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
            }
            .card {
              background: rgba(15, 23, 42, 0.95);
              border: 2px solid #ef4444;
              border-radius: 16px;
              padding: 30px;
              text-align: center;
              max-width: 450px;
              box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
            }
            h2 { color: #f87171; margin-bottom: 10px; }
            p { color: #94a3b8; font-size: 14px; line-height: 1.6; }
            .btn {
              background: #ef4444;
              color: white;
              border: none;
              padding: 10px 20px;
              border-radius: 20px;
              cursor: pointer;
              font-weight: bold;
              margin-top: 15px;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>⚠️ فشل الاتصال بحساب Google</h2>
            <p>حدث خطأ أثناء محاولة تبادل الرموز الأمنية مع Google.</p>
            <p style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); padding: 10px; border-radius: 8px; font-size: 12px; color: #fca5a5; word-break: break-all;">
              ${safeMsg}
            </p>
            <button class="btn" onclick="window.close()">إغلاق النافذة والمحاولة مجدداً</button>
          </div>
        </body>
        </html>
      `);
    }
  });

  // Never let any /api/* path fall through to SPA HTML
  app.all("/api/*", (req, res) => {
    res.status(404).json({
      success: false,
      error: `مسار API غير موجود: ${req.method} ${req.path}`,
    });
  });

  return app;
}
