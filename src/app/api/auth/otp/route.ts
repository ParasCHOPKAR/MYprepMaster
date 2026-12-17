import { NextResponse } from "next/server";
import { z } from "zod";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { hashToken } from "@/lib/auth/crypto";
import {
  attachSessionCookie,
  createSessionForUser,
  isUserOnboardingCompleted,
  sanitizeUser,
} from "@/lib/auth/session";
import { apiError } from "@/lib/api/response";
import { appendAuditLog } from "@/lib/auth/audit";
import { dispatchOtpAndBuildPayload, issueOtpInDraft } from "@/lib/auth/otp-dispatch";
import { reconcileUnpaidPlanInDraft } from "@/lib/payments/service";

const emailCheck = z.string().email("Enter a valid email address");

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "request";
    const rawEmail = String(body.email || body.identifier || "").trim().toLowerCase();

    const parsedEmail = emailCheck.safeParse(rawEmail);
    if (!parsedEmail.success) {
      return apiError("INVALID_EMAIL", "A valid registered email address is required", 400);
    }
    const email = parsedEmail.data;

    if (action === "request") {
      const outcome = await mutateDbAsync((draft) => {
        const user = draft.users.find(
          (u) => u.status !== "deleted" && u.email.toLowerCase() === email
        );

        if (!user) {
          return {
            error: "No account found with this email address",
            code: "ACCOUNT_NOT_FOUND",
            status: 404 as const,
          };
        }
        if (user.status !== "active") {
          return {
            error: "Your account is suspended. Contact support.",
            code: "ACCOUNT_SUSPENDED",
            status: 403 as const,
          };
        }
        if (!user.emailVerified) {
          return {
            error: "Email is not verified yet. Please verify your email OTP first.",
            code: "EMAIL_NOT_VERIFIED",
            requiresVerification: true as const,
            status: 403 as const,
          };
        }

        const issued = issueOtpInDraft(draft, {
          email: user.email,
          purpose: "login_otp",
          enforceCooldown: true,
        });

        if ("rateLimitedSeconds" in issued) {
          return {
            error: `Please wait ${issued.rateLimitedSeconds} seconds before requesting another OTP`,
            code: "RATE_LIMITED",
            status: 429 as const,
          };
        }

        return { ok: true as const, user, otp: issued.otp };
      });

      if ("error" in outcome && outcome.error) {
        if ("requiresVerification" in outcome && outcome.requiresVerification) {
          return NextResponse.json(
            {
              error: outcome.error,
              code: outcome.code,
              requiresVerification: true,
              email,
            },
            { status: outcome.status }
          );
        }
        return apiError(outcome.code ?? "OTP_ERROR", outcome.error, outcome.status ?? 400);
      }
      if (!("user" in outcome) || !outcome.user) {
        return apiError("OTP_ERROR", "Could not issue OTP", 400);
      }

      const { emailResult, allowPreview, devOtpPreview } = await dispatchOtpAndBuildPayload({
        toEmail: outcome.user.email,
        recipientName: outcome.user.fullName,
        otp: outcome.otp,
        purpose: "login_otp",
      });

      if (!emailResult.sent && !allowPreview) {
        const status = emailResult.provider === "none" ? 503 : 502;
        return apiError(
          "EMAIL_DELIVERY_FAILED",
          emailResult.hint || `Could not send sign-in OTP to ${outcome.user.email}.`,
          status
        );
      }

      return NextResponse.json({
        message: emailResult.sent
          ? `6-digit sign-in OTP sent to ${outcome.user.email}. Check your inbox or spam folder.`
          : "Sign-in OTP generated.",
        channel: "EMAIL",
        email: outcome.user.email,
        emailSent: emailResult.sent,
        provider: emailResult.provider,
        devOtpPreview,
      });
    }

    if (action === "verify") {
      const otp = String(body.otp || "").trim();
      if (!/^\d{6}$/.test(otp)) {
        return apiError("INVALID_OTP", "OTP must be 6 digits", 400);
      }

      const outcome = await mutateDbAsync((db) => {
        const user = db.users.find(
          (u) => u.status !== "deleted" && u.email.toLowerCase() === email
        );
        if (!user) return { error: "Account not found", code: "ACCOUNT_NOT_FOUND", status: 404 };
        if (user.status !== "active") {
          return { error: "Account is suspended", code: "ACCOUNT_SUSPENDED", status: 403 };
        }
        if (!user.emailVerified) {
          return {
            error: "Email is not verified yet. Please verify your email first.",
            code: "EMAIL_NOT_VERIFIED",
            requiresVerification: true as const,
            status: 403,
          };
        }

        const record = [...db.otpVerifications]
          .reverse()
          .find((o) => o.email === user.email && o.purpose === "login_otp" && !o.consumedAt);

        if (!record) return { error: "No active OTP found. Request a new code.", code: "OTP_MISSING", status: 400 };
        if (new Date(record.expiresAt).getTime() < Date.now()) {
          return { error: "OTP expired. Request a new code.", code: "OTP_EXPIRED", status: 400 };
        }
        if (record.attempts >= 5) {
          return { error: "Too many failed attempts. Request a new code.", code: "OTP_LOCKED", status: 429 };
        }

        const expected = hashToken(`${user.email}:${otp}:login_otp`);
        if (record.otpHash !== expected) {
          record.attempts += 1;
          return {
            error: `Invalid OTP (${Math.max(0, 5 - record.attempts)} attempts left)`,
            code: "OTP_MISMATCH",
            status: 400,
          };
        }

        const nowIso = new Date().toISOString();
        record.consumedAt = nowIso;
        user.failedLoginAttempts = 0;
        user.lockedUntil = undefined;
        user.lastLoginAt = nowIso;
        user.updatedAt = nowIso;
        reconcileUnpaidPlanInDraft(db, user.id);

        appendAuditLog(db, {
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: "AUTH_LOGIN_OTP",
          entityType: "User",
          entityId: user.id,
          details: "Signed in via Email OTP",
        });

        return { user };
      });

      if ("error" in outcome && outcome.error) {
        if ("requiresVerification" in outcome && outcome.requiresVerification) {
          return NextResponse.json(
            {
              error: outcome.error,
              code: outcome.code,
              requiresVerification: true,
              email,
            },
            { status: outcome.status ?? 403 }
          );
        }
        return apiError(outcome.code ?? "OTP_ERROR", outcome.error, outcome.status ?? 400);
      }
      if (!("user" in outcome) || !outcome.user) {
        return apiError("OTP_ERROR", "OTP verification failed", 400);
      }

      const { cookieValue } = await createSessionForUser(outcome.user.id, req);
      const dbAfter = await readDbAsync();
      const hasGoal = dbAfter.userGoals.some(
        (g) => g.userId === outcome.user.id && g.isActive
      );
      const onboardingCompleted = isUserOnboardingCompleted(dbAfter, outcome.user);

      const res = NextResponse.json({
        message: "Signed in via Email OTP",
        user: sanitizeUser(outcome.user, onboardingCompleted),
        hasGoal,
        onboardingCompleted,
      });
      attachSessionCookie(res, cookieValue, req);
      return res;
    }

    return apiError("INVALID_ACTION", "Unsupported OTP action", 400);
  } catch {
    return apiError("OTP_ERROR", "OTP request failed", 500);
  }
}
