import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { hashPassword, hashToken } from "@/lib/auth/crypto";
import { appendAuditLog } from "@/lib/auth/audit";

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
    const res = await mutateDbAsync((db) => {
      const record = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === "reset_password" && !o.consumedAt);

      if (!record || new Date(record.expiresAt).getTime() < Date.now()) {
        return { error: "Invalid or expired reset code", status: 400 };
      }

      if (record.attempts >= 5) {
        return { error: "Maximum OTP attempts exceeded. Request a new code.", status: 429 };
      }

      if (record.otpHash !== hashToken(`${email}:${otp}:reset_password`)) {
        record.attempts += 1;
        return {
          error: `Incorrect OTP (${Math.max(0, 5 - record.attempts)} attempts remaining)`,
          status: 400,
        };
      }

      const user = db.users.find((u) => u.email.toLowerCase() === email && u.status !== "deleted");
      if (!user) return { error: "Account not found", status: 404 };

      const nowIso = new Date().toISOString();
      record.consumedAt = nowIso;
      user.passwordHash = hashPassword(String(newPassword));
      user.emailVerified = true;
      user.failedLoginAttempts = 0;
      user.lockedUntil = undefined;
      user.updatedAt = nowIso;

      // Revoke existing sessions for security after password reset
      for (const s of db.sessions) {
        if (s.userId === user.id && !s.revokedAt) {
          s.revokedAt = nowIso;
        }
      }

      appendAuditLog(db, {
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: "AUTH_PASSWORD_RESET",
        entityType: "User",
        entityId: user.id,
        details: "Password reset via email OTP and all active sessions revoked",
      });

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
