/**
 * Admin session — server-side only.
 *
 * The session is a stateless token stored in an httpOnly cookie:
 *   base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload, ADMIN_SESSION_SECRET))
 *
 * - httpOnly: JavaScript in the browser cannot read or forge it (unlike localStorage).
 * - Signed: any tampering with the payload invalidates the signature.
 * - Expiring: `exp` is enforced on every verification.
 *
 * Uses the Web Crypto API so it works in Route Handlers, Server Components and Proxy.
 * NEVER import this file from a Client Component.
 */

export const ADMIN_SESSION_COOKIE = "shewimy_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

export interface AdminSession {
  readonly uid: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: string;
  readonly iat: number;
  readonly exp: number;
}

export type AdminSessionInput = Pick<AdminSession, "uid" | "email" | "displayName" | "role">;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.trim().length < 32) {
    // Fail closed: without a strong secret no session can be issued or accepted.
    throw new Error("ADMIN_SESSION_SECRET is missing or shorter than 32 characters.");
  }
  return secret;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function isAdminSession(value: unknown): value is AdminSession {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.uid === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.displayName === "string" &&
    typeof candidate.role === "string" &&
    typeof candidate.iat === "number" &&
    typeof candidate.exp === "number"
  );
}

export async function createAdminSessionToken(input: AdminSessionInput): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload: AdminSession = {
    uid: input.uid,
    email: input.email,
    displayName: input.displayName,
    role: input.role,
    iat: issuedAt,
    exp: issuedAt + ADMIN_SESSION_MAX_AGE_SECONDS,
  };
  const encodedPayload = base64UrlEncode(textEncoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", await getHmacKey(), textEncoder.encode(encodedPayload));
  return `${encodedPayload}.${base64UrlEncode(new Uint8Array(signature))}`;
}

/**
 * Returns the session if the token is authentic and not expired, otherwise null.
 * Never throws for bad input — any malformed token is simply rejected.
 */
export async function verifyAdminSessionToken(token: string | undefined | null): Promise<AdminSession | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSignature] = parts;

  try {
    const signatureIsValid = await crypto.subtle.verify(
      "HMAC",
      await getHmacKey(),
      base64UrlDecode(encodedSignature),
      textEncoder.encode(encodedPayload)
    );
    if (!signatureIsValid) return null;

    const parsed: unknown = JSON.parse(textDecoder.decode(base64UrlDecode(encodedPayload)));
    if (!isAdminSession(parsed)) return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  };
}
