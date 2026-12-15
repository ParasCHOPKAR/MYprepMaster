import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId, hashPassword } from "@/lib/auth/crypto";
import { registerSchema } from "@/validators/schemas";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { appendAuditLog } from "@/lib/auth/audit";
import { dispatchOtpAndBuildPayload, issueOtpInDraft } from "@/lib/auth/otp-dispatch";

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

    const nowIso = new Date().toISOString();
    const chosenPlan = parsed.data.planCode || "FREE";
    const today = todayIsoDate();
    const userId = existing?.id || generateId("usr");

    const otpIssue = await mutateDbAsync((draft) => {
      const targetUser = draft.users.find((u) => u.id === userId);
      if (targetUser) {
        targetUser.fullName = fullName;
        targetUser.passwordHash = hashPassword(parsed.data.password);
        targetUser.planCode = chosenPlan;
        targetUser.onboardingCompleted = false;
        targetUser.updatedAt = nowIso;

        const existingSub = draft.subscriptions.find(
          (s) => s.userId === userId && s.status === "ACTIVE"
        );
        if (existingSub) {
          existingSub.planCode = chosenPlan;
          existingSub.startedAt = today;
          existingSub.expiresAt = addDaysIso(today, 30);
        } else {
          draft.subscriptions.unshift({
            id: generateId("sub"),
            userId,
            planCode: chosenPlan,
            billingCycle: "MONTHLY",
            status: "ACTIVE",
            startedAt: today,
            expiresAt: addDaysIso(today, 30),
            autoRenew: true,
          });
        }
      } else {
        draft.users.push({
          id: userId,
          fullName,
          email,
          passwordHash: hashPassword(parsed.data.password),
          role: "student",
          emailVerified: false,
          onboardingCompleted: false,
          status: "active",
          preferredLanguage: "BOTH",
          planCode: chosenPlan,
          failedLoginAttempts: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        draft.subscriptions.unshift({
          id: generateId("sub"),
          userId,
          planCode: chosenPlan,
          billingCycle: "MONTHLY",
          status: "ACTIVE",
          startedAt: today,
          expiresAt: addDaysIso(today, 30),
          autoRenew: true,
        });

        draft.consents.push({
          id: generateId("con"),
          userId,
          essential: true,
          analytics: true,
          aiMemory: true,
          marketing: false,
          updatedAt: nowIso,
        });

        draft.notificationPreferences.push({
          userId,
          inAppEnabled: true,
          emailEnabled: true,
          pushEnabled: false,
          dailyStudyReminder: true,
          revisionDueReminder: true,
          currentAffairsDigest: true,
        });
      }

      appendAuditLog(draft, {
        actorId: userId,
        actorEmail: email,
        actorRole: "student",
        action: existing ? "AUTH_REGISTER_RETRY" : "AUTH_REGISTER",
        entityType: "User",
        entityId: userId,
        details: `Student registration initiated for plan ${chosenPlan}`,
      });

      return issueOtpInDraft(draft, {
        email,
        purpose: "verify_email",
        enforceCooldown: Boolean(existing),
      });
    });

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
          ? `Verification code sent to ${email}. Check your inbox or spam folder.`
          : "Account created. Verify your 6-digit OTP to activate.",
        email,
        emailSent: emailResult.sent,
        provider: emailResult.provider,
        devOtpPreview,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to register user" }, { status: 500 });
  }
}
