import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { hashToken } from "@/lib/auth/crypto";
import {
  attachSessionCookie,
  createSessionForUser,
  isUserOnboardingCompleted,
  sanitizeUser,
} from "@/lib/auth/session";
import { appendAuditLog } from "@/lib/auth/audit";
import { verifyOtpSchema } from "@/validators/schemas";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid OTP request" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const { otp, purpose } = parsed.data;

    const outcome = await mutateDbAsync((db) => {
      const record = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === purpose && !o.consumedAt);

      if (!record) {
        return { error: "No active OTP found. Please request a new code.", status: 400 };
      }

      if (new Date(record.expiresAt).getTime() < Date.now()) {
        return { error: "OTP has expired. Please resend a new code.", status: 400 };
      }

      if (record.attempts >= 5) {
        return { error: "Maximum OTP attempts exceeded. Please request a new code.", status: 429 };
      }

      const expectedHash = hashToken(`${email}:${otp}:${purpose}`);
      if (record.otpHash !== expectedHash) {
        record.attempts += 1;
        return {
          error: `Invalid OTP. ${Math.max(0, 5 - record.attempts)} attempts remaining.`,
          status: 400,
        };
      }

      const nowIso = new Date().toISOString();
      const user = db.users.find((u) => u.email.toLowerCase() === email && u.status === "active");
      if (!user) {
        return { error: "Active account not found", status: 404 };
      }

      record.consumedAt = nowIso;
      user.emailVerified = true;
      user.failedLoginAttempts = 0;
      user.lockedUntil = undefined;
      user.lastLoginAt = nowIso;
      user.updatedAt = nowIso;

      appendAuditLog(db, {
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "AUTH_EMAIL_VERIFIED",
        entityType: "User",
        entityId: user.id,
        details: `Verified email via ${purpose}`,
      });

      return { user };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    const { cookieValue } = await createSessionForUser(outcome.user.id, req);
    const dbAfter = await readDbAsync();
    const hasGoal = dbAfter.userGoals.some(
      (g) => g.userId === outcome.user.id && g.isActive
    );
    const onboardingCompleted = isUserOnboardingCompleted(dbAfter, outcome.user);

    const res = NextResponse.json({
      message: "Email verified successfully",
      user: sanitizeUser(outcome.user, onboardingCompleted),
      hasGoal,
      onboardingCompleted,
    });
    attachSessionCookie(res, cookieValue, req);
    return res;
  } catch {
    return NextResponse.json({ error: "OTP verification failed" }, { status: 500 });
  }
}
