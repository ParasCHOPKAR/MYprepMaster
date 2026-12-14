import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { hasPlanAccess } from "@/lib/permissions/entitlements";

export async function GET() {
  const db = await readDbAsync();
  const user = await getSessionUser();

  let tests = db.tests.filter((t) => t.publicationStatus === "PUBLISHED");
  if (user) {
    tests = tests.filter((t) => hasPlanAccess(user, t.accessLevel));
  } else {
    tests = tests.filter((t) => t.accessLevel === "FREE");
  }

  const attempts = user
    ? db.testAttempts
        .filter((a) => a.userId === user.id)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    : [];

  return NextResponse.json({ tests, attempts });
}
