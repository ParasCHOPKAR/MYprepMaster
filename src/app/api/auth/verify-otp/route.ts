import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { generateId, hashToken } from "@/lib/auth/crypto";
import {
  attachSessionCookie,
  createSessionForUser,
  isUserOnboardingCompleted,
  sanitizeUser,
} from "@/lib/auth/session";
import { appendAuditLog } from "@/lib/auth/audit";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import { reconcileUnpaidPlanInDraft } from "@/lib/payments/service";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { verifyOtpSchema } from "@/validators/schemas";
import type { User } from "@/types/domain";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid OTP request" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const { otp, purpose } = parsed.data;

    const outcome = await mutateDbAsync((db) => {
      const record = [...db.otpVerifications]
        .reverse()
        .find((o) => o.email === email && o.purpose === purpose && !o.consumedAt);

      if (!record) {
        return { error: "No active OTP found. Please request a new code.", status: 400 };
      }

      if (new Date(record.expiresAt).getTime() < Date.now()) {
        return { error: "OTP has expired. Please resend a new code.", status: 400 };
      }

      if (record.attempts >= 5) {
        return { error: "Maximum OTP attempts exceeded. Please request a new code.", status: 429 };
      }

      const expectedHash = hashToken(`${email}:${otp}:${purpose}`);
      if (record.otpHash !== expectedHash) {
        record.attempts += 1;
        return {
          error: `Invalid OTP. ${Math.max(0, 5 - record.attempts)} attempts remaining.`,
          status: 400,
        };
      }

      const nowIso = new Date().toISOString();
      const today = todayIsoDate();
      let user = db.users.find((u) => u.email.toLowerCase() === email && u.status !== "deleted");

      if (user && user.status !== "active") {
        return { error: "This account is suspended. Contact support.", status: 403 };
      }

      const pending = record.pendingRegistration;
      const requestedPlan = normalizePlanCode(pending?.planCode);

      if (!user) {
        if (!pending) {
          return {
            error: "Registration details expired. Please submit registration again.",
            status: 400,
          };
        }

        // Paid tiers stay on FREE until Razorpay / payment verification succeeds on the server.
        const initialActivePlan = "FREE" as const;
        const newUserId = generateId("usr");
        const createdUser: User = {
          id: newUserId,
          fullName: pending.fullName,
          email,
          passwordHash: pending.passwordHash,
          role: "student",
          emailVerified: true,
          onboardingCompleted: false,
          status: "active",
          preferredLanguage: "BOTH",
          planCode: initialActivePlan,
          moduleAccess: "MPSC_ONLY",
          failedLoginAttempts: 0,
          lastLoginAt: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        db.users.push(createdUser);
        user = createdUser;

        db.subscriptions.unshift({
          id: generateId("sub"),
          userId: newUserId,
          planCode: initialActivePlan,
          billingCycle: "MONTHLY",
          status: "ACTIVE",
          startedAt: today,
          expiresAt: addDaysIso(today, 365),
          autoRenew: true,
        });

        db.consents.push({
          id: generateId("con"),
          userId: newUserId,
          essential: true,
          analytics: true,
          aiMemory: true,
          marketing: false,
          updatedAt: nowIso,
        });

        db.notificationPreferences.push({
          userId: newUserId,
          inAppEnabled: true,
          emailEnabled: true,
          pushEnabled: false,
          dailyStudyReminder: true,
          revisionDueReminder: true,
          currentAffairsDigest: true,
        });

        appendAuditLog(db, {
          actorId: newUserId,
          actorEmail: email,
          actorRole: "student",
          action: "AUTH_REGISTER_VERIFIED",
          entityType: "User",
          entityId: newUserId,
          details:
            requestedPlan !== "FREE"
              ? `Verified email & created student account on FREE pending ${requestedPlan} checkout`
              : "Verified email & created student account on FREE plan",
        });
      } else {
        if (pending) {
          user.fullName = pending.fullName;
          user.passwordHash = pending.passwordHash;
          // Preserve existing paid entitlements; never auto-grant unpaid paid plans on re-verification
          const existingSub = db.subscriptions.find(
            (s) => s.userId === user!.id && s.status === "ACTIVE"
          );
          if (!existingSub) {
            db.subscriptions.unshift({
              id: generateId("sub"),
              userId: user.id,
              planCode: user.planCode,
              billingCycle: "MONTHLY",
              status: "ACTIVE",
              startedAt: today,
              expiresAt: addDaysIso(today, 365),
              autoRenew: true,
            });
          }
        }
        user.emailVerified = true;
        user.failedLoginAttempts = 0;
        user.lockedUntil = undefined;
        user.lastLoginAt = nowIso;
        user.updatedAt = nowIso;
        reconcileUnpaidPlanInDraft(db, user.id);

        appendAuditLog(db, {
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: "AUTH_EMAIL_VERIFIED",
          entityType: "User",
          entityId: user.id,
          details: `Verified email via ${purpose}`,
        });
      }

      record.consumedAt = nowIso;
      record.pendingRegistration = undefined;

      return { user, intendedPlan: requestedPlan };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    const { cookieValue } = await createSessionForUser(outcome.user.id, req);
    const dbAfter = await readDbAsync();
    const hasGoal = dbAfter.userGoals.some(
      (g) => g.userId === outcome.user.id && g.isActive
    );
    const onboardingCompleted = isUserOnboardingCompleted(dbAfter, outcome.user);

    const res = NextResponse.json({
      message: "Email verified successfully",
      user: sanitizeUser(outcome.user, onboardingCompleted),
      hasGoal,
      onboardingCompleted,
      intendedPlan: outcome.intendedPlan,
    });
    attachSessionCookie(res, cookieValue, req);
    return res;
  } catch {
    return NextResponse.json({ error: "OTP verification failed" }, { status: 500 });
  }
}
