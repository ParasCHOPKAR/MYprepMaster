import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { generateId, generateOtpCode, hashToken } from "@/lib/auth/crypto";
import { isEmailProviderConfigured, sendOtpEmail } from "@/services/email.service";

export async function POST(req: Request) {
  try {
    const { email: rawEmail } = await req.json();
    if (!rawEmail) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    const email = String(rawEmail).toLowerCase().trim();
    const otp = generateOtpCode();
    const now = Date.now();

    const outcome = await mutateDbAsync((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === email && u.status === "active");
      if (!user) return { found: false as const };

      const recent = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === "reset_password" && !o.consumedAt);

      if (recent && now - new Date(recent.lastSentAt).getTime() < 45 * 1000) {
        return { rateLimited: true as const };
      }

      if (recent) {
        recent.consumedAt = new Date(now).toISOString();
      }

      db.otpVerifications.push({
        id: generateId("otp"),
        email,
        otpHash: hashToken(`${email}:${otp}:reset_password`),
        purpose: "reset_password",
        expiresAt: new Date(now + 10 * 60 * 1000).toISOString(),
        attempts: 0,
        lastSentAt: new Date(now).toISOString(),
      });
      return { found: true as const, fullName: user.fullName };
    });

    if ("rateLimited" in outcome && outcome.rateLimited) {
      return NextResponse.json(
        { error: "Please wait 45 seconds before requesting another reset code." },
        { status: 429 }
      );
    }

    let emailSent = false;
    if (outcome.found) {
      const res = await sendOtpEmail({
        toEmail: email,
        recipientName: outcome.fullName,
        otp,
        purpose: "reset_password",
      });
      emailSent = res.sent;
    }

    const allowPreview =
      outcome.found &&
      !emailSent &&
      (!isEmailProviderConfigured() || process.env.ALLOW_DEV_OTP_PREVIEW === "true");

    return NextResponse.json({
      message: "If an account exists for that email, a 6-digit password reset code has been sent.",
      emailSent,
      devOtpPreview: allowPreview ? otp : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
