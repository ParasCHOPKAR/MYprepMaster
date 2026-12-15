import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { dispatchOtpAndBuildPayload, issueOtpInDraft } from "@/lib/auth/otp-dispatch";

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

    const result = await mutateDbAsync((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === email && u.status === "active");
      if (!user) {
        return { error: "Account not found", status: 404 as const };
      }

      if (otpPurpose === "login_otp" && !user.emailVerified) {
        return {
          error: "Email is not verified yet. Please verify your email first.",
          status: 403 as const,
        };
      }

      const issued = issueOtpInDraft(db, {
        email,
        purpose: otpPurpose,
        enforceCooldown: true,
      });

      if ("rateLimitedSeconds" in issued) {
        return {
          error: `Please wait ${issued.rateLimitedSeconds} seconds before requesting another OTP.`,
          status: 429 as const,
        };
      }

      return { ok: true as const, fullName: user.fullName, otp: issued.otp };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const { emailResult, allowPreview, devOtpPreview } = await dispatchOtpAndBuildPayload({
      toEmail: email,
      recipientName: result.fullName,
      otp: result.otp,
      purpose: otpPurpose,
    });

    if (!emailResult.sent && !allowPreview) {
      const status = emailResult.provider === "none" ? 503 : 502;
      return NextResponse.json(
        {
          error:
            emailResult.hint ||
            `Failed to email OTP to ${email}. Please check Gmail SMTP configuration or retry.`,
          emailSent: false,
          provider: emailResult.provider,
        },
        { status }
      );
    }

    return NextResponse.json({
      message: emailResult.sent
        ? `New 6-digit verification code sent to ${email}.`
        : "New 6-digit OTP generated.",
      emailSent: emailResult.sent,
      provider: emailResult.provider,
      devOtpPreview,
    });
  } catch {
    return NextResponse.json({ error: "Failed to resend OTP" }, { status: 500 });
  }
}
