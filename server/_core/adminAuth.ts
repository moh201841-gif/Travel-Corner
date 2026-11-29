/**
 * Single-administrator password login (Phase 1 of the Manus migration).
 *
 * This replaces the Manus OAuth identity provider only. Everything downstream is unchanged: the
 * session is still a locally signed JWT (sdk.signSession), still carried in the same HttpOnly
 * cookie, still verified by sdk.authenticateRequest, and the admin gate is still
 * adminProcedure's `ctx.user.role !== "admin"` check.
 *
 * Design notes that matter for security:
 *
 *   - The password is never stored. ADMIN_PASSWORD_HASH holds a scrypt digest produced by
 *     `pnpm admin:hash`; scrypt comes from node:crypto, so this adds no dependency.
 *   - Comparison is constant-time (timingSafeEqual) and the parsed parameters come from the stored
 *     hash, so an older hash with different cost parameters still verifies.
 *   - The administrator identity comes from OWNER_OPEN_ID (server configuration), never from the
 *     request. A caller cannot nominate which account to sign in as.
 *   - The admin row is written to the database *before* the session is issued. This is required:
 *     sdk.authenticateRequest falls back to syncing the user from the OAuth server when the row is
 *     missing, which would fail off-Manus. If the row cannot be persisted we refuse to issue a
 *     session rather than hand out a cookie that cannot authenticate.
 *   - Failed attempts are rate limited per client, identified by clientKey below. Client identity
 *     never comes from an unverified forwarding header; see that function for the proxy trust
 *     model. The limiter is in-process, so it resets on restart and is per-instance; that is
 *     adequate for a single-admin deployment on one instance and is documented in .env.example.
 */
import { isIP } from "node:net";
import type { Express, Request, Response } from "express";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { ADMIN_HASH_SCHEME, adminHashFormatError, hashAdminPassword, verifyAdminPassword } from "./passwordHash";
import { ENV } from "./env";
import { sdk } from "./sdk";

/**
 * Re-exported so the login route, the tests and `pnpm admin:hash` all name one hashing
 * implementation. The primitives themselves live in ./passwordHash.
 */
export { ADMIN_HASH_SCHEME, adminHashFormatError, hashAdminPassword, verifyAdminPassword };

/** Failed attempts allowed per client before the login route refuses to check the password. */
export const MAX_FAILED_ATTEMPTS = 5;
/** How long a client stays locked out after exhausting its attempts. */
export const LOCKOUT_MS = 15 * 60 * 1000;

type AttemptRecord = { failures: number; firstFailureAt: number; lockedUntil: number };

const attempts = new Map<string, AttemptRecord>();

/** Normalise one X-Forwarded-For entry to a bare address, or null when it is not an address. */
function asAddress(entry: string): string | null {
  if (isIP(entry)) return entry;
  // Some proxies append a port, and IPv6 entries may be bracketed.
  const bracketed = entry.match(/^\[(.+)\](?::\d+)?$/);
  if (bracketed && isIP(bracketed[1]!)) return bracketed[1]!;
  const withPort = entry.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  if (withPort && isIP(withPort[1]!)) return withPort[1]!;
  return null;
}

/**
 * Stable per-client key for rate limiting.
 *
 * X-Forwarded-For is append-only: each proxy adds the address it received the request from, so the
 * right-hand entries are the ones written by infrastructure we control and everything to their left
 * is supplied by the caller. Reading the leftmost entry — as this did before — let an attacker send
 * a different spoofed value on every attempt, giving each one its own bucket and defeating the
 * lockout entirely.
 *
 * ENV.trustedProxyHops says how many entries at the right-hand end were written by trusted proxies.
 * It defaults to 0, which ignores the header completely and keys on the socket address, which a
 * client cannot forge. That is fail-closed: see the operational note in .env.example, because behind
 * a proxy it puts every client in one bucket.
 */
export function clientKey(req: Request): string {
  const socketAddress = req.socket?.remoteAddress ?? "unknown";
  const hops = ENV.trustedProxyHops;
  if (hops <= 0) return socketAddress;

  const forwarded = req.headers["x-forwarded-for"];
  const chain = (Array.isArray(forwarded) ? forwarded.join(",") : (forwarded ?? ""))
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");

  // Fewer entries than expected means the request did not come through the configured proxies, so
  // there is no entry we can trust: fall back to the address we observed ourselves.
  if (chain.length < hops) return socketAddress;

  return asAddress(chain[chain.length - hops]!) ?? socketAddress;
}

/** Remaining lockout in milliseconds, or 0 when the client may attempt a login. */
export function lockoutRemainingMs(key: string, now = Date.now()): number {
  const record = attempts.get(key);
  if (!record) return 0;
  if (record.lockedUntil > now) return record.lockedUntil - now;
  if (record.lockedUntil !== 0 && record.lockedUntil <= now) {
    attempts.delete(key);
    return 0;
  }
  // Attempts age out once the window has passed without a lockout.
  if (now - record.firstFailureAt > LOCKOUT_MS) {
    attempts.delete(key);
  }
  return 0;
}

export function recordFailedAttempt(key: string, now = Date.now()): void {
  const existing = attempts.get(key);
  if (!existing || now - existing.firstFailureAt > LOCKOUT_MS) {
    attempts.set(key, { failures: 1, firstFailureAt: now, lockedUntil: 0 });
    return;
  }
  existing.failures += 1;
  if (existing.failures >= MAX_FAILED_ATTEMPTS) {
    existing.lockedUntil = now + LOCKOUT_MS;
  }
}

export function clearFailedAttempts(key: string): void {
  attempts.delete(key);
}

/** Test-only: drop all rate-limit state so cases do not leak into one another. */
export function resetLoginRateLimit(): void {
  attempts.clear();
}

/** Configuration the login route needs before it can authenticate anybody. */
export function adminLoginConfigError(): string | null {
  if (!ENV.adminPasswordHash) return "ADMIN_PASSWORD_HASH is not configured";
  // A digest that cannot be parsed makes every password wrong, and the 401 that results is by
  // design indistinguishable from a wrong password. Treating it as a configuration fault instead
  // means the operator is told the login is misconfigured and the log says exactly how, rather than
  // both of us concluding the password is wrong. The reason describes the digest's shape only.
  const hashProblem = adminHashFormatError(ENV.adminPasswordHash);
  if (hashProblem) return `ADMIN_PASSWORD_HASH is malformed: ${hashProblem}`;
  if (!ENV.cookieSecret) return "JWT_SECRET is not configured";
  if (!ENV.ownerOpenId) return "OWNER_OPEN_ID is not configured";
  // sdk.verifySession requires a non-empty appId in the session payload, so an unset VITE_APP_ID
  // would produce a cookie that fails its own verification: the login would appear to succeed and
  // every admin request would then be refused. Fail closed here instead.
  if (!ENV.appId) return "VITE_APP_ID is not configured";
  return null;
}

/**
 * A second rate-limit bucket, keyed by the account being attempted.
 *
 * The per-client bucket alone is not enough once there are several accounts: with
 * TRUSTED_PROXY_HOPS set for a real proxy, an attacker spread across many addresses gets a fresh
 * allowance from each one against the same mailbox. Keying a bucket on the normalised email as well
 * caps the attempts any single account can absorb, wherever they come from. Both buckets must be
 * clear for the password to be checked, and a success clears both.
 *
 * The trade-off is deliberate and stated: an attacker who knows a staff address can lock that one
 * account out for the lockout window. For a handful of staff accounts that is the right way round —
 * a brief lockout the owner can wait out, rather than an unbounded guessing budget.
 */
function accountKey(email: string): string {
  return `account:${email}`;
}

/** Lower-cased and trimmed, so "Owner@Example.com " and "owner@example.com" are one account. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

type Authenticated = {
  openId: string;
  name: string;
  role: "admin" | "editor";
  mustChangePassword: boolean;
};

/**
 * The owner account configured in the environment.
 *
 * This is the bootstrap path and it stays exactly as it was: no email, just the password checked
 * against ADMIN_PASSWORD_HASH. It is how the first administrator gets in to create the staff
 * accounts, and how anybody gets back in if every account in the database is locked out or deleted,
 * so it is never disabled by the existence of database accounts.
 */
async function authenticateOwner(password: string): Promise<Authenticated | null> {
  const valid = await verifyAdminPassword(password, ENV.adminPasswordHash);
  if (!valid) return null;
  return {
    openId: ENV.ownerOpenId,
    name: "Travel Corner administrator",
    role: "admin",
    mustChangePassword: false,
  };
}

/**
 * A staff account from the database.
 *
 * Returns null for every failure — wrong address, wrong password, suspended account, an account
 * with no password set — so the response cannot be used to work out which addresses exist.
 */
async function authenticateStaff(email: string, password: string): Promise<Authenticated | null> {
  const account = await db.getStaffByEmail(email);
  if (!account) return null;
  if (!account.isActive) {
    console.warn(`[AdminAuth] sign-in refused: the account for ${email} is suspended`);
    return null;
  }
  if (!account.passwordHash) return null;
  if (!(await verifyAdminPassword(password, account.passwordHash))) return null;
  if (account.role !== "admin" && account.role !== "editor") return null;

  return {
    openId: account.openId,
    name: account.name ?? email,
    role: account.role,
    mustChangePassword: account.mustChangePassword,
  };
}

export function registerAdminAuthRoutes(app: Express) {
  app.post("/api/admin/login", async (req: Request, res: Response) => {
    const configError = adminLoginConfigError();
    if (configError) {
      // Logged without values; the response stays generic so configuration is not disclosed.
      console.error(`[AdminAuth] login unavailable: ${configError}`);
      res.status(503).json({ error: "Administrator login is not configured." });
      return;
    }

    const body = req.body as { password?: unknown; email?: unknown } | undefined;
    const password = body?.password;
    const rawEmail = typeof body?.email === "string" ? body.email : "";
    const email = normalizeEmail(rawEmail);

    // Both buckets are consulted before the password is touched, and both are charged on failure.
    const keys = email === "" ? [clientKey(req)] : [clientKey(req), accountKey(email)];
    const remaining = Math.max(...keys.map((key) => lockoutRemainingMs(key)));
    if (remaining > 0) {
      res.setHeader("Retry-After", String(Math.ceil(remaining / 1000)));
      res.status(429).json({ error: "Too many attempts. Try again later." });
      return;
    }
    const chargeFailure = () => keys.forEach((key) => recordFailedAttempt(key));

    if (typeof password !== "string" || password.length === 0) {
      chargeFailure();
      res.status(400).json({ error: "A password is required." });
      return;
    }

    let identity: Authenticated | null = null;
    try {
      identity = email === "" ? await authenticateOwner(password) : await authenticateStaff(email, password);
    } catch (error) {
      // A database failure while looking up a staff account is not a wrong password, and saying so
      // keeps the owner from chasing a credential problem that does not exist.
      console.error("[AdminAuth] could not verify the sign-in:", error);
      res.status(503).json({ error: "Administrator login is temporarily unavailable." });
      return;
    }

    if (!identity) {
      chargeFailure();
      res.status(401).json({ error: email === "" ? "Incorrect password." : "Incorrect email or password." });
      return;
    }

    // Persist before issuing a session: authenticateRequest resolves the role from this row, and
    // would otherwise try to sync the user from the OAuth server, which does not exist off-Manus.
    try {
      await db.upsertUser({
        openId: identity.openId,
        name: identity.name,
        loginMethod: "password",
        lastSignedIn: new Date(),
        role: identity.role,
      });
    } catch (error) {
      console.error("[AdminAuth] failed to persist the staff account:", error);
      res.status(503).json({ error: "Administrator login is temporarily unavailable." });
      return;
    }

    const stored = await db.getUserByOpenId(identity.openId);
    if (!stored || (stored.role !== "admin" && stored.role !== "editor")) {
      console.error("[AdminAuth] staff account missing after upsert; refusing to issue a session");
      res.status(503).json({ error: "Administrator login is temporarily unavailable." });
      return;
    }

    const sessionToken = await sdk.createSessionToken(identity.openId, {
      name: identity.name,
      expiresInMs: ONE_YEAR_MS,
    });

    keys.forEach((key) => clearFailedAttempts(key));
    res.cookie(COOKIE_NAME, sessionToken, {
      ...getSessionCookieOptions(req),
      maxAge: ONE_YEAR_MS,
    });
    // `mustChangePassword` tells the dashboard to show the change-password form straight away for an
    // account whose password was set by somebody else.
    res.status(200).json({ ok: true, role: stored.role, mustChangePassword: stored.mustChangePassword });
  });
}
