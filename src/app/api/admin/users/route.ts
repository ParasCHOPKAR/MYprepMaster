import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireRole, sanitizeUser } from "@/lib/auth/session";
import { recordAuditLog } from "@/services/audit.service";

export async function GET() {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const users = db.users
    .filter((u) => u.status !== "deleted")
    .map((u) => {
      const goal = db.userGoals.find((g) => g.userId === u.id && g.isActive);
      return {
        ...sanitizeUser(u),
        examGroup: goal?.examGroup || null,
      };
    });

  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["super_admin"]);
  if (auth.error) return auth.error;

  const { userId, status, role, planCode } = await req.json();
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const updated = await mutateDbAsync((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u) return null;
    if (status && ["active", "suspended"].includes(status)) u.status = status;
    if (role && ["student", "content_editor", "ai_reviewer", "super_admin"].includes(role)) {
      u.role = role;
    }
    if (planCode && ["FREE", "STARTER", "AI_COACH", "PRO", "PREMIUM", "AI_PREMIUM"].includes(planCode)) {
      u.planCode = planCode;
    }
    u.updatedAt = new Date().toISOString();
    recordAuditLog(
      db,
      auth.user,
      "UPDATE_USER_ACCOUNT",
      "User",
      u.id,
      `Updated user ${u.email}: status=${u.status}, role=${u.role}, plan=${u.planCode}`
    );
    return sanitizeUser(u);
  });

  if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ user: updated });
}
