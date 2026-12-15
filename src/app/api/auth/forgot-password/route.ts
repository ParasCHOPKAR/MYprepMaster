import { NextResponse } from "next/server";
import { mutateDbAsync } from "@/lib/db/store";
import { isEmailProviderConfigured, shouldAllowOtpPreview } from "@/services/email.service";
import { dispatchOtpAndBuildPayload, issueOtpInDraft } from "@/lib/auth/otp-dispatch";

export async function POST(req: Request) {
  try {
    const { email: rawEmail } = await req.json();
    if (!rawEmail) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    const email = String(rawEmail).toLowerCase().trim();

    if (!isEmailProviderConfigured() && !shouldAllowOtpPreview(false)) {
      return NextResponse.json(
        {
          error:
            "Password reset emails cannot be sent yet because no email provider (Gmail SMTP, Brevo, or Resend) is configured on the server.",
        },
        { status: 503 }
      );
    }

    const outcome = await mutateDbAsync((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === email && u.status === "active");
      if (!user) return { found: false as const };

      const issued = issueOtpInDraft(db, {
        email,
        phone: user.phone,
        channel: "EMAIL",
        purpose: "reset_password",
        enforceCooldown: true,
      });

      if ("rateLimitedSeconds" in issued) {
        return { rateLimitedSeconds: issued.rateLimitedSeconds };
      }

      return { found: true as const, fullName: user.fullName, otp: issued.otp };
    });

    if ("rateLimitedSeconds" in outcome) {
      return NextResponse.json(
        {
          error: `Please wait ${outcome.rateLimitedSeconds} seconds before requesting another reset code.`,
        },
        { status: 429 }
      );
    }

    let emailSent = false;
    let devOtpPreview: string | undefined;
    if (outcome.found) {
      const dispatched = await dispatchOtpAndBuildPayload({
        toEmail: email,
        recipientName: outcome.fullName,
        otp: outcome.otp,
        purpose: "reset_password",
      });
      emailSent = dispatched.emailResult.sent;
      devOtpPreview = dispatched.devOtpPreview;

      if (!emailSent && !dispatched.allowPreview) {
        return NextResponse.json(
          {
            error:
              dispatched.emailResult.hint ||
              "Unable to dispatch password reset email right now. Please try again later.",
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({
      message: "If an account exists for that email, a 6-digit password reset code has been sent.",
      emailSent,
      devOtpPreview,
    });
  } catch {
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
