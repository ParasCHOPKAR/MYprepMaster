import { NextResponse } from "next/server";
import { mutateDb } from "@/lib/db/store";
import { generateId, generateOtpCode, hashToken } from "@/lib/auth/crypto";

export async function POST(req: Request) {
  try {
    const { email: rawEmail } = await req.json();
    if (!rawEmail) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    const email = String(rawEmail).toLowerCase().trim();
    const otp = generateOtpCode();
    const now = Date.now();

    const found = mutateDb((db) => {
      const user = db.users.find((u) => u.email === email && u.status === "active");
      if (!user) return false;
      db.otpVerifications.push({
        id: generateId("otp"),
        email,
        otpHash: hashToken(`${email}:${otp}:reset_password`),
        purpose: "reset_password",
        expiresAt: new Date(now + 10 * 60 * 1000).toISOString(),
        attempts: 0,
        lastSentAt: new Date(now).toISOString(),
      });
      return true;
    });

    return NextResponse.json({
      message: "If an account exists, a password reset code has been sent.",
      devOtpPreview: found && !process.env.EMAIL_API_KEY ? otp : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
