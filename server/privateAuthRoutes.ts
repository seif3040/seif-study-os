import { authenticatePrivateAccount } from "./privateAccounts.js";
import type { Express } from "express";
import { getUserByOpenId, upsertUser } from "./db.js";
import { createPrivateSession, PRIVATE_SESSION_COOKIE, privateOwnerEmail, privateOwnerOpenId, readPrivateSession, validPrivateCredentials } from "./privateAuth.js";

function cookieOptions(req: Parameters<Express["post"]>[1] extends (req: infer R, ...args: any[]) => any ? R : never) {
  const secure = req.protocol === "https" || req.headers["x-forwarded-proto"] === "https";
  return { httpOnly: true, secure, sameSite: "lax" as const, maxAge: 14 * 24 * 60 * 60 * 1000, path: "/" };
}

async function ensurePrivateOwner() {
  await upsertUser({ openId: privateOwnerOpenId, email: privateOwnerEmail, name: "Seif", loginMethod: "private-password", role: "admin", lastSignedIn: new Date() });
  return getUserByOpenId(privateOwnerOpenId);
}

export function registerPrivateAuthRoutes(app: Express) {
  const attempts = new Map<string, { count: number; until: number }>();
  app.post("/api/private-auth/sign-in", async (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (typeof email !== "string" || typeof password !== "string" || email.length > 320 || password.length > 256) {
      res.status(401).json({ success: false, message: "بيانات الدخول غير صحيحة." }); return;
    }
    const key = (req.ip ?? "") + ":" + email.trim().toLowerCase();
    const previous = attempts.get(key);
    const limit = previous && previous.until > Date.now() ? previous : { count: 0, until: Date.now() + 900000 };
    if (limit.count >= 10) { res.status(429).json({ success: false, message: "محاولات كتير. جرّب بعد ربع ساعة." }); return; }
    limit.count++; attempts.set(key, limit);
    if (attempts.size > 10000) for (const [entry, value] of Array.from(attempts.entries())) if (value.until < Date.now()) attempts.delete(entry);
    try {
      const user = validPrivateCredentials(email, password) ? await ensurePrivateOwner()
        : email.trim().toLowerCase() === privateOwnerEmail ? null : await authenticatePrivateAccount(email, password);
      if (!user) { res.status(401).json({ success: false, message: "بيانات الدخول غير صحيحة." }); return; }
      attempts.delete(key);
      const sessionToken = await createPrivateSession(user.openId);
    res.cookie(PRIVATE_SESSION_COOKIE, sessionToken, cookieOptions(req));
    const isMobileClient = req.header("x-client") === "seif-study-os-mobile";
    res.json({ success: true, email: user.email, ...(isMobileClient ? { sessionToken } : {}) });
    } catch { res.status(503).json({ success: false, message: "تعذّر تسجيل الدخول حاليًا. حاول تاني." }); }
  });

  app.get("/api/private-auth/session", async (req, res) => {
    const openId = await readPrivateSession(req.headers.cookie, req.headers.authorization);
    const user = openId ? await getUserByOpenId(openId) : null;
    res.status(user ? 200 : 401).json({ authenticated: Boolean(user), userId: user?.id ?? null, email: user?.email ?? null });
  });

  app.post("/api/private-auth/sign-out", (req, res) => {
    res.clearCookie(PRIVATE_SESSION_COOKIE, { ...cookieOptions(req), maxAge: -1 });
    res.json({ success: true });
  });
}
