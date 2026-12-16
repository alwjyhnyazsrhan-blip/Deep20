import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CARGO_SHIP_FISH,
  getRechargePackageById,
  type RechargePackageSpec,
} from "../data/rechargeCatalog.ts";

export type TransferOrderStatus = "pending" | "approved" | "rejected";

export interface ManualTransferConfig {
  bankName: string;
  accountHolder: string;
  iban: string;
  accountNumber: string;
  stcPay: string;
  instructions: string;
  updatedAt: string;
}

export interface ManualTransferOrder {
  id: string;
  userId: string;
  playerName: string;
  playerEmail: string;
  packageId: string;
  packageTitle: string;
  amountSar: number;
  currency: "SAR";
  givesGems: number;
  hasCargoShips: boolean;
  referenceNumber: string;
  normalizedReference: string;
  senderName: string;
  proofNote: string;
  status: TransferOrderStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string;
  creditedAt: string | null;
}

interface LocalStoreFile {
  orders: ManualTransferOrder[];
  configOverride?: ManualTransferConfig | null;
}

const LOCAL_STORE_PATH = path.join(os.tmpdir(), "deep9_manual_transfer_orders.json");
const TRANSFER_SETTINGS_KEY = "manual_transfer_config";

// In-process locks to prevent concurrent double-submission of the same reference or double-approval of the same order
const processingReferences = new Set<string>();
const processingOrderIds = new Set<string>();

export function normalizeTransferReference(raw: string): string {
  return raw.trim().replace(/\s+/g, "").toUpperCase();
}

export function getDefaultTransferConfigFromEnv(): ManualTransferConfig {
  return {
    bankName: (process.env.TRANSFER_BANK_NAME || "مصرف الراجحي (يرجى ضبط اسم البنك من الإعدادات)").trim(),
    accountHolder: (process.env.TRANSFER_ACCOUNT_HOLDER || "ملوك الأعماق (يرجى ضبط اسم المستفيد)").trim(),
    iban: (process.env.TRANSFER_IBAN || "SA00 0000 0000 0000 0000 0000").trim(),
    accountNumber: (process.env.TRANSFER_ACCOUNT_NUMBER || "").trim(),
    stcPay: (process.env.TRANSFER_STC_PAY || "").trim(),
    instructions: (
      process.env.TRANSFER_INSTRUCTIONS ||
      "حوّل المبلغ المطابق تماماً للباقة إلى الحساب أعلاه، ثم أدخل رقم المرجع أو العملية وأرسل الطلب للمراجعة. يتم إضافة الجواهر أو السفن بعد التحقق من التحويل واعتماد الطلب من الإدارة."
    ).trim(),
    updatedAt: new Date().toISOString(),
  };
}

function readLocalStore(): LocalStoreFile {
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.orders)) {
        return {
          orders: parsed.orders,
          configOverride: parsed.configOverride || null,
        };
      }
    }
  } catch (err) {
    console.warn("[ManualTransferStore] Failed reading local fallback store:", err);
  }
  return { orders: [], configOverride: null };
}

function writeLocalStore(store: LocalStoreFile): void {
  try {
    const tmpPath = `${LOCAL_STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf-8");
    fs.renameSync(tmpPath, LOCAL_STORE_PATH);
  } catch (err) {
    console.warn("[ManualTransferStore] Failed writing local fallback store:", err);
  }
}

function isMissingTableError(error: any): boolean {
  const code = String(error?.code || "").toUpperCase();
  const message = String(error?.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("could not find the table") ||
    message.includes("does not exist") ||
    message.includes("schema cache")
  );
}

function mapSupabaseRowToOrder(row: any): ManualTransferOrder {
  const pkg = getRechargePackageById(String(row.package_id || ""));
  return {
    id: String(row.id),
    userId: String(row.user_id),
    playerName: String(row.player_name || ""),
    playerEmail: String(row.player_email || ""),
    packageId: String(row.package_id),
    packageTitle: String(row.package_title || pkg?.title || row.package_id),
    amountSar: Number(row.amount_sar ?? pkg?.price ?? 0),
    currency: "SAR",
    givesGems: Number(row.gives_gems ?? pkg?.givesGems ?? 0),
    hasCargoShips: Boolean(row.has_cargo_ships ?? (pkg?.givesCargoShips && pkg.givesCargoShips.length > 0)),
    referenceNumber: String(row.reference_number || ""),
    normalizedReference: String(row.normalized_reference || ""),
    senderName: String(row.sender_name || ""),
    proofNote: String(row.proof_note || ""),
    status: (row.status === "approved" || row.status === "rejected" ? row.status : "pending") as TransferOrderStatus,
    createdAt: String(row.created_at || new Date().toISOString()),
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewNote: String(row.review_note || ""),
    creditedAt: row.credited_at ? String(row.credited_at) : null,
  };
}

function mapOrderToSupabaseRow(order: ManualTransferOrder) {
  return {
    id: order.id,
    user_id: order.userId,
    player_name: order.playerName,
    player_email: order.playerEmail,
    package_id: order.packageId,
    package_title: order.packageTitle,
    amount_sar: order.amountSar,
    currency: order.currency,
    gives_gems: order.givesGems,
    has_cargo_ships: order.hasCargoShips,
    reference_number: order.referenceNumber,
    normalized_reference: order.normalizedReference,
    sender_name: order.senderName,
    proof_note: order.proofNote,
    status: order.status,
    created_at: order.createdAt,
    reviewed_at: order.reviewedAt,
    reviewed_by: order.reviewedBy,
    review_note: order.reviewNote,
    credited_at: order.creditedAt,
  };
}

export async function getTransferConfig(supabase: SupabaseClient): Promise<ManualTransferConfig> {
  const envDefaults = getDefaultTransferConfigFromEnv();
  try {
    const { data, error } = await supabase
      .from("app_settings")
      .select("value, updated_at")
      .eq("key", TRANSFER_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === "object") {
      const val = data.value as Partial<ManualTransferConfig>;
      return {
        bankName: String(val.bankName ?? envDefaults.bankName).trim(),
        accountHolder: String(val.accountHolder ?? envDefaults.accountHolder).trim(),
        iban: String(val.iban ?? envDefaults.iban).trim(),
        accountNumber: String(val.accountNumber ?? envDefaults.accountNumber).trim(),
        stcPay: String(val.stcPay ?? envDefaults.stcPay).trim(),
        instructions: String(val.instructions ?? envDefaults.instructions).trim(),
        updatedAt: String(data.updated_at || val.updatedAt || envDefaults.updatedAt),
      };
    }

    if (error && !isMissingTableError(error)) {
      console.warn("[ManualTransferStore] app_settings read warning:", error.message);
    }
  } catch (err) {
    console.warn("[ManualTransferStore] app_settings fallback:", err);
  }

  const local = readLocalStore();
  if (local.configOverride) {
    return {
      ...envDefaults,
      ...local.configOverride,
    };
  }
  return envDefaults;
}

export async function saveTransferConfig(
  supabase: SupabaseClient,
  nextConfig: Omit<ManualTransferConfig, "updatedAt">
): Promise<ManualTransferConfig> {
  const sanitized: ManualTransferConfig = {
    bankName: nextConfig.bankName.trim().slice(0, 120),
    accountHolder: nextConfig.accountHolder.trim().slice(0, 120),
    iban: nextConfig.iban.trim().slice(0, 64),
    accountNumber: nextConfig.accountNumber.trim().slice(0, 64),
    stcPay: nextConfig.stcPay.trim().slice(0, 64),
    instructions: nextConfig.instructions.trim().slice(0, 600),
    updatedAt: new Date().toISOString(),
  };

  try {
    const { error } = await supabase
      .from("app_settings")
      .upsert(
        {
          key: TRANSFER_SETTINGS_KEY,
          value: sanitized,
          updated_at: sanitized.updatedAt,
        },
        { onConflict: "key" }
      );

    if (!error) {
      return sanitized;
    }
    if (!isMissingTableError(error)) {
      throw new Error(error.message || "Failed saving transfer config to Supabase");
    }
  } catch (err: any) {
    if (!isMissingTableError(err)) {
      console.warn("[ManualTransferStore] Falling back to local transfer config save:", err?.message || err);
    }
  }

  const local = readLocalStore();
  local.configOverride = sanitized;
  writeLocalStore(local);
  return sanitized;
}

export async function createPendingTransferOrder(
  supabase: SupabaseClient,
  input: {
    userId: string;
    playerName: string;
    playerEmail: string;
    packageId: string;
    referenceNumber: string;
    senderName: string;
    proofNote: string;
  }
): Promise<{ ok: true; order: ManualTransferOrder } | { ok: false; status: number; error: string }> {
  const pkg = getRechargePackageById(input.packageId);
  if (!pkg) {
    return { ok: false, status: 400, error: "الباقة المطلوبة غير موجودة في كتالوج المتجر." };
  }
  if (pkg.price <= 0) {
    return { ok: false, status: 400, error: "هذه الباقة مجانية ولا تحتاج إلى طلب تحويل." };
  }

  const trimmedRef = input.referenceNumber.trim();
  const normalizedRef = normalizeTransferReference(trimmedRef);
  if (normalizedRef.length < 4 || normalizedRef.length > 80) {
    return {
      ok: false,
      status: 400,
      error: "رقم المرجع / العملية يجب أن يكون بين 4 و 80 حرفاً أو رقماً.",
    };
  }
  if (!/^[A-Z0-9._:/-]+$/.test(normalizedRef)) {
    return {
      ok: false,
      status: 400,
      error: "رقم المرجع يحتوي على رموز غير صالحة. استخدم الأرقام والأحرف والشرطات فقط.",
    };
  }

  if (processingReferences.has(normalizedRef)) {
    return {
      ok: false,
      status: 409,
      error: "جاري معالجة طلب بنفس رقم المرجع حالياً. يرجى الانتظار.",
    };
  }

  processingReferences.add(normalizedRef);
  try {
    // Resolve player display name from Supabase `users` table if missing
    let resolvedPlayerName = input.playerName.trim();
    if (!resolvedPlayerName) {
      try {
        const { data: userRow } = await supabase
          .from("users")
          .select("name, data")
          .eq("id", input.userId)
          .maybeSingle();
        resolvedPlayerName = String(userRow?.data?.username || userRow?.name || "").trim();
      } catch {
        // Non-blocking
      }
    }

    const order: ManualTransferOrder = {
      id: `trf_${crypto.randomUUID()}`,
      userId: input.userId,
      playerName: (resolvedPlayerName || input.playerEmail.split("@")[0] || "قبطان").slice(0, 80),
      playerEmail: input.playerEmail.trim().toLowerCase().slice(0, 120),
      packageId: pkg.id,
      packageTitle: pkg.title,
      amountSar: pkg.price,
      currency: "SAR",
      givesGems: pkg.givesGems,
      hasCargoShips: Boolean(pkg.givesCargoShips && pkg.givesCargoShips.length > 0),
      referenceNumber: trimmedRef.slice(0, 80),
      normalizedReference: normalizedRef,
      senderName: input.senderName.trim().slice(0, 80),
      proofNote: input.proofNote.trim().slice(0, 500),
      status: "pending",
      createdAt: new Date().toISOString(),
      reviewedAt: null,
      reviewedBy: null,
      reviewNote: "",
      creditedAt: null,
    };

    // Try Supabase `manual_transfer_orders` table first
    const { data: existingDup, error: dupErr } = await supabase
      .from("manual_transfer_orders")
      .select("id")
      .eq("normalized_reference", normalizedRef)
      .maybeSingle();

    if (!dupErr) {
      if (existingDup) {
        return {
          ok: false,
          status: 409,
          error: "رقم المرجع / العملية هذا مستخدم بالفعل في طلب سابق ولا يمكن تكراره.",
        };
      }

      const { data: inserted, error: insertErr } = await supabase
        .from("manual_transfer_orders")
        .insert(mapOrderToSupabaseRow(order))
        .select("*")
        .single();

      if (insertErr) {
        if (String(insertErr.code || "") === "23505") {
          return {
            ok: false,
            status: 409,
            error: "رقم المرجع / العملية هذا مستخدم بالفعل في طلب سابق ولا يمكن تكراره.",
          };
        }
        if (!isMissingTableError(insertErr)) {
          throw new Error(insertErr.message || "تعذر حفظ طلب التحويل في قاعدة البيانات.");
        }
      } else if (inserted) {
        return { ok: true, order: mapSupabaseRowToOrder(inserted) };
      }
    } else if (!isMissingTableError(dupErr)) {
      throw new Error(dupErr.message || "تعذر التحقق من رقم المرجع في قاعدة البيانات.");
    }

    // Local fallback store when `manual_transfer_orders` table has not been migrated yet
    const local = readLocalStore();
    const duplicateLocal = local.orders.find((o) => o.normalizedReference === normalizedRef);
    if (duplicateLocal) {
      return {
        ok: false,
        status: 409,
        error: "رقم المرجع / العملية هذا مستخدم بالفعل في طلب سابق ولا يمكن تكراره.",
      };
    }

    local.orders.unshift(order);
    writeLocalStore(local);
    return { ok: true, order };
  } finally {
    processingReferences.delete(normalizedRef);
  }
}

export async function listTransferOrdersForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<ManualTransferOrder[]> {
  try {
    const { data, error } = await supabase
      .from("manual_transfer_orders")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && Array.isArray(data)) {
      return data.map(mapSupabaseRowToOrder);
    }
    if (error && !isMissingTableError(error)) {
      throw new Error(error.message);
    }
  } catch (err: any) {
    if (!isMissingTableError(err)) {
      console.warn("[ManualTransferStore] listTransferOrdersForUser fallback:", err?.message || err);
    }
  }

  const local = readLocalStore();
  return local.orders
    .filter((o) => o.userId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 50);
}

export async function listTransferOrdersForAdmin(
  supabase: SupabaseClient,
  statusFilter?: string
): Promise<ManualTransferOrder[]> {
  const validFilter =
    statusFilter === "pending" || statusFilter === "approved" || statusFilter === "rejected"
      ? statusFilter
      : null;

  try {
    let query = supabase
      .from("manual_transfer_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (validFilter) {
      query = query.eq("status", validFilter);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      return data.map(mapSupabaseRowToOrder);
    }
    if (error && !isMissingTableError(error)) {
      throw new Error(error.message);
    }
  } catch (err: any) {
    if (!isMissingTableError(err)) {
      console.warn("[ManualTransferStore] listTransferOrdersForAdmin fallback:", err?.message || err);
    }
  }

  const local = readLocalStore();
  return local.orders
    .filter((o) => (!validFilter ? true : o.status === validFilter))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 200);
}

async function fetchSingleOrder(
  supabase: SupabaseClient,
  orderId: string
): Promise<{ source: "supabase" | "local"; order: ManualTransferOrder } | null> {
  try {
    const { data, error } = await supabase
      .from("manual_transfer_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (!error && data) {
      return { source: "supabase", order: mapSupabaseRowToOrder(data) };
    }
    if (!error && !data) {
      // Check local fallback as well in case created before migration
      const local = readLocalStore();
      const foundLocal = local.orders.find((o) => o.id === orderId);
      return foundLocal ? { source: "local", order: foundLocal } : null;
    }
    if (error && !isMissingTableError(error)) {
      throw new Error(error.message);
    }
  } catch (err: any) {
    if (!isMissingTableError(err)) {
      throw err;
    }
  }

  const local = readLocalStore();
  const foundLocal = local.orders.find((o) => o.id === orderId);
  return foundLocal ? { source: "local", order: foundLocal } : null;
}

async function creditPackageRewardsToPlayerInSupabase(
  supabase: SupabaseClient,
  userId: string,
  orderId: string,
  pkg: RechargePackageSpec
): Promise<{ ok: true; alreadyCredited: boolean; newGems: number } | { ok: false; error: string }> {
  const { data: userRow, error: readErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (readErr) {
    return { ok: false, error: `تعذر قراءة حساب اللاعب من قاعدة البيانات: ${readErr.message}` };
  }
  if (!userRow) {
    return { ok: false, error: "لم يتم العثور على حساب اللاعب في جدول users." };
  }

  const existingData =
    userRow.data && typeof userRow.data === "object"
      ? { ...(userRow.data as Record<string, any>) }
      : {};

  const fulfillmentKey = `manual_transfer:${orderId}`;
  const existingFulfilled: string[] = Array.isArray(existingData.fulfilledPaymentIds)
    ? existingData.fulfilledPaymentIds.filter((x: unknown): x is string => typeof x === "string")
    : [];

  if (existingFulfilled.includes(fulfillmentKey)) {
    const existingGems =
      typeof existingData.gems === "number" ? existingData.gems : Number(userRow.gems || 0);
    return { ok: true, alreadyCredited: true, newGems: existingGems };
  }

  const currentGems =
    typeof existingData.gems === "number"
      ? existingData.gems
      : Math.max(0, Math.round(Number(userRow.gems || 0)));
  const addedGems = Math.max(0, Math.round(Number(pkg.givesGems) || 0));
  const nextGems = currentGems + addedGems;
  existingData.gems = nextGems;

  // Credit bonus weapons (e.g. atomicBomb)
  if (pkg.givesWeapons && typeof pkg.givesWeapons === "object") {
    const nextWeapons =
      existingData.weapons && typeof existingData.weapons === "object"
        ? { ...(existingData.weapons as Record<string, number>) }
        : {};
    for (const [k, rawQty] of Object.entries(pkg.givesWeapons)) {
      const qty = Math.max(0, Math.round(Number(rawQty) || 0));
      if (qty <= 0) continue;
      nextWeapons[k] = (Number(nextWeapons[k]) || 0) + qty;
    }
    existingData.weapons = nextWeapons;
  }

  // Credit bonus crew (for Cargo Ships bundle)
  if (pkg.givesCrew && typeof pkg.givesCrew === "object") {
    const nextCrewInventory =
      existingData.crewInventory && typeof existingData.crewInventory === "object"
        ? { ...(existingData.crewInventory as Record<string, number>) }
        : {};
    const nextCrewServices =
      existingData.crewServices && typeof existingData.crewServices === "object"
        ? { ...(existingData.crewServices as Record<string, any>) }
        : {};

    for (const [k, rawQty] of Object.entries(pkg.givesCrew)) {
      const qty = Math.max(0, Math.round(Number(rawQty) || 0));
      if (qty <= 0) continue;
      nextCrewInventory[k] = (Number(nextCrewInventory[k]) || 0) + qty;
      if (k === "sailor") {
        nextCrewInventory.sailors = nextCrewInventory.sailor;
      }
      if (k === "fixer_epic") {
        nextCrewServices.repairer_legendary =
          (Number(nextCrewServices.repairer_legendary) || 0) + qty;
      }
    }

    existingData.crewInventory = nextCrewInventory;
    existingData.crewServices = nextCrewServices;
  }

  // Credit Cargo Ships bundle (3 cargo ships)
  if (Array.isArray(pkg.givesCargoShips) && pkg.givesCargoShips.length > 0) {
    const defaultSlots = [
      { id: "s1", left: "27%", top: "41%" },
      { id: "s2", left: "26%", top: "53%" },
      { id: "s3", left: "29%", top: "65%" },
    ];
    const baseShips = Array.isArray(existingData.ships) ? [...existingData.ships] : [];
    pkg.givesCargoShips.forEach((cargoSpec, idx) => {
      const slotIdx = typeof cargoSpec.slotIndex === "number" ? cargoSpec.slotIndex : idx;
      const slotDefaults = defaultSlots[slotIdx] || {
        id: `s${slotIdx + 1}`,
        left: "27%",
        top: "55%",
      };
      const existingShip = baseShips[slotIdx] || {};
      const cargoCap = Number(cargoSpec.cargo) || 30000;
      baseShips[slotIdx] = {
        ...existingShip,
        id: existingShip.id || slotDefaults.id,
        name: cargoSpec.name || `سفينة الشحن ${slotIdx + 1}`,
        status: "docked",
        left: existingShip.left || slotDefaults.left,
        top: existingShip.top || slotDefaults.top,
        scaleX: existingShip.scaleX ?? 1,
        moving: false,
        exists: true,
        crewPower: existingShip.crewPower || 0,
        hasNetUpgrade: Boolean(existingShip.hasNetUpgrade),
        hasEngineUpgrade: Boolean(existingShip.hasEngineUpgrade),
        level: Math.min(30, Math.max(Number(existingShip.level) || 1, 1)),
        hook: Math.max(Number(existingShip.hook) || 50, 500),
        cargo: cargoCap,
        heart: cargoCap,
        maxHeart: cargoCap,
        energySyncedToCargo: true,
        durationStr: cargoSpec.durationStr || "1س",
        power: Number(cargoSpec.power) || 1200,
        armor: Number(cargoSpec.armor) || 1200,
        fishTypes:
          Array.isArray(cargoSpec.fishTypes) && cargoSpec.fishTypes.length > 0
            ? cargoSpec.fishTypes
            : [CARGO_SHIP_FISH.name],
        expectedFish: CARGO_SHIP_FISH.name,
        fishingStartTime: undefined,
        fishingEndTime: undefined,
        fishingDurationMs: undefined,
        imgEmoji: "🚢",
        isCargoShip: true,
        customImage: cargoSpec.image,
      };
    });
    existingData.ships = baseShips;
  }

  const nowIso = new Date().toISOString();
  existingData.fulfilledPaymentIds = [...existingFulfilled, fulfillmentKey].slice(-200);
  existingData.updatedAt = nowIso;

  const { error: writeErr } = await supabase
    .from("users")
    .update({
      gems: nextGems,
      data: existingData,
      updated_at: nowIso,
    })
    .eq("id", userId);

  if (writeErr) {
    return {
      ok: false,
      error: `تعذر تحديث رصيد وعناصر اللاعب في قاعدة البيانات: ${writeErr.message}`,
    };
  }

  return { ok: true, alreadyCredited: false, newGems: nextGems };
}

export async function approveTransferOrder(
  supabase: SupabaseClient,
  params: {
    orderId: string;
    reviewedBy: string;
    reviewNote?: string;
  }
): Promise<
  | { ok: true; order: ManualTransferOrder; newGems: number }
  | { ok: false; status: number; error: string }
> {
  const orderId = params.orderId.trim();
  if (!orderId) {
    return { ok: false, status: 400, error: "معرف الطلب مطلوب." };
  }
  if (processingOrderIds.has(orderId)) {
    return { ok: false, status: 409, error: "جاري معالجة هذا الطلب حالياً." };
  }

  processingOrderIds.add(orderId);
  try {
    const found = await fetchSingleOrder(supabase, orderId);
    if (!found) {
      return { ok: false, status: 404, error: "لم يتم العثور على طلب التحويل المطلوب." };
    }

    const { source, order } = found;
    if (order.status !== "pending" || order.creditedAt) {
      return {
        ok: false,
        status: 409,
        error:
          order.status === "approved"
            ? "تم اعتماد هذا الطلب وصرف عناصره مسبقاً ولا يمكن اعتماده مرتين."
            : "تم رفض هذا الطلب مسبقاً ولا يمكن اعتماده.",
      };
    }

    // Recompute exact package rewards strictly from server catalog
    const pkg = getRechargePackageById(order.packageId);
    if (!pkg) {
      return { ok: false, status: 400, error: "الباقة المرتبطة بالطلب غير صالحة في الكتالوج." };
    }

    const nowIso = new Date().toISOString();
    const cleanReviewNote = String(params.reviewNote || "").trim().slice(0, 300);

    // Atomically lock status transition in Supabase when using Supabase table
    if (source === "supabase") {
      const { data: claimedRows, error: claimErr } = await supabase
        .from("manual_transfer_orders")
        .update({
          status: "approved",
          reviewed_at: nowIso,
          reviewed_by: params.reviewedBy,
          review_note: cleanReviewNote,
          credited_at: nowIso,
        })
        .eq("id", orderId)
        .eq("status", "pending")
        .is("credited_at", null)
        .select("*");

      if (claimErr) {
        return { ok: false, status: 500, error: claimErr.message || "تعذر قفل حالة الطلب للاعتماد." };
      }
      if (!claimedRows || claimedRows.length === 0) {
        return {
          ok: false,
          status: 409,
          error: "تمت معالجة هذا الطلب مسبقاً من قِبل مشرف آخر ولا يمكن اعتماده مرتين.",
        };
      }

      const creditRes = await creditPackageRewardsToPlayerInSupabase(
        supabase,
        order.userId,
        order.id,
        pkg
      );
      if (!creditRes.ok) {
        // Roll back status to pending if crediting failed before saving
        await supabase
          .from("manual_transfer_orders")
          .update({
            status: "pending",
            reviewed_at: null,
            reviewed_by: null,
            credited_at: null,
          })
          .eq("id", orderId)
          .eq("status", "approved");
        return { ok: false, status: 500, error: creditRes.error };
      }

      return {
        ok: true,
        order: mapSupabaseRowToOrder(claimedRows[0]),
        newGems: creditRes.newGems,
      };
    }

    // Local fallback store path
    const creditRes = await creditPackageRewardsToPlayerInSupabase(
      supabase,
      order.userId,
      order.id,
      pkg
    );
    if (!creditRes.ok) {
      return { ok: false, status: 500, error: creditRes.error };
    }

    const local = readLocalStore();
    const idx = local.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      return { ok: false, status: 404, error: "لم يتم العثور على الطلب." };
    }
    const updatedOrder: ManualTransferOrder = {
      ...local.orders[idx],
      status: "approved",
      reviewedAt: nowIso,
      reviewedBy: params.reviewedBy,
      reviewNote: cleanReviewNote,
      creditedAt: nowIso,
    };
    local.orders[idx] = updatedOrder;
    writeLocalStore(local);

    return { ok: true, order: updatedOrder, newGems: creditRes.newGems };
  } finally {
    processingOrderIds.delete(orderId);
  }
}

export async function rejectTransferOrder(
  supabase: SupabaseClient,
  params: {
    orderId: string;
    reviewedBy: string;
    reviewNote?: string;
  }
): Promise<{ ok: true; order: ManualTransferOrder } | { ok: false; status: number; error: string }> {
  const orderId = params.orderId.trim();
  if (!orderId) {
    return { ok: false, status: 400, error: "معرف الطلب مطلوب." };
  }
  if (processingOrderIds.has(orderId)) {
    return { ok: false, status: 409, error: "جاري معالجة هذا الطلب حالياً." };
  }

  processingOrderIds.add(orderId);
  try {
    const found = await fetchSingleOrder(supabase, orderId);
    if (!found) {
      return { ok: false, status: 404, error: "لم يتم العثور على طلب التحويل المطلوب." };
    }

    const { source, order } = found;
    if (order.status !== "pending") {
      return {
        ok: false,
        status: 409,
        error:
          order.status === "approved"
            ? "تم اعتماد هذا الطلب مسبقاً ولا يمكن رفضه."
            : "تم رفض هذا الطلب مسبقاً.",
      };
    }

    const nowIso = new Date().toISOString();
    const cleanReviewNote =
      String(params.reviewNote || "").trim().slice(0, 300) || "تعذر مطابقة بيانات التحويل.";

    if (source === "supabase") {
      const { data: updatedRows, error: updateErr } = await supabase
        .from("manual_transfer_orders")
        .update({
          status: "rejected",
          reviewed_at: nowIso,
          reviewed_by: params.reviewedBy,
          review_note: cleanReviewNote,
        })
        .eq("id", orderId)
        .eq("status", "pending")
        .select("*");

      if (updateErr) {
        return { ok: false, status: 500, error: updateErr.message || "تعذر رفض الطلب." };
      }
      if (!updatedRows || updatedRows.length === 0) {
        return { ok: false, status: 409, error: "تمت معالجة هذا الطلب مسبقاً." };
      }
      return { ok: true, order: mapSupabaseRowToOrder(updatedRows[0]) };
    }

    const local = readLocalStore();
    const idx = local.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      return { ok: false, status: 404, error: "لم يتم العثور على الطلب." };
    }
    const updatedOrder: ManualTransferOrder = {
      ...local.orders[idx],
      status: "rejected",
      reviewedAt: nowIso,
      reviewedBy: params.reviewedBy,
      reviewNote: cleanReviewNote,
    };
    local.orders[idx] = updatedOrder;
    writeLocalStore(local);
    return { ok: true, order: updatedOrder };
  } finally {
    processingOrderIds.delete(orderId);
  }
}
