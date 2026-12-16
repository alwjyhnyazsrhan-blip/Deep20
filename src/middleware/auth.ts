import { Request, Response, NextFunction } from "express";
import { getServerSupabaseClient } from "../server/supabaseAdmin";
import { verifyPlayerSessionToken } from "../server/sessionTokens";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
  authMethod: "server_session" | "supabase_auth";
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = String(req.headers.authorization || "").trim();
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "غير مصرح: مفقود رمز جلسة اللاعب. يرجى تسجيل الدخول أولاً.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: "غير مصرح: رمز الجلسة فارغ.",
    });
  }

  // 1. Server-signed player session token (issued directly after Supabase users verification)
  if (token.startsWith("usr.")) {
    const verified = verifyPlayerSessionToken(token);
    if (!verified) {
      return res.status(401).json({
        success: false,
        error: "انتهت صلاحية جلسة اللاعب أو تعذر التحقق منها. حدّث الصفحة وأعد المحاولة.",
      });
    }
    req.user = {
      uid: verified.uid,
      email: verified.email,
      name: verified.name,
      authMethod: "server_session",
    };
    return next();
  }

  // 2. Native Supabase Auth JWT verification (no Firebase dependency)
  const sb = getServerSupabaseClient();
  if (!sb.ok) {
    return res.status(503).json({
      success: false,
      code: "SUPABASE_NOT_CONFIGURED",
      error: sb.error,
      missingEnv: sb.env.missingVars,
    });
  }

  try {
    const { data, error } = await sb.client.auth.getUser(token);
    if (error || !data?.user?.id) {
      return res.status(401).json({
        success: false,
        error: "انتهت صلاحية الجلسة أو رمز التحقق غير صالح. أعد تسجيل الدخول ثم حاول مجدداً.",
      });
    }
    const supaUser = data.user;
    req.user = {
      uid: supaUser.id,
      email: String(supaUser.email || "").trim().toLowerCase(),
      name: String(
        supaUser.user_metadata?.full_name ||
          supaUser.user_metadata?.name ||
          supaUser.user_metadata?.username ||
          ""
      ).trim(),
      authMethod: "supabase_auth",
    };
    return next();
  } catch (err: any) {
    console.error("[requireAuth] Supabase token verification error:", err);
    return res.status(401).json({
      success: false,
      error: "تعذر التحقق من جلسة المستخدم عبر Supabase. حدّث الصفحة وحاول مجدداً.",
    });
  }
};
