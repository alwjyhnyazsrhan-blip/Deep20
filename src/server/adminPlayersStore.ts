import type { SupabaseClient } from "@supabase/supabase-js";
import { listTransferOrdersForUser, type ManualTransferOrder } from "./transferOrdersStore";
import {
  CHAT_BAN_MAX_ADMIN_NAME_LENGTH,
  CHAT_BAN_MAX_REASON_LENGTH,
  computeChatBanExpiryIso,
  isValidChatBanDuration,
  normalizeChatBan,
  sanitizeChatBanText,
  type ChatBanHistoryEntry,
  type ChatBanState,
} from "../shared/chatBan";

export type AdminPlayerSort = "gold" | "gems" | "profits" | "assets" | "recent";

export interface AdminPlayerShipSummary {
  id: string;
  name: string;
  level: number;
  displayTier: string;
  category: "submarine" | "cargo" | "ship";
  status: "docked" | "fishing" | "stealing" | "other";
  heart: number;
  maxHeart: number;
  cargo: number;
  power: number;
  armor: number;
  assignedCrew: string[];
  fishingEndTime: number | null;
  stealEndTime: number | null;
  crewExpirations: Record<string, number>;
}

export interface AdminPlayerTimerItem {
  id: string;
  category: "crew" | "building" | "freeze" | "ship_fishing" | "ship_steal" | "ad";
  label: string;
  detail: string;
  expiresAt: number;
  active: boolean;
}

export interface AdminPlayerNamedCount {
  key: string;
  label: string;
  count: number;
}

export interface AdminPlayerCrewServiceItem {
  key: string;
  label: string;
  active: boolean;
  count: number | null;
  expiresAt: number | null;
}

export interface AdminPlayerSummary {
  id: string;
  name: string;
  email: string;
  avatar: string;
  tribeId: string | null;
  tribeName: string;
  level: number;
  exp: number;
  gold: number;
  gems: number;
  redGems: number;
  totalProfits: number;
  totalProfitsIsEstimated: boolean;
  totalProfitsSourceLabel: string;
  marketLevel: number;
  shipTowerLevel: number;
  shipsCount: number;
  regularShipsCount: number;
  cargoShipsCount: number;
  submarinesCount: number;
  maxShipLevel: number;
  weaponsTotal: number;
  cardsTotal: number;
  activeTimersCount: number;
  storedFishTotal: number;
  updatedAt: string | null;
  lastActiveAt: string | null;
  chatBan: ChatBanState | null;
}

export interface AdminPlayerDetail extends AdminPlayerSummary {
  server: string;
  pirateClass: string;
  portDestroyed: boolean;
  blackDeathHits: number;
  battleGoldEarned: number;
  battleGoldNet: number;
  battleWins: number;
  battleLosses: number;
  battleReportsCount: number;
  attackLogsCount: number;
  friendsCount: number;
  discoveredFishCount: number;
  fishFreshnessFrozen: boolean;
  fishFreezeExpiresAt: number | null;
  ships: AdminPlayerShipSummary[];
  crewInventory: AdminPlayerNamedCount[];
  crewServices: AdminPlayerCrewServiceItem[];
  activeTimers: AdminPlayerTimerItem[];
  weapons: AdminPlayerNamedCount[];
  cards: AdminPlayerNamedCount[];
  transferOrders: ManualTransferOrder[];
  transferOrdersError: string | null;
  approvedTransfersCount: number;
  approvedTransfersSar: number;
  approvedTransfersGems: number;
  pendingTransfersCount: number;
  chatBanHistory: ChatBanHistoryEntry[];
}

const MAX_SCAN_ROWS = 1000;
const DEFAULT_LIMIT = 40;
const MAX_LIMIT = 100;

const WEAPON_LABELS: Record<string, string> = {
  adBomb: "رسالة التفجير",
  atomicBomb: "قنبلة الموت الأسود",
  smallRocket: "صاروخ صغير",
  mediumRocket: "صاروخ متوسط",
  largeRocket: "صاروخ كبير",
};

const CREW_LABELS: Record<string, string> = {
  thief: "السارق (حرامي السفن)",
  guide: "مرشد السفينة",
  luck: "الحظ السعيد",
  cop: "الشرطي (حامي السفن)",
  police: "الشرطي (حامي السفن)",
  sailor: "البحار",
  sailors: "البحار (خدمة الأسطول)",
  merchant: "التاجر البحري",
  market_expert: "خبير السوق",
  gold_fisher: "الصياد الذهبي",
  golden_hunter: "الصياد الذهبي",
  fixer_sm: "مصلح صغير",
  fixer_md: "مصلح وسط",
  fixer_lg: "مصلح كبير",
  fixer_epic: "مصلح الأسطول الأسطوري",
  repairer_small: "مصلح صغير",
  repairer_medium: "مصلح وسط",
  repairer_large: "مصلح كبير",
  repairer_legendary: "مصلح الأسطول الأسطوري",
};

const CARD_LABELS: Record<string, string> = {
  freeze_24h: "بطاقة تجميد السمك (24 ساعة)",
  shield_4h: "درع حماية (4 ساعات)",
  shield_1d: "درع حماية (يوم واحد)",
  shield_2d: "درع حماية (يومان)",
  anti_nuke: "درع ضد النووي",
  anti_emp: "درع ضد رسالة التفجير",
  disable_anti_range: "معطّل مضاد المدى البعيد",
  disable_anti_core: "معطّل مضاد القلب",
};

const SUBMARINE_TIER_LABELS: Record<number, string> = {
  32: "غواصة مستوى 0",
  33: "غواصة مستوى 1",
  34: "غواصة مستوى 2",
  35: "غواصة مستوى 3",
  36: "غواصة مستوى 4",
  37: "غواصة MAX",
};

export function normalizePlayerSort(raw: unknown): AdminPlayerSort {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (s === "gold" || s === "gems" || s === "profits" || s === "assets" || s === "recent") {
    return s;
  }
  return "recent";
}

export function normalizePlayerLimit(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(n)));
}

export function normalizeSearchQuery(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80);
}

export function normalizePlayerIdParam(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!trimmed || trimmed.length > 128) return null;
  return trimmed;
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toSafeNonNegInt(value: unknown, fallback = 0): number {
  return Math.max(0, Math.round(toSafeNumber(value, fallback)));
}

function toSafeIso(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

function toSafeRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};
}

function toSafeExpiryMap(value: unknown): Record<string, number> {
  const src = toSafeRecord(value);
  const out: Record<string, number> = {};
  for (const [k, rawVal] of Object.entries(src)) {
    const cleanKey = String(k).trim().slice(0, 64);
    const ts = toSafeNumber(rawVal, 0);
    if (cleanKey && ts > 0) {
      out[cleanKey] = ts;
    }
  }
  return out;
}

function resolveDisplayTier(level: number, isCargo: boolean): { category: "submarine" | "cargo" | "ship"; tier: string } {
  if (level >= 32) {
    return {
      category: "submarine",
      tier: SUBMARINE_TIER_LABELS[level] || `غواصة (مستوى ${level})`,
    };
  }
  if (isCargo) {
    return {
      category: "cargo",
      tier: `سفينة شحن (مستوى ${level})`,
    };
  }
  return {
    category: "ship",
    tier: `سفينة (مستوى ${level})`,
  };
}

function labelForCrew(key: string): string {
  return CREW_LABELS[key] || key;
}

function labelForWeapon(key: string): string {
  return WEAPON_LABELS[key] || key;
}

function labelForCard(key: string): string {
  return CARD_LABELS[key] || key;
}

function computePlayerStats(row: Record<string, any>, nowMs: number) {
  const data = toSafeRecord(row.data);
  const id = String(row.id || "").trim();
  const name = String(data.username || row.name || "قبطان بدون اسم").trim().slice(0, 120);
  const email = String(row.email || data.email || "").trim().toLowerCase().slice(0, 160);
  const avatar = String(data.avatar || row.avatar || "⚓").trim().slice(0, 200);
  const tribeId = row.tribe_id
    ? String(row.tribe_id).trim()
    : data.tribeId
      ? String(data.tribeId).trim()
      : null;
  const tribeName = String(data.tribeName || "").trim().slice(0, 120);

  const gold =
    typeof data.gold === "number"
      ? Math.max(0, Math.round(data.gold))
      : toSafeNonNegInt(row.gold, 0);
  const gems =
    typeof data.gems === "number"
      ? Math.max(0, Math.round(data.gems))
      : toSafeNonNegInt(row.gems, 0);
  const redGems = toSafeNonNegInt(data.redGems, 0);
  const exp = toSafeNonNegInt(data.exp, 0);
  const computedLevel = Math.max(1, Math.floor(Math.sqrt(exp) / 10) + 1);
  const level = Math.max(toSafeNonNegInt(row.level, 0), computedLevel);

  const marketLevel = toSafeNonNegInt(
    data.marketLevel ?? data.fishMarketLevel ?? data.fishStorageLevel,
    1
  );
  const shipTowerLevel = toSafeNonNegInt(data.shipTowerLevel, 1);

  const rawShips = Array.isArray(data.ships) ? data.ships : [];
  const ships: AdminPlayerShipSummary[] = [];
  let regularShipsCount = 0;
  let cargoShipsCount = 0;
  let submarinesCount = 0;
  let maxShipLevel = 0;

  for (const rawShip of rawShips) {
    if (!rawShip || typeof rawShip !== "object") continue;
    if ((rawShip as any).exists === false) continue;

    const shipLevel = toSafeNonNegInt((rawShip as any).level, 1);
    const isCargo = Boolean((rawShip as any).isCargoShip);
    const { category, tier } = resolveDisplayTier(shipLevel, isCargo);
    if (category === "submarine") submarinesCount += 1;
    else if (category === "cargo") cargoShipsCount += 1;
    else regularShipsCount += 1;

    if (shipLevel > maxShipLevel) maxShipLevel = shipLevel;

    const fishingEndRaw = toSafeNumber((rawShip as any).fishingEndTime, 0);
    const stealEndRaw = toSafeNumber((rawShip as any).stealEndTime, 0);
    const isStealing = Boolean((rawShip as any).isStealing);
    const rawStatus = String((rawShip as any).status || "docked").trim();
    const status: AdminPlayerShipSummary["status"] = isStealing
      ? "stealing"
      : rawStatus === "fishing"
        ? "fishing"
        : rawStatus === "docked"
          ? "docked"
          : "other";

    ships.push({
      id: String((rawShip as any).id || "").trim().slice(0, 64),
      name: String((rawShip as any).name || tier).trim().slice(0, 120),
      level: shipLevel,
      displayTier: tier,
      category,
      status,
      heart: toSafeNonNegInt((rawShip as any).heart, 0),
      maxHeart: toSafeNonNegInt((rawShip as any).maxHeart ?? (rawShip as any).cargo, 0),
      cargo: toSafeNonNegInt((rawShip as any).cargo, 0),
      power: toSafeNonNegInt((rawShip as any).power, 0),
      armor: toSafeNonNegInt((rawShip as any).armor, 0),
      assignedCrew: Array.isArray((rawShip as any).assignedCrew)
        ? (rawShip as any).assignedCrew
            .filter((x: unknown): x is string => typeof x === "string" && x.trim().length > 0)
            .map((x: string) => x.trim().slice(0, 64))
        : [],
      fishingEndTime: fishingEndRaw > 0 ? fishingEndRaw : null,
      stealEndTime: stealEndRaw > 0 ? stealEndRaw : null,
      crewExpirations: toSafeExpiryMap((rawShip as any).crewExpirations),
    });
  }

  const weaponsMap = toSafeRecord(data.weapons);
  const weapons: AdminPlayerNamedCount[] = [];
  let weaponsTotal = 0;
  for (const [k, rawVal] of Object.entries(weaponsMap)) {
    const qty = toSafeNonNegInt(rawVal, 0);
    if (qty > 0) {
      weaponsTotal += qty;
    }
    weapons.push({ key: k.slice(0, 64), label: labelForWeapon(k), count: qty });
  }
  weapons.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ar"));

  const shieldsMap = toSafeRecord(data.shieldInventory);
  const cards: AdminPlayerNamedCount[] = [];
  let cardsTotal = 0;
  for (const [k, rawVal] of Object.entries(shieldsMap)) {
    const qty = toSafeNonNegInt(rawVal, 0);
    if (qty > 0) {
      cardsTotal += qty;
    }
    cards.push({ key: k.slice(0, 64), label: labelForCard(k), count: qty });
  }
  cards.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ar"));

  const crewInvMap = toSafeRecord(data.crewInventory);
  const crewInventory: AdminPlayerNamedCount[] = [];
  for (const [k, rawVal] of Object.entries(crewInvMap)) {
    const qty = toSafeNonNegInt(rawVal, 0);
    crewInventory.push({ key: k.slice(0, 64), label: labelForCrew(k), count: qty });
  }
  crewInventory.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ar"));

  const crewExpirations = toSafeExpiryMap(data.crewExpirations);
  const crewServicesMap = toSafeRecord(data.crewServices);
  const crewServices: AdminPlayerCrewServiceItem[] = [];
  for (const [k, rawVal] of Object.entries(crewServicesMap)) {
    const expiry = crewExpirations[k] || null;
    if (typeof rawVal === "boolean") {
      crewServices.push({
        key: k.slice(0, 64),
        label: labelForCrew(k),
        active: rawVal || (expiry !== null && expiry > nowMs),
        count: null,
        expiresAt: expiry,
      });
    } else if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
      crewServices.push({
        key: k.slice(0, 64),
        label: labelForCrew(k),
        active: rawVal > 0,
        count: Math.max(0, Math.round(rawVal)),
        expiresAt: expiry,
      });
    }
  }
  crewServices.sort((a, b) => Number(b.active) - Number(a.active) || a.label.localeCompare(b.label, "ar"));

  // Collect all active & upcoming countdown timers (crew expirations, upgrades, freeze, ship voyages, active ad)
  const timers: AdminPlayerTimerItem[] = [];
  for (const [k, ts] of Object.entries(crewExpirations)) {
    timers.push({
      id: `crew:${k}`,
      category: "crew",
      label: labelForCrew(k),
      detail: "صلاحية عنصر طاقم على الحساب",
      expiresAt: ts,
      active: ts > nowMs,
    });
  }

  const shipTowerUpgrade = toSafeRecord(data.shipTowerUpgrade);
  const towerEnd = toSafeNumber(shipTowerUpgrade.endTime, 0);
  if (towerEnd > 0) {
    timers.push({
      id: "building:shipTowerUpgrade",
      category: "building",
      label: `ترقية بيت السفن إلى مستوى ${toSafeNonNegInt(shipTowerUpgrade.targetLevel, shipTowerLevel + 1)}`,
      detail: "جارية في بيت السفن",
      expiresAt: towerEnd,
      active: towerEnd > nowMs,
    });
  }

  const fishStorageUpgrade = toSafeRecord(data.fishStorageUpgrade);
  const fishEnd = toSafeNumber(fishStorageUpgrade.endTime, 0);
  if (fishEnd > 0) {
    timers.push({
      id: "building:fishStorageUpgrade",
      category: "building",
      label: `ترقية بيت السمك إلى مستوى ${toSafeNonNegInt(fishStorageUpgrade.targetLevel, marketLevel + 1)}`,
      detail: "جارية في بيت السمك",
      expiresAt: fishEnd,
      active: fishEnd > nowMs,
    });
  }

  const fishFreshnessState = toSafeRecord(data.fishFreshnessState);
  const fishFreshnessFrozen = Boolean(fishFreshnessState.isFrozen);
  const fishFreezeExpiresRaw = toSafeNumber(fishFreshnessState.freezeExpiresAt, 0);
  const fishFreezeExpiresAt = fishFreezeExpiresRaw > 0 ? fishFreezeExpiresRaw : null;
  if (fishFreezeExpiresAt !== null) {
    timers.push({
      id: "freeze:fishFreshness",
      category: "freeze",
      label: "تجميد نضارة السمك",
      detail: fishFreshnessFrozen ? "بطاقة التجميد مفعلة" : "انتهت مدة التجميد",
      expiresAt: fishFreezeExpiresAt,
      active: fishFreshnessFrozen && fishFreezeExpiresAt > nowMs,
    });
  }

  for (const ship of ships) {
    if (ship.fishingEndTime && ship.fishingEndTime > nowMs) {
      timers.push({
        id: `ship_fishing:${ship.id || ship.name}`,
        category: "ship_fishing",
        label: `رحلة صيد — ${ship.name}`,
        detail: ship.displayTier,
        expiresAt: ship.fishingEndTime,
        active: true,
      });
    }
    if (ship.stealEndTime && ship.stealEndTime > nowMs) {
      timers.push({
        id: `ship_steal:${ship.id || ship.name}`,
        category: "ship_steal",
        label: `مهمة سرقة — ${ship.name}`,
        detail: ship.displayTier,
        expiresAt: ship.stealEndTime,
        active: true,
      });
    }
    for (const [crewKey, expTs] of Object.entries(ship.crewExpirations)) {
      if (expTs > nowMs) {
        timers.push({
          id: `ship_crew:${ship.id || ship.name}:${crewKey}`,
          category: "crew",
          label: `${labelForCrew(crewKey)} — ${ship.name}`,
          detail: "مثبّت على السفينة",
          expiresAt: expTs,
          active: true,
        });
      }
    }
  }

  const activeAd = toSafeRecord(data.activeAd);
  const activeAdEnd = toSafeNumber(activeAd.expiresAt, 0);
  if (activeAdEnd > nowMs) {
    timers.push({
      id: "ad:activeAd",
      category: "ad",
      label: "إعلان/رسالة تفجير مثبتة",
      detail: String(activeAd.text || "").trim().slice(0, 80) || "بث نشط على الميناء",
      expiresAt: activeAdEnd,
      active: true,
    });
  }

  timers.sort((a, b) => Number(b.active) - Number(a.active) || a.expiresAt - b.expiresAt);
  const activeTimersCount = timers.filter((t) => t.active).length;

  const fishInventory = toSafeRecord(data.fishInventory);
  let storedFishTotal = 0;
  for (const val of Object.values(fishInventory)) {
    storedFishTotal += toSafeNonNegInt(val, 0);
  }

  const battleReports = Array.isArray(data.battleReports) ? data.battleReports : [];
  let battleGoldEarned = 0;
  let battleGoldNet = 0;
  let battleWins = 0;
  let battleLosses = 0;
  for (const report of battleReports) {
    if (!report || typeof report !== "object") continue;
    const change = toSafeNumber((report as any).goldChange, 0);
    battleGoldNet += change;
    if (change > 0) battleGoldEarned += change;
    if ((report as any).isVictory) battleWins += 1;
    else battleLosses += 1;
  }

  const explicitProfitRaw =
    data.totalProfits ?? data.totalEarnings ?? data.totalGoldEarned ?? data.lifetimeEarnings;
  const hasExplicitProfits =
    typeof explicitProfitRaw === "number" && Number.isFinite(explicitProfitRaw);
  const totalProfits = hasExplicitProfits
    ? Math.max(0, Math.round(explicitProfitRaw))
    : Math.max(0, Math.round(gold + battleGoldEarned));

  const updatedAt = toSafeIso(row.updated_at) || toSafeIso(data.updatedAt);
  const lastActiveAt =
    toSafeIso(row.last_active_at) ||
    (typeof data.lastActiveTime === "number" && data.lastActiveTime > 0
      ? new Date(data.lastActiveTime).toISOString()
      : null);

  const summary: AdminPlayerSummary = {
    id,
    name,
    email,
    avatar,
    tribeId,
    tribeName,
    level,
    exp,
    gold,
    gems,
    redGems,
    totalProfits,
    totalProfitsIsEstimated: !hasExplicitProfits,
    totalProfitsSourceLabel: hasExplicitProfits ? "مسجل" : "محسوب (الذهب + غنائم التقارير)",
    marketLevel,
    shipTowerLevel,
    shipsCount: ships.length,
    regularShipsCount,
    cargoShipsCount,
    submarinesCount,
    maxShipLevel,
    weaponsTotal,
    cardsTotal,
    activeTimersCount,
    storedFishTotal,
    updatedAt,
    lastActiveAt,
    chatBan: normalizeChatBan(data.chatBan, nowMs),
  };

  return {
    summary,
    extra: {
      server: String(data.server || "").trim().slice(0, 64),
      pirateClass: String(data.pirateClass || "").trim().slice(0, 64),
      portDestroyed: Boolean(data.portDestroyed),
      blackDeathHits: toSafeNonNegInt(data.blackDeathHits, 0),
      battleGoldEarned: Math.round(battleGoldEarned),
      battleGoldNet: Math.round(battleGoldNet),
      battleWins,
      battleLosses,
      battleReportsCount: battleReports.length,
      attackLogsCount: Array.isArray(data.attackLogs) ? data.attackLogs.length : 0,
      friendsCount: Array.isArray(data.friends) ? data.friends.length : 0,
      discoveredFishCount: Object.values(toSafeRecord(data.discoveredFish)).filter(Boolean).length,
      fishFreshnessFrozen,
      fishFreezeExpiresAt,
      ships,
      crewInventory,
      crewServices,
      activeTimers: timers,
      weapons,
      cards,
    },
  };
}

function comparePlayers(a: AdminPlayerSummary, b: AdminPlayerSummary, sort: AdminPlayerSort): number {
  if (sort === "gold") {
    return b.gold - a.gold || b.gems - a.gems || a.name.localeCompare(b.name, "ar");
  }
  if (sort === "gems") {
    const aTotal = a.gems + a.redGems;
    const bTotal = b.gems + b.redGems;
    return bTotal - aTotal || b.gems - a.gems || b.gold - a.gold;
  }
  if (sort === "profits") {
    return b.totalProfits - a.totalProfits || b.gold - a.gold;
  }
  if (sort === "assets") {
    const aAssets = a.shipsCount + a.weaponsTotal;
    const bAssets = b.shipsCount + b.weaponsTotal;
    return bAssets - aAssets || b.shipsCount - a.shipsCount || b.weaponsTotal - a.weaponsTotal;
  }
  const aMs = Date.parse(a.lastActiveAt || a.updatedAt || "") || 0;
  const bMs = Date.parse(b.lastActiveAt || b.updatedAt || "") || 0;
  return bMs - aMs || b.gold - a.gold;
}

export type AdminPlayerBanFilter = "all" | "banned" | "unbanned";

function normalizeBanFilter(raw: unknown): AdminPlayerBanFilter {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "banned") return "banned";
  if (s === "unbanned" || s === "active") return "unbanned";
  return "all";
}

function sanitizeBanHistory(raw: unknown): ChatBanHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatBanHistoryEntry[] = [];
  for (const item of raw.slice(0, MAX_BAN_HISTORY_ENTRIES)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const action = obj.action === "edit" || obj.action === "unban" ? obj.action : "ban";
    const type =
      obj.type === "1h" || obj.type === "24h" || obj.type === "permanent" ? obj.type : null;
    const atRaw = typeof obj.at === "string" ? obj.at : "";
    const at = Number.isFinite(Date.parse(atRaw)) ? new Date(Date.parse(atRaw)).toISOString() : "";
    if (!at) continue;
    const expRaw = typeof obj.expiresAt === "string" ? obj.expiresAt : "";
    const expiresAt =
      expRaw && Number.isFinite(Date.parse(expRaw)) ? new Date(Date.parse(expRaw)).toISOString() : null;
    out.push({
      action,
      type,
      reason: sanitizeChatBanText(obj.reason, CHAT_BAN_MAX_REASON_LENGTH),
      adminName: sanitizeChatBanText(obj.adminName, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "الإدارة",
      adminIdentity: sanitizeChatBanText(obj.adminIdentity, 120) || "admin",
      at,
      expiresAt,
    });
  }
  return out;
}

export async function searchPlayersForAdmin(
  supabase: SupabaseClient,
  options: { query?: unknown; sort?: unknown; limit?: unknown; banFilter?: unknown }
): Promise<{
  players: AdminPlayerSummary[];
  totalMatched: number;
  bannedTotal: number;
  scannedCount: number;
  sort: AdminPlayerSort;
  truncatedScan: boolean;
}> {
  const query = normalizeSearchQuery(options.query);
  const sort = normalizePlayerSort(options.sort);
  const limit = normalizePlayerLimit(options.limit);
  const banFilter = normalizeBanFilter(options.banFilter);
  const nowMs = Date.now();

  const { data: rows, error } = await supabase
    .from("users")
    .select("id, name, email, avatar, gold, gems, level, tribe_id, last_active_at, updated_at, data")
    .order("updated_at", { ascending: false })
    .limit(MAX_SCAN_ROWS);

  if (error) {
    const err = new Error(`تعذر قراءة قائمة اللاعبين من Supabase (${error.message}).`);
    (err as any).statusCode = 500;
    throw err;
  }

  const rawRows = Array.isArray(rows) ? rows : [];
  const lowerQ = query.toLowerCase();

  // If user searches an exact ID that might be outside the latest MAX_SCAN_ROWS window, fetch it directly
  const seenIds = new Set<string>();
  const combinedRows: Record<string, any>[] = [];
  for (const r of rawRows) {
    const rid = String(r?.id || "");
    if (!rid || seenIds.has(rid)) continue;
    seenIds.add(rid);
    combinedRows.push(r);
  }

  if (query && !seenIds.has(query) && query.length <= 128) {
    const { data: exactRow } = await supabase
      .from("users")
      .select("id, name, email, avatar, gold, gems, level, tribe_id, last_active_at, updated_at, data")
      .eq("id", query)
      .maybeSingle();
    if (exactRow && exactRow.id && !seenIds.has(String(exactRow.id))) {
      combinedRows.unshift(exactRow);
      seenIds.add(String(exactRow.id));
    }
  }

  let bannedTotal = 0;
  const summaries: AdminPlayerSummary[] = [];
  for (const row of combinedRows) {
    const { summary } = computePlayerStats(row, nowMs);
    if (summary.chatBan) bannedTotal += 1;
    if (banFilter === "banned" && !summary.chatBan) continue;
    if (banFilter === "unbanned" && summary.chatBan) continue;
    if (lowerQ) {
      const idMatch = summary.id.toLowerCase().includes(lowerQ);
      const nameMatch = summary.name.toLowerCase().includes(lowerQ);
      const emailMatch = summary.email.toLowerCase().includes(lowerQ);
      if (!idMatch && !nameMatch && !emailMatch) continue;
    }
    summaries.push(summary);
  }

  summaries.sort((a, b) => comparePlayers(a, b, sort));

  return {
    players: summaries.slice(0, limit),
    totalMatched: summaries.length,
    bannedTotal,
    scannedCount: combinedRows.length,
    sort,
    truncatedScan: rawRows.length >= MAX_SCAN_ROWS,
  };
}

export async function getPlayerDetailForAdmin(
  supabase: SupabaseClient,
  rawPlayerId: unknown
): Promise<{ ok: true; player: AdminPlayerDetail } | { ok: false; status: number; error: string }> {
  const playerId = normalizePlayerIdParam(rawPlayerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "معرّف اللاعب غير صالح." };
  }

  const { data: row, error } = await supabase
    .from("users")
    .select("id, name, email, avatar, gold, gems, level, tribe_id, last_active_at, updated_at, data")
    .eq("id", playerId)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      status: 500,
      error: `تعذر جلب بيانات اللاعب من Supabase (${error.message}).`,
    };
  }

  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "لم يتم العثور على لاعب بهذا المعرّف في قاعدة البيانات.",
    };
  }

  const { summary, extra } = computePlayerStats(row, Date.now());

  let transferOrders: ManualTransferOrder[] = [];
  let transferOrdersError: string | null = null;
  try {
    transferOrders = await listTransferOrdersForUser(supabase, playerId);
  } catch (err: any) {
    transferOrdersError = err?.message || "تعذر قراءة سجل طلبات التحويل لهذا اللاعب.";
  }

  const approvedOrders = transferOrders.filter((o) => o.status === "approved");
  const pendingOrders = transferOrders.filter((o) => o.status === "pending");
  const approvedTransfersSar = Number(
    approvedOrders.reduce((sum, o) => sum + toSafeNumber(o.amountSar, 0), 0).toFixed(2)
  );
  const approvedTransfersGems = approvedOrders.reduce(
    (sum, o) => sum + toSafeNonNegInt(o.givesGems, 0),
    0
  );

  return {
    ok: true,
    player: {
      ...summary,
      ...extra,
      transferOrders,
      transferOrdersError,
      approvedTransfersCount: approvedOrders.length,
      approvedTransfersSar,
      approvedTransfersGems,
      pendingTransfersCount: pendingOrders.length,
      chatBanHistory: sanitizeBanHistory(toSafeRecord(row.data).chatBanHistory),
    },
  };
}

const MAX_BAN_HISTORY_ENTRIES = 20;

export async function setPlayerChatBan(
  supabase: SupabaseClient,
  params: {
    playerId: unknown;
    duration: unknown;
    reason: unknown;
    adminName: unknown;
    adminIdentity: string;
  }
): Promise<
  | {
      ok: true;
      playerId: string;
      chatBan: ChatBanState;
      chatBanHistory: ChatBanHistoryEntry[];
      action: "ban" | "edit";
    }
  | { ok: false; status: number; error: string }
> {
  const playerId = normalizePlayerIdParam(params.playerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "معرّف اللاعب غير صالح." };
  }

  if (!isValidChatBanDuration(params.duration)) {
    return {
      ok: false,
      status: 400,
      error: "مدة الحظر غير صالحة. الخيارات المتاحة: ساعة واحدة أو 24 ساعة أو دائم.",
    };
  }

  const reason = sanitizeChatBanText(params.reason, CHAT_BAN_MAX_REASON_LENGTH);
  if (reason.length < 2) {
    return { ok: false, status: 400, error: "يرجى كتابة سبب واضح للحظر (حرفين على الأقل)." };
  }

  const fallbackAdminName =
    sanitizeChatBanText(params.adminIdentity, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "الإدارة";
  const adminName =
    sanitizeChatBanText(params.adminName, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || fallbackAdminName;
  const safeIdentity =
    sanitizeChatBanText(params.adminIdentity, 120) || "admin";

  const { data: row, error: readErr } = await supabase
    .from("users")
    .select("id, data")
    .eq("id", playerId)
    .maybeSingle();

  if (readErr) {
    return {
      ok: false,
      status: 500,
      error: `تعذر قراءة حساب اللاعب من Supabase (${readErr.message}).`,
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "لم يتم العثور على لاعب بهذا المعرّف في قاعدة البيانات.",
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const existingData = row.data && typeof row.data === "object" ? { ...row.data } : {};
  const previousActiveBan = normalizeChatBan(existingData.chatBan, nowMs);
  const action: "ban" | "edit" = previousActiveBan ? "edit" : "ban";
  const expiresAt = computeChatBanExpiryIso(params.duration, nowMs);

  const nextBan: ChatBanState = {
    active: true,
    type: params.duration,
    reason,
    bannedBy: adminName,
    bannedAt: previousActiveBan ? previousActiveBan.bannedAt : nowIso,
    expiresAt,
    updatedAt: nowIso,
    updatedBy: adminName,
  };

  const prevHistory = Array.isArray(existingData.chatBanHistory)
    ? (existingData.chatBanHistory as ChatBanHistoryEntry[])
    : [];
  const nextHistory: ChatBanHistoryEntry[] = [
    {
      action,
      type: params.duration,
      reason,
      adminName,
      adminIdentity: safeIdentity,
      at: nowIso,
      expiresAt,
    },
    ...prevHistory,
  ].slice(0, MAX_BAN_HISTORY_ENTRIES);

  const updatedData = {
    ...existingData,
    chatBan: nextBan,
    chatBanHistory: nextHistory,
    updatedAt: nowIso,
  };

  const { error: writeErr } = await supabase
    .from("users")
    .update({ data: updatedData, updated_at: nowIso })
    .eq("id", playerId);

  if (writeErr) {
    return {
      ok: false,
      status: 500,
      error: `تعذر حفظ قرار الحظر في قاعدة البيانات (${writeErr.message}).`,
    };
  }

  return {
    ok: true,
    playerId,
    chatBan: nextBan,
    chatBanHistory: nextHistory,
    action,
  };
}

export async function liftPlayerChatBan(
  supabase: SupabaseClient,
  params: {
    playerId: unknown;
    adminName?: unknown;
    adminIdentity: string;
  }
): Promise<
  | {
      ok: true;
      playerId: string;
      previousBan: ChatBanState | null;
      chatBanHistory: ChatBanHistoryEntry[];
    }
  | { ok: false; status: number; error: string }
> {
  const playerId = normalizePlayerIdParam(params.playerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "معرّف اللاعب غير صالح." };
  }

  const fallbackAdminName =
    sanitizeChatBanText(params.adminIdentity, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "الإدارة";
  const adminName =
    sanitizeChatBanText(params.adminName, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || fallbackAdminName;
  const safeIdentity =
    sanitizeChatBanText(params.adminIdentity, 120) || "admin";

  const { data: row, error: readErr } = await supabase
    .from("users")
    .select("id, data")
    .eq("id", playerId)
    .maybeSingle();

  if (readErr) {
    return {
      ok: false,
      status: 500,
      error: `تعذر قراءة حساب اللاعب من Supabase (${readErr.message}).`,
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "لم يتم العثور على لاعب بهذا المعرّف في قاعدة البيانات.",
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const existingData = row.data && typeof row.data === "object" ? { ...row.data } : {};
  const previousBan = normalizeChatBan(existingData.chatBan, nowMs);

  const prevHistory = Array.isArray(existingData.chatBanHistory)
    ? (existingData.chatBanHistory as ChatBanHistoryEntry[])
    : [];
  const unbanEntry: ChatBanHistoryEntry = {
    action: "unban",
    type: null,
    reason: previousBan ? `رفع الحظر السابق (${previousBan.reason})` : "رفع الحظر من الإدارة",
    adminName,
    adminIdentity: safeIdentity,
    at: nowIso,
    expiresAt: null,
  };
  const nextHistory: ChatBanHistoryEntry[] = [unbanEntry, ...prevHistory].slice(
    0,
    MAX_BAN_HISTORY_ENTRIES
  );

  const updatedData = {
    ...existingData,
    chatBan: null,
    chatBanHistory: nextHistory,
    updatedAt: nowIso,
  };

  const { error: writeErr } = await supabase
    .from("users")
    .update({ data: updatedData, updated_at: nowIso })
    .eq("id", playerId);

  if (writeErr) {
    return {
      ok: false,
      status: 500,
      error: `تعذر رفع الحظر في قاعدة البيانات (${writeErr.message}).`,
    };
  }

  return {
    ok: true,
    playerId,
    previousBan,
    chatBanHistory: nextHistory,
  };
}

export type AdminResetMode = "full" | "keep_weapons_crew";

export interface AdminResetHistoryEntry {
  mode: AdminResetMode;
  reason: string;
  adminIdentity: string;
  at: string;
}

const MAX_RESET_HISTORY_ENTRIES = 10;

function normalizeResetMode(raw: unknown): AdminResetMode {
  return String(raw || "").trim().toLowerCase() === "keep_weapons_crew"
    ? "keep_weapons_crew"
    : "full";
}

function sanitizeResetReason(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 240);
}

function buildStarterShips() {
  return [
    {
      id: "s1",
      name: "قارب",
      status: "docked",
      left: "26%",
      top: "32%",
      scaleX: 1,
      moving: false,
      exists: true,
      crewPower: 0,
      hasNetUpgrade: false,
      hasEngineUpgrade: false,
      level: 1,
      hook: 50,
      cargo: 500,
      heart: 500,
      maxHeart: 500,
      energySyncedToCargo: true,
      durationStr: "4د",
      power: 10,
      armor: 10,
      fishTypes: ["هامور"],
      imgEmoji: "🛶",
    },
    {
      id: "s2",
      name: "قارب",
      status: "docked",
      left: "24%",
      top: "47%",
      scaleX: 1,
      moving: false,
      exists: false,
      crewPower: 0,
      hasNetUpgrade: false,
      hasEngineUpgrade: false,
      level: 1,
      hook: 50,
      cargo: 500,
      heart: 500,
      maxHeart: 500,
      energySyncedToCargo: true,
      durationStr: "4د",
      power: 10,
      armor: 10,
      fishTypes: ["هامور"],
      imgEmoji: "🛶",
    },
    {
      id: "s3",
      name: "قارب",
      status: "docked",
      left: "23%",
      top: "62%",
      scaleX: 1,
      moving: false,
      exists: false,
      crewPower: 0,
      hasNetUpgrade: false,
      hasEngineUpgrade: false,
      level: 1,
      hook: 50,
      cargo: 500,
      heart: 500,
      maxHeart: 500,
      energySyncedToCargo: true,
      durationStr: "4د",
      power: 10,
      armor: 10,
      fishTypes: ["هامور"],
      imgEmoji: "🛶",
    },
  ];
}

function buildStarterQuests() {
  return [
    { id: "q1", title: "صياد الأنشوجة النشيط", target: "أرسل السفن للصيد 3 مرات", progress: 0, max: 3, rewardGold: 100, rewardGems: 2, completed: false, claimed: false },
    { id: "q2", title: "توسيع طاقم القيادة", target: "قم بتعيين بحار واحد على الأقل", progress: 0, max: 1, rewardGold: 150, rewardGems: 5, completed: false, claimed: false },
    { id: "q3", title: "دعم التحالف الحليف", target: "تبرع للتحالف بـ 50 ذهب", progress: 0, max: 50, rewardGold: 80, rewardGems: 1, completed: false, claimed: false },
  ];
}

export async function resetPlayerAccountForAdmin(
  supabase: SupabaseClient,
  params: {
    playerId: unknown;
    mode?: unknown;
    reason?: unknown;
    adminIdentity: string;
  }
): Promise<
  | {
      ok: true;
      playerId: string;
      mode: AdminResetMode;
      resetAt: string;
      playerName: string;
    }
  | { ok: false; status: number; error: string }
> {
  const playerId = normalizePlayerIdParam(params.playerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "معرّف اللاعب غير صالح." };
  }

  const mode = normalizeResetMode(params.mode);
  const reason = sanitizeResetReason(params.reason);
  const safeAdmin = sanitizeResetReason(params.adminIdentity).slice(0, 120) || "admin";

  const { data: row, error: readErr } = await supabase
    .from("users")
    .select("id, name, email, avatar, tribe_id, data")
    .eq("id", playerId)
    .maybeSingle();

  if (readErr) {
    return {
      ok: false,
      status: 500,
      error: `تعذر قراءة حساب اللاعب من Supabase (${readErr.message}).`,
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "لم يتم العثور على لاعب بهذا المعرّف في قاعدة البيانات.",
    };
  }

  const existingData = toSafeRecord(row.data);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const preservedWeapons =
    mode === "keep_weapons_crew" ? toSafeRecord(existingData.weapons) : {
      smallRocket: 0,
      mediumRocket: 0,
      largeRocket: 0,
      adBomb: 0,
      atomicBomb: 0,
    };
  const preservedCrewInventory =
    mode === "keep_weapons_crew" ? toSafeRecord(existingData.crewInventory) : {};
  const preservedCrewServices =
    mode === "keep_weapons_crew" ? toSafeRecord(existingData.crewServices) : {};

  const prevResetHistory = Array.isArray(existingData.adminResetHistory)
    ? (existingData.adminResetHistory as AdminResetHistoryEntry[])
    : [];
  const nextResetHistory: AdminResetHistoryEntry[] = [
    {
      mode,
      reason: reason || (mode === "keep_weapons_crew" ? "تصفير مع الاحتفاظ بالأسلحة والطواقم" : "تصفير كامل للحساب"),
      adminIdentity: safeAdmin,
      at: nowIso,
    },
    ...prevResetHistory,
  ].slice(0, MAX_RESET_HISTORY_ENTRIES);

  const playerName = String(existingData.username || row.name || "قبطان بدون اسم").trim();

  const nextData: Record<string, any> = {
    // Identity & auth fields preserved so the player can keep logging in cleanly
    userId: playerId,
    ...(existingData.googleUid !== undefined ? { googleUid: existingData.googleUid } : {}),
    ...(existingData.authProvider !== undefined ? { authProvider: existingData.authProvider } : {}),
    ...(existingData.migratedFromUid !== undefined ? { migratedFromUid: existingData.migratedFromUid } : {}),
    ...(existingData.email || row.email ? { email: existingData.email || row.email } : {}),
    ...(existingData.username ? { username: existingData.username } : {}),
    ...(row.name ? { name: row.name } : {}),
    avatar: existingData.avatar || row.avatar || "⚓",
    ...(existingData.photoURL !== undefined ? { photoURL: existingData.photoURL } : {}),
    ...(existingData.server !== undefined ? { server: existingData.server } : {}),
    ...(existingData.country !== undefined ? { country: existingData.country } : {}),
    ...(existingData.countryFlag !== undefined ? { countryFlag: existingData.countryFlag } : {}),
    ...(existingData.countryName !== undefined ? { countryName: existingData.countryName } : {}),
    ...(existingData.role !== undefined ? { role: existingData.role } : {}),
    ...(existingData.isAdmin !== undefined ? { isAdmin: existingData.isAdmin } : {}),
    ...(existingData.currentSessionId !== undefined ? { currentSessionId: existingData.currentSessionId } : {}),
    ...(existingData.currentDeviceId !== undefined ? { currentDeviceId: existingData.currentDeviceId } : {}),
    ...(existingData.sessionStatus !== undefined ? { sessionStatus: existingData.sessionStatus } : {}),
    ...(existingData.lastLoginAt !== undefined ? { lastLoginAt: existingData.lastLoginAt } : {}),
    ...(existingData.lastLoginDevice !== undefined ? { lastLoginDevice: existingData.lastLoginDevice } : {}),
    ...(existingData.push_subscription !== undefined ? { push_subscription: existingData.push_subscription } : {}),
    // Keep payment dedup list and moderation history intact
    ...(Array.isArray(existingData.fulfilledPaymentIds)
      ? { fulfilledPaymentIds: existingData.fulfilledPaymentIds }
      : {}),
    ...(existingData.chatBan !== undefined ? { chatBan: existingData.chatBan } : {}),
    ...(Array.isArray(existingData.chatBanHistory) ? { chatBanHistory: existingData.chatBanHistory } : {}),

    // Reset progression, currencies, buildings, ships, fish, cards, tribe & logs
    gold: 0,
    gems: 0,
    redGems: 0,
    exp: 0,
    level: 1,
    totalProfits: 0,
    totalEarnings: 0,
    totalGoldEarned: 0,
    lifetimeEarnings: 0,
    fishStorageLevel: 1,
    fishMarketLevel: 1,
    marketLevel: 1,
    shipTowerLevel: 1,
    shipTowerUpgrade: null,
    fishStorageUpgrade: null,
    ships: buildStarterShips(),
    reservedShips: [],
    fishInventory: {},
    discoveredFish: {},
    fishFreshnessState: null,
    shieldInventory: {},
    activeAd: null,
    quests: buildStarterQuests(),
    weapons: preservedWeapons,
    crewInventory: preservedCrewInventory,
    crewServices: preservedCrewServices,
    crewExpirations: {},
    tribeId: null,
    tribeName: "",
    tribeDonations: 0,
    donations: 0,
    allianceShipStones: {},
    lastTribeMonsterByTribe: {},
    lastGoldDonateByTribe: {},
    stealCooldowns: {},
    battleReports: [],
    attackLogs: [],
    friends: [],
    portDestroyed: false,
    blackDeathHits: 0,

    // Force connected clients to immediately accept the server reset without auto-saving stale state
    lastActiveTime: nowMs,
    lastServerGrantAt: nowIso,
    lastAdminResetAt: nowIso,
    adminResetHistory: nextResetHistory,
    updatedAt: nowIso,
  };

  const { error: writeErr } = await supabase
    .from("users")
    .update({
      gold: 0,
      gems: 0,
      level: 1,
      tribe_id: null,
      data: nextData,
      updated_at: nowIso,
    })
    .eq("id", playerId);

  if (writeErr) {
    return {
      ok: false,
      status: 500,
      error: `تعذر تصفير الحساب في قاعدة البيانات (${writeErr.message}).`,
    };
  }

  // Clean up tribe membership row if table exists
  try {
    await supabase.from("tribe_members").delete().eq("user_id", playerId);
  } catch {
    // ignore missing table or cleanup warnings
  }

  return {
    ok: true,
    playerId,
    mode,
    resetAt: nowIso,
    playerName,
  };
}
