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

/** Runs an equivalent scrypt pass when an account is missing so timing cannot leak existence. */
export function runDummyPasswordCheck(password: string): void {
  crypto.scryptSync(password || "dummy", "mpsc-timing-pad-salt-2026", 64);
}

export function generateOtpCode(): string {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}

export function normalizePhone(raw: string): string {
  return raw.replace(/[\s()-]/g, "").trim();
}

export function maskIpAddress(rawIp: string | null | undefined): string | undefined {
  if (!rawIp) return undefined;
  const first = rawIp.split(",")[0]?.trim();
  if (!first) return undefined;
  if (first.includes(".")) {
    const parts = first.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
  }
  if (first.includes(":")) {
    const parts = first.split(":");
    return `${parts.slice(0, 4).join(":")}::`;
  }
  return first.slice(0, 64);
}

export function extractRequestMeta(req?: Request): {
  ipAddress?: string;
  userAgent?: string;
} {
  if (!req) return {};
  const forwarded = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip");
  const ua = req.headers.get("user-agent")?.trim();
  return {
    ipAddress: maskIpAddress(forwarded),
    userAgent: ua ? ua.slice(0, 240) : undefined,
  };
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
