import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { hashPassword } from "@/lib/auth/crypto";
import { isMongoDbConfigured } from "@/lib/db/mongo-sync";
import { connectMongo } from "@/lib/db/mongoose";
import { UserModel } from "@/models";
import { registerSchema } from "@/validators/schemas";
import { dispatchOtpAndBuildPayload, issueOtpInDraft } from "@/lib/auth/otp-dispatch";

const MAX_SIGNUP_OTPS_IN_WINDOW = 5;
const SIGNUP_RATE_WINDOW_MS = 10 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const fullName = parsed.data.fullName.trim();
    const chosenPlan = parsed.data.planCode || "FREE";

    if (isMongoDbConfigured()) {
      const conn = await connectMongo();
      if (conn) {
        const mongoExisting = await UserModel.findOne({
          email,
          status: { $ne: "deleted" },
          emailVerified: true,
        })
          .select({ _id: 1 })
          .lean();
        if (mongoExisting) {
          return NextResponse.json(
            { error: "An account with this email already exists. Please sign in instead." },
            { status: 409 }
          );
        }
      }
    }

    const db = await readDbAsync(true);
    const existing = db.users.find(
      (u) => u.email.toLowerCase() === email && u.status !== "deleted"
    );
    if (existing && existing.emailVerified) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    // Store pending registration safely with hashed password inside OTP verification record;
    // the verified User account is created ONLY after 6-digit OTP verification passes.
    const passwordHash = hashPassword(parsed.data.password);

    const otpIssue = await mutateDbAsync((draft) => {
      const windowCutoff = Date.now() - SIGNUP_RATE_WINDOW_MS;
      const recentAttempts = draft.otpVerifications.filter(
        (o) =>
          o.email === email &&
          o.purpose === "verify_email" &&
          new Date(o.lastSentAt).getTime() >= windowCutoff
      ).length;
      if (recentAttempts >= MAX_SIGNUP_OTPS_IN_WINDOW) {
        return {
          rateLimitedMessage:
            "Too many verification codes requested for this email. Please wait a few minutes.",
        };
      }

      return issueOtpInDraft(draft, {
        email,
        purpose: "verify_email",
        enforceCooldown: false,
        pendingRegistration: {
          fullName,
          passwordHash,
          planCode: chosenPlan,
        },
      });
    });

    if ("rateLimitedMessage" in otpIssue) {
      return NextResponse.json({ error: otpIssue.rateLimitedMessage }, { status: 429 });
    }
    if ("rateLimitedSeconds" in otpIssue) {
      return NextResponse.json(
        { error: `Please wait ${otpIssue.rateLimitedSeconds}s before requesting another OTP.` },
        { status: 429 }
      );
    }

    const { emailResult, allowPreview, devOtpPreview } = await dispatchOtpAndBuildPayload({
      toEmail: email,
      recipientName: fullName,
      otp: otpIssue.otp,
      purpose: "verify_email",
    });

    if (!emailResult.sent && !allowPreview) {
      const status = emailResult.provider === "none" ? 503 : 502;
      return NextResponse.json(
        {
          error:
            emailResult.hint ||
            `Could not send verification email to ${email}. Check Gmail SMTP settings or try again.`,
          email,
          emailSent: false,
          provider: emailResult.provider,
          canRetryResend: true,
        },
        { status }
      );
    }

    return NextResponse.json(
      {
        message: emailResult.sent
          ? `Verification code sent to ${email}. Enter the 6-digit OTP to create your account.`
          : "Verify your 6-digit OTP to activate your new account.",
        email,
        emailSent: emailResult.sent,
        provider: emailResult.provider,
        devOtpPreview,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to initiate registration" }, { status: 500 });
  }
}
