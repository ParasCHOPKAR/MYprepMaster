import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { verifyPassword } from "@/lib/auth/crypto";
import { attachSessionCookie, createSessionForUser, sanitizeUser } from "@/lib/auth/session";
import { loginSchema } from "@/validators/schemas";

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
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.status !== "deleted");

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.status === "suspended") {
      return NextResponse.json({ error: "Your account is suspended. Contact support." }, { status: 403 });
    }

    if (!user.emailVerified) {
      return NextResponse.json(
        {
          error: "Email not verified yet. Please verify your OTP first.",
          requiresVerification: true,
          email,
        },
        { status: 403 }
      );
    }

    const { cookieValue } = await createSessionForUser(user.id);
    const hasGoal = db.userGoals.some((g) => g.userId === user.id && g.isActive);

    const res = NextResponse.json({
      user: sanitizeUser(user),
      hasGoal,
    });
    attachSessionCookie(res, cookieValue, req);
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
