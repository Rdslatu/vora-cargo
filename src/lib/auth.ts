/**
 * Minimal signed-cookie session for the admin area.
 * Uses Web Crypto so it works in both the Node and Edge (proxy) runtimes.
 * The cookie only carries the user id; permissions are always read fresh from the DB.
 */

export const SESSION_COOKIE = "vc_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export type SessionData = { id: number; u: string; exp: number };

function secret() {
  const s = process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("Set AUTH_SECRET (or ADMIN_PASSWORD) in .env");
  return s;
}

function toBase64Url(bytes: Uint8Array) {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return toBase64Url(new Uint8Array(sig));
}

/** Signs any small JSON payload (must contain `exp`, unix seconds). */
export async function signPayload(data: Record<string, unknown>) {
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(data)));
  return `${payload}.${await hmac(payload)}`;
}

/** Verifies a token produced by signPayload; returns null when tampered or expired. */
export async function verifyPayload<T extends { exp: number }>(token?: string | null): Promise<T | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await hmac(payload);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as T;
    if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function createSessionToken(user: { id: number; email: string }) {
  return signPayload({ id: user.id, u: user.email, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS } satisfies SessionData);
}

export async function verifySessionToken(token?: string | null): Promise<SessionData | null> {
  const data = await verifyPayload<SessionData>(token);
  if (!data || typeof data.id !== "number") return null;
  return data;
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
