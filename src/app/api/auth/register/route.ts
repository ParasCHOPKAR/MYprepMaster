import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId, generateOtpCode, hashPassword, hashToken } from "@/lib/auth/crypto";
import { registerSchema } from "@/validators/schemas";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { isEmailProviderConfigured, sendOtpEmail } from "@/services/email.service";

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
    const phone = parsed.data.phone?.trim() || undefined;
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

    const otp = generateOtpCode();
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const chosenPlan = parsed.data.planCode || "FREE";
    const today = todayIsoDate();
    const userId = existing?.id || generateId("usr");

    await mutateDbAsync((draft) => {
      const targetUser = draft.users.find((u) => u.id === userId);
      if (targetUser) {
        targetUser.fullName = parsed.data.fullName.trim();
        targetUser.phone = phone || targetUser.phone;
        targetUser.passwordHash = hashPassword(parsed.data.password);
        targetUser.planCode = chosenPlan;
        targetUser.updatedAt = nowIso;
      } else {
        draft.users.push({
          id: userId,
          fullName: parsed.data.fullName.trim(),
          email,
          phone,
          passwordHash: hashPassword(parsed.data.password),
          role: "student",
          emailVerified: false,
          status: "active",
          preferredLanguage: "BOTH",
          planCode: chosenPlan,
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        if (chosenPlan !== "FREE") {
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

      // Mark older unconsumed email verification OTPs consumed so only latest code applies
      for (const prev of draft.otpVerifications) {
        if (prev.email === email && prev.purpose === "verify_email" && !prev.consumedAt) {
          prev.consumedAt = nowIso;
        }
      }

      draft.otpVerifications.push({
        id: generateId("otp"),
        email,
        phone,
        channel: "EMAIL",
        otpHash: hashToken(`${email}:${otp}:verify_email`),
        purpose: "verify_email",
        expiresAt,
        attempts: 0,
        lastSentAt: nowIso,
      });
    });

    const emailResult = await sendOtpEmail({
      toEmail: email,
      recipientName: parsed.data.fullName.trim(),
      otp,
      purpose: "verify_email",
    });

    const allowPreview =
      !emailResult.sent &&
      (!isEmailProviderConfigured() || process.env.ALLOW_DEV_OTP_PREVIEW === "true");

    return NextResponse.json(
      {
        message: emailResult.sent
          ? `Verification code sent to ${email}. Check your inbox or spam folder.`
          : "Account created. Verify your 6-digit OTP to activate.",
        email,
        emailSent: emailResult.sent,
        devOtpPreview: allowPreview ? otp : undefined,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to register user" }, { status: 500 });
  }
}
