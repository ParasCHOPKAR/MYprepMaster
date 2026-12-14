import { NextResponse } from "next/server";
import { mutateDb } from "@/lib/db/store";
import { generateId, generateOtpCode, hashToken } from "@/lib/auth/crypto";

export async function POST(req: Request) {
  try {
    const { email: rawEmail, purpose = "verify_email" } = await req.json();
    if (!rawEmail) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    const email = String(rawEmail).toLowerCase().trim();

    const otp = generateOtpCode();
    const now = Date.now();

    const result = mutateDb((db) => {
      const user = db.users.find((u) => u.email === email && u.status === "active");
      if (!user) {
        return { error: "Account not found", status: 404 };
      }

      const latest = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === purpose && !o.consumedAt);

      if (latest && now - new Date(latest.lastSentAt).getTime() < 60 * 1000) {
        return { error: "Please wait 60 seconds before requesting another OTP.", status: 429 };
      }

      if (latest) {
        latest.consumedAt = new Date().toISOString();
      }

      db.otpVerifications.push({
        id: generateId("otp"),
        email,
        otpHash: hashToken(`${email}:${otp}:${purpose}`),
        purpose,
        expiresAt: new Date(now + 10 * 60 * 1000).toISOString(),
        attempts: 0,
        lastSentAt: new Date(now).toISOString(),
      });

      return { ok: true };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      message: "OTP sent successfully",
      devOtpPreview: process.env.EMAIL_API_KEY ? undefined : otp,
    });
  } catch {
    return NextResponse.json({ error: "Failed to resend OTP" }, { status: 500 });
  }
}
