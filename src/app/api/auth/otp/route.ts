import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId, generateOtpCode, hashToken } from "@/lib/auth/crypto";
import { attachSessionCookie, createSessionForUser, sanitizeUser } from "@/lib/auth/session";
import { apiError } from "@/lib/api/response";
import { isEmailProviderConfigured, sendOtpEmail } from "@/services/email.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action || "request";
    const channel: "EMAIL" | "PHONE" = body.channel === "PHONE" ? "PHONE" : "EMAIL";
    const identifier = String(body.identifier || body.email || body.phone || "").trim();

    if (!identifier) {
      return apiError("INVALID_IDENTIFIER", "Email or phone number is required", 400);
    }

    if (action === "request") {
      const db = await readDbAsync(true);
      const user = db.users.find(
        (u) =>
          u.status !== "deleted" &&
          (channel === "EMAIL"
            ? u.email.toLowerCase() === identifier.toLowerCase()
            : (u.phone || "").replace(/\s+/g, "") === identifier.replace(/\s+/g, ""))
      );

      if (!user) {
        return apiError(
          "ACCOUNT_NOT_FOUND",
          `No active account found for this ${channel.toLowerCase()}`,
          404
        );
      }

      const recent = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === user.email && o.purpose === "login_otp" && !o.consumedAt);

      if (recent && Date.now() - new Date(recent.lastSentAt).getTime() < 45 * 1000) {
        return apiError(
          "RATE_LIMITED",
          "Please wait 45 seconds before requesting another OTP",
          429
        );
      }

      const otp = generateOtpCode();
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      await mutateDbAsync((draft) => {
        for (const prev of draft.otpVerifications) {
          if (prev.email === user.email && prev.purpose === "login_otp" && !prev.consumedAt) {
            prev.consumedAt = nowIso;
          }
        }
        draft.otpVerifications.push({
          id: generateId("otp"),
          email: user.email,
          phone: user.phone,
          channel,
          otpHash: hashToken(`${user.email}:${otp}:login_otp`),
          purpose: "login_otp",
          expiresAt,
          attempts: 0,
          lastSentAt: nowIso,
        });
      });

      const emailResult = await sendOtpEmail({
        toEmail: user.email,
        recipientName: user.fullName,
        otp,
        purpose: "login_otp",
      });

      const allowPreview =
        !emailResult.sent &&
        (!isEmailProviderConfigured() || process.env.ALLOW_DEV_OTP_PREVIEW === "true");

      return NextResponse.json({
        message: emailResult.sent
          ? `6-digit sign-in OTP sent to ${user.email}.`
          : `OTP generated for ${channel.toLowerCase()}.`,
        channel,
        email: user.email,
        emailSent: emailResult.sent,
        devOtpPreview: allowPreview ? otp : undefined,
      });
    }

    if (action === "verify") {
      const otp = String(body.otp || "").trim();
      if (otp.length !== 6) {
        return apiError("INVALID_OTP", "OTP must be 6 digits", 400);
      }

      const outcome = await mutateDbAsync((db) => {
        const user = db.users.find(
          (u) =>
            u.status !== "deleted" &&
            (channel === "EMAIL"
              ? u.email.toLowerCase() === identifier.toLowerCase()
              : (u.phone || "").replace(/\s+/g, "") === identifier.replace(/\s+/g, ""))
        );
        if (!user) return { error: "Account not found", code: "ACCOUNT_NOT_FOUND", status: 404 };
        if (user.status === "suspended") {
          return { error: "Account is suspended", code: "ACCOUNT_SUSPENDED", status: 403 };
        }

        const record = [...db.otpVerifications]
          .reverse()
          .find((o) => o.email === user.email && o.purpose === "login_otp" && !o.consumedAt);

        if (!record) return { error: "No active OTP found", code: "OTP_MISSING", status: 400 };
        if (new Date(record.expiresAt).getTime() < Date.now()) {
          return { error: "OTP expired. Request a new code.", code: "OTP_EXPIRED", status: 400 };
        }
        if (record.attempts >= 5) {
          return { error: "Too many failed attempts", code: "OTP_LOCKED", status: 429 };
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

        record.consumedAt = new Date().toISOString();
        user.emailVerified = true;
        user.updatedAt = new Date().toISOString();
        return { user };
      });

      if ("error" in outcome && outcome.error) {
        return apiError(
          outcome.code ?? "OTP_ERROR",
          outcome.error,
          outcome.status ?? 400
        );
      }
      if (!("user" in outcome) || !outcome.user) {
        return apiError("OTP_ERROR", "OTP verification failed", 400);
      }

      const { cookieValue } = await createSessionForUser(outcome.user.id);
      const dbAfter = await readDbAsync();
      const hasGoal = dbAfter.userGoals.some(
        (g) => g.userId === outcome.user.id && g.isActive
      );

      const res = NextResponse.json({
        message: "Signed in via OTP",
        user: sanitizeUser(outcome.user),
        hasGoal,
      });
      attachSessionCookie(res, cookieValue, req);
      return res;
    }

    return apiError("INVALID_ACTION", "Unsupported OTP action", 400);
  } catch {
    return apiError("OTP_ERROR", "OTP request failed", 500);
  }
}
