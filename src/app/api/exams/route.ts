import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";

export async function GET() {
  const db = await readDbAsync();
  return NextResponse.json({
    posts: db.posts.filter((p) => p.status === "ACTIVE"),
    exams: db.exams.filter((e) => e.status === "ACTIVE"),
    syllabusVersions: db.syllabusVersions.filter((sv) => sv.publicationStatus === "PUBLISHED"),
  });
}
