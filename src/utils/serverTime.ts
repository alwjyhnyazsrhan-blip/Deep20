/**
 * Monotonic server-synchronized clock utility.
 *
 * Uses `performance.now()` anchored to a verified server timestamp (`GET /api/time`,
 * with fallback to HTTP `Date` response header from Supabase REST or same-origin HEAD).
 * Changing the device's system date/time forward or backward has NO effect on elapsed
 * timers or cooldowns once synchronized.
 */

import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../supabase';

const STORAGE_FLOOR_KEY = 'kotd_last_verified_server_ms';
const RESYNC_INTERVAL_MS = 3 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 4500;

interface ServerTimeAnchor {
  serverNowMs: number;
  perfNowMs: number;
  syncedAtPerfMs: number;
}

let anchor: ServerTimeAnchor | null = null;
let lastVerifiedServerMs = 0;
let inFlightSync: Promise<boolean> | null = null;
let initialized = false;
let resyncTimer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<(serverNowMs: number) => void>();

function readStoredFloor(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_FLOOR_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 1_700_000_000_000 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredFloor(ms: number): void {
  if (typeof window === 'undefined') return;
  if (!Number.isFinite(ms) || ms <= 1_700_000_000_000) return;
  try {
    const prev = readStoredFloor();
    if (ms > prev) {
      window.localStorage.setItem(STORAGE_FLOOR_KEY, String(Math.round(ms)));
    }
  } catch {
    // ignore storage errors
  }
}

lastVerifiedServerMs = readStoredFloor();

function getPerfNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function commitAnchor(serverMs: number, rttMs: number): boolean {
  if (!Number.isFinite(serverMs) || serverMs < 1_700_000_000_000) return false;
  const nowPerf = getPerfNow();
  const adjustedServerMs = Math.round(serverMs + Math.max(0, Math.min(rttMs, 10_000)) / 2);

  // Never jump backward behind an already-committed higher server timestamp
  // (protects against stale proxy caches returning older timestamps).
  const currentMonotonic = anchor
    ? Math.round(anchor.serverNowMs + Math.max(0, nowPerf - anchor.perfNowMs))
    : lastVerifiedServerMs;
  const finalServerMs =
    currentMonotonic > 0 && adjustedServerMs < currentMonotonic - 2500
      ? currentMonotonic
      : adjustedServerMs;

  anchor = {
    serverNowMs: finalServerMs,
    perfNowMs: nowPerf,
    syncedAtPerfMs: nowPerf,
  };
  if (finalServerMs > lastVerifiedServerMs) {
    lastVerifiedServerMs = finalServerMs;
    writeStoredFloor(finalServerMs);
  }

  listeners.forEach((cb) => {
    try {
      cb(finalServerMs);
    } catch {
      // ignore subscriber errors
    }
  });
  return true;
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

async function trySyncFromApiTime(): Promise<boolean> {
  try {
    const t0 = getPerfNow();
    const resp = await fetchWithTimeout(`/api/time?_=${encodeURIComponent(String(Math.round(t0)))}`, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache, no-store',
        Pragma: 'no-cache',
      },
    });
    const t1 = getPerfNow();
    if (!resp.ok) return false;
    const contentType = String(resp.headers.get('content-type') || '');
    if (contentType.includes('application/json')) {
      const data = await resp.json().catch(() => null);
      const serverMs = Number(data?.nowMs);
      if (Number.isFinite(serverMs) && serverMs > 1_700_000_000_000) {
        return commitAnchor(serverMs, t1 - t0);
      }
    }
    const dateHeader = resp.headers.get('date');
    if (dateHeader) {
      const parsed = Date.parse(dateHeader);
      if (Number.isFinite(parsed) && parsed > 1_700_000_000_000) {
        return commitAnchor(parsed, t1 - t0);
      }
    }
    return false;
  } catch {
    return false;
  }
}

async function trySyncFromSupabaseDateHeader(): Promise<boolean> {
  if (!SUPABASE_URL) return false;
  try {
    const t0 = getPerfNow();
    const resp = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/`, {
      method: 'HEAD',
      headers: SUPABASE_ANON_KEY ? { apikey: SUPABASE_ANON_KEY } : undefined,
    });
    const t1 = getPerfNow();
    const dateHeader = resp.headers.get('date');
    if (!dateHeader) return false;
    const parsed = Date.parse(dateHeader);
    if (Number.isFinite(parsed) && parsed > 1_700_000_000_000) {
      return commitAnchor(parsed, t1 - t0);
    }
    return false;
  } catch {
    return false;
  }
}

async function trySyncFromOriginDateHeader(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const t0 = getPerfNow();
    const resp = await fetchWithTimeout(`${window.location.origin}/?_t=${encodeURIComponent(String(Math.round(t0)))}`, {
      method: 'HEAD',
      headers: {
        'Cache-Control': 'no-cache, no-store',
        Pragma: 'no-cache',
      },
    });
    const t1 = getPerfNow();
    const dateHeader = resp.headers.get('date');
    if (!dateHeader) return false;
    const parsed = Date.parse(dateHeader);
    if (Number.isFinite(parsed) && parsed > 1_700_000_000_000) {
      return commitAnchor(parsed, t1 - t0);
    }
    return false;
  } catch {
    return false;
  }
}

export function isServerTimeSynced(): boolean {
  return anchor !== null;
}

export function getServerTimeAnchorAgeMs(): number {
  if (!anchor) return Number.POSITIVE_INFINITY;
  return Math.max(0, getPerfNow() - anchor.syncedAtPerfMs);
}

/**
 * Returns the best known real UTC timestamp in milliseconds using monotonic elapsed time.
 * Once synced with the server, device clock changes do NOT affect this return value.
 */
export function getServerNowMs(): number {
  if (anchor) {
    return Math.round(anchor.serverNowMs + Math.max(0, getPerfNow() - anchor.perfNowMs));
  }
  if (lastVerifiedServerMs > 0) {
    return lastVerifiedServerMs;
  }
  return Date.now();
}

/**
 * Updates the monotonic clock anchor from a trusted server timestamp returned inside
 * an API response (e.g. `serverNowMs` from `/api/tribe-monster/check-raid`).
 */
export function applyServerTimestampSample(serverNowMs: number): void {
  if (Number.isFinite(serverNowMs) && serverNowMs > 1_700_000_000_000) {
    commitAnchor(serverNowMs, 0);
  }
}

export function syncServerTime(force = false): Promise<boolean> {
  if (!force && anchor && getServerTimeAnchorAgeMs() < 15_000) {
    return Promise.resolve(true);
  }
  if (inFlightSync) {
    return inFlightSync;
  }
  inFlightSync = (async () => {
    const okApi = await trySyncFromApiTime();
    if (okApi) return true;
    const okSb = await trySyncFromSupabaseDateHeader();
    if (okSb) return true;
    return trySyncFromOriginDateHeader();
  })().finally(() => {
    inFlightSync = null;
  });
  return inFlightSync;
}

export async function ensureServerTimeSynced(maxAgeMs = 120_000): Promise<boolean> {
  if (anchor && getServerTimeAnchorAgeMs() <= maxAgeMs) {
    return true;
  }
  const ok = await syncServerTime(true);
  return ok || anchor !== null;
}

export function subscribeServerTimeSync(cb: (serverNowMs: number) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function initServerTimeSync(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (!initialized) {
    initialized = true;
    void syncServerTime(true);

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncServerTime(true);
      }
    };
    const handleFocus = () => {
      void syncServerTime(false);
    };
    const handleOnline = () => {
      void syncServerTime(true);
    };

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    resyncTimer = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void syncServerTime(true);
      }
    }, RESYNC_INTERVAL_MS);
  }

  return () => {
    // Keep singleton sync alive across component re-renders
  };
}
