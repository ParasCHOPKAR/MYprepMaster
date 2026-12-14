import { NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/db/store";
import { generateId, generateOtpCode, hashPassword, hashToken } from "@/lib/auth/crypto";
import { registerSchema } from "@/validators/schemas";

import { addDaysIso, todayIsoDate } from "@/lib/utils/format";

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
    const db = readDb();
    const existing = db.users.find((u) => u.email.toLowerCase() === email && u.status !== "deleted");
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const otp = generateOtpCode();
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const userId = generateId("usr");
    const chosenPlan = parsed.data.planCode || "FREE";
    const today = todayIsoDate();

    mutateDb((draft) => {
      draft.users.push({
        id: userId,
        fullName: parsed.data.fullName.trim(),
        email,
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

      draft.otpVerifications.push({
        id: generateId("otp"),
        email,
        otpHash: hashToken(`${email}:${otp}:verify_email`),
        purpose: "verify_email",
        expiresAt,
        attempts: 0,
        lastSentAt: nowIso,
      });
    });

    // In production, dispatch via EMAIL_API_KEY; in local dev without EMAIL_API_KEY, return devOtpPreview
    const devOtpPreview = process.env.EMAIL_API_KEY ? undefined : otp;

    return NextResponse.json(
      {
        message: "Registration created. Please verify your email OTP.",
        email,
        devOtpPreview,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to register user" }, { status: 500 });
  }
}
