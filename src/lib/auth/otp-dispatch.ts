import { generateId, generateOtpCode, hashToken } from "@/lib/auth/crypto";
import {
  sendOtpEmail,
  shouldAllowOtpPreview,
  type OtpEmailPurpose,
  type SendEmailResult,
} from "@/services/email.service";
import type { DatabaseSchema, PendingRegistrationData } from "@/types/domain";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

/** Invalidates older unconsumed email OTPs for `(email, purpose)` and stores a fresh hashed OTP. */
export function issueOtpInDraft(
  db: DatabaseSchema,
  params: {
    email: string;
    purpose: OtpEmailPurpose;
    enforceCooldown?: boolean;
    pendingRegistration?: PendingRegistrationData;
  }
): { otp: string; expiresAt: string } | { rateLimitedSeconds: number } {
  const email = params.email.toLowerCase().trim();
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  const latestActive = [...db.otpVerifications]
    .reverse()
    .find((o) => o.email === email && o.purpose === params.purpose && !o.consumedAt);

  if (params.enforceCooldown && latestActive) {
    const elapsed = now - new Date(latestActive.lastSentAt).getTime();
    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      return { rateLimitedSeconds: Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000) };
    }
  }

  const carriedRegistration =
    params.pendingRegistration ??
    (params.purpose === "verify_email" ? latestActive?.pendingRegistration : undefined);

  for (const prev of db.otpVerifications) {
    if (prev.email === email && prev.purpose === params.purpose && !prev.consumedAt) {
      prev.consumedAt = nowIso;
    }
  }

  const otp = generateOtpCode();
  const expiresAt = new Date(now + OTP_TTL_MS).toISOString();
  db.otpVerifications.push({
    id: generateId("otp"),
    email,
    channel: "EMAIL",
    otpHash: hashToken(`${email}:${otp}:${params.purpose}`),
    purpose: params.purpose,
    pendingRegistration: carriedRegistration,
    expiresAt,
    attempts: 0,
    lastSentAt: nowIso,
  });

  return { otp, expiresAt };
}

/** Dispatches OTP over configured mail transport and applies production OTP preview redaction. */
export async function dispatchOtpAndBuildPayload(params: {
  toEmail: string;
  recipientName?: string;
  otp: string;
  purpose: OtpEmailPurpose;
}): Promise<{
  emailResult: SendEmailResult;
  allowPreview: boolean;
  devOtpPreview?: string;
}> {
  const emailResult = await sendOtpEmail({
    toEmail: params.toEmail,
    recipientName: params.recipientName,
    otp: params.otp,
    purpose: params.purpose,
  });
  const allowPreview = shouldAllowOtpPreview(emailResult.sent);
  return {
    emailResult,
    allowPreview,
    devOtpPreview: allowPreview ? params.otp : undefined,
  };
}
