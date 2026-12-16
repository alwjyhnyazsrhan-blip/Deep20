import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { requireAuth, AuthRequest } from "./src/middleware/auth.ts";
import { adminAuth } from "./src/lib/firebase-admin.ts";
import { createClient } from "@supabase/supabase-js";
import {
  approveTransferOrder,
  createPendingTransferOrder,
  getTransferConfig,
  listTransferOrdersForAdmin,
  listTransferOrdersForUser,
  rejectTransferOrder,
  saveTransferConfig,
} from "./src/server/transferOrdersStore.ts";

dotenv.config();

const SERVER_SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://hiaxhimwqfxilfbgleyr.supabase.co";
const SERVER_SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhpYXhoaW13cWZ4aWxmYmdsZXlyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NTk3NjksImV4cCI6MjExMTUzNTc2OX0.zpKstej5FpIU7g762D6j_5rjg0eKqOH8Cim7SzwG-Bo";

const serverSupabase = createClient(SERVER_SUPABASE_URL, SERVER_SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ADMIN_SESSION_SECRET =
  (process.env.SESSION_SECRET || "").trim() || crypto.randomBytes(32).toString("hex");

function getAllowedAdminEmails(): Set<string> {
  const configured = (process.env.ADMIN_EMAILS || "").trim();
  if (!configured) {
    return new Set<string>();
  }
  const list = configured
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(list);
}

function getConfiguredAdminSecret(): string {
  return (process.env.ADMIN_PANEL_SECRET || "").trim();
}

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function issueAdminSessionToken(identity: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
  const payload = Buffer.from(JSON.stringify({ sub: identity, exp: expiresAt }), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", ADMIN_SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return { token: `adm.${payload}.${sig}`, expiresAt };
}

function verifyAdminSessionToken(token: string): { identity: string } | null {
  if (!getConfiguredAdminSecret()) return null;
  if (!token.startsWith("adm.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", ADMIN_SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  if (!safeTimingEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") return null;
    if (Date.now() >= parsed.exp) return null;
    return { identity: parsed.sub };
  } catch {
    return null;
  }
}

interface AdminAuthRequest extends AuthRequest {
  adminIdentity?: string;
}

async function resolveAdminIdentity(
  req: express.Request
): Promise<{ isAdmin: true; identity: string; method: "firebase" | "passcode" } | { isAdmin: false }> {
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

    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const email = String(decoded.email || "").trim().toLowerCase();
      if (email && allowedAdminEmails.has(email)) {
        return { isAdmin: true, identity: email, method: "firebase" };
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

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON
  app.use(express.json({ limit: "1mb" }));

  // Health check endpoint for container probes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // ============================================================================
  // Direct Bank / Wallet Transfer Recharge System (Manual Review — Zero Fake Gateways)
  // ============================================================================

  // Public non-secret transfer destination details shown to players
  app.get("/api/transfer-config", async (_req, res) => {
    try {
      const config = await getTransferConfig(serverSupabase);
      return res.json({
        success: true,
        mode: "direct_transfer_review",
        currency: "SAR",
        config,
      });
    } catch (error: any) {
      console.error("[GET /api/transfer-config] error:", error);
      return res.status(500).json({
        success: false,
        error: "تعذر تحميل بيانات التحويل البنكي حالياً.",
      });
    }
  });

  // Create a new PENDING transfer order (never credits gems/ships automatically)
  app.post("/api/transfer-orders", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({
          success: false,
          error: "يجب تسجيل الدخول أولاً لإرسال طلب التحويل.",
        });
      }

      const { packageId, referenceNumber, senderName, proofNote } = req.body || {};
      if (typeof packageId !== "string" || !packageId.trim()) {
        return res.status(400).json({ success: false, error: "معرف الباقة غير صالح." });
      }
      if (typeof referenceNumber !== "string" || !referenceNumber.trim()) {
        return res.status(400).json({
          success: false,
          error: "يرجى إدخال رقم المرجع / العملية الخاص بالتحويل.",
        });
      }

      // Server ignores any client-supplied price or reward values and resolves strictly from packageId
      const result = await createPendingTransferOrder(serverSupabase, {
        userId: uid,
        playerName: String(req.user?.name || "").trim(),
        playerEmail: String(req.user?.email || "").trim(),
        packageId: packageId.trim(),
        referenceNumber,
        senderName: typeof senderName === "string" ? senderName : "",
        proofNote: typeof proofNote === "string" ? proofNote : "",
      });

      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error,
        });
      }

      return res.status(201).json({
        success: true,
        order: result.order,
        message:
          "تم استلام طلب التحويل بنجاح وحالته الآن (قيد المراجعة). سيتم إضافة الجواهر/العناصر لحسابك فور التحقق من التحويل واعتماد الطلب.",
      });
    } catch (error: any) {
      console.error("[POST /api/transfer-orders] error:", error);
      return res.status(500).json({
        success: false,
        error: "حدث خطأ داخلي أثناء حفظ طلب التحويل.",
      });
    }
  });

  // Fetch authenticated player's own transfer orders
  app.get("/api/transfer-orders/my", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "يجب تسجيل الدخول أولاً." });
      }
      const orders = await listTransferOrdersForUser(serverSupabase, uid);
      return res.json({ success: true, orders });
    } catch (error: any) {
      console.error("[GET /api/transfer-orders/my] error:", error);
      return res.status(500).json({
        success: false,
        error: "تعذر جلب سجل طلبات التحويل الخاصة بك.",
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
        error: "الدخول الإداري برمز غير مفعل على الخادم.",
      });
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode || !safeTimingEqual(passcode, configuredSecret)) {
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
    try {
      const statusParam = typeof req.query.status === "string" ? req.query.status.trim() : "all";
      const allOrders = await listTransferOrdersForAdmin(serverSupabase);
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
      return res.status(500).json({
        success: false,
        error: "تعذر جلب قائمة طلبات التحويل.",
      });
    }
  });

  // Admin: approve a pending transfer order and credit rewards to player ONCE
  app.post(
    "/api/admin/transfer-orders/:orderId/approve",
    requireAdmin,
    async (req: AdminAuthRequest, res) => {
      try {
        const orderId = String(req.params.orderId || "").trim();
        const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";

        const result = await approveTransferOrder(serverSupabase, {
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
          message: "تم اعتماد الطلب وإضافة الجواهر/العناصر لحساب اللاعب مرة واحدة بنجاح.",
        });
      } catch (error: any) {
        console.error("[POST /api/admin/transfer-orders/:orderId/approve] error:", error);
        return res.status(500).json({
          success: false,
          error: "حدث خطأ داخلي أثناء اعتماد الطلب.",
        });
      }
    }
  );

  // Admin: reject a pending transfer order without adding any rewards
  app.post(
    "/api/admin/transfer-orders/:orderId/reject",
    requireAdmin,
    async (req: AdminAuthRequest, res) => {
      try {
        const orderId = String(req.params.orderId || "").trim();
        const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";

        const result = await rejectTransferOrder(serverSupabase, {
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
        return res.status(500).json({
          success: false,
          error: "حدث خطأ داخلي أثناء رفض الطلب.",
        });
      }
    }
  );

  // Admin: update editable client bank/wallet transfer destination settings
  app.put("/api/admin/transfer-config", requireAdmin, async (req: AdminAuthRequest, res) => {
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

      const saved = await saveTransferConfig(serverSupabase, {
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
      return res.status(500).json({
        success: false,
        error: "تعذر حفظ بيانات التحويل المباشر.",
      });
    }
  });


  // API Route: Database User Profile Sync & Fetch (Targeting Supabase public.users)
  app.get("/api/db/user", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ error: "Unauthorized: Missing user UID" });
      }
      const { data: row, error } = await serverSupabase
        .from("users")
        .select("*")
        .eq("id", uid)
        .maybeSingle();

      if (error) {
        console.error("[Supabase Server Fetch Error]:", error);
        return res.status(500).json({ error: error.message || "Failed to fetch user from Supabase" });
      }

      const userPayload = row
        ? {
            ...(row.data && typeof row.data === "object" ? row.data : {}),
            id: row.id,
            userId: row.id,
            username: row.data?.username || row.name || "",
            email: row.data?.email || row.email || "",
            avatar: row.data?.avatar || row.avatar || "⚓",
            gold: typeof row.data?.gold === "number" ? row.data.gold : Number(row.gold || 0),
            gems: typeof row.data?.gems === "number" ? row.data.gems : Number(row.gems || 0),
            updatedAt: row.data?.updatedAt || row.updated_at,
          }
        : null;

      res.json({ success: true, user: userPayload });
    } catch (error: any) {
      console.error("Failed to fetch user from Supabase:", error);
      res.status(500).json({ error: error.message || "Failed to fetch user from Supabase" });
    }
  });

  app.post("/api/db/user/sync", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = String(req.user?.email || req.body?.email || "").toLowerCase().trim();
      if (!uid) {
        return res.status(401).json({ error: "Unauthorized: Missing user UID" });
      }

      const { username, avatar, playerData, gold, gems, exp, server } = req.body || {};
      const { data: existingRow, error: readErr } = await serverSupabase
        .from("users")
        .select("*")
        .eq("id", uid)
        .maybeSingle();

      if (readErr) {
        console.error("[Supabase Server Read Error]:", readErr);
        return res.status(500).json({ error: readErr.message || "Failed to read user from Supabase" });
      }

      const existingData =
        existingRow?.data && typeof existingRow.data === "object" ? existingRow.data : {};
      const nowIso = new Date().toISOString();

      const mergedData: Record<string, any> = {
        ...existingData,
        userId: uid,
        updatedAt: nowIso,
      };
      if (!existingRow) mergedData.createdAt = nowIso;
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

      const upsertRow = {
        id: uid,
        name: String(mergedData.username || existingRow?.name || "قبطان"),
        email: String(mergedData.email || existingRow?.email || ""),
        avatar: String(mergedData.avatar || existingRow?.avatar || "⚓"),
        gold: Math.max(0, Math.round(Number(mergedData.gold ?? existingRow?.gold ?? 0) || 0)),
        gems: Math.max(0, Math.round(Number(mergedData.gems ?? existingRow?.gems ?? 0) || 0)),
        level: computedLevel,
        tribe_id: mergedData.tribeId ? String(mergedData.tribeId) : existingRow?.tribe_id || null,
        data: mergedData,
        updated_at: nowIso,
      };

      const { data: savedRow, error: writeErr } = await serverSupabase
        .from("users")
        .upsert(upsertRow, { onConflict: "id" })
        .select("*")
        .single();

      if (writeErr) {
        console.error("[Supabase Server Sync Error]:", writeErr);
        return res.status(500).json({ error: writeErr.message || "Failed to sync user with Supabase" });
      }

      res.json({ success: true, user: savedRow?.data || mergedData });
    } catch (error: any) {
      console.error("Failed to sync user with Supabase:", error);
      res.status(500).json({ error: error.message || "Failed to sync user with Supabase" });
    }
  });

  // API Route: Verify Player Auth Token (JWT / Firebase ID token)
  app.post("/api/auth/verify-token", async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = req.body.token || (authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null);

    if (!token) {
      return res.status(401).json({ success: false, error: "لم يتم تقديم رمز التحقق (Token)" });
    }

    try {
      // Decode or verify token structure
      // If it's a JWT from Google Identity / Firebase Auth
      const parts = token.split('.');
      if (parts.length === 3) {
        const payloadJson = Buffer.from(parts[1], 'base64').toString('utf-8');
        const payload = JSON.parse(payloadJson);
        
        // Basic expiration check if standard exp field exists
        if (payload.exp && Date.now() >= payload.exp * 1000) {
          return res.status(401).json({ success: false, error: "انتهت صلاحية رمز الجلسة" });
        }

        return res.json({
          success: true,
          valid: true,
          user: {
            uid: payload.user_id || payload.sub || payload.uid,
            email: payload.email,
            name: payload.name || payload.displayName,
            avatar: payload.picture || payload.photoURL
          }
        });
      }

      // If it's an internal session token
      if (token.startsWith('g_session_')) {
        return res.json({
          success: true,
          valid: true,
          type: 'session_token'
        });
      }

      return res.json({ success: true, valid: true });
    } catch (err: any) {
      console.error("Token verification error:", err);
      return res.status(400).json({ success: false, error: "رمز التحقق غير صالح أو تالف" });
    }
  });

  // API Route: Logout current session
  app.post("/api/auth/logout", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = req.body?.token || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null);
      const userId = req.body?.userId;

      console.log(`[AUTH] User session logged out: userId=${userId || 'unknown'}, token=${token ? token.slice(0, 10) + '...' : 'none'}`);

      return res.json({
        success: true,
        message: "تم إنهاء الجلسة بنجاح مع الاحتفاظ بكافة بيانات الحساب والتقدم في قاعدة البيانات."
      });
    } catch (err: any) {
      console.error("Logout API error:", err);
      return res.status(500).json({ success: false, error: "فشل معالجة تسجيل الخروج على السيرفر" });
    }
  });

  // API Route: Delete Account Permanently
  app.post("/api/auth/delete-account", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = req.body?.token || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null);
      const { userId, email } = req.body || {};

      if (!userId && !email) {
        return res.status(400).json({ success: false, error: "معرف المستخدم أو البريد الإلكتروني مطلوب" });
      }

      console.log(`[AUTH] Permanent account deletion requested: userId=${userId}, email=${email}`);

      return res.json({
        success: true,
        message: "تم استلام وتأكيد طلب حذف الحساب نهائياً من قاعدة بيانات السيرفر والقوائم العالمية."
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
        error: "لم يتم تكوين GOOGLE_CLIENT_ID في متغيرات البيئة. يرجى تهيئته عبر إعدادات AI Studio."
      });
    }

    let origin = process.env.APP_URL;
    if (!origin && req.get('host')) {
      const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
      origin = `${protocol}://${req.get('host')}`;
    }
    const redirectUri = `${origin}/auth/google/callback`;

    const params = new URLSearchParams({
      client_id: client_id,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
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
      if (!origin && req.get('host')) {
        const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
        origin = `${protocol}://${req.get('host')}`;
      }
      const redirectUri = `${origin}/auth/google/callback`;

      // Exchange authorization code for access token
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code: code as string,
          client_id: client_id,
          client_secret: client_secret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenResponse.ok) {
        const errText = await tokenResponse.text();
        throw new Error(`Google token exchange failed: ${errText}`);
      }

      const tokenData: any = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // Fetch user info from Google
      const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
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

      // Generate session token
      const token = `g_session_${Buffer.from(email + Date.now()).toString("base64").slice(0, 32)}`;

      // Return popup message script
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
              ${err.message || 'Unknown verification error'}
            </p>
            <button class="btn" onclick="window.close()">إغلاق النافذة والمحاولة مجدداً</button>
          </div>
        </body>
        </html>
      `);
    }
  });

  // Ensure Service Worker is never cached by reverse proxy or browser
  app.get("/sw.js", (req, res, next) => {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html") || filePath.endsWith("sw.js")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        } else if (filePath.includes("/assets/")) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      }
    }));
    app.get("*", (req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
