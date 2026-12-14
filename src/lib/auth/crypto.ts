import crypto from "crypto";

const DEFAULT_DEV_SECRET = "mpsc-master-dev-secret-change-in-production-2026";

export function isAuthSecretConfigured(): boolean {
  const val = process.env.AUTH_SECRET?.trim();
  return Boolean(val && val.length >= 16 && val !== "change-this-to-a-secure-32-char-random-secret");
}

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 8) {
    return configured;
  }
  return DEFAULT_DEV_SECRET;
}

export function generateId(prefix = "id"): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function generateOtpCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return String(num);
}

export function hashToken(raw: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(raw).digest("hex");
}

export function signSessionCookie(sessionId: string): string {
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(sessionId).digest("hex");
  return `${sessionId}.${sig}`;
}

export function verifySessionCookie(cookieValue: string): string | null {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [sessionId, sig] = parts;
  const expected = crypto.createHmac("sha256", getAuthSecret()).update(sessionId).digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? sessionId : null;
}

export function verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
