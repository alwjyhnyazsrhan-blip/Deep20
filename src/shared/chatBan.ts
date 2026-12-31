export type ChatBanDuration = "1h" | "24h" | "permanent";

export interface ChatBanState {
  active: boolean;
  type: ChatBanDuration;
  reason: string;
  bannedBy: string;
  bannedAt: string;
  expiresAt: string | null;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ChatBanHistoryEntry {
  action: "ban" | "edit" | "unban";
  type: ChatBanDuration | null;
  reason: string;
  adminName: string;
  adminIdentity: string;
  at: string;
  expiresAt: string | null;
}

export const CHAT_BAN_DURATION_MS: Record<Exclude<ChatBanDuration, "permanent">, number> = {
  "1h": 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
};

export const CHAT_BAN_DURATION_LABELS: Record<ChatBanDuration, string> = {
  "1h": "حظر ساعة واحدة",
  "24h": "حظر 24 ساعة",
  permanent: "حظر دائم",
};

export const CHAT_BAN_SHORT_LABELS: Record<ChatBanDuration, string> = {
  "1h": "محظور (ساعة)",
  "24h": "محظور (24 س)",
  permanent: "محظور دائم",
};

export const CHAT_BAN_MAX_REASON_LENGTH = 300;
export const CHAT_BAN_MAX_ADMIN_NAME_LENGTH = 80;

export function isValidChatBanDuration(value: unknown): value is ChatBanDuration {
  return value === "1h" || value === "24h" || value === "permanent";
}

export function sanitizeChatBanText(value: unknown, maxLength: number): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function computeChatBanExpiryIso(
  duration: ChatBanDuration,
  nowMs: number = Date.now()
): string | null {
  if (duration === "permanent") return null;
  return new Date(nowMs + CHAT_BAN_DURATION_MS[duration]).toISOString();
}

export function normalizeChatBan(
  raw: unknown,
  nowMs: number = Date.now()
): ChatBanState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.active !== true) return null;

  const type = obj.type;
  if (!isValidChatBanDuration(type)) return null;

  const bannedAtRaw = typeof obj.bannedAt === "string" ? obj.bannedAt.trim() : "";
  const bannedAtMs = bannedAtRaw ? Date.parse(bannedAtRaw) : NaN;
  const bannedAt = Number.isFinite(bannedAtMs)
    ? new Date(bannedAtMs).toISOString()
    : new Date(nowMs).toISOString();

  let expiresAt: string | null = null;
  if (type !== "permanent") {
    const expRaw = typeof obj.expiresAt === "string" ? obj.expiresAt.trim() : "";
    const expMs = expRaw ? Date.parse(expRaw) : NaN;
    if (!Number.isFinite(expMs)) return null;
    if (nowMs >= expMs) return null;
    expiresAt = new Date(expMs).toISOString();
  }

  const reason =
    sanitizeChatBanText(obj.reason, CHAT_BAN_MAX_REASON_LENGTH) || "مخالفة قواعد الشات العام";
  const bannedBy =
    sanitizeChatBanText(obj.bannedBy, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "الإدارة";

  const normalized: ChatBanState = {
    active: true,
    type,
    reason,
    bannedBy,
    bannedAt,
    expiresAt,
  };

  if (typeof obj.updatedAt === "string" && Number.isFinite(Date.parse(obj.updatedAt))) {
    normalized.updatedAt = new Date(Date.parse(obj.updatedAt)).toISOString();
  }
  const updatedBy = sanitizeChatBanText(obj.updatedBy, CHAT_BAN_MAX_ADMIN_NAME_LENGTH);
  if (updatedBy) {
    normalized.updatedBy = updatedBy;
  }

  return normalized;
}

export function isChatBanActive(
  ban: ChatBanState | null | undefined,
  nowMs: number = Date.now()
): boolean {
  return normalizeChatBan(ban, nowMs) !== null;
}

export function formatChatBanRemainingAr(
  expiresAtIso: string | null,
  nowMs: number = Date.now()
): string {
  if (!expiresAtIso) return "دائم حتى ترفع الإدارة الحظر";
  const expMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(expMs)) return "—";
  const diffMs = Math.max(0, expMs - nowMs);
  if (diffMs <= 0) return "منتهي";

  const totalSeconds = Math.ceil(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  return `${hh}:${mm}:${ss}`;
}

export function formatChatBanExpiryAr(expiresAtIso: string | null): string {
  if (!expiresAtIso) return "دائم (حتى ترفع الإدارة الحظر)";
  const expMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(expMs)) return "—";
  try {
    return new Intl.DateTimeFormat("ar-SA", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(expMs));
  } catch {
    return new Date(expMs).toISOString();
  }
}

export function buildChatBanBlockedMessageAr(
  ban: ChatBanState,
  nowMs: number = Date.now()
): string {
  const durationLabel = CHAT_BAN_DURATION_LABELS[ban.type];
  const expiryPart =
    ban.type === "permanent" || !ban.expiresAt
      ? "حظر دائم حتى تقوم الإدارة برفعه."
      : `ينتهي بعد ${formatChatBanRemainingAr(ban.expiresAt, nowMs)} (${formatChatBanExpiryAr(ban.expiresAt)}).`;
  return `تم منعك من الكتابة في الشات العام (${durationLabel}). السبب: ${ban.reason} | الإداري: ${ban.bannedBy} | ${expiryPart}`;
}
