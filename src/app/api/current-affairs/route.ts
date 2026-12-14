import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "CURRENT_AFFAIRS")) {
    return NextResponse.json(
      { error: "Current Affairs Digest requires the STARTER plan or higher." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const digestType = searchParams.get("digestType");

  const db = await readDbAsync();
  let items = db.currentAffairs.filter((c) => c.publicationStatus === "PUBLISHED");

  if (category && category !== "ALL") {
    items = items.filter((c) => c.category === category);
  }
  if (digestType && digestType !== "ALL") {
    items = items.filter((c) => c.digestType === digestType);
  }

  items = items.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));

  return NextResponse.json({ items });
}
