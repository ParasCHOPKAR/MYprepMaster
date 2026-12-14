import { NextResponse } from "next/server";
import { mutateDb } from "@/lib/db/store";
import { hashPassword, hashToken } from "@/lib/auth/crypto";

export async function POST(req: Request) {
  try {
    const { email: rawEmail, otp, newPassword } = await req.json();
    if (!rawEmail || !otp || !newPassword || String(newPassword).length < 8) {
      return NextResponse.json(
        { error: "Valid email, 6-digit OTP, and password (min 8 chars) are required" },
        { status: 400 }
      );
    }

    const email = String(rawEmail).toLowerCase().trim();
    const res = mutateDb((db) => {
      const record = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === "reset_password" && !o.consumedAt);

      if (!record || new Date(record.expiresAt).getTime() < Date.now()) {
        return { error: "Invalid or expired reset code", status: 400 };
      }

      if (record.otpHash !== hashToken(`${email}:${otp}:reset_password`)) {
        record.attempts += 1;
        return { error: "Incorrect OTP", status: 400 };
      }

      const user = db.users.find((u) => u.email === email);
      if (!user) return { error: "Account not found", status: 404 };

      record.consumedAt = new Date().toISOString();
      user.passwordHash = hashPassword(String(newPassword));
      user.updatedAt = new Date().toISOString();
      return { ok: true };
    });

    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ message: "Password updated successfully. You may now log in." });
  } catch {
    return NextResponse.json({ error: "Password reset failed" }, { status: 500 });
  }
}
