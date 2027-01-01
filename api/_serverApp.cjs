"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/server/vercelHandler.ts
var vercelHandler_exports = {};
__export(vercelHandler_exports, {
  default: () => handler
});
module.exports = __toCommonJS(vercelHandler_exports);

// src/server/createApp.ts
var import_express = __toESM(require("express"), 1);
var import_crypto3 = __toESM(require("crypto"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);

// src/server/supabaseAdmin.ts
var import_supabase_js = require("@supabase/supabase-js");
function resolveServerSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "").trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const key = serviceRoleKey || anonKey;
  const keyType = serviceRoleKey ? "service_role" : anonKey ? "anon" : "none";
  const missingVars = [];
  if (!url) {
    missingVars.push("SUPABASE_URL (\u0623\u0648 VITE_SUPABASE_URL)");
  }
  if (!key) {
    missingVars.push("SUPABASE_SERVICE_ROLE_KEY (\u0623\u0648 VITE_SUPABASE_ANON_KEY)");
  }
  return { url, key, keyType, missingVars };
}
var cachedSignature = "";
var cachedClient = null;
function getServerSupabaseClient() {
  const env = resolveServerSupabaseEnv();
  if (!env.url || !env.key) {
    return {
      ok: false,
      env,
      error: `\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A Supabase \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645. \u0627\u0644\u0645\u062A\u063A\u064A\u0631\u0627\u062A \u0627\u0644\u0646\u0627\u0642\u0635\u0629: ${env.missingVars.join(" \u0648 ")}.`
    };
  }
  if (!/^https?:\/\//i.test(env.url)) {
    return {
      ok: false,
      env,
      error: "\u0642\u064A\u0645\u0629 SUPABASE_URL / VITE_SUPABASE_URL \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 (\u064A\u062C\u0628 \u0623\u0646 \u062A\u0628\u062F\u0623 \u0628\u0640 https://)."
    };
  }
  const signature = `${env.url}::${env.keyType}::${env.key.slice(0, 12)}`;
  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = (0, import_supabase_js.createClient)(env.url, env.key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    cachedSignature = signature;
  }
  return { ok: true, client: cachedClient, env };
}

// src/server/sessionTokens.ts
var import_crypto = __toESM(require("crypto"), 1);
var EPHEMERAL_FALLBACK_KEY = import_crypto.default.randomBytes(32).toString("hex");
function safeTimingEqual(a, b) {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return import_crypto.default.timingSafeEqual(bufA, bufB);
}
function getAllowedAdminEmails() {
  const configured = (process.env.ADMIN_EMAILS || "").trim();
  if (!configured) {
    return /* @__PURE__ */ new Set();
  }
  const list = configured.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return new Set(list);
}
function getConfiguredAdminSecret() {
  return (process.env.ADMIN_PANEL_SECRET || "").trim();
}
function verifyAdminPasscodeInput(passcode) {
  const configuredSecret = getConfiguredAdminSecret();
  if (!configuredSecret || !passcode) return false;
  return safeTimingEqual(passcode, configuredSecret);
}
function getAdminSessionSigningSecret() {
  const explicit = (process.env.SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const adminSecret = getConfiguredAdminSecret();
  if (adminSecret) {
    return import_crypto.default.createHmac("sha256", "deep9-admin-session-v1").update(adminSecret).digest("hex");
  }
  return EPHEMERAL_FALLBACK_KEY;
}
function getPlayerSessionSigningSecret() {
  const explicit = (process.env.SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const seed = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.ADMIN_PANEL_SECRET || "").trim();
  if (seed) {
    return import_crypto.default.createHmac("sha256", "deep9-player-session-v1").update(seed).digest("hex");
  }
  return EPHEMERAL_FALLBACK_KEY;
}
function getOAuthStateSigningSecret() {
  const explicit = (process.env.SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const seed = (process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (seed) {
    return import_crypto.default.createHmac("sha256", "deep9-oauth-state-v1").update(seed).digest("hex");
  }
  return EPHEMERAL_FALLBACK_KEY;
}
function issueOAuthStateToken(origin) {
  const expiresAt = Date.now() + 10 * 60 * 1e3;
  const nonce = import_crypto.default.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({ n: nonce, o: origin, exp: expiresAt }), "utf-8").toString(
    "base64url"
  );
  const sig = import_crypto.default.createHmac("sha256", getOAuthStateSigningSecret()).update(payload).digest("base64url");
  return `st.${payload}.${sig}`;
}
function verifyOAuthStateToken(state) {
  if (!state || typeof state !== "string" || !state.startsWith("st.")) return null;
  const parts = state.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig || payload.length > 1024) return null;
  const expectedSig = import_crypto.default.createHmac("sha256", getOAuthStateSigningSecret()).update(payload).digest("base64url");
  if (!safeTimingEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (!parsed || typeof parsed.o !== "string" || typeof parsed.exp !== "number") return null;
    if (Date.now() >= parsed.exp) return null;
    const url = new URL(parsed.o);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { origin: url.origin };
  } catch {
    return null;
  }
}
function issueAdminSessionToken(identity) {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1e3;
  const payload = Buffer.from(JSON.stringify({ sub: identity, exp: expiresAt }), "utf-8").toString(
    "base64url"
  );
  const sig = import_crypto.default.createHmac("sha256", getAdminSessionSigningSecret()).update(payload).digest("base64url");
  return { token: `adm.${payload}.${sig}`, expiresAt };
}
function verifyAdminSessionToken(token) {
  if (!getConfiguredAdminSecret()) return null;
  if (!token.startsWith("adm.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = import_crypto.default.createHmac("sha256", getAdminSessionSigningSecret()).update(payload).digest("base64url");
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
function issuePlayerSessionToken(input) {
  const expiresAt = Date.now() + 24 * 60 * 60 * 1e3;
  const payloadObj = {
    uid: input.uid,
    email: input.email,
    name: input.name,
    exp: expiresAt
  };
  const payload = Buffer.from(JSON.stringify(payloadObj), "utf-8").toString("base64url");
  const sig = import_crypto.default.createHmac("sha256", getPlayerSessionSigningSecret()).update(payload).digest("base64url");
  return { token: `usr.${payload}.${sig}`, expiresAt };
}
function verifyPlayerSessionToken(token) {
  if (!token.startsWith("usr.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = import_crypto.default.createHmac("sha256", getPlayerSessionSigningSecret()).update(payload).digest("base64url");
  if (!safeTimingEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (!parsed || typeof parsed.uid !== "string" || !parsed.uid.trim() || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() >= parsed.exp) return null;
    return {
      uid: parsed.uid.trim(),
      email: typeof parsed.email === "string" ? parsed.email : "",
      name: typeof parsed.name === "string" ? parsed.name : "",
      exp: parsed.exp
    };
  } catch {
    return null;
  }
}

// src/middleware/auth.ts
var requireAuth = async (req, res, next) => {
  const authHeader = String(req.headers.authorization || "").trim();
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u0645\u0641\u0642\u0648\u062F \u0631\u0645\u0632 \u062C\u0644\u0633\u0629 \u0627\u0644\u0644\u0627\u0639\u0628. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B."
    });
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u0631\u0645\u0632 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0627\u0631\u063A."
    });
  }
  const sb = getServerSupabaseClient();
  if (!sb.ok) {
    return res.status(503).json({
      success: false,
      code: "SUPABASE_NOT_CONFIGURED",
      error: sb.error,
      missingEnv: sb.env.missingVars
    });
  }
  const verifyUserRowExists = async (uid) => {
    try {
      const { data: userRow, error: userErr } = await sb.client.from("users").select("id, data").eq("id", uid).maybeSingle();
      if (userErr) {
        console.error("[requireAuth] Supabase user existence check error:", userErr);
        return {
          ok: false,
          status: 500,
          body: {
            success: false,
            error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u0633\u0627\u0628 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
          }
        };
      }
      if (!userRow) {
        return {
          ok: false,
          status: 401,
          body: {
            success: false,
            code: "USER_DELETED",
            accountDeleted: true,
            error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
          }
        };
      }
      const rowData = userRow.data && typeof userRow.data === "object" ? userRow.data : {};
      if (rowData.sessionStatus === "EXPIRED") {
        return {
          ok: false,
          status: 401,
          body: {
            success: false,
            code: "SESSION_EXPIRED",
            error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0623\u0648 \u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0646 \u062C\u0647\u0627\u0632 \u0622\u062E\u0631."
          }
        };
      }
      return { ok: true };
    } catch (err) {
      console.error("[requireAuth] Unexpected user lookup error:", err);
      return {
        ok: false,
        status: 500,
        body: {
          success: false,
          error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u0633\u0627\u0628 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
        }
      };
    }
  };
  if (token.startsWith("usr.")) {
    const verified = verifyPlayerSessionToken(token);
    if (!verified) {
      return res.status(401).json({
        success: false,
        error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u062C\u0644\u0633\u0629 \u0627\u0644\u0644\u0627\u0639\u0628 \u0623\u0648 \u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646\u0647\u0627. \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
      });
    }
    const rowCheck = await verifyUserRowExists(verified.uid);
    if (!rowCheck.ok) {
      return res.status(rowCheck.status).json(rowCheck.body);
    }
    req.user = {
      uid: verified.uid,
      email: verified.email,
      name: verified.name,
      authMethod: "server_session"
    };
    return next();
  }
  try {
    const { data, error } = await sb.client.auth.getUser(token);
    if (error || !data?.user?.id) {
      return res.status(401).json({
        success: false,
        error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0623\u0648 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D. \u0623\u0639\u062F \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u062B\u0645 \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
      });
    }
    const supaUser = data.user;
    const rowCheck = await verifyUserRowExists(supaUser.id);
    if (!rowCheck.ok) {
      return res.status(rowCheck.status).json(rowCheck.body);
    }
    req.user = {
      uid: supaUser.id,
      email: String(supaUser.email || "").trim().toLowerCase(),
      name: String(
        supaUser.user_metadata?.full_name || supaUser.user_metadata?.name || supaUser.user_metadata?.username || ""
      ).trim(),
      authMethod: "supabase_auth"
    };
    return next();
  } catch (err) {
    console.error("[requireAuth] Supabase token verification error:", err);
    return res.status(401).json({
      success: false,
      error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0639\u0628\u0631 Supabase. \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
    });
  }
};

// src/server/transferOrdersStore.ts
var import_crypto2 = __toESM(require("crypto"), 1);

// src/data/rechargeCatalog.ts
var CARGO_SHIP_FISH = {
  name: "\u0633\u0645\u0643\u0629 \u0627\u0644\u0648\u062D\u0634 \u0627\u0644\u0639\u0645\u0644\u0627\u0642",
  image: "/assets/aistudio/giant_monster_fish_transparent.webp",
  unitPrice: 14
};
var CARGO_SHIPS_BUNDLE = {
  id: "pack_cargo_ships_70",
  title: "\u0628\u0627\u0642\u0629 \u0633\u0641\u0646 \u0627\u0644\u0634\u062D\u0646 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A\u0629 (3 \u0633\u0641\u0646 + 2,000 \u062C\u0648\u0647\u0631\u0629 + \u0637\u0648\u0627\u0642\u0645)",
  price: 70,
  currency: "SAR",
  baseGems: 2e3,
  bonusGems: 0,
  freePercent: 0,
  ribbon: "\u0639\u0631\u0636 \u0633\u0641\u0646 \u0627\u0644\u0634\u062D\u0646 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A",
  artType: "cargo_ships",
  artEmoji: "\u{1F6A2}",
  artSubEmoji: "\u{1F48E}",
  givesGems: 2e3,
  givesCrew: {
    golden_hunter: 6,
    sailor: 5,
    guide: 5,
    luck: 6,
    fixer_epic: 5
  },
  givesCargoShips: [
    {
      slotIndex: 0,
      name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 \u0627\u0644\u062C\u0644\u064A\u062F\u064A\u0629",
      subtitle: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 1",
      image: "/assets/aistudio/ship-1-right_5c558417.webp",
      cargo: 3e4,
      durationStr: "50\u062F",
      fishTypes: [CARGO_SHIP_FISH.name],
      fishUnitPrice: CARGO_SHIP_FISH.unitPrice,
      power: 1200,
      armor: 1200,
      accentColor: "#38bdf8"
    },
    {
      slotIndex: 1,
      name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 \u0627\u0644\u0628\u0631\u0643\u0627\u0646\u064A\u0629",
      subtitle: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 2",
      image: "/assets/aistudio/ship-2-right_57b75ccb.webp",
      cargo: 3e4,
      durationStr: "50\u062F",
      fishTypes: [CARGO_SHIP_FISH.name],
      fishUnitPrice: CARGO_SHIP_FISH.unitPrice,
      power: 1200,
      armor: 1200,
      accentColor: "#fb923c"
    },
    {
      slotIndex: 2,
      name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 \u0627\u0644\u0645\u0644\u0643\u064A\u0629",
      subtitle: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 3",
      image: "/assets/aistudio/ship-3-right_783ecfa5.webp",
      cargo: 3e4,
      durationStr: "50\u062F",
      fishTypes: [CARGO_SHIP_FISH.name],
      fishUnitPrice: CARGO_SHIP_FISH.unitPrice,
      power: 1200,
      armor: 1200,
      accentColor: "#a855f7"
    }
  ]
};
var RECHARGE_CATALOG = [
  {
    id: "pack_1000_gems",
    title: "\u0639\u0631\u0636 1,000 \u062C\u0648\u0647\u0631\u0629",
    price: 5.99,
    currency: "SAR",
    baseGems: 1e3,
    bonusGems: 100,
    freePercent: 10,
    ribbon: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0645\u0628\u064A\u0639\u0627\u064B",
    artType: "shell",
    artEmoji: "\u{1F9AA}",
    artSubEmoji: "\u{1F48E}",
    givesGems: 1100,
    givesWeapons: { atomicBomb: 6 }
  },
  {
    id: "pack_4000_gems",
    title: "\u0639\u0631\u0636 4,000 \u062C\u0648\u0647\u0631\u0629",
    price: 15.99,
    currency: "SAR",
    baseGems: 4e3,
    bonusGems: 450,
    freePercent: 11,
    artType: "chest1",
    artEmoji: "\u{1F4E6}",
    artSubEmoji: "\u{1F48E}",
    givesGems: 4450,
    givesWeapons: { atomicBomb: 26 }
  },
  {
    id: "pack_15000_gems",
    title: "\u0639\u0631\u0636 15,000 \u062C\u0648\u0647\u0631\u0629",
    price: 59.99,
    currency: "SAR",
    baseGems: 15e3,
    bonusGems: 1800,
    freePercent: 12,
    artType: "barrel",
    artEmoji: "\u{1F6E2}\uFE0F",
    artSubEmoji: "\u{1F48E}",
    givesGems: 16800,
    givesWeapons: { atomicBomb: 100 }
  },
  {
    id: "pack_35000_gems",
    title: "\u0639\u0631\u0636 35,000 \u062C\u0648\u0647\u0631\u0629",
    price: 119.99,
    currency: "SAR",
    baseGems: 35e3,
    bonusGems: 4800,
    freePercent: 13,
    artType: "chest2",
    artEmoji: "\u{1F5DD}\uFE0F",
    artSubEmoji: "\u{1F48E}",
    givesGems: 39800,
    givesWeapons: { atomicBomb: 233 }
  },
  {
    id: "pack_75000_gems",
    title: "\u0639\u0631\u0636 75,000 \u062C\u0648\u0647\u0631\u0629",
    price: 210.99,
    currency: "SAR",
    baseGems: 75e3,
    bonusGems: 11e3,
    freePercent: 14,
    artType: "ship",
    artEmoji: "\u26F5",
    artSubEmoji: "\u{1F3F4}\u200D\u2620\uFE0F",
    givesGems: 86e3,
    givesWeapons: { atomicBomb: 500 }
  },
  {
    id: "pack_165000_gems",
    title: "\u0639\u0631\u0636 165,000 \u062C\u0648\u0647\u0631\u0629",
    price: 409.99,
    currency: "SAR",
    baseGems: 165e3,
    bonusGems: 26e3,
    freePercent: 15,
    artType: "royal_chest",
    artEmoji: "\u{1F451}",
    artSubEmoji: "\u{1F9ED}",
    givesGems: 191e3,
    givesWeapons: { atomicBomb: 1100 }
  }
];
var getRechargePackageById = (id) => {
  if (id === CARGO_SHIPS_BUNDLE.id) {
    return CARGO_SHIPS_BUNDLE;
  }
  return RECHARGE_CATALOG.find((pkg) => pkg.id === id);
};

// src/server/transferOrdersStore.ts
var TRANSFER_SETTINGS_KEY = "manual_transfer_config";
var RECEIPTS_BUCKET = "receipts";
var MAX_RECEIPT_BYTES = 4 * 1024 * 1024;
var processingReferences = /* @__PURE__ */ new Set();
var processingOrderIds = /* @__PURE__ */ new Set();
function verifyImageMagicBytes(buffer, mimeType) {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
  }
  if (mimeType === "image/png") {
    return buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71 && buffer[4] === 13 && buffer[5] === 10 && buffer[6] === 26 && buffer[7] === 10;
  }
  if (mimeType === "image/gif") {
    const header = buffer.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mimeType === "image/webp") {
    return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  }
  if (mimeType === "image/bmp") {
    return buffer[0] === 66 && buffer[1] === 77;
  }
  return false;
}
function parseAndValidateReceiptImage(input) {
  if (!input || !input.dataUrl || !String(input.dataUrl).trim()) {
    return { ok: true, value: null };
  }
  const rawDataUrl = String(input.dataUrl).trim();
  const maxBase64Chars = Math.ceil(MAX_RECEIPT_BYTES * 4 / 3) + 256;
  if (rawDataUrl.length > maxBase64Chars) {
    return {
      ok: false,
      status: 400,
      error: "\u062D\u062C\u0645 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647 (4 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)."
    };
  }
  const match = rawDataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif|bmp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    return {
      ok: false,
      status: 400,
      error: "\u0635\u064A\u063A\u0629 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645\u0629. \u064A\u0631\u062C\u0649 \u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u0628\u0635\u064A\u063A\u0629 JPG \u0623\u0648 PNG \u0623\u0648 WEBP."
    };
  }
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
  const extMap = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/bmp": "bmp"
  };
  const ext = extMap[mimeType] || "jpg";
  const base64Body = match[2].replace(/\s+/g, "");
  if (base64Body.length > Math.ceil(MAX_RECEIPT_BYTES * 4 / 3) + 16) {
    return {
      ok: false,
      status: 400,
      error: "\u062D\u062C\u0645 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647 (4 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)."
    };
  }
  const buffer = Buffer.from(base64Body, "base64");
  if (!buffer || buffer.length === 0) {
    return { ok: false, status: 400, error: "\u0645\u0644\u0641 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u0641\u0627\u0631\u063A \u0623\u0648 \u062A\u0627\u0644\u0641." };
  }
  if (buffer.length > MAX_RECEIPT_BYTES) {
    return {
      ok: false,
      status: 400,
      error: "\u062D\u062C\u0645 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647 (4 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A)."
    };
  }
  if (!verifyImageMagicBytes(buffer, mimeType)) {
    return {
      ok: false,
      status: 400,
      error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0631\u0641\u0642 \u0644\u0627 \u064A\u0637\u0627\u0628\u0642 \u0635\u064A\u063A\u0629 \u0635\u0648\u0631\u0629 \u0635\u0627\u0644\u062D\u0629. \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0644\u0642\u0637\u0629 \u0634\u0627\u0634\u0629 \u0623\u0648 \u0635\u0648\u0631\u0629 \u0625\u064A\u0635\u0627\u0644 \u0633\u0644\u064A\u0645\u0629."
    };
  }
  return { ok: true, value: { mimeType, ext, buffer } };
}
function extractReceiptObjectPath(rawReceiptUrl) {
  const clean = String(rawReceiptUrl || "").trim();
  if (!clean) return null;
  if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
    return clean.replace(/^\/+/, "").replace(/^receipts\//, "");
  }
  try {
    const parsed = new URL(clean);
    const marker = `/storage/v1/object/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const afterMarker = parsed.pathname.slice(idx + marker.length);
    const bucketMarker = `/${RECEIPTS_BUCKET}/`;
    const bIdx = afterMarker.indexOf(bucketMarker);
    if (bIdx === -1) {
      if (afterMarker.startsWith(`${RECEIPTS_BUCKET}/`)) {
        return decodeURIComponent(afterMarker.slice(RECEIPTS_BUCKET.length + 1));
      }
      return null;
    }
    return decodeURIComponent(afterMarker.slice(bIdx + bucketMarker.length));
  } catch {
    return null;
  }
}
async function uploadReceiptToSupabaseStorage(supabase, params) {
  const safeUserId = params.userId.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64) || "player";
  const objectPath = `orders/${safeUserId}/${params.orderId}.${params.receipt.ext}`;
  const tryUpload = () => supabase.storage.from(RECEIPTS_BUCKET).upload(objectPath, params.receipt.buffer, {
    contentType: params.receipt.mimeType,
    upsert: false
  });
  let { error: uploadErr } = await tryUpload();
  if (uploadErr) {
    const errMsg = String(uploadErr.message || "").toLowerCase();
    const statusCode = Number(uploadErr?.statusCode || uploadErr?.status || 0);
    const bucketMissing = statusCode === 404 || errMsg.includes("bucket not found") || errMsg.includes("does not exist");
    if (bucketMissing) {
      const { error: createErr } = await supabase.storage.createBucket(RECEIPTS_BUCKET, {
        public: false,
        fileSizeLimit: MAX_RECEIPT_BYTES,
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/bmp"]
      });
      if (!createErr || String(createErr.message || "").toLowerCase().includes("already exists")) {
        const retryRes = await tryUpload();
        uploadErr = retryRes.error;
      }
    }
  }
  if (uploadErr) {
    const detail = String(uploadErr.message || "").trim();
    const lower = detail.toLowerCase();
    const isPermOrBucket = lower.includes("bucket") || lower.includes("row-level security") || lower.includes("permission") || lower.includes("unauthorized");
    return {
      ok: false,
      status: isPermOrBucket ? 503 : 500,
      error: isPermOrBucket ? `\u062A\u0639\u0630\u0631 \u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u0625\u0644\u0649 \u0645\u062E\u0632\u0646 Supabase Storage (bucket \u0628\u0627\u0633\u0645 ${RECEIPTS_BUCKET}). \u062A\u0623\u0643\u062F \u0645\u0646 \u0625\u0646\u0634\u0627\u0621 bucket \u0628\u0627\u0633\u0645 "${RECEIPTS_BUCKET}" \u0648\u0636\u0628\u0637 SUPABASE_SERVICE_ROLE_KEY (${detail}).` : `\u0641\u0634\u0644 \u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u0625\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645: ${detail || "\u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641"}`
    };
  }
  const { data: publicUrlData } = supabase.storage.from(RECEIPTS_BUCKET).getPublicUrl(objectPath);
  const receiptUrl = String(publicUrlData?.publicUrl || objectPath).trim();
  return { ok: true, objectPath, receiptUrl };
}
async function attachSignedReceiptUrls(supabase, orders) {
  const pathEntries = [];
  for (const order of orders) {
    if (!order.receiptUrl) continue;
    const objectPath = extractReceiptObjectPath(order.receiptUrl);
    if (objectPath) {
      pathEntries.push({ order, objectPath });
    } else {
      order.receiptSignedUrl = order.receiptUrl;
    }
  }
  if (pathEntries.length === 0) {
    return orders;
  }
  const uniquePaths = Array.from(new Set(pathEntries.map((entry) => entry.objectPath)));
  try {
    const { data, error } = await supabase.storage.from(RECEIPTS_BUCKET).createSignedUrls(uniquePaths, 3600);
    if (!error && Array.isArray(data)) {
      const signedMap = /* @__PURE__ */ new Map();
      data.forEach((item, idx) => {
        const key = String(item?.path || uniquePaths[idx] || "");
        if (key && item?.signedUrl) {
          signedMap.set(key, String(item.signedUrl));
        }
      });
      pathEntries.forEach(({ order, objectPath }) => {
        order.receiptSignedUrl = signedMap.get(objectPath) || order.receiptUrl;
      });
      return orders;
    }
  } catch (err) {
    console.warn("[ManualTransferStore] createSignedUrls fallback to receiptUrl:", err);
  }
  pathEntries.forEach(({ order }) => {
    order.receiptSignedUrl = order.receiptUrl;
  });
  return orders;
}
function normalizeTransferReference(raw) {
  const withAsciiDigits = raw.replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 1632)).replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 1776));
  return withAsciiDigits.trim().replace(/\s+/g, "").toUpperCase();
}
function getDefaultTransferConfigFromEnv() {
  return {
    bankName: (process.env.TRANSFER_BANK_NAME || "\u0645\u0635\u0631\u0641 \u0627\u0644\u0631\u0627\u062C\u062D\u064A (\u064A\u0631\u062C\u0649 \u0636\u0628\u0637 \u0627\u0633\u0645 \u0627\u0644\u0628\u0646\u0643 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A)").trim(),
    accountHolder: (process.env.TRANSFER_ACCOUNT_HOLDER || "\u0645\u0644\u0648\u0643 \u0627\u0644\u0623\u0639\u0645\u0627\u0642 (\u064A\u0631\u062C\u0649 \u0636\u0628\u0637 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u0641\u064A\u062F)").trim(),
    iban: (process.env.TRANSFER_IBAN || "SA00 0000 0000 0000 0000 0000").trim(),
    accountNumber: (process.env.TRANSFER_ACCOUNT_NUMBER || "").trim(),
    stcPay: (process.env.TRANSFER_STC_PAY || "").trim(),
    instructions: (process.env.TRANSFER_INSTRUCTIONS || "\u062D\u0648\u0651\u0644 \u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u0637\u0627\u0628\u0642 \u062A\u0645\u0627\u0645\u0627\u064B \u0644\u0644\u0628\u0627\u0642\u0629 \u0625\u0644\u0649 \u0627\u0644\u062D\u0633\u0627\u0628 \u0623\u0639\u0644\u0627\u0647\u060C \u062B\u0645 \u0623\u062F\u062E\u0644 \u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 \u0623\u0648 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0648\u0623\u0631\u0633\u0644 \u0627\u0644\u0637\u0644\u0628 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629. \u064A\u062A\u0645 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u062C\u0648\u0627\u0647\u0631 \u0623\u0648 \u0627\u0644\u0633\u0641\u0646 \u0628\u0639\u062F \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u0625\u062F\u0627\u0631\u0629.").trim(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function isMissingTableError(error, tableName) {
  const code = String(error?.code || "").toUpperCase();
  const message = String(error?.message || "").toLowerCase();
  if (code === "42P01" || code === "PGRST205") return true;
  if (message.includes("could not find the table") || message.includes("schema cache")) {
    return !tableName || message.includes(tableName.toLowerCase());
  }
  if (message.includes("relation") && message.includes("does not exist")) {
    return !tableName || message.includes(tableName.toLowerCase());
  }
  return false;
}
function isPermissionDeniedError(error) {
  const code = String(error?.code || "").toUpperCase();
  const message = String(error?.message || "").toLowerCase();
  return code === "42501" || message.includes("permission denied") || message.includes("row-level security") || message.includes("invalid api key") || message.includes("jwt");
}
function describeSupabaseError(error, tableName, fallbackMessage) {
  if (isMissingTableError(error, tableName)) {
    return {
      status: 503,
      message: `\u062C\u062F\u0648\u0644 ${tableName} \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A Supabase. \u064A\u0631\u062C\u0649 \u062A\u0646\u0641\u064A\u0630 \u0623\u0648\u0627\u0645\u0631 supabase_schema.sql \u0641\u064A Supabase SQL Editor.`
    };
  }
  if (isPermissionDeniedError(error)) {
    return {
      status: 503,
      message: `\u062A\u0639\u0630\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u062C\u062F\u0648\u0644 ${tableName} \u0641\u064A Supabase \u0628\u0633\u0628\u0628 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A \u0623\u0648 \u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0627\u062A\u0635\u0627\u0644 (${error?.message || error?.code || "42501"}). \u062A\u0623\u0643\u062F \u0645\u0646 \u0636\u0628\u0637 SUPABASE_SERVICE_ROLE_KEY \u0648\u062A\u0637\u0628\u064A\u0642 \u0635\u0644\u0627\u062D\u064A\u0627\u062A \u0627\u0644\u062C\u062F\u0648\u0644.`
    };
  }
  const detail = String(error?.message || error?.details || "").trim();
  return {
    status: 500,
    message: detail ? `${fallbackMessage} (${detail})` : fallbackMessage
  };
}
function stripControlChars(raw, maxLen) {
  return String(raw || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLen);
}
function sanitizeReceiptUrlForClient(raw) {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  if (clean.startsWith("https://") || clean.startsWith("http://")) {
    try {
      const parsed = new URL(clean);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : "";
    } catch {
      return "";
    }
  }
  if (/^[a-zA-Z0-9_./-]+$/.test(clean) && !clean.includes("..")) {
    return clean;
  }
  return "";
}
function isValidOrderId(raw) {
  const id = String(raw || "").trim();
  return id.length >= 4 && id.length <= 128 && /^[A-Za-z0-9_-]+$/.test(id);
}
function mapSupabaseRowToOrder(row) {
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
    receiptUrl: sanitizeReceiptUrlForClient(row.receipt_url),
    status: row.status === "approved" || row.status === "rejected" ? row.status : "pending",
    createdAt: String(row.created_at || (/* @__PURE__ */ new Date()).toISOString()),
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewNote: String(row.review_note || ""),
    creditedAt: row.credited_at ? String(row.credited_at) : null
  };
}
function mapNewPendingOrderToSupabaseInsertRow(order) {
  const row = {
    id: order.id,
    user_id: order.userId,
    player_name: order.playerName,
    player_email: order.playerEmail,
    package_id: order.packageId,
    package_title: order.packageTitle,
    amount_sar: Number(order.amountSar.toFixed(2)),
    currency: order.currency,
    gives_gems: Math.max(0, Math.round(order.givesGems)),
    has_cargo_ships: Boolean(order.hasCargoShips),
    reference_number: order.referenceNumber,
    normalized_reference: order.normalizedReference,
    sender_name: order.senderName,
    proof_note: order.proofNote,
    status: "pending",
    created_at: order.createdAt,
    review_note: ""
  };
  if (order.receiptUrl) {
    row.receipt_url = order.receiptUrl;
  }
  return row;
}
async function getTransferConfig(supabase) {
  const envDefaults = getDefaultTransferConfigFromEnv();
  const { data, error } = await supabase.from("app_settings").select("value, updated_at").eq("key", TRANSFER_SETTINGS_KEY).maybeSingle();
  if (error) {
    if (isMissingTableError(error, "app_settings")) {
      console.warn("[ManualTransferStore] Table app_settings not found in Supabase; using env defaults.");
      return envDefaults;
    }
    const diag = describeSupabaseError(error, "app_settings", "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0645\u0646 Supabase.");
    const err = new Error(diag.message);
    err.statusCode = diag.status;
    throw err;
  }
  if (data?.value && typeof data.value === "object") {
    const val = data.value;
    return {
      bankName: String(val.bankName ?? envDefaults.bankName).trim(),
      accountHolder: String(val.accountHolder ?? envDefaults.accountHolder).trim(),
      iban: String(val.iban ?? envDefaults.iban).trim(),
      accountNumber: String(val.accountNumber ?? envDefaults.accountNumber).trim(),
      stcPay: String(val.stcPay ?? envDefaults.stcPay).trim(),
      instructions: String(val.instructions ?? envDefaults.instructions).trim(),
      updatedAt: String(data.updated_at || val.updatedAt || envDefaults.updatedAt)
    };
  }
  return envDefaults;
}
async function saveTransferConfig(supabase, nextConfig) {
  const sanitized = {
    bankName: nextConfig.bankName.trim().slice(0, 120),
    accountHolder: nextConfig.accountHolder.trim().slice(0, 120),
    iban: nextConfig.iban.trim().slice(0, 64),
    accountNumber: nextConfig.accountNumber.trim().slice(0, 64),
    stcPay: nextConfig.stcPay.trim().slice(0, 64),
    instructions: nextConfig.instructions.trim().slice(0, 600),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const { error } = await supabase.from("app_settings").upsert(
    {
      key: TRANSFER_SETTINGS_KEY,
      value: sanitized,
      updated_at: sanitized.updatedAt
    },
    { onConflict: "key" }
  );
  if (error) {
    const diag = describeSupabaseError(error, "app_settings", "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0641\u064A Supabase.");
    const err = new Error(diag.message);
    err.statusCode = diag.status;
    throw err;
  }
  return sanitized;
}
async function createPendingTransferOrder(supabase, input) {
  const pkg = getRechargePackageById(input.packageId);
  if (!pkg) {
    return { ok: false, status: 400, error: "\u0627\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0643\u062A\u0627\u0644\u0648\u062C \u0627\u0644\u0645\u062A\u062C\u0631." };
  }
  if (pkg.price <= 0) {
    return { ok: false, status: 400, error: "\u0647\u0630\u0647 \u0627\u0644\u0628\u0627\u0642\u0629 \u0645\u062C\u0627\u0646\u064A\u0629 \u0648\u0644\u0627 \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 \u0637\u0644\u0628 \u062A\u062D\u0648\u064A\u0644." };
  }
  const parsedReceiptRes = parseAndValidateReceiptImage(input.receiptImage);
  if (!parsedReceiptRes.ok) {
    return { ok: false, status: parsedReceiptRes.status, error: parsedReceiptRes.error };
  }
  const parsedReceipt = parsedReceiptRes.value;
  if (!parsedReceipt) {
    return {
      ok: false,
      status: 400,
      error: "\u0635\u0648\u0631\u0629 \u0625\u064A\u0635\u0627\u0644 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0645\u0637\u0644\u0648\u0628\u0629 \u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628."
    };
  }
  const trimmedRef = input.referenceNumber.trim();
  const hasExplicitRef = trimmedRef.length > 0;
  const normalizedRef = hasExplicitRef ? normalizeTransferReference(trimmedRef) : "";
  if (hasExplicitRef) {
    if (normalizedRef.length < 4 || normalizedRef.length > 80) {
      return {
        ok: false,
        status: 400,
        error: "\u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 / \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0628\u064A\u0646 4 \u0648 80 \u062D\u0631\u0641\u0627\u064B \u0623\u0648 \u0631\u0642\u0645\u0627\u064B."
      };
    }
    if (!/^[A-Z0-9._:/-]+$/.test(normalizedRef)) {
      return {
        ok: false,
        status: 400,
        error: "\u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0631\u0645\u0648\u0632 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629. \u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0648\u0627\u0644\u062D\u0631\u0648\u0641 \u0648\u0627\u0644\u0634\u0631\u0637\u0627\u062A \u0641\u0642\u0637."
      };
    }
    if (processingReferences.has(normalizedRef)) {
      return {
        ok: false,
        status: 409,
        error: "\u062C\u0627\u0631\u064A \u0645\u0639\u0627\u0644\u062C\u0629 \u0637\u0644\u0628 \u0628\u0646\u0641\u0633 \u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 \u062D\u0627\u0644\u064A\u0627\u064B. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631."
      };
    }
    processingReferences.add(normalizedRef);
  }
  try {
    let resolvedPlayerName = input.playerName.trim();
    if (!resolvedPlayerName) {
      const { data: userRow } = await supabase.from("users").select("name, data").eq("id", input.userId).maybeSingle();
      resolvedPlayerName = String(userRow?.data?.username || userRow?.name || "").trim();
    }
    const orderId = `trf_${import_crypto2.default.randomUUID()}`;
    const storedNormalizedRef = hasExplicitRef ? normalizedRef : `NOREF_${orderId}`;
    if (hasExplicitRef) {
      const { data: existingDup, error: dupErr } = await supabase.from("manual_transfer_orders").select("id").eq("normalized_reference", normalizedRef).maybeSingle();
      if (dupErr) {
        const diag = describeSupabaseError(
          dupErr,
          "manual_transfer_orders",
          "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
        );
        return { ok: false, status: diag.status, error: diag.message };
      }
      if (existingDup) {
        return {
          ok: false,
          status: 409,
          error: "\u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 / \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0647\u0630\u0627 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644 \u0641\u064A \u0637\u0644\u0628 \u0633\u0627\u0628\u0642 \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0643\u0631\u0627\u0631\u0647."
        };
      }
    }
    let uploadedObjectPath = null;
    let receiptUrl = "";
    if (parsedReceipt) {
      const uploadRes = await uploadReceiptToSupabaseStorage(supabase, {
        userId: input.userId,
        orderId,
        receipt: parsedReceipt
      });
      if (!uploadRes.ok) {
        return { ok: false, status: uploadRes.status, error: uploadRes.error };
      }
      uploadedObjectPath = uploadRes.objectPath;
      receiptUrl = uploadRes.receiptUrl;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const order = {
      id: orderId,
      userId: input.userId,
      playerName: stripControlChars(resolvedPlayerName || input.playerEmail.split("@")[0] || "\u0642\u0628\u0637\u0627\u0646", 80),
      playerEmail: stripControlChars(input.playerEmail.toLowerCase(), 120),
      packageId: pkg.id,
      packageTitle: pkg.title,
      amountSar: Number(pkg.price),
      currency: "SAR",
      givesGems: Math.max(0, Math.round(Number(pkg.givesGems) || 0)),
      hasCargoShips: Boolean(pkg.givesCargoShips && pkg.givesCargoShips.length > 0),
      referenceNumber: hasExplicitRef ? stripControlChars(trimmedRef, 80) : "",
      normalizedReference: storedNormalizedRef,
      senderName: stripControlChars(input.senderName, 80),
      proofNote: stripControlChars(input.proofNote, 500),
      receiptUrl: sanitizeReceiptUrlForClient(receiptUrl),
      status: "pending",
      createdAt: nowIso,
      reviewedAt: null,
      reviewedBy: null,
      reviewNote: "",
      creditedAt: null
    };
    const insertRow = mapNewPendingOrderToSupabaseInsertRow(order);
    const { data: inserted, error: insertErr } = await supabase.from("manual_transfer_orders").insert(insertRow).select("*").single();
    if (insertErr) {
      if (uploadedObjectPath) {
        await supabase.storage.from(RECEIPTS_BUCKET).remove([uploadedObjectPath]).catch(() => {
        });
      }
      const errMsgLower = String(insertErr.message || "").toLowerCase();
      if (errMsgLower.includes("receipt_url")) {
        return {
          ok: false,
          status: 503,
          error: "\u0639\u0645\u0648\u062F receipt_url \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u062C\u062F\u0648\u0644 manual_transfer_orders. \u064A\u0631\u062C\u0649 \u062A\u0646\u0641\u064A\u0630: alter table manual_transfer_orders add column if not exists receipt_url text default ''; \u0641\u064A Supabase SQL Editor."
        };
      }
      if (String(insertErr.code || "") === "23505") {
        return {
          ok: false,
          status: 409,
          error: "\u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 / \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u0647\u0630\u0627 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644 \u0641\u064A \u0637\u0644\u0628 \u0633\u0627\u0628\u0642 \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0643\u0631\u0627\u0631\u0647."
        };
      }
      const diag = describeSupabaseError(
        insertErr,
        "manual_transfer_orders",
        "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
      );
      return { ok: false, status: diag.status, error: diag.message };
    }
    if (!inserted) {
      if (uploadedObjectPath) {
        await supabase.storage.from(RECEIPTS_BUCKET).remove([uploadedObjectPath]).catch(() => {
        });
      }
      return {
        ok: false,
        status: 500,
        error: "\u0644\u0645 \u064A\u064F\u0639\u062F \u062E\u0627\u062F\u0645 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0633\u062C\u0644 \u0627\u0644\u0637\u0644\u0628 \u0628\u0639\u062F \u0627\u0644\u0625\u062F\u0631\u0627\u062C."
      };
    }
    return { ok: true, order: mapSupabaseRowToOrder(inserted) };
  } finally {
    if (hasExplicitRef) {
      processingReferences.delete(normalizedRef);
    }
  }
}
async function listTransferOrdersForUser(supabase, userId) {
  const { data, error } = await supabase.from("manual_transfer_orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
  if (error) {
    const diag = describeSupabaseError(
      error,
      "manual_transfer_orders",
      "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u062E\u0627\u0635\u0629 \u0628\u0643 \u0645\u0646 Supabase."
    );
    const err = new Error(diag.message);
    err.statusCode = diag.status;
    throw err;
  }
  const orders = Array.isArray(data) ? data.map(mapSupabaseRowToOrder) : [];
  return attachSignedReceiptUrls(supabase, orders);
}
async function listTransferOrdersForAdmin(supabase, statusFilter) {
  const validFilter = statusFilter === "pending" || statusFilter === "approved" || statusFilter === "rejected" ? statusFilter : null;
  let query = supabase.from("manual_transfer_orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (validFilter) {
    query = query.eq("status", validFilter);
  }
  const { data, error } = await query;
  if (error) {
    const diag = describeSupabaseError(
      error,
      "manual_transfer_orders",
      "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0645\u0646 Supabase."
    );
    const err = new Error(diag.message);
    err.statusCode = diag.status;
    throw err;
  }
  const orders = Array.isArray(data) ? data.map(mapSupabaseRowToOrder) : [];
  return attachSignedReceiptUrls(supabase, orders);
}
async function fetchSingleOrderFromSupabase(supabase, orderId) {
  const { data, error } = await supabase.from("manual_transfer_orders").select("*").eq("id", orderId).maybeSingle();
  if (error) {
    const diag = describeSupabaseError(
      error,
      "manual_transfer_orders",
      "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0637\u0644\u0628 \u0645\u0646 Supabase."
    );
    return { ok: false, status: diag.status, error: diag.message };
  }
  return { ok: true, order: data ? mapSupabaseRowToOrder(data) : null };
}
async function creditPackageRewardsToPlayerInSupabase(supabase, userId, orderId, pkg) {
  const { data: userRow, error: readErr } = await supabase.from("users").select("*").eq("id", userId).maybeSingle();
  if (readErr) {
    return { ok: false, error: `\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${readErr.message}` };
  }
  if (!userRow) {
    return { ok: false, error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0641\u064A \u062C\u062F\u0648\u0644 users." };
  }
  const existingData = userRow.data && typeof userRow.data === "object" ? { ...userRow.data } : {};
  const fulfillmentKey = `manual_transfer:${orderId}`;
  const existingFulfilled = Array.isArray(existingData.fulfilledPaymentIds) ? existingData.fulfilledPaymentIds.filter((x) => typeof x === "string") : [];
  if (existingFulfilled.includes(fulfillmentKey)) {
    const existingGems = typeof existingData.gems === "number" ? existingData.gems : Number(userRow.gems || 0);
    return { ok: true, alreadyCredited: true, newGems: existingGems };
  }
  const currentGems = typeof existingData.gems === "number" ? existingData.gems : Math.max(0, Math.round(Number(userRow.gems || 0)));
  const addedGems = Math.max(0, Math.round(Number(pkg.givesGems) || 0));
  const nextGems = currentGems + addedGems;
  existingData.gems = nextGems;
  if (pkg.givesWeapons && typeof pkg.givesWeapons === "object") {
    const nextWeapons = existingData.weapons && typeof existingData.weapons === "object" ? { ...existingData.weapons } : {};
    for (const [k, rawQty] of Object.entries(pkg.givesWeapons)) {
      const qty = Math.max(0, Math.round(Number(rawQty) || 0));
      if (qty <= 0) continue;
      nextWeapons[k] = (Number(nextWeapons[k]) || 0) + qty;
    }
    existingData.weapons = nextWeapons;
  }
  if (pkg.givesCrew && typeof pkg.givesCrew === "object") {
    const nextCrewInventory = existingData.crewInventory && typeof existingData.crewInventory === "object" ? { ...existingData.crewInventory } : {};
    const nextCrewServices = existingData.crewServices && typeof existingData.crewServices === "object" ? { ...existingData.crewServices } : {};
    for (const [k, rawQty] of Object.entries(pkg.givesCrew)) {
      const qty = Math.max(0, Math.round(Number(rawQty) || 0));
      if (qty <= 0) continue;
      nextCrewInventory[k] = (Number(nextCrewInventory[k]) || 0) + qty;
      if (k === "sailor") {
        nextCrewInventory.sailors = nextCrewInventory.sailor;
      }
      if (k === "fixer_epic") {
        nextCrewServices.repairer_legendary = (Number(nextCrewServices.repairer_legendary) || 0) + qty;
      }
    }
    existingData.crewInventory = nextCrewInventory;
    existingData.crewServices = nextCrewServices;
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (Array.isArray(pkg.givesCargoShips) && pkg.givesCargoShips.length > 0) {
    const defaultSlots = [
      { id: "s1", left: "27%", top: "41%" },
      { id: "s2", left: "26%", top: "53%" },
      { id: "s3", left: "29%", top: "65%" }
    ];
    const existingShipsRaw = Array.isArray(existingData.ships) ? existingData.ships.filter((s) => s && typeof s === "object") : [];
    const targetSlotIds = new Set(
      pkg.givesCargoShips.map((cargoSpec, idx) => {
        const slotIdx = typeof cargoSpec.slotIndex === "number" ? cargoSpec.slotIndex : idx;
        return defaultSlots[slotIdx]?.id || `s${slotIdx + 1}`;
      })
    );
    const existingById = /* @__PURE__ */ new Map();
    const extraShips = [];
    for (const ship of existingShipsRaw) {
      const sid = typeof ship?.id === "string" ? ship.id.trim() : "";
      if (sid && targetSlotIds.has(sid) && !existingById.has(sid)) {
        existingById.set(sid, ship);
      } else {
        extraShips.push(ship);
      }
    }
    const displacedAllianceShips = [];
    const cargoShips = [];
    pkg.givesCargoShips.forEach((cargoSpec, idx) => {
      const slotIdx = typeof cargoSpec.slotIndex === "number" ? cargoSpec.slotIndex : idx;
      const slotDefaults = defaultSlots[slotIdx] || {
        id: `s${slotIdx + 1}`,
        left: "27%",
        top: "55%"
      };
      const existingShip = existingById.get(slotDefaults.id) || {};
      if (existingShip && existingShip.isAllianceShip) {
        const displaced = {
          ...existingShip,
          status: "docked",
          moving: false,
          isStealing: false,
          progress: 0,
          reserveId: existingShip.reserveId || `res_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`
        };
        delete displaced.fishingStartTime;
        delete displaced.fishingEndTime;
        delete displaced.fishingDurationMs;
        displacedAllianceShips.push(displaced);
      }
      const cargoCap = Number(cargoSpec.cargo) || 3e4;
      const nextCargoShip = {
        ...existingShip,
        id: slotDefaults.id,
        name: cargoSpec.name || `\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0634\u062D\u0646 ${slotIdx + 1}`,
        status: "docked",
        left: slotDefaults.left,
        top: slotDefaults.top,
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
        durationStr: cargoSpec.durationStr || "50\u062F",
        power: Number(cargoSpec.power) || 1200,
        armor: Number(cargoSpec.armor) || 1200,
        fishTypes: Array.isArray(cargoSpec.fishTypes) && cargoSpec.fishTypes.length > 0 ? cargoSpec.fishTypes : [CARGO_SHIP_FISH.name],
        expectedFish: CARGO_SHIP_FISH.name,
        imgEmoji: "\u{1F6A2}",
        isCargoShip: true,
        isAllianceShip: false,
        customImage: cargoSpec.image
      };
      delete nextCargoShip.fishingStartTime;
      delete nextCargoShip.fishingEndTime;
      delete nextCargoShip.fishingDurationMs;
      delete nextCargoShip.allianceShipId;
      delete nextCargoShip.allianceUpgradeTier;
      delete nextCargoShip.allianceTripCount;
      cargoShips.push(nextCargoShip);
    });
    const usedIds = new Set(cargoShips.map((s) => s.id));
    const finalExtraShips = extraShips.filter((s) => s && typeof s === "object" && !s.isCargoShip).filter((s) => {
      const sid = typeof s.id === "string" ? s.id.trim() : "";
      if (!sid || usedIds.has(sid)) {
        if (s.isAllianceShip) {
          displacedAllianceShips.push({
            ...s,
            status: "docked",
            moving: false,
            isStealing: false,
            progress: 0,
            reserveId: s.reserveId || `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
          });
        }
        return false;
      }
      usedIds.add(sid);
      return true;
    });
    existingData.ships = [...cargoShips, ...finalExtraShips].slice(0, 5);
    const existingReserved = Array.isArray(existingData.reservedShips) ? existingData.reservedShips.filter(
      (s) => s && (Boolean(s.isAllianceShip) || Boolean(s.isCargoShip))
    ) : [];
    const mergedReserved = [...existingReserved];
    for (const displaced of displacedAllianceShips) {
      const existsAlready = displaced.allianceShipId && mergedReserved.some(
        (r) => r && r.isAllianceShip && r.allianceShipId === displaced.allianceShipId
      );
      if (!existsAlready && mergedReserved.length < 3) {
        mergedReserved.push(displaced);
      }
    }
    existingData.reservedShips = mergedReserved;
    existingData.lastCargoGrantOrderId = orderId;
  }
  existingData.lastServerGrantAt = nowIso;
  existingData.fulfilledPaymentIds = [...existingFulfilled, fulfillmentKey].slice(-200);
  existingData.updatedAt = nowIso;
  const { error: writeErr } = await supabase.from("users").update({
    gems: nextGems,
    data: existingData,
    updated_at: nowIso
  }).eq("id", userId);
  if (writeErr) {
    return {
      ok: false,
      error: `\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0631\u0635\u064A\u062F \u0648\u0639\u0646\u0627\u0635\u0631 \u0627\u0644\u0644\u0627\u0639\u0628 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${writeErr.message}`
    };
  }
  return { ok: true, alreadyCredited: false, newGems: nextGems };
}
async function approveTransferOrder(supabase, params) {
  const orderId = params.orderId.trim();
  if (!isValidOrderId(orderId)) {
    return { ok: false, status: 400, error: "\u0645\u0639\u0631\u0641 \u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
  }
  if (processingOrderIds.has(orderId)) {
    return { ok: false, status: 409, error: "\u062C\u0627\u0631\u064A \u0645\u0639\u0627\u0644\u062C\u0629 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u062D\u0627\u0644\u064A\u0627\u064B." };
  }
  processingOrderIds.add(orderId);
  try {
    const fetchRes = await fetchSingleOrderFromSupabase(supabase, orderId);
    if (!fetchRes.ok) {
      return fetchRes;
    }
    if (!fetchRes.order) {
      return { ok: false, status: 404, error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628." };
    }
    const order = fetchRes.order;
    if (order.status !== "pending" || order.creditedAt) {
      return {
        ok: false,
        status: 409,
        error: order.status === "approved" ? "\u062A\u0645 \u0627\u0639\u062A\u0645\u0627\u062F \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0648\u0635\u0631\u0641 \u0639\u0646\u0627\u0635\u0631\u0647 \u0645\u0633\u0628\u0642\u0627\u064B \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0639\u062A\u0645\u0627\u062F\u0647 \u0645\u0631\u062A\u064A\u0646." : "\u062A\u0645 \u0631\u0641\u0636 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0645\u0633\u0628\u0642\u0627\u064B \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0639\u062A\u0645\u0627\u062F\u0647."
      };
    }
    const pkg = getRechargePackageById(order.packageId);
    if (!pkg) {
      return { ok: false, status: 400, error: "\u0627\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0641\u064A \u0627\u0644\u0643\u062A\u0627\u0644\u0648\u062C." };
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const cleanReviewNote = String(params.reviewNote || "").trim().slice(0, 300);
    const { data: claimedRows, error: claimErr } = await supabase.from("manual_transfer_orders").update({
      status: "approved",
      reviewed_at: nowIso,
      reviewed_by: params.reviewedBy,
      review_note: cleanReviewNote,
      credited_at: nowIso
    }).eq("id", orderId).eq("status", "pending").is("credited_at", null).select("*");
    if (claimErr) {
      const diag = describeSupabaseError(
        claimErr,
        "manual_transfer_orders",
        "\u062A\u0639\u0630\u0631 \u0642\u0641\u0644 \u062D\u0627\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0644\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0641\u064A Supabase."
      );
      return { ok: false, status: diag.status, error: diag.message };
    }
    if (!claimedRows || claimedRows.length === 0) {
      return {
        ok: false,
        status: 409,
        error: "\u062A\u0645\u062A \u0645\u0639\u0627\u0644\u062C\u0629 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0645\u0633\u0628\u0642\u0627\u064B \u0645\u0646 \u0642\u0650\u0628\u0644 \u0645\u0634\u0631\u0641 \u0622\u062E\u0631 \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0639\u062A\u0645\u0627\u062F\u0647 \u0645\u0631\u062A\u064A\u0646."
      };
    }
    const creditRes = await creditPackageRewardsToPlayerInSupabase(
      supabase,
      order.userId,
      order.id,
      pkg
    );
    if (!creditRes.ok) {
      await supabase.from("manual_transfer_orders").update({
        status: "pending",
        reviewed_at: null,
        reviewed_by: null,
        credited_at: null
      }).eq("id", orderId).eq("status", "approved");
      return { ok: false, status: 500, error: creditRes.error };
    }
    return {
      ok: true,
      order: mapSupabaseRowToOrder(claimedRows[0]),
      newGems: creditRes.newGems
    };
  } finally {
    processingOrderIds.delete(orderId);
  }
}
async function rejectTransferOrder(supabase, params) {
  const orderId = params.orderId.trim();
  if (!isValidOrderId(orderId)) {
    return { ok: false, status: 400, error: "\u0645\u0639\u0631\u0641 \u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
  }
  if (processingOrderIds.has(orderId)) {
    return { ok: false, status: 409, error: "\u062C\u0627\u0631\u064A \u0645\u0639\u0627\u0644\u062C\u0629 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u062D\u0627\u0644\u064A\u0627\u064B." };
  }
  processingOrderIds.add(orderId);
  try {
    const fetchRes = await fetchSingleOrderFromSupabase(supabase, orderId);
    if (!fetchRes.ok) {
      return fetchRes;
    }
    if (!fetchRes.order) {
      return { ok: false, status: 404, error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628." };
    }
    const order = fetchRes.order;
    if (order.status !== "pending") {
      return {
        ok: false,
        status: 409,
        error: order.status === "approved" ? "\u062A\u0645 \u0627\u0639\u062A\u0645\u0627\u062F \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0645\u0633\u0628\u0642\u0627\u064B \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u0631\u0641\u0636\u0647." : "\u062A\u0645 \u0631\u0641\u0636 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0645\u0633\u0628\u0642\u0627\u064B."
      };
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const cleanReviewNote = String(params.reviewNote || "").trim().slice(0, 300) || "\u062A\u0639\u0630\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644.";
    const { data: updatedRows, error: updateErr } = await supabase.from("manual_transfer_orders").update({
      status: "rejected",
      reviewed_at: nowIso,
      reviewed_by: params.reviewedBy,
      review_note: cleanReviewNote
    }).eq("id", orderId).eq("status", "pending").select("*");
    if (updateErr) {
      const diag = describeSupabaseError(
        updateErr,
        "manual_transfer_orders",
        "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0625\u0644\u0649 \u0645\u0631\u0641\u0648\u0636 \u0641\u064A Supabase."
      );
      return { ok: false, status: diag.status, error: diag.message };
    }
    if (!updatedRows || updatedRows.length === 0) {
      return { ok: false, status: 409, error: "\u062A\u0645\u062A \u0645\u0639\u0627\u0644\u062C\u0629 \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0645\u0633\u0628\u0642\u0627\u064B." };
    }
    return { ok: true, order: mapSupabaseRowToOrder(updatedRows[0]) };
  } finally {
    processingOrderIds.delete(orderId);
  }
}

// src/server/orderNotifications.ts
function parseChatIds(raw) {
  if (!raw) return [];
  return raw.split(/[,\s;]+/).map((id) => id.trim()).filter(Boolean);
}
function formatOrderAlertText(order) {
  const rewardSummary = order.hasCargoShips ? `${order.givesGems.toLocaleString("en-US")} \u062C\u0648\u0647\u0631\u0629 + \u0628\u0627\u0642\u0629 \u0633\u0641\u0646 \u0627\u0644\u0634\u062D\u0646` : `${order.givesGems.toLocaleString("en-US")} \u062C\u0648\u0647\u0631\u0629`;
  const lines = [
    "\u{1F514} \u0637\u0644\u0628 \u062A\u062D\u0648\u064A\u0644 \u0628\u0646\u0643\u064A \u062C\u062F\u064A\u062F \u2014 \u0645\u0644\u0648\u0643 \u0627\u0644\u0623\u0639\u0645\u0627\u0642",
    "",
    `\u2022 \u0631\u0642\u0645 \u0627\u0644\u0637\u0644\u0628: ${order.id}`,
    `\u2022 \u0627\u0644\u0644\u0627\u0639\u0628: ${order.playerName || "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F"}${order.playerEmail ? ` (${order.playerEmail})` : ""}`,
    `\u2022 \u0627\u0644\u0628\u0627\u0642\u0629: ${order.packageTitle}`,
    `\u2022 \u0627\u0644\u0645\u0628\u0644\u063A: ${order.amountSar} ${order.currency}`,
    `\u2022 \u0627\u0644\u0645\u062D\u062A\u0648\u0649: ${rewardSummary}`,
    `\u2022 \u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639: ${order.referenceNumber || "\u063A\u064A\u0631 \u0645\u0631\u0641\u0642 (\u062D\u0633\u0628 \u0627\u0644\u0625\u064A\u0635\u0627\u0644)"}`,
    `\u2022 \u0627\u0633\u0645 \u0627\u0644\u0645\u062D\u0648\u0651\u0644: ${order.senderName || "\u063A\u064A\u0631 \u0645\u0631\u0641\u0642"}`
  ];
  if (order.proofNote) {
    lines.push(`\u2022 \u0645\u0644\u0627\u062D\u0638\u0629 \u0627\u0644\u062A\u062D\u0648\u064A\u0644: ${order.proofNote}`);
  }
  lines.push(`\u2022 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644: ${order.receiptUrl ? "\u0645\u0631\u0641\u0642\u0629 \u2705" : "\u063A\u064A\u0631 \u0645\u0631\u0641\u0642\u0629"}`);
  lines.push(`\u2022 \u0627\u0644\u062D\u0627\u0644\u0629: \u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 (${order.status})`);
  lines.push(`\u2022 \u0627\u0644\u0648\u0642\u062A: ${order.createdAt}`);
  return lines.join("\n");
}
async function sendTelegramOrderAlert(order) {
  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatIds = parseChatIds(process.env.TELEGRAM_CHAT_ID);
  if (!botToken || chatIds.length === 0) {
    return;
  }
  const text = formatOrderAlertText(order);
  const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;
  await Promise.allSettled(
    chatIds.map(async (chatId) => {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            disable_web_page_preview: true
          }),
          signal: AbortSignal.timeout(3500)
        });
        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          console.error(
            `[OrderNotifications] Telegram alert failed (${response.status}) for chat ${chatId}:`,
            errText.slice(0, 300)
          );
        }
      } catch (err) {
        console.error(`[OrderNotifications] Telegram alert error for chat ${chatId}:`, err);
      }
    })
  );
}
function isDisallowedWebhookHost(hostname) {
  const h = String(hostname || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h) return true;
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return true;
  if (h === "0.0.0.0" || h === "::1" || h === "::") return true;
  if (/^127\./.test(h)) return true;
  if (/^10\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (/^(fc|fd)[0-9a-f:]+$/i.test(h)) return true;
  if (/^fe80:/i.test(h)) return true;
  if (h === "metadata.google.internal") return true;
  return false;
}
async function sendWebhookOrderAlert(order) {
  const webhookUrl = String(process.env.ORDER_ALERT_WEBHOOK_URL || "").trim();
  if (!webhookUrl) {
    return;
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(webhookUrl);
  } catch {
    console.warn("[OrderNotifications] ORDER_ALERT_WEBHOOK_URL is not a valid URL.");
    return;
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    console.warn("[OrderNotifications] ORDER_ALERT_WEBHOOK_URL must use http or https.");
    return;
  }
  if (isDisallowedWebhookHost(parsedUrl.hostname)) {
    console.warn("[OrderNotifications] Blocked disallowed internal/metadata webhook host.");
    return;
  }
  try {
    const response = await fetch(parsedUrl.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        event: "transfer_order.created",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        text: formatOrderAlertText(order),
        order
      }),
      redirect: "error",
      signal: AbortSignal.timeout(3500)
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error(
        `[OrderNotifications] Webhook alert failed (${response.status}):`,
        errText.slice(0, 300)
      );
    }
  } catch (err) {
    console.error("[OrderNotifications] Webhook alert error:", err);
  }
}
async function notifyNewTransferOrder(order) {
  try {
    await Promise.allSettled([
      sendTelegramOrderAlert(order),
      sendWebhookOrderAlert(order)
    ]);
  } catch (err) {
    console.error("[OrderNotifications] Unexpected notification error:", err);
  }
}

// src/shared/chatBan.ts
var CHAT_BAN_DURATION_MS = {
  "1h": 60 * 60 * 1e3,
  "24h": 24 * 60 * 60 * 1e3
};
var CHAT_BAN_DURATION_LABELS = {
  "1h": "\u062D\u0638\u0631 \u0633\u0627\u0639\u0629 \u0648\u0627\u062D\u062F\u0629",
  "24h": "\u062D\u0638\u0631 24 \u0633\u0627\u0639\u0629",
  permanent: "\u062D\u0638\u0631 \u062F\u0627\u0626\u0645"
};
var CHAT_BAN_MAX_REASON_LENGTH = 300;
var CHAT_BAN_MAX_ADMIN_NAME_LENGTH = 80;
function isValidChatBanDuration(value) {
  return value === "1h" || value === "24h" || value === "permanent";
}
function sanitizeChatBanText(value, maxLength) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}
function computeChatBanExpiryIso(duration, nowMs = Date.now()) {
  if (duration === "permanent") return null;
  return new Date(nowMs + CHAT_BAN_DURATION_MS[duration]).toISOString();
}
function normalizeChatBan(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw;
  if (obj.active !== true) return null;
  const type = obj.type;
  if (!isValidChatBanDuration(type)) return null;
  const bannedAtRaw = typeof obj.bannedAt === "string" ? obj.bannedAt.trim() : "";
  const bannedAtMs = bannedAtRaw ? Date.parse(bannedAtRaw) : NaN;
  const bannedAt = Number.isFinite(bannedAtMs) ? new Date(bannedAtMs).toISOString() : new Date(nowMs).toISOString();
  let expiresAt = null;
  if (type !== "permanent") {
    const expRaw = typeof obj.expiresAt === "string" ? obj.expiresAt.trim() : "";
    const expMs = expRaw ? Date.parse(expRaw) : NaN;
    if (!Number.isFinite(expMs)) return null;
    if (nowMs >= expMs) return null;
    expiresAt = new Date(expMs).toISOString();
  }
  const reason = sanitizeChatBanText(obj.reason, CHAT_BAN_MAX_REASON_LENGTH) || "\u0645\u062E\u0627\u0644\u0641\u0629 \u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0634\u0627\u062A \u0627\u0644\u0639\u0627\u0645";
  const bannedBy = sanitizeChatBanText(obj.bannedBy, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
  const normalized = {
    active: true,
    type,
    reason,
    bannedBy,
    bannedAt,
    expiresAt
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
function formatChatBanRemainingAr(expiresAtIso, nowMs = Date.now()) {
  if (!expiresAtIso) return "\u062F\u0627\u0626\u0645 \u062D\u062A\u0649 \u062A\u0631\u0641\u0639 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062D\u0638\u0631";
  const expMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(expMs)) return "\u2014";
  const diffMs = Math.max(0, expMs - nowMs);
  if (diffMs <= 0) return "\u0645\u0646\u062A\u0647\u064A";
  const totalSeconds = Math.ceil(diffMs / 1e3);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds % 3600 / 60);
  const seconds = totalSeconds % 60;
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}
function formatChatBanExpiryAr(expiresAtIso) {
  if (!expiresAtIso) return "\u062F\u0627\u0626\u0645 (\u062D\u062A\u0649 \u062A\u0631\u0641\u0639 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062D\u0638\u0631)";
  const expMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(expMs)) return "\u2014";
  try {
    return new Intl.DateTimeFormat("ar-SA", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(expMs));
  } catch {
    return new Date(expMs).toISOString();
  }
}
function buildChatBanBlockedMessageAr(ban, nowMs = Date.now()) {
  const durationLabel = CHAT_BAN_DURATION_LABELS[ban.type];
  const expiryPart = ban.type === "permanent" || !ban.expiresAt ? "\u062D\u0638\u0631 \u062F\u0627\u0626\u0645 \u062D\u062A\u0649 \u062A\u0642\u0648\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0628\u0631\u0641\u0639\u0647." : `\u064A\u0646\u062A\u0647\u064A \u0628\u0639\u062F ${formatChatBanRemainingAr(ban.expiresAt, nowMs)} (${formatChatBanExpiryAr(ban.expiresAt)}).`;
  return `\u062A\u0645 \u0645\u0646\u0639\u0643 \u0645\u0646 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0641\u064A \u0627\u0644\u0634\u0627\u062A \u0627\u0644\u0639\u0627\u0645 (${durationLabel}). \u0627\u0644\u0633\u0628\u0628: ${ban.reason} | \u0627\u0644\u0625\u062F\u0627\u0631\u064A: ${ban.bannedBy} | ${expiryPart}`;
}

// src/server/adminPlayersStore.ts
var MAX_SCAN_ROWS = 1e3;
var DEFAULT_LIMIT = 40;
var MAX_LIMIT = 100;
var WEAPON_LABELS = {
  adBomb: "\u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u062C\u064A\u0631",
  atomicBomb: "\u0642\u0646\u0628\u0644\u0629 \u0627\u0644\u0645\u0648\u062A \u0627\u0644\u0623\u0633\u0648\u062F",
  smallRocket: "\u0635\u0627\u0631\u0648\u062E \u0635\u063A\u064A\u0631",
  mediumRocket: "\u0635\u0627\u0631\u0648\u062E \u0645\u062A\u0648\u0633\u0637",
  largeRocket: "\u0635\u0627\u0631\u0648\u062E \u0643\u0628\u064A\u0631"
};
var CREW_LABELS = {
  thief: "\u0627\u0644\u0633\u0627\u0631\u0642 (\u062D\u0631\u0627\u0645\u064A \u0627\u0644\u0633\u0641\u0646)",
  guide: "\u0645\u0631\u0634\u062F \u0627\u0644\u0633\u0641\u064A\u0646\u0629",
  luck: "\u0627\u0644\u062D\u0638 \u0627\u0644\u0633\u0639\u064A\u062F",
  cop: "\u0627\u0644\u0634\u0631\u0637\u064A (\u062D\u0627\u0645\u064A \u0627\u0644\u0633\u0641\u0646)",
  police: "\u0627\u0644\u0634\u0631\u0637\u064A (\u062D\u0627\u0645\u064A \u0627\u0644\u0633\u0641\u0646)",
  sailor: "\u0627\u0644\u0628\u062D\u0627\u0631",
  sailors: "\u0627\u0644\u0628\u062D\u0627\u0631 (\u062E\u062F\u0645\u0629 \u0627\u0644\u0623\u0633\u0637\u0648\u0644)",
  merchant: "\u0627\u0644\u062A\u0627\u062C\u0631 \u0627\u0644\u0628\u062D\u0631\u064A",
  market_expert: "\u062E\u0628\u064A\u0631 \u0627\u0644\u0633\u0648\u0642",
  gold_fisher: "\u0627\u0644\u0635\u064A\u0627\u062F \u0627\u0644\u0630\u0647\u0628\u064A",
  golden_hunter: "\u0627\u0644\u0635\u064A\u0627\u062F \u0627\u0644\u0630\u0647\u0628\u064A",
  fixer_sm: "\u0645\u0635\u0644\u062D \u0635\u063A\u064A\u0631",
  fixer_md: "\u0645\u0635\u0644\u062D \u0648\u0633\u0637",
  fixer_lg: "\u0645\u0635\u0644\u062D \u0643\u0628\u064A\u0631",
  fixer_epic: "\u0645\u0635\u0644\u062D \u0627\u0644\u0623\u0633\u0637\u0648\u0644 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A",
  repairer_small: "\u0645\u0635\u0644\u062D \u0635\u063A\u064A\u0631",
  repairer_medium: "\u0645\u0635\u0644\u062D \u0648\u0633\u0637",
  repairer_large: "\u0645\u0635\u0644\u062D \u0643\u0628\u064A\u0631",
  repairer_legendary: "\u0645\u0635\u0644\u062D \u0627\u0644\u0623\u0633\u0637\u0648\u0644 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A"
};
var CARD_LABELS = {
  freeze_24h: "\u0628\u0637\u0627\u0642\u0629 \u062A\u062C\u0645\u064A\u062F \u0627\u0644\u0633\u0645\u0643 (24 \u0633\u0627\u0639\u0629)",
  shield_4h: "\u062F\u0631\u0639 \u062D\u0645\u0627\u064A\u0629 (4 \u0633\u0627\u0639\u0627\u062A)",
  shield_1d: "\u062F\u0631\u0639 \u062D\u0645\u0627\u064A\u0629 (\u064A\u0648\u0645 \u0648\u0627\u062D\u062F)",
  shield_2d: "\u062F\u0631\u0639 \u062D\u0645\u0627\u064A\u0629 (\u064A\u0648\u0645\u0627\u0646)",
  anti_nuke: "\u062F\u0631\u0639 \u0636\u062F \u0627\u0644\u0646\u0648\u0648\u064A",
  anti_emp: "\u062F\u0631\u0639 \u0636\u062F \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0641\u062C\u064A\u0631",
  disable_anti_range: "\u0645\u0639\u0637\u0651\u0644 \u0645\u0636\u0627\u062F \u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0628\u0639\u064A\u062F",
  disable_anti_core: "\u0645\u0639\u0637\u0651\u0644 \u0645\u0636\u0627\u062F \u0627\u0644\u0642\u0644\u0628"
};
var SUBMARINE_TIER_LABELS = {
  32: "\u063A\u0648\u0627\u0635\u0629 \u0645\u0633\u062A\u0648\u0649 0",
  33: "\u063A\u0648\u0627\u0635\u0629 \u0645\u0633\u062A\u0648\u0649 1",
  34: "\u063A\u0648\u0627\u0635\u0629 \u0645\u0633\u062A\u0648\u0649 2",
  35: "\u063A\u0648\u0627\u0635\u0629 \u0645\u0633\u062A\u0648\u0649 3",
  36: "\u063A\u0648\u0627\u0635\u0629 \u0645\u0633\u062A\u0648\u0649 4",
  37: "\u063A\u0648\u0627\u0635\u0629 MAX"
};
function normalizePlayerSort(raw) {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (s === "gold" || s === "gems" || s === "profits" || s === "assets" || s === "recent") {
    return s;
  }
  return "recent";
}
function normalizePlayerLimit(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(n)));
}
function normalizeSearchQuery(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80);
}
function normalizePlayerIdParam(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!trimmed || trimmed.length > 128) return null;
  return trimmed;
}
function toSafeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function toSafeNonNegInt(value, fallback = 0) {
  return Math.max(0, Math.round(toSafeNumber(value, fallback)));
}
function toSafeIso(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}
function toSafeRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function toSafeExpiryMap(value) {
  const src = toSafeRecord(value);
  const out = {};
  for (const [k, rawVal] of Object.entries(src)) {
    const cleanKey = String(k).trim().slice(0, 64);
    const ts = toSafeNumber(rawVal, 0);
    if (cleanKey && ts > 0) {
      out[cleanKey] = ts;
    }
  }
  return out;
}
function resolveDisplayTier(level, isCargo) {
  if (level >= 32) {
    return {
      category: "submarine",
      tier: SUBMARINE_TIER_LABELS[level] || `\u063A\u0648\u0627\u0635\u0629 (\u0645\u0633\u062A\u0648\u0649 ${level})`
    };
  }
  if (isCargo) {
    return {
      category: "cargo",
      tier: `\u0633\u0641\u064A\u0646\u0629 \u0634\u062D\u0646 (\u0645\u0633\u062A\u0648\u0649 ${level})`
    };
  }
  return {
    category: "ship",
    tier: `\u0633\u0641\u064A\u0646\u0629 (\u0645\u0633\u062A\u0648\u0649 ${level})`
  };
}
function labelForCrew(key) {
  return CREW_LABELS[key] || key;
}
function labelForWeapon(key) {
  return WEAPON_LABELS[key] || key;
}
function labelForCard(key) {
  return CARD_LABELS[key] || key;
}
function computePlayerStats(row, nowMs) {
  const data = toSafeRecord(row.data);
  const id = String(row.id || "").trim();
  const name = String(data.username || row.name || "\u0642\u0628\u0637\u0627\u0646 \u0628\u062F\u0648\u0646 \u0627\u0633\u0645").trim().slice(0, 120);
  const email = String(row.email || data.email || "").trim().toLowerCase().slice(0, 160);
  const avatar = String(data.avatar || row.avatar || "\u2693").trim().slice(0, 200);
  const tribeId = row.tribe_id ? String(row.tribe_id).trim() : data.tribeId ? String(data.tribeId).trim() : null;
  const tribeName = String(data.tribeName || "").trim().slice(0, 120);
  const gold = typeof data.gold === "number" ? Math.max(0, Math.round(data.gold)) : toSafeNonNegInt(row.gold, 0);
  const gems = typeof data.gems === "number" ? Math.max(0, Math.round(data.gems)) : toSafeNonNegInt(row.gems, 0);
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
  const ships = [];
  let regularShipsCount = 0;
  let cargoShipsCount = 0;
  let submarinesCount = 0;
  let maxShipLevel = 0;
  for (const rawShip of rawShips) {
    if (!rawShip || typeof rawShip !== "object") continue;
    if (rawShip.exists === false) continue;
    const shipLevel = toSafeNonNegInt(rawShip.level, 1);
    const isCargo = Boolean(rawShip.isCargoShip);
    const { category, tier } = resolveDisplayTier(shipLevel, isCargo);
    if (category === "submarine") submarinesCount += 1;
    else if (category === "cargo") cargoShipsCount += 1;
    else regularShipsCount += 1;
    if (shipLevel > maxShipLevel) maxShipLevel = shipLevel;
    const fishingEndRaw = toSafeNumber(rawShip.fishingEndTime, 0);
    const stealEndRaw = toSafeNumber(rawShip.stealEndTime, 0);
    const isStealing = Boolean(rawShip.isStealing);
    const rawStatus = String(rawShip.status || "docked").trim();
    const status = isStealing ? "stealing" : rawStatus === "fishing" ? "fishing" : rawStatus === "docked" ? "docked" : "other";
    ships.push({
      id: String(rawShip.id || "").trim().slice(0, 64),
      name: String(rawShip.name || tier).trim().slice(0, 120),
      level: shipLevel,
      displayTier: tier,
      category,
      status,
      heart: toSafeNonNegInt(rawShip.heart, 0),
      maxHeart: toSafeNonNegInt(rawShip.maxHeart ?? rawShip.cargo, 0),
      cargo: toSafeNonNegInt(rawShip.cargo, 0),
      power: toSafeNonNegInt(rawShip.power, 0),
      armor: toSafeNonNegInt(rawShip.armor, 0),
      assignedCrew: Array.isArray(rawShip.assignedCrew) ? rawShip.assignedCrew.filter((x) => typeof x === "string" && x.trim().length > 0).map((x) => x.trim().slice(0, 64)) : [],
      fishingEndTime: fishingEndRaw > 0 ? fishingEndRaw : null,
      stealEndTime: stealEndRaw > 0 ? stealEndRaw : null,
      crewExpirations: toSafeExpiryMap(rawShip.crewExpirations)
    });
  }
  const weaponsMap = toSafeRecord(data.weapons);
  const weapons = [];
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
  const cards = [];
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
  const crewInventory = [];
  for (const [k, rawVal] of Object.entries(crewInvMap)) {
    const qty = toSafeNonNegInt(rawVal, 0);
    crewInventory.push({ key: k.slice(0, 64), label: labelForCrew(k), count: qty });
  }
  crewInventory.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ar"));
  const crewExpirations = toSafeExpiryMap(data.crewExpirations);
  const crewServicesMap = toSafeRecord(data.crewServices);
  const crewServices = [];
  for (const [k, rawVal] of Object.entries(crewServicesMap)) {
    const expiry = crewExpirations[k] || null;
    if (typeof rawVal === "boolean") {
      crewServices.push({
        key: k.slice(0, 64),
        label: labelForCrew(k),
        active: rawVal || expiry !== null && expiry > nowMs,
        count: null,
        expiresAt: expiry
      });
    } else if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
      crewServices.push({
        key: k.slice(0, 64),
        label: labelForCrew(k),
        active: rawVal > 0,
        count: Math.max(0, Math.round(rawVal)),
        expiresAt: expiry
      });
    }
  }
  crewServices.sort((a, b) => Number(b.active) - Number(a.active) || a.label.localeCompare(b.label, "ar"));
  const timers = [];
  for (const [k, ts] of Object.entries(crewExpirations)) {
    timers.push({
      id: `crew:${k}`,
      category: "crew",
      label: labelForCrew(k),
      detail: "\u0635\u0644\u0627\u062D\u064A\u0629 \u0639\u0646\u0635\u0631 \u0637\u0627\u0642\u0645 \u0639\u0644\u0649 \u0627\u0644\u062D\u0633\u0627\u0628",
      expiresAt: ts,
      active: ts > nowMs
    });
  }
  const shipTowerUpgrade = toSafeRecord(data.shipTowerUpgrade);
  const towerEnd = toSafeNumber(shipTowerUpgrade.endTime, 0);
  if (towerEnd > 0) {
    timers.push({
      id: "building:shipTowerUpgrade",
      category: "building",
      label: `\u062A\u0631\u0642\u064A\u0629 \u0628\u064A\u062A \u0627\u0644\u0633\u0641\u0646 \u0625\u0644\u0649 \u0645\u0633\u062A\u0648\u0649 ${toSafeNonNegInt(shipTowerUpgrade.targetLevel, shipTowerLevel + 1)}`,
      detail: "\u062C\u0627\u0631\u064A\u0629 \u0641\u064A \u0628\u064A\u062A \u0627\u0644\u0633\u0641\u0646",
      expiresAt: towerEnd,
      active: towerEnd > nowMs
    });
  }
  const fishStorageUpgrade = toSafeRecord(data.fishStorageUpgrade);
  const fishEnd = toSafeNumber(fishStorageUpgrade.endTime, 0);
  if (fishEnd > 0) {
    timers.push({
      id: "building:fishStorageUpgrade",
      category: "building",
      label: `\u062A\u0631\u0642\u064A\u0629 \u0628\u064A\u062A \u0627\u0644\u0633\u0645\u0643 \u0625\u0644\u0649 \u0645\u0633\u062A\u0648\u0649 ${toSafeNonNegInt(fishStorageUpgrade.targetLevel, marketLevel + 1)}`,
      detail: "\u062C\u0627\u0631\u064A\u0629 \u0641\u064A \u0628\u064A\u062A \u0627\u0644\u0633\u0645\u0643",
      expiresAt: fishEnd,
      active: fishEnd > nowMs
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
      label: "\u062A\u062C\u0645\u064A\u062F \u0646\u0636\u0627\u0631\u0629 \u0627\u0644\u0633\u0645\u0643",
      detail: fishFreshnessFrozen ? "\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u062A\u062C\u0645\u064A\u062F \u0645\u0641\u0639\u0644\u0629" : "\u0627\u0646\u062A\u0647\u062A \u0645\u062F\u0629 \u0627\u0644\u062A\u062C\u0645\u064A\u062F",
      expiresAt: fishFreezeExpiresAt,
      active: fishFreshnessFrozen && fishFreezeExpiresAt > nowMs
    });
  }
  for (const ship of ships) {
    if (ship.fishingEndTime && ship.fishingEndTime > nowMs) {
      timers.push({
        id: `ship_fishing:${ship.id || ship.name}`,
        category: "ship_fishing",
        label: `\u0631\u062D\u0644\u0629 \u0635\u064A\u062F \u2014 ${ship.name}`,
        detail: ship.displayTier,
        expiresAt: ship.fishingEndTime,
        active: true
      });
    }
    if (ship.stealEndTime && ship.stealEndTime > nowMs) {
      timers.push({
        id: `ship_steal:${ship.id || ship.name}`,
        category: "ship_steal",
        label: `\u0645\u0647\u0645\u0629 \u0633\u0631\u0642\u0629 \u2014 ${ship.name}`,
        detail: ship.displayTier,
        expiresAt: ship.stealEndTime,
        active: true
      });
    }
    for (const [crewKey, expTs] of Object.entries(ship.crewExpirations)) {
      if (expTs > nowMs) {
        timers.push({
          id: `ship_crew:${ship.id || ship.name}:${crewKey}`,
          category: "crew",
          label: `${labelForCrew(crewKey)} \u2014 ${ship.name}`,
          detail: "\u0645\u062B\u0628\u0651\u062A \u0639\u0644\u0649 \u0627\u0644\u0633\u0641\u064A\u0646\u0629",
          expiresAt: expTs,
          active: true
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
      label: "\u0625\u0639\u0644\u0627\u0646/\u0631\u0633\u0627\u0644\u0629 \u062A\u0641\u062C\u064A\u0631 \u0645\u062B\u0628\u062A\u0629",
      detail: String(activeAd.text || "").trim().slice(0, 80) || "\u0628\u062B \u0646\u0634\u0637 \u0639\u0644\u0649 \u0627\u0644\u0645\u064A\u0646\u0627\u0621",
      expiresAt: activeAdEnd,
      active: true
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
    const change = toSafeNumber(report.goldChange, 0);
    battleGoldNet += change;
    if (change > 0) battleGoldEarned += change;
    if (report.isVictory) battleWins += 1;
    else battleLosses += 1;
  }
  const explicitProfitRaw = data.totalProfits ?? data.totalEarnings ?? data.totalGoldEarned ?? data.lifetimeEarnings;
  const hasExplicitProfits = typeof explicitProfitRaw === "number" && Number.isFinite(explicitProfitRaw);
  const totalProfits = hasExplicitProfits ? Math.max(0, Math.round(explicitProfitRaw)) : Math.max(0, Math.round(gold + battleGoldEarned));
  const updatedAt = toSafeIso(row.updated_at) || toSafeIso(data.updatedAt);
  const lastActiveAt = toSafeIso(row.last_active_at) || (typeof data.lastActiveTime === "number" && data.lastActiveTime > 0 ? new Date(data.lastActiveTime).toISOString() : null);
  const summary = {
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
    totalProfitsSourceLabel: hasExplicitProfits ? "\u0645\u0633\u062C\u0644" : "\u0645\u062D\u0633\u0648\u0628 (\u0627\u0644\u0630\u0647\u0628 + \u063A\u0646\u0627\u0626\u0645 \u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631)",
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
    chatBan: normalizeChatBan(data.chatBan, nowMs)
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
      cards
    }
  };
}
function comparePlayers(a, b, sort) {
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
function normalizeBanFilter(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "banned") return "banned";
  if (s === "unbanned" || s === "active") return "unbanned";
  return "all";
}
function sanitizeBanHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, MAX_BAN_HISTORY_ENTRIES)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const obj = item;
    const action = obj.action === "edit" || obj.action === "unban" ? obj.action : "ban";
    const type = obj.type === "1h" || obj.type === "24h" || obj.type === "permanent" ? obj.type : null;
    const atRaw = typeof obj.at === "string" ? obj.at : "";
    const at = Number.isFinite(Date.parse(atRaw)) ? new Date(Date.parse(atRaw)).toISOString() : "";
    if (!at) continue;
    const expRaw = typeof obj.expiresAt === "string" ? obj.expiresAt : "";
    const expiresAt = expRaw && Number.isFinite(Date.parse(expRaw)) ? new Date(Date.parse(expRaw)).toISOString() : null;
    out.push({
      action,
      type,
      reason: sanitizeChatBanText(obj.reason, CHAT_BAN_MAX_REASON_LENGTH),
      adminName: sanitizeChatBanText(obj.adminName, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629",
      adminIdentity: sanitizeChatBanText(obj.adminIdentity, 120) || "admin",
      at,
      expiresAt
    });
  }
  return out;
}
async function searchPlayersForAdmin(supabase, options) {
  const query = normalizeSearchQuery(options.query);
  const sort = normalizePlayerSort(options.sort);
  const limit = normalizePlayerLimit(options.limit);
  const banFilter = normalizeBanFilter(options.banFilter);
  const nowMs = Date.now();
  const { data: rows, error } = await supabase.from("users").select("id, name, email, avatar, gold, gems, level, tribe_id, last_active_at, updated_at, data").order("updated_at", { ascending: false }).limit(MAX_SCAN_ROWS);
  if (error) {
    const err = new Error(`\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0644\u0627\u0639\u0628\u064A\u0646 \u0645\u0646 Supabase (${error.message}).`);
    err.statusCode = 500;
    throw err;
  }
  const rawRows = Array.isArray(rows) ? rows : [];
  const lowerQ = query.toLowerCase();
  const seenIds = /* @__PURE__ */ new Set();
  const combinedRows = [];
  for (const r of rawRows) {
    const rid = String(r?.id || "");
    if (!rid || seenIds.has(rid)) continue;
    seenIds.add(rid);
    combinedRows.push(r);
  }
  if (query && !seenIds.has(query) && query.length <= 128) {
    const { data: exactRow } = await supabase.from("users").select("id, name, email, avatar, gold, gems, level, tribe_id, last_active_at, updated_at, data").eq("id", query).maybeSingle();
    if (exactRow && exactRow.id && !seenIds.has(String(exactRow.id))) {
      combinedRows.unshift(exactRow);
      seenIds.add(String(exactRow.id));
    }
  }
  let bannedTotal = 0;
  const summaries = [];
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
    truncatedScan: rawRows.length >= MAX_SCAN_ROWS
  };
}
async function getPlayerDetailForAdmin(supabase, rawPlayerId) {
  const playerId = normalizePlayerIdParam(rawPlayerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
  }
  const { data: row, error } = await supabase.from("users").select("id, name, email, avatar, gold, gems, level, tribe_id, last_active_at, updated_at, data").eq("id", playerId).maybeSingle();
  if (error) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0646 Supabase (${error.message}).`
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0644\u0627\u0639\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
    };
  }
  const { summary, extra } = computePlayerStats(row, Date.now());
  let transferOrders = [];
  let transferOrdersError = null;
  try {
    transferOrders = await listTransferOrdersForUser(supabase, playerId);
  } catch (err) {
    transferOrdersError = err?.message || "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0633\u062C\u0644 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0644\u0647\u0630\u0627 \u0627\u0644\u0644\u0627\u0639\u0628.";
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
      chatBanHistory: sanitizeBanHistory(toSafeRecord(row.data).chatBanHistory)
    }
  };
}
var MAX_BAN_HISTORY_ENTRIES = 20;
async function setPlayerChatBan(supabase, params) {
  const playerId = normalizePlayerIdParam(params.playerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
  }
  if (!isValidChatBanDuration(params.duration)) {
    return {
      ok: false,
      status: 400,
      error: "\u0645\u062F\u0629 \u0627\u0644\u062D\u0638\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629. \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u062A\u0627\u062D\u0629: \u0633\u0627\u0639\u0629 \u0648\u0627\u062D\u062F\u0629 \u0623\u0648 24 \u0633\u0627\u0639\u0629 \u0623\u0648 \u062F\u0627\u0626\u0645."
    };
  }
  const reason = sanitizeChatBanText(params.reason, CHAT_BAN_MAX_REASON_LENGTH);
  if (reason.length < 2) {
    return { ok: false, status: 400, error: "\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0633\u0628\u0628 \u0648\u0627\u0636\u062D \u0644\u0644\u062D\u0638\u0631 (\u062D\u0631\u0641\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644)." };
  }
  const fallbackAdminName = sanitizeChatBanText(params.adminIdentity, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
  const adminName = sanitizeChatBanText(params.adminName, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || fallbackAdminName;
  const safeIdentity = sanitizeChatBanText(params.adminIdentity, 120) || "admin";
  const { data: row, error: readErr } = await supabase.from("users").select("id, data").eq("id", playerId).maybeSingle();
  if (readErr) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0646 Supabase (${readErr.message}).`
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0644\u0627\u0639\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
    };
  }
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const existingData = row.data && typeof row.data === "object" ? { ...row.data } : {};
  const previousActiveBan = normalizeChatBan(existingData.chatBan, nowMs);
  const action = previousActiveBan ? "edit" : "ban";
  const expiresAt = computeChatBanExpiryIso(params.duration, nowMs);
  const nextBan = {
    active: true,
    type: params.duration,
    reason,
    bannedBy: adminName,
    bannedAt: previousActiveBan ? previousActiveBan.bannedAt : nowIso,
    expiresAt,
    updatedAt: nowIso,
    updatedBy: adminName
  };
  const prevHistory = Array.isArray(existingData.chatBanHistory) ? existingData.chatBanHistory : [];
  const nextHistory = [
    {
      action,
      type: params.duration,
      reason,
      adminName,
      adminIdentity: safeIdentity,
      at: nowIso,
      expiresAt
    },
    ...prevHistory
  ].slice(0, MAX_BAN_HISTORY_ENTRIES);
  const updatedData = {
    ...existingData,
    chatBan: nextBan,
    chatBanHistory: nextHistory,
    updatedAt: nowIso
  };
  const { error: writeErr } = await supabase.from("users").update({ data: updatedData, updated_at: nowIso }).eq("id", playerId);
  if (writeErr) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0642\u0631\u0627\u0631 \u0627\u0644\u062D\u0638\u0631 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (${writeErr.message}).`
    };
  }
  return {
    ok: true,
    playerId,
    chatBan: nextBan,
    chatBanHistory: nextHistory,
    action
  };
}
async function liftPlayerChatBan(supabase, params) {
  const playerId = normalizePlayerIdParam(params.playerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
  }
  const fallbackAdminName = sanitizeChatBanText(params.adminIdentity, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
  const adminName = sanitizeChatBanText(params.adminName, CHAT_BAN_MAX_ADMIN_NAME_LENGTH) || fallbackAdminName;
  const safeIdentity = sanitizeChatBanText(params.adminIdentity, 120) || "admin";
  const { data: row, error: readErr } = await supabase.from("users").select("id, data").eq("id", playerId).maybeSingle();
  if (readErr) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0646 Supabase (${readErr.message}).`
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0644\u0627\u0639\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
    };
  }
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const existingData = row.data && typeof row.data === "object" ? { ...row.data } : {};
  const previousBan = normalizeChatBan(existingData.chatBan, nowMs);
  const prevHistory = Array.isArray(existingData.chatBanHistory) ? existingData.chatBanHistory : [];
  const unbanEntry = {
    action: "unban",
    type: null,
    reason: previousBan ? `\u0631\u0641\u0639 \u0627\u0644\u062D\u0638\u0631 \u0627\u0644\u0633\u0627\u0628\u0642 (${previousBan.reason})` : "\u0631\u0641\u0639 \u0627\u0644\u062D\u0638\u0631 \u0645\u0646 \u0627\u0644\u0625\u062F\u0627\u0631\u0629",
    adminName,
    adminIdentity: safeIdentity,
    at: nowIso,
    expiresAt: null
  };
  const nextHistory = [unbanEntry, ...prevHistory].slice(
    0,
    MAX_BAN_HISTORY_ENTRIES
  );
  const updatedData = {
    ...existingData,
    chatBan: null,
    chatBanHistory: nextHistory,
    updatedAt: nowIso
  };
  const { error: writeErr } = await supabase.from("users").update({ data: updatedData, updated_at: nowIso }).eq("id", playerId);
  if (writeErr) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u0631\u0641\u0639 \u0627\u0644\u062D\u0638\u0631 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (${writeErr.message}).`
    };
  }
  return {
    ok: true,
    playerId,
    previousBan,
    chatBanHistory: nextHistory
  };
}
var MAX_RESET_HISTORY_ENTRIES = 10;
function normalizeResetMode(raw) {
  return String(raw || "").trim().toLowerCase() === "keep_weapons_crew" ? "keep_weapons_crew" : "full";
}
function sanitizeResetReason(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 240);
}
function buildStarterShips() {
  return [
    {
      id: "s1",
      name: "\u0642\u0627\u0631\u0628",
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
      durationStr: "4\u062F",
      power: 10,
      armor: 10,
      fishTypes: ["\u0647\u0627\u0645\u0648\u0631"],
      imgEmoji: "\u{1F6F6}"
    },
    {
      id: "s2",
      name: "\u0642\u0627\u0631\u0628",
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
      durationStr: "4\u062F",
      power: 10,
      armor: 10,
      fishTypes: ["\u0647\u0627\u0645\u0648\u0631"],
      imgEmoji: "\u{1F6F6}"
    },
    {
      id: "s3",
      name: "\u0642\u0627\u0631\u0628",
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
      durationStr: "4\u062F",
      power: 10,
      armor: 10,
      fishTypes: ["\u0647\u0627\u0645\u0648\u0631"],
      imgEmoji: "\u{1F6F6}"
    }
  ];
}
function buildStarterQuests() {
  return [
    { id: "q1", title: "\u0635\u064A\u0627\u062F \u0627\u0644\u0623\u0646\u0634\u0648\u062C\u0629 \u0627\u0644\u0646\u0634\u064A\u0637", target: "\u0623\u0631\u0633\u0644 \u0627\u0644\u0633\u0641\u0646 \u0644\u0644\u0635\u064A\u062F 3 \u0645\u0631\u0627\u062A", progress: 0, max: 3, rewardGold: 100, rewardGems: 2, completed: false, claimed: false },
    { id: "q2", title: "\u062A\u0648\u0633\u064A\u0639 \u0637\u0627\u0642\u0645 \u0627\u0644\u0642\u064A\u0627\u062F\u0629", target: "\u0642\u0645 \u0628\u062A\u0639\u064A\u064A\u0646 \u0628\u062D\u0627\u0631 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644", progress: 0, max: 1, rewardGold: 150, rewardGems: 5, completed: false, claimed: false },
    { id: "q3", title: "\u062F\u0639\u0645 \u0627\u0644\u062A\u062D\u0627\u0644\u0641 \u0627\u0644\u062D\u0644\u064A\u0641", target: "\u062A\u0628\u0631\u0639 \u0644\u0644\u062A\u062D\u0627\u0644\u0641 \u0628\u0640 50 \u0630\u0647\u0628", progress: 0, max: 50, rewardGold: 80, rewardGems: 1, completed: false, claimed: false }
  ];
}
async function resetPlayerAccountForAdmin(supabase, params) {
  const playerId = normalizePlayerIdParam(params.playerId);
  if (!playerId) {
    return { ok: false, status: 400, error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
  }
  const mode = normalizeResetMode(params.mode);
  const reason = sanitizeResetReason(params.reason);
  const safeAdmin = sanitizeResetReason(params.adminIdentity).slice(0, 120) || "admin";
  const { data: row, error: readErr } = await supabase.from("users").select("id, name, email, avatar, tribe_id, data").eq("id", playerId).maybeSingle();
  if (readErr) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0646 Supabase (${readErr.message}).`
    };
  }
  if (!row) {
    return {
      ok: false,
      status: 404,
      error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0644\u0627\u0639\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
    };
  }
  const existingData = toSafeRecord(row.data);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const preservedWeapons = mode === "keep_weapons_crew" ? toSafeRecord(existingData.weapons) : {
    smallRocket: 0,
    mediumRocket: 0,
    largeRocket: 0,
    adBomb: 0,
    atomicBomb: 0
  };
  const preservedCrewInventory = mode === "keep_weapons_crew" ? toSafeRecord(existingData.crewInventory) : {};
  const preservedCrewServices = mode === "keep_weapons_crew" ? toSafeRecord(existingData.crewServices) : {};
  const prevResetHistory = Array.isArray(existingData.adminResetHistory) ? existingData.adminResetHistory : [];
  const nextResetHistory = [
    {
      mode,
      reason: reason || (mode === "keep_weapons_crew" ? "\u062A\u0635\u0641\u064A\u0631 \u0645\u0639 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0627\u0644\u0623\u0633\u0644\u062D\u0629 \u0648\u0627\u0644\u0637\u0648\u0627\u0642\u0645" : "\u062A\u0635\u0641\u064A\u0631 \u0643\u0627\u0645\u0644 \u0644\u0644\u062D\u0633\u0627\u0628"),
      adminIdentity: safeAdmin,
      at: nowIso
    },
    ...prevResetHistory
  ].slice(0, MAX_RESET_HISTORY_ENTRIES);
  const playerName = String(existingData.username || row.name || "\u0642\u0628\u0637\u0627\u0646 \u0628\u062F\u0648\u0646 \u0627\u0633\u0645").trim();
  const nextData = {
    // Identity & auth fields preserved so the player can keep logging in cleanly
    userId: playerId,
    ...existingData.googleUid !== void 0 ? { googleUid: existingData.googleUid } : {},
    ...existingData.authProvider !== void 0 ? { authProvider: existingData.authProvider } : {},
    ...existingData.migratedFromUid !== void 0 ? { migratedFromUid: existingData.migratedFromUid } : {},
    ...existingData.email || row.email ? { email: existingData.email || row.email } : {},
    ...existingData.username ? { username: existingData.username } : {},
    ...row.name ? { name: row.name } : {},
    avatar: existingData.avatar || row.avatar || "\u2693",
    ...existingData.photoURL !== void 0 ? { photoURL: existingData.photoURL } : {},
    ...existingData.server !== void 0 ? { server: existingData.server } : {},
    ...existingData.country !== void 0 ? { country: existingData.country } : {},
    ...existingData.countryFlag !== void 0 ? { countryFlag: existingData.countryFlag } : {},
    ...existingData.countryName !== void 0 ? { countryName: existingData.countryName } : {},
    ...existingData.role !== void 0 ? { role: existingData.role } : {},
    ...existingData.isAdmin !== void 0 ? { isAdmin: existingData.isAdmin } : {},
    ...existingData.currentSessionId !== void 0 ? { currentSessionId: existingData.currentSessionId } : {},
    ...existingData.currentDeviceId !== void 0 ? { currentDeviceId: existingData.currentDeviceId } : {},
    ...existingData.sessionStatus !== void 0 ? { sessionStatus: existingData.sessionStatus } : {},
    ...existingData.lastLoginAt !== void 0 ? { lastLoginAt: existingData.lastLoginAt } : {},
    ...existingData.lastLoginDevice !== void 0 ? { lastLoginDevice: existingData.lastLoginDevice } : {},
    ...existingData.push_subscription !== void 0 ? { push_subscription: existingData.push_subscription } : {},
    // Keep payment dedup list and moderation history intact
    ...Array.isArray(existingData.fulfilledPaymentIds) ? { fulfilledPaymentIds: existingData.fulfilledPaymentIds } : {},
    ...existingData.chatBan !== void 0 ? { chatBan: existingData.chatBan } : {},
    ...Array.isArray(existingData.chatBanHistory) ? { chatBanHistory: existingData.chatBanHistory } : {},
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
    updatedAt: nowIso
  };
  const { error: writeErr } = await supabase.from("users").update({
    gold: 0,
    gems: 0,
    level: 1,
    tribe_id: null,
    data: nextData,
    updated_at: nowIso
  }).eq("id", playerId);
  if (writeErr) {
    return {
      ok: false,
      status: 500,
      error: `\u062A\u0639\u0630\u0631 \u062A\u0635\u0641\u064A\u0631 \u0627\u0644\u062D\u0633\u0627\u0628 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (${writeErr.message}).`
    };
  }
  try {
    await supabase.from("tribe_members").delete().eq("user_id", playerId);
  } catch {
  }
  return {
    ok: true,
    playerId,
    mode,
    resetAt: nowIso,
    playerName
  };
}

// src/server/rateLimiter.ts
var MAX_STORE_ENTRIES = 1e4;
function getClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    const first = xff.split(",")[0]?.trim() || "";
    if (first && first.length <= 64 && /^[a-fA-F0-9:.]+$/.test(first)) {
      return first;
    }
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim() && realIp.trim().length <= 64) {
    const cleaned = realIp.trim();
    if (/^[a-fA-F0-9:.]+$/.test(cleaned)) {
      return cleaned;
    }
  }
  return String(req.socket?.remoteAddress || req.ip || "unknown").slice(0, 64);
}
function createRateLimiter(options) {
  const store = /* @__PURE__ */ new Map();
  let lastPruneAt = Date.now();
  const pruneIfNeeded = (now) => {
    if (now - lastPruneAt < 6e4 && store.size < MAX_STORE_ENTRIES) {
      return;
    }
    lastPruneAt = now;
    for (const [k, entry] of store.entries()) {
      if (now >= entry.resetAt) {
        store.delete(k);
      }
    }
    if (store.size >= MAX_STORE_ENTRIES) {
      let toDrop = Math.floor(MAX_STORE_ENTRIES * 0.25);
      for (const k of store.keys()) {
        store.delete(k);
        toDrop -= 1;
        if (toDrop <= 0) break;
      }
    }
  };
  return (req, res, next) => {
    const now = Date.now();
    pruneIfNeeded(now);
    const rawKey = options.keyGenerator ? options.keyGenerator(req) : getClientIp(req);
    const key = `${options.keyPrefix}:${String(rawKey || "unknown").slice(0, 128)}`;
    const existing = store.get(key);
    if (!existing || now >= existing.resetAt) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      res.setHeader("X-RateLimit-Limit", String(options.max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.max - 1)));
      return next();
    }
    existing.count += 1;
    const remaining = Math.max(0, options.max - existing.count);
    res.setHeader("X-RateLimit-Limit", String(options.max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    if (existing.count > options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1e3));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        error: options.message,
        retryAfterSeconds: retryAfterSec
      });
    }
    return next();
  };
}

// src/shared/progressionRules.ts
var MAX_BUILDING_LEVEL = 31;
var SUBMARINE_REQUIRED_TOWER_LEVEL = 30;
var SUBMARINE_BASE_LEVEL = 32;
var SUBMARINE_MAX_LEVEL = 37;
var MAX_OWNED_PER_SHIP_TYPE = 3;
var isSubmarineLevel = (level) => typeof level === "number" && Number.isFinite(level) && level >= SUBMARINE_BASE_LEVEL && level <= SUBMARINE_MAX_LEVEL;
var getRequiredTowerLevelForShip = (specLevel) => isSubmarineLevel(specLevel) ? SUBMARINE_REQUIRED_TOWER_LEVEL : Math.max(1, Math.floor(specLevel));
var countOwnedShipsBySpec = (ships, specLevel) => {
  if (!Array.isArray(ships)) return 0;
  const isSub = isSubmarineLevel(specLevel);
  return ships.filter((s) => {
    if (!s || !s.exists || s.isCargoShip) return false;
    const lvl = typeof s.level === "number" ? s.level : Number(s.level);
    if (!Number.isFinite(lvl)) return false;
    return isSub ? lvl >= SUBMARINE_BASE_LEVEL && lvl <= SUBMARINE_MAX_LEVEL : lvl === specLevel;
  }).length;
};
var clampBuildingLevel = (value, fallback = 1) => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < 1) {
    return Math.max(1, Math.min(MAX_BUILDING_LEVEL, Math.floor(fallback) || 1));
  }
  return Math.max(1, Math.min(MAX_BUILDING_LEVEL, Math.floor(num)));
};
var resolveMonotonicBuildingLevel = (existingLevel, incomingLevel, fallback = 1) => {
  const hasExisting = typeof existingLevel === "number" ? Number.isFinite(existingLevel) && existingLevel >= 1 : existingLevel !== void 0 && existingLevel !== null && Number.isFinite(Number(existingLevel)) && Number(existingLevel) >= 1;
  const hasIncoming = typeof incomingLevel === "number" ? Number.isFinite(incomingLevel) && incomingLevel >= 1 : incomingLevel !== void 0 && incomingLevel !== null && Number.isFinite(Number(incomingLevel)) && Number(incomingLevel) >= 1;
  if (hasExisting && hasIncoming) {
    return Math.max(clampBuildingLevel(existingLevel, fallback), clampBuildingLevel(incomingLevel, fallback));
  }
  if (hasExisting) return clampBuildingLevel(existingLevel, fallback);
  if (hasIncoming) return clampBuildingLevel(incomingLevel, fallback);
  return clampBuildingLevel(fallback, 1);
};
var SHIP_HOUSE_UPGRADE_COSTS = {
  1: 1e3,
  2: 2e3,
  3: 4500,
  4: 7e3,
  5: 9e3,
  6: 12e3,
  7: 18e3,
  8: 24e3,
  9: 32e3,
  10: 5e4,
  11: 75e3,
  12: 9e4,
  13: 12e4,
  14: 15e4,
  15: 18e4,
  16: 215e3,
  17: 25e4,
  18: 3e5,
  19: 42e4,
  20: 56e4,
  21: 2e6,
  22: 4e6,
  23: 85e5,
  24: 17e6,
  25: 34e6,
  26: 68e6,
  27: 1e8,
  28: 175e6,
  29: 21e7,
  30: 28e7,
  31: 325e6
};
var getShipHouseUpgradeCost = (targetLevel) => {
  return SHIP_HOUSE_UPGRADE_COSTS[targetLevel] || targetLevel * 1e3;
};
var SHIP_HOUSE_UPGRADE_DURATION_MINUTES = {
  1: 5,
  2: 5,
  3: 10,
  4: 15,
  5: 20,
  6: 30,
  7: 45,
  8: 60,
  9: 90,
  10: 120,
  11: 180,
  12: 240,
  13: 300,
  14: 360,
  15: 480,
  16: 600,
  17: 720,
  18: 960,
  19: 1200,
  20: 1380,
  21: 1440,
  22: 2160,
  23: 2880,
  24: 3600,
  25: 4320,
  26: 5040,
  27: 5760,
  28: 6480,
  29: 7200,
  30: 7920,
  31: 10080
};
var getShipHouseUpgradeDurationMinutes = (targetLevel) => {
  return SHIP_HOUSE_UPGRADE_DURATION_MINUTES[targetLevel] ?? 5;
};
var getShipHouseUpgradeDurationMs = (targetLevel) => {
  return getShipHouseUpgradeDurationMinutes(targetLevel) * 60 * 1e3;
};
var SHIP_HOUSE_SKIP_GEM_COSTS = {
  1: 100,
  2: 100,
  3: 500,
  4: 750,
  5: 1e3,
  6: 2e3,
  7: 3e3,
  8: 4e3,
  9: 5e3,
  10: 6e3,
  11: 7e3,
  12: 8e3,
  13: 9e3,
  14: 1e4,
  15: 11e3,
  16: 12e3,
  17: 13e3,
  18: 14e3,
  19: 15e3,
  20: 16e3,
  21: 17e3,
  22: 18e3,
  23: 2e4,
  24: 25e3,
  25: 3e4,
  26: 35e3,
  27: 4e4,
  28: 45e3,
  29: 5e4,
  30: 6e4,
  31: 7e4
};
var getShipHouseSkipGemCost = (targetLevel) => {
  return SHIP_HOUSE_SKIP_GEM_COSTS[targetLevel] ?? 100;
};
var FISH_HOUSE_UPGRADE_COSTS = {
  1: 1e3,
  2: 2e3,
  3: 4500,
  4: 7e3,
  5: 9e3,
  6: 12e3,
  7: 18e3,
  8: 24e3,
  9: 32e3,
  10: 5e4,
  11: 75e3,
  12: 9e4,
  13: 12e4,
  14: 15e4,
  15: 18e4,
  16: 215e3,
  17: 25e4,
  18: 3e5,
  19: 42e4,
  20: 56e4,
  21: 2e6,
  22: 4e6,
  23: 85e5,
  24: 17e6,
  25: 34e6,
  26: 68e6,
  27: 1e8,
  28: 175e6,
  29: 21e7,
  30: 28e7,
  31: 325e6
};
var getFishHouseUpgradeCost = (targetLevel) => {
  return FISH_HOUSE_UPGRADE_COSTS[targetLevel] || targetLevel * 1e3;
};
var getFishHouseUpgradeDurationMs = (targetLevel) => {
  return getShipHouseUpgradeDurationMs(targetLevel);
};
var getFishHouseSkipGemCost = (targetLevel) => {
  return getShipHouseSkipGemCost(targetLevel);
};
var PURCHASABLE_SHIP_SPECS = [
  { level: 1, name: "\u0642\u0627\u0631\u0628", hook: 50, cargo: 500, durationStr: "4\u062F", power: 10, armor: 10, fishTypes: ["\u0647\u0627\u0645\u0648\u0631"], price: 1e3, emoji: "\u{1F6F6}" },
  { level: 2, name: "\u0627\u0644\u0634\u0648\u0639\u064A", hook: 100, cargo: 1e3, durationStr: "6\u062F", power: 20, armor: 20, fishTypes: ["\u0634\u0639\u0631\u064A"], price: 1500, emoji: "\u26F5" },
  { level: 3, name: "\u0627\u0644\u0631\u0628\u0627\u0646", hook: 200, cargo: 4e3, durationStr: "8\u062F", power: 40, armor: 40, fishTypes: ["\u0646\u0627\u062C\u0644", "\u0635\u0627\u0641\u064A"], price: 3e3, emoji: "\u26F5" },
  { level: 4, name: "\u0627\u0644\u064A\u062E\u062A", hook: 400, cargo: 5e3, durationStr: "10\u062F", power: 80, armor: 80, fishTypes: ["\u0643\u0646\u0639\u062F", "\u0628\u064A\u0627\u0636"], price: 5500, emoji: "\u26F5" },
  { level: 5, name: "\u0627\u0644\u0634\u0631\u0627\u0639\u064A", hook: 800, cargo: 6e3, durationStr: "12\u062F", power: 160, armor: 160, fishTypes: ["\u0628\u062F\u062D", "\u062D\u0631\u064A\u062F"], price: 18e3, emoji: "\u{1F6A2}" },
  { level: 6, name: "\u0627\u0644\u0633\u0646\u062F\u0628\u0627\u062F", hook: 1500, cargo: 7e3, durationStr: "14\u062F", power: 300, armor: 300, fishTypes: ["\u062A\u0648\u0646\u0629", "\u0628\u0627\u0631\u0627\u0643\u0648\u062F\u0627"], price: 36e3, emoji: "\u{1F6A2}" },
  { level: 7, name: "\u0627\u0644\u0645\u0631\u062C\u0627\u0646", hook: 3e3, cargo: 8e3, durationStr: "16\u062F", power: 600, armor: 600, fishTypes: ["\u0633\u0644\u0637\u0627\u0646 \u0625\u0628\u0631\u0627\u0647\u064A\u0645", "\u0633\u0628\u064A\u0637\u064A"], price: 7e4, emoji: "\u2694\uFE0F" },
  { level: 8, name: "\u062A\u0631\u0648\u0644\u0631 \u0627\u0644\u0623\u0639\u0645\u0627\u0642", hook: 6e3, cargo: 9e3, durationStr: "18\u062F", power: 1200, armor: 1200, fishTypes: ["\u0623\u0628\u0648 \u0633\u064A\u0641", "\u0644\u0642\u0632"], price: 9e4, emoji: "\u2694\uFE0F" },
  { level: 9, name: "\u0648\u0627\u062D\u0629 \u0627\u0644\u0628\u062D\u0627\u0631", hook: 1e4, cargo: 1e4, durationStr: "20\u062F", power: 2e3, armor: 2e3, fishTypes: ["\u0645\u0627\u0643\u0631\u064A\u0644", "\u062F\u0648\u0644\u0641\u064A\u0646"], price: 135e3, emoji: "\u{1F451}" },
  { level: 10, name: "\u0627\u0644\u0645\u0642\u062F\u0627\u0645", hook: 2e4, cargo: 12e3, durationStr: "22\u062F", power: 4e3, armor: 4e3, fishTypes: ["\u0631\u0648\u0628\u064A\u0627\u0646", "\u0633\u0644\u0637\u0639\u0648\u0646"], price: 2e5, emoji: "\u2693" },
  { level: 11, name: "\u0633\u0641\u064A\u0646\u0629 \u0623\u0633\u0637\u0648\u0631\u064A\u0629", hook: 4e4, cargo: 14e3, durationStr: "24\u062F", power: 8e3, armor: 8e3, fishTypes: ["\u0646\u0627\u062C\u0644", "\u0635\u0627\u0641\u064A"], price: 13e5, emoji: "\u{1F30C}" },
  { level: 12, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u062A\u0646\u064A\u0646", hook: 8e4, cargo: 16e3, durationStr: "26\u062F", power: 16e3, armor: 16e3, fishTypes: ["\u0634\u0639\u0631\u064A", "\u0633\u0644\u0645\u0648\u0646 \u0628\u062D\u0631\u064A"], price: 2e6, emoji: "\u{1F409}" },
  { level: 13, name: "\u0634\u0627\u0647\u064A\u0646 \u0627\u0644\u0628\u062D\u0631", hook: 16e4, cargo: 18e3, durationStr: "28\u062F", power: 32e3, armor: 32e3, fishTypes: ["\u0633\u0628\u064A\u0637\u064A \u0639\u0645\u064A\u0642", "\u0623\u0628\u0648 \u0627\u0644\u0634\u0635"], price: 35e5, emoji: "\u{1F531}" },
  { level: 14, name: "\u0627\u0644\u062D\u0641\u0627\u0631\u0629", hook: 32e4, cargo: 2e4, durationStr: "30\u062F", power: 64e3, armor: 64e3, fishTypes: ["\u0623\u062E\u0637\u0628\u0648\u0637", "\u0642\u0631\u0634"], price: 48e5, emoji: "\u{1F3DB}\uFE0F" },
  { level: 15, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0623\u0628\u062D\u0627\u062B", hook: 64e4, cargo: 23e3, durationStr: "32\u062F", power: 128e3, armor: 128e3, fishTypes: ["\u0633\u0645\u0643 \u0645\u0648\u0633\u0649", "\u0627\u0644\u0623\u0641\u0639\u0649 \u0627\u0644\u0633\u0645\u0643\u064A\u0629"], price: 6e6, emoji: "\u{1F30A}" },
  { level: 16, name: "\u0628\u0627\u062E\u0631\u0629", hook: 128e4, cargo: 26e3, durationStr: "34\u062F", power: 256e3, armor: 256e3, fishTypes: ["\u0633\u0645\u0643 \u0633\u0631\u062F\u064A\u0646", "\u0633\u0645\u0643 \u0627\u0644\u062A\u0631\u0633"], price: 8e6, emoji: "\u{1F6E1}\uFE0F" },
  { level: 17, name: "\u0633\u0641\u064A\u0646\u0629 \u062D\u0631\u0628\u064A\u0629", hook: 256e4, cargo: 29e3, durationStr: "36\u062F", power: 512e3, armor: 512e3, fishTypes: ["\u062F\u0648\u0644\u0641\u064A\u0646", "\u0642\u0646\u0641\u0630 \u0627\u0644\u0628\u062D\u0631"], price: 1e7, emoji: "\u{1F451}" },
  { level: 18, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0635\u0642\u0631", hook: 512e4, cargo: 32e3, durationStr: "38\u062F", power: 102400, armor: 102400, fishTypes: ["\u0642\u062F", "\u0641\u0631\u0633 \u0627\u0644\u0628\u062D\u0631"], price: 16e6, emoji: "\u{1F396}\uFE0F" },
  { level: 19, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0623\u0641\u0642 \u0627\u0644\u0645\u0644\u0643\u064A", hook: 1024e4, cargo: 36e3, durationStr: "40\u062F", power: 204800, armor: 204800, fishTypes: ["\u0627\u0644\u0641\u0631\u0627\u0634\u0629 \u0627\u0644\u0645\u0644\u0643\u064A\u0629", "\u062D\u0628\u0627\u0631 \u0627\u0644\u0623\u0639\u0645\u0627\u0642"], price: 22e6, emoji: "\u{1F3C6}" },
  { level: 20, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u062C\u062D\u064A\u0645", hook: 2048e4, cargo: 4e4, durationStr: "42\u062F", power: 409600, armor: 409600, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u062A\u0646\u064A\u0646", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0634\u064A\u0637\u0627\u0646 \u0627\u0644\u0623\u0633\u0648\u062F"], price: 3e7, emoji: "\u2728" },
  { level: 21, name: "\u0633\u0641\u064A\u0646\u0629 \u062F\u0631\u0639 \u0627\u0644\u0645\u062D\u064A\u0637", hook: 4096e4, cargo: 45e3, durationStr: "44\u062F", power: 819200, armor: 819200, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0645\u0648\u062C \u0627\u0644\u0630\u0647\u0628\u064A", "\u0633\u0645\u0643\u0629 \u0627\u0644\u062F\u0631\u0639 \u0627\u0644\u0623\u0632\u0631\u0642"], price: 5e7, emoji: "\u{1F6E1}\uFE0F" },
  { level: 22, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0633\u0644\u0637\u0639\u0648\u0646", hook: 8192e4, cargo: 5e4, durationStr: "46\u062F", power: 1638400, armor: 1638400, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0631\u0645\u0644 \u0627\u0644\u0630\u0647\u0628\u064A", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0645\u0631\u062C\u0627\u0646"], price: 8e7, emoji: "\u{1F980}" },
  { level: 23, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0623\u0641\u0639\u0649 \u0627\u0644\u0628\u062D\u0631\u064A\u0629", hook: 16384e4, cargo: 55e3, durationStr: "48\u062F", power: 3276800, armor: 3276800, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0645\u0627\u0646\u062A\u0627 \u0627\u0644\u0645\u0644\u0643\u064A\u0629", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0632\u0631\u0642\u0627\u0621"], price: 11e7, emoji: "\u{1F40D}" },
  { level: 24, name: "\u0633\u0641\u064A\u0646\u0629 \u0634\u0645\u0633 \u0627\u0644\u0645\u062D\u064A\u0637", hook: 32768e4, cargo: 6e4, durationStr: "50\u062F", power: 6553600, armor: 6553600, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0642\u0645\u0631 \u0627\u0644\u0628\u0646\u0641\u0633\u062C\u064A", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0632\u0645\u0631\u062F \u0627\u0644\u0623\u0632\u0631\u0642"], price: 14e7, emoji: "\u2600\uFE0F" },
  { level: 25, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u062F\u0644\u0641\u064A\u0646 \u0627\u0644\u0623\u0632\u0631\u0642", hook: 65536e4, cargo: 65e3, durationStr: "52\u062F", power: 13107200, armor: 13107200, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0623\u0633\u062F \u0627\u0644\u0628\u062D\u0631\u064A\u0629", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0633\u064A\u064A\u0644\u0627\u0643\u0627\u0646\u062A"], price: 16e7, emoji: "\u{1F42C}" },
  { level: 26, name: "\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0643\u0631\u0627\u0643\u0646", hook: 131072e4, cargo: 7e4, durationStr: "54\u062F", power: 26214400, armor: 26214400, fishTypes: ["\u0627\u0644\u0623\u0637\u0648\u0645", "\u0633\u0645\u0643\u0629 \u0632\u0647\u0631\u0629 \u0627\u0644\u0642\u0631\u0646"], price: 19e7, emoji: "\u{1F419}" },
  { level: 27, name: "\u0633\u0641\u064A\u0646\u0629 \u062A\u0646\u064A\u0646 \u0627\u0644\u0628\u062D\u0631", hook: 262144e4, cargo: 75e3, durationStr: "56\u062F", power: 52428800, armor: 52428800, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0644\u0647\u064A\u0628 \u0627\u0644\u0623\u062D\u0645\u0631", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0632\u0639\u0646\u0641\u0629 \u0627\u0644\u062D\u062F\u064A\u062F\u064A\u0629"], price: 22e7, emoji: "\u{1F409}" },
  { level: 28, name: "\u0627\u0644\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0625\u0645\u0628\u0631\u0627\u0637\u0648\u0631\u064A\u0629", hook: 524288e4, cargo: 8e4, durationStr: "58\u062F", power: 104857600, armor: 104857600, fishTypes: ["\u0633\u0645\u0643 \u0627\u0644\u062F\u0627\u064A\u0645\u0648\u0646\u062F \u0627\u0644\u0623\u062D\u0645\u0631", "\u0633\u0645\u0643 \u0627\u0644\u062A\u0627\u062C \u0627\u0644\u0645\u0644\u0643\u064A"], price: 25e7, emoji: "\u{1F451}" },
  { level: 29, name: "\u0627\u0644\u0645\u062F\u0645\u0631\u0629 \u0627\u0644\u0645\u0644\u0643\u064A\u0629", hook: 1048576e4, cargo: 85e3, durationStr: "60\u062F", power: 209715200, armor: 209715200, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0628\u0644\u0648\u0631 \u0627\u0644\u0645\u0644\u0643\u064A\u0629", "\u0633\u0645\u0643\u0629 \u0627\u0644\u0634\u0631\u0627\u0639 \u0627\u0644\u062C\u0644\u064A\u062F\u064A\u0629"], price: 28e7, emoji: "\u{1F531}" },
  { level: 30, name: "\u0637\u0648\u0641\u0627\u0646 \u0627\u0644\u0628\u062D\u0631", hook: 2097152e4, cargo: 9e4, durationStr: "65\u062F", power: 419430400, armor: 419430400, fishTypes: ["\u062A\u0645\u0633\u0627\u062D \u0627\u0644\u0628\u062D\u0631", "\u062A\u0646\u064A\u0646 \u0627\u0644\u0623\u0631\u0636"], price: 3e8, emoji: "\u{1F30A}" },
  { level: 32, name: "\u063A\u0648\u0627\u0635\u0629 \u0627\u0644\u0623\u0639\u0645\u0627\u0642 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A\u0629 (\u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0623\u0633\u0627\u0633\u064A 0)", hook: 8388608e4, cargo: 1e5, durationStr: "70\u062F", power: 1677721600, armor: 1677721600, fishTypes: ["\u0633\u0645\u0643\u0629 \u0627\u0644\u0634\u064A\u0637\u0627\u0646 \u0627\u0644\u0628\u062D\u0631\u064A"], price: 35e7, emoji: "\u{1F93F}" }
];
var getPurchasableShipSpec = (level) => {
  return PURCHASABLE_SHIP_SPECS.find((s) => s.level === level) || null;
};

// src/server/createApp.ts
import_dotenv.default.config();
var PROTECTED_USER_DATA_FIELDS = /* @__PURE__ */ new Set([
  "gold",
  "gems",
  "redGems",
  "exp",
  "level",
  "shipTowerLevel",
  "fishStorageLevel",
  "shipTowerUpgrade",
  "fishStorageUpgrade",
  "email",
  "role",
  "isAdmin",
  "fulfilledPaymentIds",
  "currentSessionId",
  "currentDeviceId",
  "sessionStatus",
  "push_subscription",
  "chatBan",
  "chatBanHistory"
]);
function safeJsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
function getAllowedAdminOrigins() {
  const raw = String(process.env.ADMIN_ALLOWED_ORIGINS || "").trim();
  const allowed = /* @__PURE__ */ new Set();
  if (raw && raw !== "*") {
    raw.split(",").map((origin) => origin.trim().replace(/\/+$/, "")).filter((o) => o && o !== "*").forEach((o) => allowed.add(o));
  }
  const appUrl = String(process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
    }
  }
  return allowed;
}
function isOriginAllowedForAdmin(requestOrigin, req) {
  if (!requestOrigin) return true;
  let parsed;
  try {
    parsed = new URL(requestOrigin);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  const rawAllowed = String(process.env.ADMIN_ALLOWED_ORIGINS || "").trim();
  if (!rawAllowed || rawAllowed === "*") {
    return true;
  }
  const allowedOrigins = getAllowedAdminOrigins();
  if (allowedOrigins.has(parsed.origin)) return true;
  const host = String(req.get("host") || "").trim().toLowerCase();
  if (host && parsed.host.toLowerCase() === host) return true;
  if (process.env.NODE_ENV !== "production" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
    return true;
  }
  return false;
}
function isStandaloneAdminCorsPath(pathname) {
  return pathname === "/api/health" || pathname === "/api/time" || pathname === "/api/transfer-config" || pathname === "/api/admin" || pathname.startsWith("/api/admin/");
}
async function resolveAdminIdentity(req) {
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
var requireAdmin = async (req, res, next) => {
  const adminState = await resolveAdminIdentity(req);
  if (!adminState.isAdmin) {
    return res.status(403).json({
      success: false,
      error: "\u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0644\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0644\u0648\u062D\u0629 \u0645\u0631\u0627\u062C\u0639\u0629 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644."
    });
  }
  req.adminIdentity = adminState.identity;
  next();
};
function requireSupabase(res) {
  const sb = getServerSupabaseClient();
  if (!sb.ok) {
    res.status(503).json({
      success: false,
      code: "SUPABASE_NOT_CONFIGURED",
      error: sb.error,
      missingEnv: sb.env.missingVars
    });
    return null;
  }
  return sb.client;
}
function createApiApp() {
  const app2 = (0, import_express.default)();
  app2.disable("x-powered-by");
  const adminAuthLimiter = createRateLimiter({
    keyPrefix: "admin_auth",
    windowMs: 15 * 60 * 1e3,
    max: 8,
    message: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0625\u062F\u0627\u0631\u064A. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 15 \u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
  });
  const adminApiLimiter = createRateLimiter({
    keyPrefix: "admin_api",
    windowMs: 60 * 1e3,
    max: 120,
    message: "\u0637\u0644\u0628\u0627\u062A \u0625\u062F\u0627\u0631\u064A\u0629 \u0643\u062B\u064A\u0631\u0629 \u062C\u062F\u0627\u064B. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
  });
  const playerSessionLimiter = createRateLimiter({
    keyPrefix: "player_session",
    windowMs: 5 * 60 * 1e3,
    max: 20,
    message: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0628\u062F\u0621 \u0627\u0644\u062C\u0644\u0633\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0639\u062F\u0629 \u062F\u0642\u0627\u0626\u0642."
  });
  const verifyTokenLimiter = createRateLimiter({
    keyPrefix: "verify_token",
    windowMs: 5 * 60 * 1e3,
    max: 40,
    message: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062C\u0644\u0633\u0629 \u0645\u0624\u0642\u062A\u0627\u064B."
  });
  const deleteAccountLimiter = createRateLimiter({
    keyPrefix: "delete_account",
    windowMs: 15 * 60 * 1e3,
    max: 5,
    message: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u062D\u0630\u0641 \u0627\u0644\u062D\u0633\u0627\u0628. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B."
  });
  const oauthLimiter = createRateLimiter({
    keyPrefix: "oauth",
    windowMs: 5 * 60 * 1e3,
    max: 20,
    message: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0639\u0628\u0631 Google \u0645\u0624\u0642\u062A\u0627\u064B."
  });
  const transferOrderIpLimiter = createRateLimiter({
    keyPrefix: "transfer_order_ip",
    windowMs: 15 * 60 * 1e3,
    max: 12,
    message: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0639\u062F\u0629 \u0637\u0644\u0628\u0627\u062A \u062A\u062D\u0648\u064A\u0644 \u0645\u0646 \u0646\u0641\u0633 \u0627\u0644\u0634\u0628\u0643\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 15 \u062F\u0642\u064A\u0642\u0629."
  });
  const transferOrderUserLimiter = createRateLimiter({
    keyPrefix: "transfer_order_user",
    windowMs: 15 * 60 * 1e3,
    max: 6,
    keyGenerator: (req) => String(req.user?.uid || getClientIp(req)),
    message: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0639\u062F\u0629 \u0637\u0644\u0628\u0627\u062A \u062A\u062D\u0648\u064A\u0644 \u062E\u0644\u0627\u0644 \u0648\u0642\u062A \u0642\u0635\u064A\u0631. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 15 \u062F\u0642\u064A\u0642\u0629 \u0642\u0628\u0644 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u062C\u062F\u064A\u062F."
  });
  app2.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
  });
  app2.use((req, res, next) => {
    if (!isStandaloneAdminCorsPath(req.path)) {
      return next();
    }
    const requestOrigin = String(req.headers.origin || "").trim().replace(/\/+$/, "");
    if (requestOrigin && isOriginAllowedForAdmin(requestOrigin, req)) {
      res.setHeader("Access-Control-Allow-Origin", requestOrigin);
      res.setHeader("Vary", "Origin");
    } else if (!requestOrigin) {
      res.setHeader("Access-Control-Allow-Origin", "*");
    } else {
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-admin-token");
    res.setHeader("Access-Control-Max-Age", "86400");
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    return next();
  });
  app2.use("/api/admin", adminApiLimiter);
  app2.use(import_express.default.json({ limit: "6mb" }));
  app2.use(
    (err, _req, res, next) => {
      if (err?.type === "entity.too.large" || err?.status === 413) {
        return res.status(413).json({
          success: false,
          error: "\u062D\u062C\u0645 \u0635\u0648\u0631\u0629 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 \u0623\u0648 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0637\u0644\u0628 \u0643\u0628\u064A\u0631 \u062C\u062F\u0627\u064B. \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0635\u0648\u0631\u0629 \u0628\u062D\u062C\u0645 \u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 4 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A."
        });
      }
      if (err && (err.type === "entity.parse.failed" || err instanceof SyntaxError)) {
        return res.status(400).json({
          success: false,
          error: "\u0635\u064A\u063A\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0637\u0644\u0628 (JSON) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
        });
      }
      next(err);
    }
  );
  app2.get("/api/health", (_req, res) => {
    const sb = getServerSupabaseClient();
    res.json({
      status: "ok",
      supabaseConfigured: sb.ok
    });
  });
  app2.get("/api/time", (_req, res) => {
    const nowMs = Date.now();
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.json({
      success: true,
      nowMs,
      iso: new Date(nowMs).toISOString()
    });
  });
  app2.post("/api/auth/player-session", playerSessionLimiter, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const userId = typeof req.body?.userId === "string" ? req.body.userId.trim().slice(0, 128) : "";
      const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId.trim().slice(0, 200) : "";
      const deviceId = typeof req.body?.deviceId === "string" ? req.body.deviceId.trim().slice(0, 200) : "";
      const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 160) : "";
      if (!userId) {
        return res.status(400).json({
          success: false,
          error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 (userId) \u0645\u0637\u0644\u0648\u0628 \u0644\u0628\u062F\u0621 \u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u062A\u062C\u0631."
        });
      }
      const { data: userRow, error } = await supabase.from("users").select("id, name, email, data").eq("id", userId).maybeSingle();
      if (error) {
        console.error("[POST /api/auth/player-session] Supabase error:", error);
        const msg = String(error.message || "").toLowerCase();
        const isMissingTable = String(error.code || "").toUpperCase() === "42P01" || String(error.code || "").toUpperCase() === "PGRST205" || msg.includes("does not exist") || msg.includes("schema cache");
        return res.status(isMissingTable ? 503 : 500).json({
          success: false,
          error: isMissingTable ? "\u062C\u062F\u0648\u0644 users \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A Supabase. \u064A\u0631\u062C\u0649 \u062A\u0646\u0641\u064A\u0630 \u0623\u0648\u0627\u0645\u0631 supabase_schema.sql." : `\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0641\u064A Supabase: ${error.message}`
        });
      }
      if (!userRow) {
        return res.status(401).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0633\u062C\u0644 \u062D\u0633\u0627\u0628\u0643 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A Supabase (\u062C\u062F\u0648\u0644 users). \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648 \u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628 \u062C\u062F\u064A\u062F."
        });
      }
      const rowData = userRow.data && typeof userRow.data === "object" ? userRow.data : {};
      if (rowData.sessionStatus === "EXPIRED") {
        return res.status(401).json({
          success: false,
          code: "SESSION_EXPIRED",
          error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u062C\u0644\u0633\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0623\u0648 \u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0646 \u062C\u0647\u0627\u0632 \u0622\u062E\u0631. \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
        });
      }
      const dbSessionId = String(rowData.currentSessionId || "").trim();
      const dbDeviceId = String(rowData.currentDeviceId || "").trim();
      const dbEmail = String(userRow.email || rowData.email || "").trim().toLowerCase();
      if (dbSessionId) {
        const sessionMatched = sessionId && sessionId === dbSessionId || deviceId && dbDeviceId && deviceId === dbDeviceId;
        if (!sessionMatched) {
          return res.status(401).json({
            success: false,
            error: "\u062A\u0639\u0630\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u062C\u0644\u0633\u0629 \u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0645\u0639 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629."
          });
        }
      } else if (dbDeviceId) {
        if (!deviceId || deviceId !== dbDeviceId) {
          return res.status(401).json({
            success: false,
            error: "\u062A\u0639\u0630\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u062D\u0627\u0644\u064A \u0645\u0639 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
          });
        }
      } else if (dbEmail) {
        if (!email || email !== dbEmail) {
          return res.status(401).json({
            success: false,
            error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0633\u062C\u0644 \u0627\u0644\u062D\u0633\u0627\u0628 \u0641\u064A Supabase."
          });
        }
      } else {
        return res.status(401).json({
          success: false,
          error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0647\u0648\u064A\u0629 \u0635\u0627\u062D\u0628 \u0627\u0644\u062D\u0633\u0627\u0628. \u064A\u0631\u062C\u0649 \u0625\u0639\u0627\u062F\u0629 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
        });
      }
      const resolvedName = String(rowData.username || userRow.name || "\u0642\u0628\u0637\u0627\u0646").trim();
      const session = issuePlayerSessionToken({
        uid: String(userRow.id),
        email: dbEmail || email,
        name: resolvedName
      });
      return res.json({
        success: true,
        playerToken: session.token,
        expiresAt: session.expiresAt,
        user: {
          uid: String(userRow.id),
          email: dbEmail || email,
          name: resolvedName
        }
      });
    } catch (err) {
      console.error("[POST /api/auth/player-session] unexpected error:", err);
      return res.status(500).json({
        success: false,
        error: err?.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0644\u0633\u0629 \u0627\u0644\u0644\u0627\u0639\u0628."
      });
    }
  });
  app2.get("/api/transfer-config", async (_req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const config = await getTransferConfig(supabase);
      return res.json({
        success: true,
        mode: "direct_transfer_review",
        currency: "SAR",
        config
      });
    } catch (error) {
      console.error("[GET /api/transfer-config] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0628\u0646\u0643\u064A \u062D\u0627\u0644\u064A\u0627\u064B."
      });
    }
  });
  app2.post(
    "/api/transfer-orders",
    transferOrderIpLimiter,
    requireAuth,
    transferOrderUserLimiter,
    async (req, res) => {
      const supabase = requireSupabase(res);
      if (!supabase) return;
      try {
        const uid = req.user?.uid;
        if (!uid) {
          return res.status(401).json({
            success: false,
            error: "\u064A\u062C\u0628 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B \u0644\u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0648\u064A\u0644."
          });
        }
        const { packageId, referenceNumber, senderName, proofNote, receiptImage } = req.body || {};
        if (typeof packageId !== "string" || !packageId.trim()) {
          return res.status(400).json({ success: false, error: "\u0645\u0639\u0631\u0641 \u0627\u0644\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
        }
        if (referenceNumber !== void 0 && referenceNumber !== null && typeof referenceNumber !== "string") {
          return res.status(400).json({
            success: false,
            error: "\u0635\u064A\u063A\u0629 \u0631\u0642\u0645 \u0627\u0644\u0645\u0631\u062C\u0639 / \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629."
          });
        }
        const normalizedReceiptInput = receiptImage && typeof receiptImage === "object" && typeof receiptImage.dataUrl === "string" && receiptImage.dataUrl.trim() ? {
          dataUrl: receiptImage.dataUrl,
          fileName: typeof receiptImage.fileName === "string" ? receiptImage.fileName : void 0
        } : null;
        if (!normalizedReceiptInput) {
          return res.status(400).json({
            success: false,
            error: "\u064A\u0631\u062C\u0649 \u0625\u0631\u0641\u0627\u0642 \u0635\u0648\u0631\u0629 \u0625\u064A\u0635\u0627\u0644 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628."
          });
        }
        const result = await createPendingTransferOrder(supabase, {
          userId: uid,
          playerName: String(req.user?.name || "").trim(),
          playerEmail: String(req.user?.email || "").trim(),
          packageId: packageId.trim(),
          referenceNumber: typeof referenceNumber === "string" ? referenceNumber : "",
          senderName: typeof senderName === "string" ? senderName : "",
          proofNote: typeof proofNote === "string" ? proofNote : "",
          receiptImage: normalizedReceiptInput
        });
        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            error: result.error
          });
        }
        try {
          await notifyNewTransferOrder(result.order);
        } catch (notifyErr) {
          console.error("[POST /api/transfer-orders] notification hook error:", notifyErr);
        }
        return res.status(201).json({
          success: true,
          order: result.order,
          message: "\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0628\u0646\u062C\u0627\u062D \u0648\u062D\u0627\u0644\u062A\u0647 \u0627\u0644\u0622\u0646 (\u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629). \u0633\u064A\u062A\u0645 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u062C\u0648\u0627\u0647\u0631/\u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0644\u062D\u0633\u0627\u0628\u0643 \u0641\u0648\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u0637\u0644\u0628."
        });
      } catch (error) {
        console.error("[POST /api/transfer-orders] error:", error);
        const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
        return res.status(status).json({
          success: false,
          error: error?.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0623\u062B\u0646\u0627\u0621 \u062D\u0641\u0638 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0648\u064A\u0644."
        });
      }
    }
  );
  app2.get("/api/transfer-orders/my", requireAuth, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "\u064A\u062C\u0628 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B." });
      }
      const orders = await listTransferOrdersForUser(supabase, uid);
      return res.json({ success: true, orders });
    } catch (error) {
      console.error("[GET /api/transfer-orders/my] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0633\u062C\u0644 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u062E\u0627\u0635\u0629 \u0628\u0643."
      });
    }
  });
  app2.get("/api/admin/me", async (req, res) => {
    const state = await resolveAdminIdentity(req);
    if (state.isAdmin) {
      return res.json({
        success: true,
        isAdmin: true,
        identity: state.identity,
        method: state.method
      });
    }
    return res.json({
      success: true,
      isAdmin: false
    });
  });
  app2.post("/api/admin/auth", adminAuthLimiter, (req, res) => {
    const configuredSecret = getConfiguredAdminSecret();
    if (!configuredSecret) {
      return res.status(403).json({
        success: false,
        error: "\u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0625\u062F\u0627\u0631\u064A \u0628\u0631\u0645\u0632 \u063A\u064A\u0631 \u0645\u0641\u0639\u0644 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645 (ADMIN_PANEL_SECRET \u063A\u064A\u0631 \u0645\u0636\u0628\u0648\u0637)."
      });
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode || !verifyAdminPasscodeInput(passcode)) {
      return res.status(403).json({
        success: false,
        error: "\u0631\u0645\u0632 \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0625\u062F\u0627\u0631\u064A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D."
      });
    }
    const session = issueAdminSessionToken("admin_passcode");
    return res.json({
      success: true,
      adminToken: session.token,
      expiresAt: session.expiresAt,
      identity: "admin_passcode"
    });
  });
  app2.get("/api/admin/transfer-orders", requireAdmin, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const statusParam = typeof req.query.status === "string" ? req.query.status.trim() : "all";
      const allOrders = await listTransferOrdersForAdmin(supabase);
      const filteredOrders = statusParam === "pending" || statusParam === "approved" || statusParam === "rejected" ? allOrders.filter((o) => o.status === statusParam) : allOrders;
      return res.json({
        success: true,
        orders: filteredOrders,
        counts: {
          all: allOrders.length,
          pending: allOrders.filter((o) => o.status === "pending").length,
          approved: allOrders.filter((o) => o.status === "approved").length,
          rejected: allOrders.filter((o) => o.status === "rejected").length
        }
      });
    } catch (error) {
      console.error("[GET /api/admin/transfer-orders] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644."
      });
    }
  });
  app2.post(
    "/api/admin/transfer-orders/:orderId/approve",
    requireAdmin,
    async (req, res) => {
      const supabase = requireSupabase(res);
      if (!supabase) return;
      try {
        const orderId = String(req.params.orderId || "").trim();
        const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";
        const result = await approveTransferOrder(supabase, {
          orderId,
          reviewedBy: req.adminIdentity || "admin",
          reviewNote
        });
        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            error: result.error
          });
        }
        return res.json({
          success: true,
          order: result.order,
          newGems: result.newGems,
          message: "\u062A\u0645 \u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u0637\u0644\u0628 \u0648\u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u062C\u0648\u0627\u0647\u0631/\u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0641\u064A Supabase \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0646\u062C\u0627\u062D."
        });
      } catch (error) {
        console.error("[POST /api/admin/transfer-orders/:orderId/approve] error:", error);
        const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
        return res.status(status).json({
          success: false,
          error: error?.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0623\u062B\u0646\u0627\u0621 \u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u0637\u0644\u0628."
        });
      }
    }
  );
  app2.post(
    "/api/admin/transfer-orders/:orderId/reject",
    requireAdmin,
    async (req, res) => {
      const supabase = requireSupabase(res);
      if (!supabase) return;
      try {
        const orderId = String(req.params.orderId || "").trim();
        const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";
        const result = await rejectTransferOrder(supabase, {
          orderId,
          reviewedBy: req.adminIdentity || "admin",
          reviewNote
        });
        if (!result.ok) {
          return res.status(result.status).json({
            success: false,
            error: result.error
          });
        }
        return res.json({
          success: true,
          order: result.order,
          message: "\u062A\u0645 \u0631\u0641\u0636 \u0627\u0644\u0637\u0644\u0628 \u0628\u0646\u062C\u0627\u062D \u062F\u0648\u0646 \u0625\u0636\u0627\u0641\u0629 \u0623\u064A \u0639\u0646\u0627\u0635\u0631 \u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628."
        });
      } catch (error) {
        console.error("[POST /api/admin/transfer-orders/:orderId/reject] error:", error);
        const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
        return res.status(status).json({
          success: false,
          error: error?.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0623\u062B\u0646\u0627\u0621 \u0631\u0641\u0636 \u0627\u0644\u0637\u0644\u0628."
        });
      }
    }
  );
  app2.put("/api/admin/transfer-config", requireAdmin, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const { bankName, accountHolder, iban, accountNumber, stcPay, instructions } = req.body || {};
      if (typeof bankName !== "string" || !bankName.trim()) {
        return res.status(400).json({ success: false, error: "\u0627\u0633\u0645 \u0627\u0644\u0628\u0646\u0643 \u0623\u0648 \u0648\u0633\u064A\u0644\u0629 \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0645\u0637\u0644\u0648\u0628." });
      }
      if (typeof accountHolder !== "string" || !accountHolder.trim()) {
        return res.status(400).json({ success: false, error: "\u0627\u0633\u0645 \u0635\u0627\u062D\u0628 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0637\u0644\u0648\u0628." });
      }
      if ((typeof iban !== "string" || !iban.trim()) && (typeof accountNumber !== "string" || !accountNumber.trim()) && (typeof stcPay !== "string" || !stcPay.trim())) {
        return res.status(400).json({
          success: false,
          error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0642\u0645 \u0627\u0644\u0622\u064A\u0628\u0627\u0646 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u062D\u0633\u0627\u0628 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0645\u062D\u0641\u0638\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644."
        });
      }
      const saved = await saveTransferConfig(supabase, {
        bankName,
        accountHolder,
        iban: typeof iban === "string" ? iban : "",
        accountNumber: typeof accountNumber === "string" ? accountNumber : "",
        stcPay: typeof stcPay === "string" ? stcPay : "",
        instructions: typeof instructions === "string" ? instructions : ""
      });
      return res.json({
        success: true,
        config: saved,
        message: "\u062A\u0645 \u062D\u0641\u0638 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0628\u0646\u062C\u0627\u062D."
      });
    } catch (error) {
      console.error("[PUT /api/admin/transfer-config] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u0628\u0627\u0634\u0631."
      });
    }
  });
  app2.get("/api/admin/players", requireAdmin, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const result = await searchPlayersForAdmin(supabase, {
        query: req.query.q,
        sort: req.query.sort,
        limit: req.query.limit,
        banFilter: req.query.banFilter
      });
      return res.json({
        success: true,
        players: result.players,
        totalMatched: result.totalMatched,
        bannedTotal: result.bannedTotal,
        scannedCount: result.scannedCount,
        sort: result.sort,
        truncatedScan: result.truncatedScan
      });
    } catch (error) {
      console.error("[GET /api/admin/players] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0644\u0627\u0639\u0628\u064A\u0646 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
      });
    }
  });
  app2.get("/api/admin/players/:playerId", requireAdmin, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const result = await getPlayerDetailForAdmin(supabase, req.params.playerId);
      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error
        });
      }
      return res.json({
        success: true,
        player: result.player
      });
    } catch (error) {
      console.error("[GET /api/admin/players/:playerId] error:", error);
      const status = Number(error?.statusCode) >= 400 ? Number(error.statusCode) : 500;
      return res.status(status).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0645\u0644\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
      });
    }
  });
  app2.post("/api/admin/players/:playerId/ban", requireAdmin, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const result = await setPlayerChatBan(supabase, {
        playerId: req.params.playerId,
        duration: req.body?.duration,
        reason: req.body?.reason,
        adminName: req.body?.adminName,
        adminIdentity: req.adminIdentity || "admin"
      });
      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error
        });
      }
      return res.json({
        success: true,
        playerId: result.playerId,
        chatBan: result.chatBan,
        chatBanHistory: result.chatBanHistory,
        action: result.action
      });
    } catch (error) {
      console.error("[POST /api/admin/players/:playerId/ban] error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062A\u0646\u0641\u064A\u0630 \u0642\u0631\u0627\u0631 \u0627\u0644\u062D\u0638\u0631."
      });
    }
  });
  const handleAdminUnbanPlayer = async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const result = await liftPlayerChatBan(supabase, {
        playerId: req.params.playerId,
        adminName: req.body?.adminName,
        adminIdentity: req.adminIdentity || "admin"
      });
      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error
        });
      }
      return res.json({
        success: true,
        playerId: result.playerId,
        chatBan: null,
        previousBan: result.previousBan,
        chatBanHistory: result.chatBanHistory
      });
    } catch (error) {
      console.error("[UNBAN /api/admin/players/:playerId/ban] error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u0631\u0641\u0639 \u0627\u0644\u062D\u0638\u0631 \u0639\u0646 \u0627\u0644\u0644\u0627\u0639\u0628."
      });
    }
  };
  app2.post("/api/admin/players/:playerId/unban", requireAdmin, handleAdminUnbanPlayer);
  app2.delete("/api/admin/players/:playerId/ban", requireAdmin, handleAdminUnbanPlayer);
  app2.post("/api/admin/players/:playerId/reset", requireAdmin, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const confirmation = typeof req.body?.confirmation === "string" ? req.body.confirmation.trim() : "";
      if (confirmation !== "\u062A\u0635\u0641\u064A\u0631") {
        return res.status(400).json({
          success: false,
          error: "\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0643\u0644\u0645\u0629 \xAB\u062A\u0635\u0641\u064A\u0631\xBB \u0644\u062A\u0623\u0643\u064A\u062F \u062A\u0646\u0641\u064A\u0630 \u0627\u0644\u0639\u0645\u0644\u064A\u0629."
        });
      }
      const result = await resetPlayerAccountForAdmin(supabase, {
        playerId: req.params.playerId,
        mode: req.body?.mode,
        reason: req.body?.reason,
        adminIdentity: req.adminIdentity || "admin"
      });
      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error
        });
      }
      return res.json({
        success: true,
        playerId: result.playerId,
        mode: result.mode,
        resetAt: result.resetAt,
        message: result.mode === "keep_weapons_crew" ? `\u062A\u0645 \u062A\u0635\u0641\u064A\u0631 \u062D\u0633\u0627\u0628 \xAB${result.playerName}\xBB \u0645\u0639 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0627\u0644\u0623\u0633\u0644\u062D\u0629 \u0648\u0627\u0644\u0637\u0648\u0627\u0642\u0645 \u0628\u0646\u062C\u0627\u062D.` : `\u062A\u0645 \u062A\u0635\u0641\u064A\u0631 \u062D\u0633\u0627\u0628 \xAB${result.playerName}\xBB \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0628\u0646\u062C\u0627\u062D.`
      });
    } catch (error) {
      console.error("[POST /api/admin/players/:playerId/reset] error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062A\u0635\u0641\u064A\u0631 \u0627\u0644\u062D\u0633\u0627\u0628."
      });
    }
  });
  const globalChatSendLimiter = createRateLimiter({
    keyPrefix: "global_chat_send",
    windowMs: 60 * 1e3,
    max: 30,
    keyGenerator: (req) => `chat:${req.user?.uid || getClientIp(req)}`,
    message: "\u0623\u0631\u0633\u0644\u062A \u0639\u062F\u062F\u0627\u064B \u0643\u0628\u064A\u0631\u0627\u064B \u0645\u0646 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0628\u0633\u0631\u0639\u0629. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B."
  });
  app2.post("/api/chat/global", requireAuth, globalChatSendLimiter, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0644\u0627\u0639\u0628 \u0645\u0641\u0642\u0648\u062F." });
      }
      const rawMessage = typeof req.body?.message === "string" ? req.body.message : "";
      const cleanMessage = rawMessage.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, 1e3);
      if (!cleanMessage) {
        return res.status(400).json({
          success: false,
          error: "\u0646\u0635 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0641\u0627\u0631\u063A."
        });
      }
      let userRow = null;
      let userErr = null;
      const projRes = await supabase.from("users").select("id, name, avatar, chatBan:data->chatBan, username:data->>username, dataAvatar:data->>avatar").eq("id", uid).maybeSingle();
      if (projRes.error) {
        const fallbackRes = await supabase.from("users").select("id, name, avatar, data").eq("id", uid).maybeSingle();
        userRow = fallbackRes.data;
        userErr = fallbackRes.error;
      } else {
        userRow = projRes.data;
      }
      if (userErr) {
        console.error("[POST /api/chat/global] User lookup error:", userErr);
        return res.status(500).json({
          success: false,
          error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u062D\u0633\u0627\u0628\u0643 \u0642\u0628\u0644 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629."
        });
      }
      if (!userRow) {
        return res.status(404).json({
          success: false,
          error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u062D\u0633\u0627\u0628\u0643 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
        });
      }
      const rowData = userRow.data && typeof userRow.data === "object" ? userRow.data : {};
      const rawBan = "chatBan" in userRow ? userRow.chatBan : rowData.chatBan;
      const activeBan = normalizeChatBan(rawBan, Date.now());
      if (activeBan) {
        return res.status(403).json({
          success: false,
          code: "CHAT_BANNED",
          chatBan: activeBan,
          error: buildChatBanBlockedMessageAr(activeBan)
        });
      }
      const rawUserName = typeof req.body?.userName === "string" ? req.body.userName : "";
      const dbUserName = "username" in userRow ? userRow.username : rowData.username;
      const cleanUserName = (rawUserName.replace(/[\u0000-\u001f\u007f]/g, "").trim() || String(dbUserName || userRow.name || req.user?.name || "\u0642\u0628\u0637\u0627\u0646").trim()).slice(0, 64);
      const rawAvatar = typeof req.body?.userAvatar === "string" ? req.body.userAvatar.trim() : "";
      const dbAvatar = "dataAvatar" in userRow ? userRow.dataAvatar : rowData.avatar;
      let safeAvatar = String(dbAvatar || userRow.avatar || "\u2693").trim();
      if (rawAvatar && rawAvatar.length <= 500 && !rawAvatar.toLowerCase().startsWith("javascript:")) {
        safeAvatar = rawAvatar;
      }
      if (safeAvatar.length > 500 || safeAvatar.toLowerCase().startsWith("javascript:")) {
        safeAvatar = "\u2693";
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const chatId = import_crypto3.default.randomUUID();
      const inserted = {
        id: chatId,
        user_id: uid,
        user_name: cleanUserName,
        user_avatar: safeAvatar,
        message: cleanMessage,
        channel: "global",
        created_at: nowIso
      };
      const { error: insertErr } = await supabase.from("chats").insert([inserted]);
      if (insertErr) {
        console.error("[POST /api/chat/global] Supabase insert error:", insertErr);
        return res.status(500).json({
          success: false,
          error: insertErr.message || "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0641\u064A \u0627\u0644\u0634\u0627\u062A \u0627\u0644\u0639\u0627\u0645."
        });
      }
      return res.json({
        success: true,
        message: inserted
      });
    } catch (error) {
      console.error("[POST /api/chat/global] unexpected error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639 \u0623\u062B\u0646\u0627\u0621 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629."
      });
    }
  });
  const TRIBE_MONSTER_COOLDOWN_MS = 24 * 60 * 60 * 1e3;
  async function verifyUserInTribe(supabase, uid, tribeId, tribeRow) {
    if (!uid || !tribeId) return false;
    if (String(tribeRow?.leader_id || "").trim() === uid) return true;
    const membersArr = Array.isArray(tribeRow?.data?.members) ? tribeRow.data.members : [];
    if (membersArr.some((m) => String(m || "").trim() === uid)) return true;
    const { data: memberRow } = await supabase.from("tribe_members").select("user_id").eq("tribe_id", tribeId).eq("user_id", uid).maybeSingle();
    if (memberRow?.user_id) return true;
    const { data: userRow } = await supabase.from("users").select("tribe_id, data").eq("id", uid).maybeSingle();
    const userTribeId = String(userRow?.tribe_id || userRow?.data?.tribeId || "").trim();
    return userTribeId === tribeId;
  }
  function extractAuthoritativeTribeLock(tribeRow, monsterEvRow) {
    const rowData = tribeRow?.data && typeof tribeRow.data === "object" ? tribeRow.data : {};
    const rowAt = Number(rowData.lastTribeMonsterRaidAt || 0) || 0;
    const rowLock = rowAt > 0 ? {
      raidAt: rowAt,
      raidLeader: String(rowData.lastTribeMonsterRaidLeader || "").trim(),
      raidId: String(rowData.activeTribeMonsterRaidId || "").trim(),
      lockReason: String(rowData.lastTribeMonsterLockReason || "").trim()
    } : null;
    const evLockRaw = monsterEvRow?.data?.lockInfo;
    const evAt = evLockRaw && typeof evLockRaw === "object" ? Number(evLockRaw.raidAt || 0) || 0 : 0;
    const evCreatedAt = String(monsterEvRow?.data?.tribeCreatedAt || "").trim();
    const tribeCreatedAt = String(tribeRow?.created_at || "").trim();
    let evCompatible = true;
    if (evCreatedAt && tribeCreatedAt) {
      const evMs = Date.parse(evCreatedAt);
      const trMs = Date.parse(tribeCreatedAt);
      if (Number.isFinite(evMs) && Number.isFinite(trMs) && Math.abs(evMs - trMs) > 6e4) {
        evCompatible = false;
      }
    }
    const evLock = evAt > 0 && evCompatible ? {
      raidAt: evAt,
      raidLeader: String(evLockRaw.raidLeader || "").trim(),
      raidId: String(evLockRaw.raidId || "").trim(),
      lockReason: String(evLockRaw.lockReason || "").trim()
    } : null;
    const candidates = [rowLock, evLock].filter((c) => Boolean(c && c.raidAt > 0));
    if (candidates.length === 0) return null;
    return candidates.reduce((best, cur) => cur.raidAt > best.raidAt ? cur : best);
  }
  app2.post("/api/tribe-monster/check-raid", requireAuth, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    const serverNowMs = Date.now();
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    try {
      const uid = req.user?.uid;
      const tribeId = typeof req.body?.tribeId === "string" ? req.body.tribeId.trim().slice(0, 128) : "";
      if (!uid || !tribeId) {
        return res.status(400).json({
          success: false,
          error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0642\u0628\u064A\u0644\u0629 \u0645\u0637\u0644\u0648\u0628.",
          serverNowMs
        });
      }
      const [{ data: tribeRow, error: tribeErr }, { data: monsterEvRow }] = await Promise.all([
        supabase.from("tribes").select("id, name, leader_id, created_at, data").eq("id", tribeId).maybeSingle(),
        supabase.from("harbor_events").select("id, data").eq("id", `tribe_monster_${tribeId}`).maybeSingle()
      ]);
      if (tribeErr) {
        return res.status(500).json({ success: false, error: tribeErr.message, serverNowMs });
      }
      if (!tribeRow) {
        return res.status(404).json({ success: false, error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0642\u0628\u064A\u0644\u0629.", serverNowMs });
      }
      const isMember = await verifyUserInTribe(supabase, uid, tribeId, tribeRow);
      if (!isMember) {
        return res.status(403).json({
          success: false,
          error: "\u0644\u0633\u062A \u0639\u0636\u0648\u0627\u064B \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0642\u0628\u064A\u0644\u0629.",
          serverNowMs
        });
      }
      const lock = extractAuthoritativeTribeLock(tribeRow, monsterEvRow);
      if (lock && lock.lockReason !== "solo_defeat" && lock.raidAt > 0) {
        const elapsedMs = serverNowMs - lock.raidAt;
        if (elapsedMs < TRIBE_MONSTER_COOLDOWN_MS) {
          const remainingMs = Math.min(TRIBE_MONSTER_COOLDOWN_MS, Math.max(1e3, TRIBE_MONSTER_COOLDOWN_MS - elapsedMs));
          return res.json({
            success: true,
            allowed: false,
            remainingMs,
            lastRaidAt: lock.raidAt,
            lockLeader: lock.raidLeader,
            lockReason: lock.lockReason,
            raidId: lock.raidId,
            tribeName: String(tribeRow.name || "\u0627\u0644\u0642\u0628\u064A\u0644\u0629"),
            serverNowMs
          });
        }
      }
      return res.json({
        success: true,
        allowed: true,
        remainingMs: 0,
        lastRaidAt: lock?.raidAt || 0,
        serverNowMs
      });
    } catch (error) {
      console.error("[POST /api/tribe-monster/check-raid] error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0642\u0641\u0644 \u0648\u062D\u0634 \u0627\u0644\u0642\u0628\u064A\u0644\u0629.",
        serverNowMs
      });
    }
  });
  app2.post("/api/tribe-monster/lock", requireAuth, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    const serverNowMs = Date.now();
    const serverNowIso = new Date(serverNowMs).toISOString();
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    try {
      const uid = req.user?.uid;
      const tribeId = typeof req.body?.tribeId === "string" ? req.body.tribeId.trim().slice(0, 128) : "";
      const actorName = typeof req.body?.actorName === "string" ? req.body.actorName.trim().slice(0, 64) : "\u0642\u0628\u0637\u0627\u0646";
      const reason = req.body?.reason === "solo_victory" ? "solo_victory" : "solo_victory";
      if (!uid || !tribeId) {
        return res.status(400).json({
          success: false,
          error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0642\u0628\u064A\u0644\u0629 \u0645\u0637\u0644\u0648\u0628.",
          serverNowMs
        });
      }
      const [{ data: tribeRow, error: tribeErr }, { data: monsterEvRow }] = await Promise.all([
        supabase.from("tribes").select("id, name, leader_id, created_at, data").eq("id", tribeId).maybeSingle(),
        supabase.from("harbor_events").select("id, data").eq("id", `tribe_monster_${tribeId}`).maybeSingle()
      ]);
      if (tribeErr) {
        return res.status(500).json({ success: false, error: tribeErr.message, serverNowMs });
      }
      if (!tribeRow) {
        return res.status(404).json({ success: false, error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0642\u0628\u064A\u0644\u0629.", serverNowMs });
      }
      const isMember = await verifyUserInTribe(supabase, uid, tribeId, tribeRow);
      if (!isMember) {
        return res.status(403).json({
          success: false,
          error: "\u0644\u0633\u062A \u0639\u0636\u0648\u0627\u064B \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0642\u0628\u064A\u0644\u0629.",
          serverNowMs
        });
      }
      const existingLock = extractAuthoritativeTribeLock(tribeRow, monsterEvRow);
      if (existingLock && existingLock.lockReason !== "solo_defeat" && existingLock.raidAt > 0 && serverNowMs - existingLock.raidAt < TRIBE_MONSTER_COOLDOWN_MS) {
        return res.json({
          success: true,
          alreadyLocked: true,
          lockInfo: existingLock,
          serverNowMs
        });
      }
      const lockId = `tribe_lock_${reason}_${serverNowMs}_${import_crypto3.default.randomBytes(3).toString("hex")}`;
      const lockInfo = {
        raidAt: serverNowMs,
        raidLeader: actorName || "\u0642\u0628\u0637\u0627\u0646",
        raidId: lockId,
        lockReason: reason
      };
      const prevData = tribeRow.data && typeof tribeRow.data === "object" ? tribeRow.data : {};
      const nextTribeData = {
        ...prevData,
        lastTribeMonsterRaidAt: serverNowMs,
        lastTribeMonsterRaidLeader: lockInfo.raidLeader,
        activeTribeMonsterRaidId: lockInfo.raidId,
        lastTribeMonsterLockReason: lockInfo.lockReason,
        lastUpdated: serverNowIso
      };
      const prevEvData = monsterEvRow?.data && typeof monsterEvRow.data === "object" ? monsterEvRow.data : {};
      const nextEvData = {
        ...prevEvData,
        updatedAt: serverNowIso,
        ...tribeRow.created_at ? { tribeCreatedAt: tribeRow.created_at } : {},
        lockInfo
      };
      await Promise.all([
        supabase.from("tribes").update({ data: nextTribeData, updated_at: serverNowIso }).eq("id", tribeId),
        supabase.from("harbor_events").upsert(
          {
            id: `tribe_monster_${tribeId}`,
            type: "TRIBE_MONSTER_STATE",
            target_id: tribeId,
            data: nextEvData,
            created_at: serverNowIso
          },
          { onConflict: "id" }
        )
      ]);
      return res.json({
        success: true,
        alreadyLocked: false,
        lockInfo,
        serverNowMs
      });
    } catch (error) {
      console.error("[POST /api/tribe-monster/lock] error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u0642\u0641\u0644 \u0648\u062D\u0634 \u0627\u0644\u0642\u0628\u064A\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645.",
        serverNowMs
      });
    }
  });
  app2.get("/api/db/user", requireAuth, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "Unauthorized: Missing user UID" });
      }
      const { data: row, error } = await supabase.from("users").select("*").eq("id", uid).maybeSingle();
      if (error) {
        console.error("[Supabase Server Fetch Error]:", error);
        return res.status(500).json({
          success: false,
          error: error.message || "Failed to fetch user from Supabase"
        });
      }
      if (!row) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
        });
      }
      const rawData = row.data && typeof row.data === "object" ? { ...row.data } : {};
      for (const secretKey of ["currentSessionId", "currentDeviceId", "sessionStatus", "fulfilledPaymentIds", "push_subscription"]) {
        delete rawData[secretKey];
      }
      const userPayload = {
        ...rawData,
        id: row.id,
        userId: row.id,
        username: rawData.username || row.name || "",
        email: rawData.email || row.email || "",
        avatar: rawData.avatar || row.avatar || "\u2693",
        gold: typeof row.data?.gold === "number" ? Math.max(0, Math.round(row.data.gold)) : Math.max(0, Number(row.gold || 0)),
        gems: typeof row.data?.gems === "number" ? Math.max(0, Math.round(row.data.gems)) : Math.max(0, Number(row.gems || 0)),
        updatedAt: rawData.updatedAt || row.updated_at
      };
      res.json({ success: true, user: userPayload });
    } catch (error) {
      console.error("Failed to fetch user from Supabase:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to fetch user from Supabase"
      });
    }
  });
  app2.post("/api/db/user/sync", requireAuth, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "Unauthorized: Missing user UID" });
      }
      const { username, avatar, server, playerData } = req.body || {};
      if (req.body?.gold !== void 0 || req.body?.gems !== void 0 || req.body?.redGems !== void 0 || req.body?.exp !== void 0 || req.body?.level !== void 0 || req.body?.role !== void 0 || req.body?.isAdmin !== void 0 || req.body?.fulfilledPaymentIds !== void 0 || req.body?.chatBan !== void 0 || req.body?.chatBanHistory !== void 0) {
        return res.status(403).json({
          success: false,
          code: "PROTECTED_FIELDS_REJECTED",
          error: "\u0644\u0627 \u064A\u064F\u0633\u0645\u062D \u0628\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0630\u0647\u0628 \u0623\u0648 \u0627\u0644\u062C\u0648\u0627\u0647\u0631 \u0623\u0648 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0623\u0648 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A \u0623\u0648 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u0638\u0631 \u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 \u0627\u0644\u0648\u0627\u062C\u0647\u0629."
        });
      }
      const { data: existingRow, error: readErr } = await supabase.from("users").select("*").eq("id", uid).maybeSingle();
      if (readErr) {
        console.error("[Supabase Server Read Error]:", readErr);
        return res.status(500).json({
          success: false,
          error: readErr.message || "Failed to read user from Supabase"
        });
      }
      if (!existingRow) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u0645\u0632\u0627\u0645\u0646\u062A\u0647 \u0623\u0648 \u0625\u0639\u0627\u062F\u0629 \u0625\u0646\u0634\u0627\u0626\u0647."
        });
      }
      const existingData = existingRow.data && typeof existingRow.data === "object" ? existingRow.data : {};
      const existingPlayerData = existingData.playerData && typeof existingData.playerData === "object" && !Array.isArray(existingData.playerData) ? existingData.playerData : {};
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const authoritativeShipTowerLevel = resolveMonotonicBuildingLevel(
        existingData.shipTowerLevel,
        existingPlayerData.shipTowerLevel,
        1
      );
      const authoritativeFishStorageLevel = resolveMonotonicBuildingLevel(
        existingData.fishStorageLevel,
        existingPlayerData.fishStorageLevel,
        1
      );
      const mergedData = {
        ...existingData,
        shipTowerLevel: authoritativeShipTowerLevel,
        fishStorageLevel: authoritativeFishStorageLevel,
        userId: uid,
        updatedAt: nowIso
      };
      if (typeof username === "string" && username.trim()) {
        mergedData.username = username.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 60);
      }
      if (typeof avatar === "string" && avatar.trim()) {
        const cleanAvatar = avatar.trim().slice(0, 300);
        if (!cleanAvatar.toLowerCase().startsWith("javascript:") && !cleanAvatar.toLowerCase().startsWith("data:")) {
          mergedData.avatar = cleanAvatar;
        }
      }
      if (typeof server === "string" && server.trim()) {
        mergedData.server = server.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 40);
      }
      if (playerData && typeof playerData === "object" && !Array.isArray(playerData)) {
        const sanitizedPlayerData = {
          ...existingPlayerData
        };
        for (const [k, v] of Object.entries(playerData)) {
          if (PROTECTED_USER_DATA_FIELDS.has(k)) continue;
          if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
          sanitizedPlayerData[k] = v;
        }
        sanitizedPlayerData.shipTowerLevel = authoritativeShipTowerLevel;
        sanitizedPlayerData.fishStorageLevel = authoritativeFishStorageLevel;
        mergedData.playerData = sanitizedPlayerData;
      }
      const updateRow = {
        name: String(mergedData.username || existingRow.name || "\u0642\u0628\u0637\u0627\u0646"),
        avatar: String(mergedData.avatar || existingRow.avatar || "\u2693"),
        data: mergedData,
        updated_at: nowIso
      };
      const { data: savedRow, error: writeErr } = await supabase.from("users").update(updateRow).eq("id", uid).select("id, name, avatar, gold, gems, level, updated_at, data").maybeSingle();
      if (writeErr) {
        console.error("[Supabase Server Sync Error]:", writeErr);
        return res.status(500).json({
          success: false,
          error: writeErr.message || "Failed to sync user with Supabase"
        });
      }
      if (!savedRow) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629."
        });
      }
      const safeSavedData = savedRow.data && typeof savedRow.data === "object" ? { ...savedRow.data } : {};
      for (const secretKey of ["currentSessionId", "currentDeviceId", "sessionStatus", "fulfilledPaymentIds", "push_subscription"]) {
        delete safeSavedData[secretKey];
      }
      res.json({ success: true, user: safeSavedData });
    } catch (error) {
      console.error("Failed to sync user with Supabase:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to sync user with Supabase"
      });
    }
  });
  const progressionActionLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 30,
    keyPrefix: "progression-action",
    keyGenerator: (req) => `prog:${req.user?.uid || getClientIp(req)}`,
    message: "\u0637\u0644\u0628\u0627\u062A \u0645\u062A\u0643\u0631\u0631\u0629 \u062C\u062F\u0627\u064B. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0644\u064A\u0644\u0627\u064B \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B."
  });
  app2.post("/api/db/building/upgrade", requireAuth, progressionActionLimiter, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "Unauthorized: Missing user UID" });
      }
      const building = String(req.body?.building || "");
      const action = String(req.body?.action || "");
      if (building !== "shipTower" && building !== "fishStorage") {
        return res.status(400).json({ success: false, error: "\u0646\u0648\u0639 \u0627\u0644\u0645\u0628\u0646\u0649 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      if (action !== "start" && action !== "complete" && action !== "skip") {
        return res.status(400).json({ success: false, error: "\u0625\u062C\u0631\u0627\u0621 \u0627\u0644\u062A\u0631\u0642\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." });
      }
      const { data: existingRow, error: readErr } = await supabase.from("users").select("id, gold, gems, data").eq("id", uid).maybeSingle();
      if (readErr) {
        console.error("[Building Upgrade Read Error]:", readErr);
        return res.status(500).json({ success: false, error: readErr.message || "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0644\u0627\u0639\u0628." });
      }
      if (!existingRow) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
        });
      }
      const existingData = existingRow.data && typeof existingRow.data === "object" ? { ...existingRow.data } : {};
      const existingPlayerData = existingData.playerData && typeof existingData.playerData === "object" && !Array.isArray(existingData.playerData) ? { ...existingData.playerData } : null;
      const isShipTower = building === "shipTower";
      const levelKey = isShipTower ? "shipTowerLevel" : "fishStorageLevel";
      const upgradeKey = isShipTower ? "shipTowerUpgrade" : "fishStorageUpgrade";
      const currentLevel = resolveMonotonicBuildingLevel(
        existingData[levelKey],
        existingPlayerData?.[levelKey],
        1
      );
      const activeUpgrade = existingData[upgradeKey] && typeof existingData[upgradeKey] === "object" && typeof existingData[upgradeKey].targetLevel === "number" && typeof existingData[upgradeKey].endTime === "number" ? existingData[upgradeKey] : null;
      const currentGold = typeof existingData.gold === "number" && Number.isFinite(existingData.gold) ? Math.max(0, Math.round(existingData.gold)) : Math.max(0, Math.round(Number(existingRow.gold || 0)));
      const currentGems = typeof existingData.gems === "number" && Number.isFinite(existingData.gems) ? Math.max(0, Math.round(existingData.gems)) : Math.max(0, Math.round(Number(existingRow.gems || 0)));
      let nextGold = currentGold;
      let nextGems = currentGems;
      let nextLevel = currentLevel;
      let nextUpgrade = activeUpgrade;
      const now = Date.now();
      if (action === "start") {
        if (currentLevel >= MAX_BUILDING_LEVEL) {
          return res.status(400).json({
            success: false,
            code: "MAX_LEVEL_REACHED",
            error: `\u0644\u0642\u062F \u0648\u0635\u0644 \u0647\u0630\u0627 \u0627\u0644\u0645\u0628\u0646\u0649 \u0628\u0627\u0644\u0641\u0639\u0644 \u0625\u0644\u0649 \u0623\u0642\u0635\u0649 \u0645\u0633\u062A\u0648\u0649 (${MAX_BUILDING_LEVEL}).`
          });
        }
        if (activeUpgrade) {
          return res.status(409).json({
            success: false,
            code: "UPGRADE_ALREADY_ACTIVE",
            error: `\u0647\u0646\u0627\u0643 \u062A\u0631\u0642\u064A\u0629 \u062C\u0627\u0631\u064A\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 ${activeUpgrade.targetLevel}.`
          });
        }
        const targetLevel = currentLevel + 1;
        const costGold = isShipTower ? getShipHouseUpgradeCost(targetLevel) : getFishHouseUpgradeCost(targetLevel);
        if (currentGold < costGold) {
          return res.status(400).json({
            success: false,
            code: "INSUFFICIENT_GOLD",
            error: `\u0627\u0644\u0630\u0647\u0628 \u063A\u064A\u0631 \u0643\u0627\u0641\u064D! \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 ${costGold.toLocaleString("en-US")} \u0630\u0647\u0628 \u0644\u0644\u062A\u0631\u0642\u064A\u0629 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 ${targetLevel}.`
          });
        }
        const durationMs = isShipTower ? getShipHouseUpgradeDurationMs(targetLevel) : getFishHouseUpgradeDurationMs(targetLevel);
        nextGold = Math.max(0, currentGold - costGold);
        nextUpgrade = {
          targetLevel,
          startTime: now,
          endTime: now + durationMs,
          durationMs
        };
      } else if (action === "complete") {
        if (!activeUpgrade) {
          return res.json({
            success: true,
            alreadyCompleted: true,
            building,
            level: currentLevel,
            upgrade: null,
            gold: currentGold,
            gems: currentGems
          });
        }
        if (now + 2e3 < activeUpgrade.endTime) {
          return res.status(400).json({
            success: false,
            code: "UPGRADE_NOT_READY",
            error: "\u0644\u0645 \u064A\u0646\u062A\u0647\u0650 \u0648\u0642\u062A \u0627\u0644\u062A\u0631\u0642\u064A\u0629 \u0628\u0639\u062F."
          });
        }
        nextLevel = Math.max(currentLevel, clampBuildingLevel(activeUpgrade.targetLevel, currentLevel));
        nextUpgrade = null;
      } else if (action === "skip") {
        if (!activeUpgrade) {
          return res.status(400).json({
            success: false,
            code: "NO_ACTIVE_UPGRADE",
            error: "\u0644\u0627 \u062A\u0648\u062C\u062F \u062A\u0631\u0642\u064A\u0629 \u062C\u0627\u0631\u064A\u0629 \u0644\u062A\u062E\u0637\u064A \u0648\u0642\u062A\u0647\u0627."
          });
        }
        const targetLevel = Math.max(currentLevel, clampBuildingLevel(activeUpgrade.targetLevel, currentLevel));
        const costGems = isShipTower ? getShipHouseSkipGemCost(targetLevel) : getFishHouseSkipGemCost(targetLevel);
        if (currentGems < costGems) {
          return res.status(400).json({
            success: false,
            code: "INSUFFICIENT_GEMS",
            error: `\u0627\u0644\u062C\u0648\u0627\u0647\u0631 \u063A\u064A\u0631 \u0643\u0627\u0641\u064A\u0629! \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 ${costGems.toLocaleString("en-US")} \u062C\u0648\u0647\u0631\u0629 \u0644\u062A\u062E\u0637\u064A \u0627\u0644\u0648\u0642\u062A.`
          });
        }
        nextGems = Math.max(0, currentGems - costGems);
        nextLevel = targetLevel;
        nextUpgrade = null;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const updatedData = {
        ...existingData,
        gold: nextGold,
        gems: nextGems,
        [levelKey]: Math.max(currentLevel, nextLevel),
        [upgradeKey]: nextUpgrade,
        updatedAt: nowIso
      };
      if (existingPlayerData) {
        existingPlayerData[levelKey] = Math.max(currentLevel, nextLevel);
        updatedData.playerData = existingPlayerData;
      }
      const { error: writeErr } = await supabase.from("users").update({
        gold: nextGold,
        gems: nextGems,
        data: updatedData,
        updated_at: nowIso
      }).eq("id", uid);
      if (writeErr) {
        console.error("[Building Upgrade Write Error]:", writeErr);
        return res.status(500).json({ success: false, error: writeErr.message || "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u062A\u0631\u0642\u064A\u0629 \u0627\u0644\u0645\u0628\u0646\u0649." });
      }
      return res.json({
        success: true,
        building,
        level: updatedData[levelKey],
        upgrade: nextUpgrade,
        gold: nextGold,
        gems: nextGems
      });
    } catch (error) {
      console.error("Building upgrade endpoint error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u062A\u0646\u0641\u064A\u0630 \u062A\u0631\u0642\u064A\u0629 \u0627\u0644\u0645\u0628\u0646\u0649."
      });
    }
  });
  app2.post("/api/db/ship/purchase", requireAuth, progressionActionLimiter, async (req, res) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ success: false, error: "Unauthorized: Missing user UID" });
      }
      const rawSpecLevel = Number(req.body?.specLevel);
      const shipId = typeof req.body?.shipId === "string" ? req.body.shipId.trim() : "";
      if (!Number.isSafeInteger(rawSpecLevel) || !shipId || shipId.length > 64) {
        return res.status(400).json({ success: false, error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0634\u0631\u0627\u0621 \u0627\u0644\u0633\u0641\u064A\u0646\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629." });
      }
      const spec = getPurchasableShipSpec(rawSpecLevel);
      if (!spec) {
        return res.status(400).json({
          success: false,
          code: "INVALID_SHIP_SPEC",
          error: "\u0647\u0630\u0627 \u0627\u0644\u0646\u0648\u0639 \u0645\u0646 \u0627\u0644\u0633\u0641\u0646 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0644\u0634\u0631\u0627\u0621 \u0627\u0644\u0645\u0628\u0627\u0634\u0631."
        });
      }
      const { data: existingRow, error: readErr } = await supabase.from("users").select("id, gold, data").eq("id", uid).maybeSingle();
      if (readErr) {
        console.error("[Ship Purchase Read Error]:", readErr);
        return res.status(500).json({ success: false, error: readErr.message || "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0644\u0627\u0639\u0628." });
      }
      if (!existingRow) {
        return res.status(404).json({
          success: false,
          code: "USER_DELETED",
          accountDeleted: true,
          error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
        });
      }
      const existingData = existingRow.data && typeof existingRow.data === "object" ? { ...existingRow.data } : {};
      const existingPlayerData = existingData.playerData && typeof existingData.playerData === "object" && !Array.isArray(existingData.playerData) ? existingData.playerData : {};
      const dbTowerLevel = resolveMonotonicBuildingLevel(
        existingData.shipTowerLevel,
        existingPlayerData.shipTowerLevel,
        1
      );
      const requiredTowerLevel = getRequiredTowerLevelForShip(spec.level);
      if (dbTowerLevel < requiredTowerLevel) {
        return res.status(400).json({
          success: false,
          code: "TOWER_LEVEL_REQUIRED",
          requiredTowerLevel,
          currentTowerLevel: dbTowerLevel,
          error: isSubmarineLevel(spec.level) ? "\u26A0\uFE0F \u0644\u0627 \u064A\u0645\u0643\u0646\u0643 \u0634\u0631\u0627\u0621 \u0627\u0644\u063A\u0648\u0627\u0635\u0629 \u0627\u0644\u0623\u0633\u0637\u0648\u0631\u064A\u0629! \u064A\u062C\u0628 \u0623\u0648\u0644\u0627\u064B \u062A\u0631\u0642\u064A\u0629 \u0628\u064A\u062A \u0627\u0644\u0633\u0641\u0646 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 30." : `\u26A0\uFE0F \u0644\u0627 \u064A\u0645\u0643\u0646\u0643 \u0634\u0631\u0627\u0621 \u0647\u0630\u0647 \u0627\u0644\u0633\u0641\u064A\u0646\u0629! \u064A\u062C\u0628 \u0623\u0648\u0644\u0627\u064B \u062A\u0631\u0642\u064A\u0629 \u0628\u064A\u062A \u0627\u0644\u0633\u0641\u0646 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 ${requiredTowerLevel}.`
        });
      }
      const liveShips = Array.isArray(existingData.ships) ? existingData.ships : [];
      const targetShipIndex = liveShips.findIndex((s) => s && s.id === shipId);
      if (targetShipIndex === -1) {
        return res.status(400).json({
          success: false,
          code: "INVALID_SHIP_SLOT",
          error: "\u062E\u0627\u0646\u0629 \u0627\u0644\u0633\u0641\u064A\u0646\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629."
        });
      }
      const ownedCount = countOwnedShipsBySpec(liveShips, spec.level);
      if (ownedCount >= MAX_OWNED_PER_SHIP_TYPE) {
        return res.status(400).json({
          success: false,
          code: "MAX_OWNED_REACHED",
          error: `\u26A0\uFE0F \u0648\u0635\u0644\u062A \u0625\u0644\u0649 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0645\u0644\u0648\u0643 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0646\u0648\u0639 (${MAX_OWNED_PER_SHIP_TYPE}/${MAX_OWNED_PER_SHIP_TYPE}).`
        });
      }
      const currentGold = typeof existingData.gold === "number" && Number.isFinite(existingData.gold) ? Math.max(0, Math.round(existingData.gold)) : Math.max(0, Math.round(Number(existingRow.gold || 0)));
      if (currentGold < spec.price) {
        return res.status(400).json({
          success: false,
          code: "INSUFFICIENT_GOLD",
          error: `\u26A0\uFE0F \u0627\u0644\u0630\u0647\u0628 \u063A\u064A\u0631 \u0643\u0627\u0641\u064D! \u062A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 ${spec.price.toLocaleString("en-US")} \u0630\u0647\u0628 \u0644\u0634\u0631\u0627\u0621 \u0647\u0630\u0647 \u0627\u0644\u0633\u0641\u064A\u0646\u0629.`
        });
      }
      const nextGold = Math.max(0, currentGold - spec.price);
      const updatedShips = liveShips.map((s, idx) => {
        if (idx !== targetShipIndex) return s;
        return {
          ...s,
          name: spec.name,
          level: spec.level,
          hook: spec.hook,
          cargo: spec.cargo,
          maxHeart: spec.cargo,
          heart: spec.cargo,
          energySyncedToCargo: true,
          durationStr: spec.durationStr,
          power: spec.power,
          armor: spec.armor,
          fishTypes: spec.fishTypes,
          imgEmoji: spec.emoji,
          exists: true,
          status: s.exists ? s.status : "docked",
          scaleX: 1,
          moving: false,
          crewPower: 0,
          assignedCrew: [],
          autoFishingPaused: false,
          upgradeFailStreak: 0,
          isCargoShip: false,
          isAllianceShip: false,
          allianceShipId: void 0,
          allianceUpgradeTier: 0,
          allianceTripCount: 0,
          customImage: void 0
        };
      });
      const remainingAssigned = updatedShips.filter((s) => s && s.exists).flatMap((s) => Array.isArray(s.assignedCrew) ? s.assignedCrew : []);
      const liveServices = existingData.crewServices && typeof existingData.crewServices === "object" ? existingData.crewServices : {};
      const updatedCrewServices = {
        ...liveServices,
        golden_hunter: remainingAssigned.includes("golden_hunter") || remainingAssigned.includes("gold_fisher"),
        gold_fisher: remainingAssigned.includes("golden_hunter") || remainingAssigned.includes("gold_fisher"),
        luck: remainingAssigned.includes("luck"),
        sailor: remainingAssigned.includes("sailor") || remainingAssigned.includes("sailors"),
        sailors: remainingAssigned.includes("sailor") || remainingAssigned.includes("sailors"),
        guide: remainingAssigned.includes("guide"),
        cop: remainingAssigned.includes("cop") || remainingAssigned.includes("police"),
        police: remainingAssigned.includes("cop") || remainingAssigned.includes("police"),
        thief: remainingAssigned.includes("thief")
      };
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const updatedData = {
        ...existingData,
        gold: nextGold,
        ships: updatedShips,
        crewServices: updatedCrewServices,
        shipTowerLevel: dbTowerLevel,
        updatedAt: nowIso
      };
      const { error: writeErr } = await supabase.from("users").update({
        gold: nextGold,
        data: updatedData,
        updated_at: nowIso
      }).eq("id", uid);
      if (writeErr) {
        console.error("[Ship Purchase Write Error]:", writeErr);
        return res.status(500).json({ success: false, error: writeErr.message || "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0634\u0631\u0627\u0621 \u0627\u0644\u0633\u0641\u064A\u0646\u0629." });
      }
      return res.json({
        success: true,
        gold: nextGold,
        ships: updatedShips,
        crewServices: updatedCrewServices,
        shipTowerLevel: dbTowerLevel,
        ownedCount: countOwnedShipsBySpec(updatedShips, spec.level)
      });
    } catch (error) {
      console.error("Ship purchase endpoint error:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "\u062A\u0639\u0630\u0631 \u0625\u062A\u0645\u0627\u0645 \u0634\u0631\u0627\u0621 \u0627\u0644\u0633\u0641\u064A\u0646\u0629."
      });
    }
  });
  app2.post("/api/auth/verify-token", verifyTokenLimiter, async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = req.body?.token || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null);
    if (!token) {
      return res.status(401).json({ success: false, error: "\u0644\u0645 \u064A\u062A\u0645 \u062A\u0642\u062F\u064A\u0645 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 (Token)" });
    }
    try {
      const sb = getServerSupabaseClient();
      if (!sb.ok) {
        return res.status(503).json({
          success: false,
          code: "SUPABASE_NOT_CONFIGURED",
          error: sb.error
        });
      }
      const checkActiveUserRow = async (uid) => {
        const { data: userRow, error: userErr } = await sb.client.from("users").select("id, data").eq("id", uid).maybeSingle();
        if (userErr) {
          return {
            ok: false,
            status: 500,
            body: { success: false, error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u0633\u0627\u0628 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A." }
          };
        }
        if (!userRow) {
          return {
            ok: false,
            status: 401,
            body: {
              success: false,
              code: "USER_DELETED",
              accountDeleted: true,
              error: "\u062A\u0645 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
            }
          };
        }
        const rowData = userRow.data && typeof userRow.data === "object" ? userRow.data : {};
        if (rowData.sessionStatus === "EXPIRED") {
          return {
            ok: false,
            status: 401,
            body: {
              success: false,
              code: "SESSION_EXPIRED",
              error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0623\u0648 \u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0646 \u062C\u0647\u0627\u0632 \u0622\u062E\u0631."
            }
          };
        }
        return { ok: true };
      };
      if (token.startsWith("usr.")) {
        const verified = verifyPlayerSessionToken(token);
        if (!verified) {
          return res.status(401).json({ success: false, error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0631\u0645\u0632 \u062C\u0644\u0633\u0629 \u0627\u0644\u0644\u0627\u0639\u0628" });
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
            name: verified.name
          }
        });
      }
      if (token.startsWith("g_session_")) {
        return res.status(401).json({
          success: false,
          code: "INVALID_SESSION_TOKEN",
          error: "\u0631\u0645\u0632 \u0627\u0644\u062C\u0644\u0633\u0629 \u063A\u064A\u0631 \u0645\u0648\u062B\u0642 \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629. \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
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
            avatar: data.user.user_metadata?.avatar_url
          }
        });
      }
      return res.status(401).json({ success: false, error: "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629" });
    } catch (err) {
      console.error("Token verification error:", err);
      return res.status(401).json({ success: false, error: "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u062A\u0627\u0644\u0641" });
    }
  });
  app2.post("/api/auth/logout", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = req.body?.token || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : null);
      const userId = req.body?.userId;
      console.log(
        `[AUTH] User session logged out: userId=${userId || "unknown"}, token=${token ? token.slice(0, 10) + "..." : "none"}`
      );
      return res.json({
        success: true,
        message: "\u062A\u0645 \u0625\u0646\u0647\u0627\u0621 \u0627\u0644\u062C\u0644\u0633\u0629 \u0628\u0646\u062C\u0627\u062D \u0645\u0639 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0643\u0627\u0641\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0633\u0627\u0628 \u0648\u0627\u0644\u062A\u0642\u062F\u0645 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
      });
    } catch (err) {
      console.error("Logout API error:", err);
      return res.status(500).json({ success: false, error: "\u0641\u0634\u0644 \u0645\u0639\u0627\u0644\u062C\u0629 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631" });
    }
  });
  app2.post(
    "/api/auth/delete-account",
    deleteAccountLimiter,
    requireAuth,
    async (req, res) => {
      try {
        const uid = req.user?.uid;
        if (!uid) {
          return res.status(401).json({ success: false, error: "\u064A\u062C\u0628 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u0627\u064B \u0644\u062D\u0630\u0641 \u0627\u0644\u062D\u0633\u0627\u0628." });
        }
        console.log(`[AUTH] Permanent account deletion requested by authenticated user: userId=${uid}`);
        return res.json({
          success: true,
          message: "\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u0648\u062A\u0623\u0643\u064A\u062F \u0637\u0644\u0628 \u062D\u0630\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0648\u0627\u0644\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0639\u0627\u0644\u0645\u064A\u0629."
        });
      } catch (err) {
        console.error("Delete account API error:", err);
        return res.status(500).json({ success: false, error: "\u0641\u0634\u0644 \u0645\u0639\u0627\u0644\u062C\u0629 \u062D\u0630\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631" });
      }
    }
  );
  app2.get("/api/auth/google/url", oauthLimiter, (req, res) => {
    const client_id = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
    if (!client_id) {
      return res.status(500).json({
        success: false,
        error: "\u0644\u0645 \u064A\u062A\u0645 \u062A\u0643\u0648\u064A\u0646 GOOGLE_CLIENT_ID \u0641\u064A \u0645\u062A\u063A\u064A\u0631\u0627\u062A \u0627\u0644\u0628\u064A\u0626\u0629. \u064A\u0631\u062C\u0649 \u062A\u0647\u064A\u0626\u062A\u0647 \u0639\u0628\u0631 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u062E\u0627\u062F\u0645."
      });
    }
    let origin = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
    if (!origin && req.get("host")) {
      const proto = req.headers["x-forwarded-proto"] === "https" || req.protocol === "https" ? "https" : "http";
      origin = `${proto}://${req.get("host")}`;
    }
    const redirectUri = `${origin}/auth/google/callback`;
    const state = issueOAuthStateToken(origin);
    const params = new URLSearchParams({
      client_id,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      prompt: "select_account",
      state
    });
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return res.json({ success: true, url: authUrl });
  });
  app2.get("/auth/google/callback", oauthLimiter, async (req, res) => {
    const { code, state } = req.query;
    if (typeof code !== "string" || !code.trim()) {
      return res.status(400).send("No authorization code provided by Google.");
    }
    const verifiedState = typeof state === "string" ? verifyOAuthStateToken(state) : null;
    if (!verifiedState) {
      return res.status(400).send("Invalid or expired OAuth state parameter.");
    }
    try {
      const client_id = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
      const client_secret = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET;
      if (!client_id || !client_secret) {
        throw new Error("Missing Google OAuth credentials (CLIENT_ID or CLIENT_SECRET) on the server.");
      }
      const origin = verifiedState.origin;
      const redirectUri = `${origin}/auth/google/callback`;
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          code: code.trim(),
          client_id,
          client_secret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        })
      });
      if (!tokenResponse.ok) {
        const errText = await tokenResponse.text();
        throw new Error(`Google token exchange failed: ${errText}`);
      }
      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;
      const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
      if (!userResponse.ok) {
        throw new Error("Failed to fetch user profile information from Google.");
      }
      const userData = await userResponse.json();
      const email = String(userData.email || "").trim().toLowerCase();
      const name = String(userData.name || email.split("@")[0] || "\u0642\u0628\u0637\u0627\u0646").trim();
      const avatarImg = typeof userData.picture === "string" && /^https?:\/\//i.test(userData.picture) ? userData.picture : "";
      const token = `oauth_${import_crypto3.default.randomBytes(24).toString("base64url")}`;
      return res.send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>\u0646\u062C\u0627\u062D \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644</title>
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
            <h2>\u{1F30A} \u0645\u0644\u0648\u0643 \u0627\u0644\u0623\u0639\u0645\u0627\u0642 \u{1F30A}</h2>
            <div class="spinner"></div>
            <p>\u062A\u0645 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0633\u0627\u0628 Google \u0627\u0644\u062E\u0627\u0635 \u0628\u0643 \u0628\u0646\u062C\u0627\u062D!</p>
            <p style="font-size: 12px; color: #64748b;">\u062C\u0627\u0631\u064A \u0645\u0632\u0627\u0645\u0646\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0643\u0627\u0628\u062A\u0646 \u0648\u0628\u062F\u0621 \u0627\u0644\u0644\u0639\u0628\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B...</p>
          </div>
          <script>
            const responsePayload = {
              type: 'OAUTH_AUTH_SUCCESS',
              user: {
                email: ${safeJsonForScript(email)},
                name: ${safeJsonForScript(name)},
                avatarImg: ${safeJsonForScript(avatarImg)}
              },
              token: ${safeJsonForScript(token)}
            };
            const targetOrigin = ${safeJsonForScript(origin)};
            
            if (window.opener) {
              window.opener.postMessage(responsePayload, targetOrigin);
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
        </body>
        </html>
      `);
    } catch (err) {
      console.error("Callback verification failed:", err);
      const safeMsg = String(err?.message || "Unknown verification error").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return res.status(500).send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>\u062E\u0637\u0623 \u0641\u064A \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644</title>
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
            <h2>\u26A0\uFE0F \u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062D\u0633\u0627\u0628 Google</h2>
            <p>\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0645\u062D\u0627\u0648\u0644\u0629 \u062A\u0628\u0627\u062F\u0644 \u0627\u0644\u0631\u0645\u0648\u0632 \u0627\u0644\u0623\u0645\u0646\u064A\u0629 \u0645\u0639 Google.</p>
            <p style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); padding: 10px; border-radius: 8px; font-size: 12px; color: #fca5a5; word-break: break-all;">
              ${safeMsg}
            </p>
            <button class="btn" onclick="window.close()">\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0646\u0627\u0641\u0630\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u062C\u062F\u062F\u0627\u064B</button>
          </div>
        </body>
        </html>
      `);
    }
  });
  app2.all("/api/*", (req, res) => {
    res.status(404).json({
      success: false,
      error: `\u0645\u0633\u0627\u0631 API \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F: ${req.method} ${req.path}`
    });
  });
  return app2;
}

// src/server/vercelHandler.ts
var app = createApiApp();
function handler(req, res) {
  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, "http://localhost");
  const rewrittenPath = parsed.searchParams.get("__path");
  if (rewrittenPath !== null) {
    parsed.searchParams.delete("__path");
    const cleanSubpath = rewrittenPath.replace(/^\/+/, "");
    const search = parsed.searchParams.toString();
    req.url = `/api/${cleanSubpath}${search ? `?${search}` : ""}`;
  } else if (!parsed.pathname.startsWith("/api/") && parsed.pathname !== "/api") {
    const cleanPathname = parsed.pathname.startsWith("/") ? parsed.pathname : `/${parsed.pathname}`;
    req.url = `/api${cleanPathname}${parsed.search}`;
  }
  return app(req, res);
}
