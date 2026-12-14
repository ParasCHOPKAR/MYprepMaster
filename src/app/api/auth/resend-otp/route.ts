import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { generateId, generateOtpCode, hashToken } from "@/lib/auth/crypto";
import { isEmailProviderConfigured, sendOtpEmail } from "@/services/email.service";

export async function POST(req: Request) {
  try {
    const { email: rawEmail, purpose = "verify_email" } = await req.json();
    if (!rawEmail) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    const email = String(rawEmail).toLowerCase().trim();
    const otpPurpose: "verify_email" | "reset_password" | "login_otp" =
      purpose === "reset_password"
        ? "reset_password"
        : purpose === "login_otp"
        ? "login_otp"
        : "verify_email";

    const otp = generateOtpCode();
    const now = Date.now();

    const result = await mutateDbAsync((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === email && u.status === "active");
      if (!user) {
        return { error: "Account not found", status: 404 };
      }

      const latest = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === otpPurpose && !o.consumedAt);

      if (latest && now - new Date(latest.lastSentAt).getTime() < 60 * 1000) {
        return { error: "Please wait 60 seconds before requesting another OTP.", status: 429 };
      }

      if (latest) {
        latest.consumedAt = new Date(now).toISOString();
      }

      db.otpVerifications.push({
        id: generateId("otp"),
        email,
        otpHash: hashToken(`${email}:${otp}:${otpPurpose}`),
        purpose: otpPurpose,
        expiresAt: new Date(now + 10 * 60 * 1000).toISOString(),
        attempts: 0,
        lastSentAt: new Date(now).toISOString(),
      });

      return { ok: true, fullName: user.fullName };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const emailResult = await sendOtpEmail({
      toEmail: email,
      recipientName: result.fullName,
      otp,
      purpose: otpPurpose,
    });

    const allowPreview =
      !emailResult.sent &&
      (!isEmailProviderConfigured() || process.env.ALLOW_DEV_OTP_PREVIEW === "true");

    return NextResponse.json({
      message: emailResult.sent
        ? `New 6-digit verification code sent to ${email}.`
        : "New 6-digit OTP generated.",
      emailSent: emailResult.sent,
      devOtpPreview: allowPreview ? otp : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Failed to resend OTP" }, { status: 500 });
  }
}
