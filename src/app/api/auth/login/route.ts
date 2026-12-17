import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { runDummyPasswordCheck, verifyPassword } from "@/lib/auth/crypto";
import {
  attachSessionCookie,
  createSessionForUser,
  isUserOnboardingCompleted,
  sanitizeUser,
} from "@/lib/auth/session";
import { appendAuditLog } from "@/lib/auth/audit";
import { reconcileUnpaidPlanInDraft } from "@/lib/payments/service";
import { loginSchema } from "@/validators/schemas";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const db = await readDbAsync(true);
    const existingUser = db.users.find(
      (u) => u.email.toLowerCase() === email && u.status !== "deleted"
    );

    if (!existingUser) {
      runDummyPasswordCheck(parsed.data.password);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (existingUser.status !== "active") {
      return NextResponse.json(
        { error: "Your account is suspended. Contact support." },
        { status: 403 }
      );
    }

    if (existingUser.lockedUntil) {
      const remainingMs = new Date(existingUser.lockedUntil).getTime() - Date.now();
      if (remainingMs > 0) {
        const mins = Math.max(1, Math.ceil(remainingMs / 60000));
        return NextResponse.json(
          {
            error: `Too many failed sign-in attempts. Try again in ${mins} minute(s) or reset your password.`,
          },
          { status: 429 }
        );
      }
    }

    const passwordValid = verifyPassword(parsed.data.password, existingUser.passwordHash);
    if (!passwordValid) {
      const failOutcome = await mutateDbAsync((draft) => {
        const target = draft.users.find((u) => u.id === existingUser.id);
        if (!target) return { lockedNow: false, remaining: MAX_FAILED_ATTEMPTS };
        const attempts = (target.failedLoginAttempts ?? 0) + 1;
        const nowIso = new Date().toISOString();
        target.updatedAt = nowIso;
        if (attempts >= MAX_FAILED_ATTEMPTS) {
          target.failedLoginAttempts = 0;
          target.lockedUntil = new Date(Date.now() + LOCKOUT_WINDOW_MS).toISOString();
          appendAuditLog(draft, {
            actorId: target.id,
            actorEmail: target.email,
            actorRole: target.role,
            action: "AUTH_LOGIN_LOCKED",
            entityType: "User",
            entityId: target.id,
            details: "Account temporarily locked for 15 minutes after 5 failed password attempts",
          });
          return { lockedNow: true, remaining: 0 };
        }
        target.failedLoginAttempts = attempts;
        appendAuditLog(draft, {
          actorId: target.id,
          actorEmail: target.email,
          actorRole: target.role,
          action: "AUTH_LOGIN_FAILED",
          entityType: "User",
          entityId: target.id,
          details: `Failed password attempt (${attempts}/${MAX_FAILED_ATTEMPTS})`,
        });
        return { lockedNow: false, remaining: MAX_FAILED_ATTEMPTS - attempts };
      });

      if (failOutcome.lockedNow) {
        return NextResponse.json(
          {
            error:
              "Too many failed sign-in attempts. Account temporarily locked for 15 minutes. Use Forgot Password to recover access.",
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error:
            failOutcome.remaining <= 2
              ? `Invalid email or password (${failOutcome.remaining} attempt(s) before temporary lock).`
              : "Invalid email or password",
        },
        { status: 401 }
      );
    }

    if (!existingUser.emailVerified) {
      return NextResponse.json(
        {
          error: "Email not verified yet. Please verify your OTP first.",
          requiresVerification: true,
          email,
        },
        { status: 403 }
      );
    }

    const updatedUser = await mutateDbAsync((draft) => {
      const target = draft.users.find((u) => u.id === existingUser.id);
      if (!target) return existingUser;
      const nowIso = new Date().toISOString();
      target.failedLoginAttempts = 0;
      target.lockedUntil = undefined;
      target.lastLoginAt = nowIso;
      target.updatedAt = nowIso;
      reconcileUnpaidPlanInDraft(draft, target.id);

      appendAuditLog(draft, {
        actorId: target.id,
        actorEmail: target.email,
        actorRole: target.role,
        action: "AUTH_LOGIN_SUCCESS",
        entityType: "User",
        entityId: target.id,
        details: "Signed in with password",
      });
      return target;
    });

    const { cookieValue } = await createSessionForUser(updatedUser.id, req);
    const hasGoal = db.userGoals.some((g) => g.userId === updatedUser.id && g.isActive);
    const onboardingCompleted = isUserOnboardingCompleted(db, updatedUser);

    const res = NextResponse.json({
      user: sanitizeUser(updatedUser, onboardingCompleted),
      hasGoal,
      onboardingCompleted,
    });
    attachSessionCookie(res, cookieValue, req);
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
