import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { getTopicApplicabilityMap } from "@/services/planner.service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await readDbAsync();
  const user = await getSessionUser();

  const topic = db.topics.find((t) => t.id === id && t.status === "PUBLISHED");
  if (!topic) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  const chapter = db.chapters.find((c) => c.id === topic.chapterId);
  const subject = db.subjects.find((s) => s.id === topic.subjectId);
  const resources = db.resources.filter(
    (r) =>
      r.publicationStatus === "PUBLISHED" &&
      (r.topicId === topic.id || r.chapterId === topic.chapterId)
  );
  const topicQuestions = db.questions.filter(
    (q) => q.publicationStatus === "PUBLISHED" && q.topicId === topic.id
  );
  const relatedTopics = db.topics
    .filter(
      (t) =>
        t.id !== topic.id &&
        t.status === "PUBLISHED" &&
        (t.chapterId === topic.chapterId || topic.prerequisites?.includes(t.id))
    )
    .slice(0, 4)
    .map((t) => ({ id: t.id, titleEn: t.titleEn, titleMr: t.titleMr }));

  const appMap = getTopicApplicabilityMap(db);
  const app = appMap.get(topic.id);
  const postCodeMap = new Map(db.posts.map((p) => [p.id, p.code]));
  const mappedVersions = (app?.mappedVersionIds ?? [])
    .map((vid) => db.syllabusVersions.find((sv) => sv.id === vid))
    .filter(Boolean);

  const progress = user
    ? db.topicProgress.find((tp) => tp.userId === user.id && tp.topicId === topic.id) ?? null
    : null;
  const isBookmarked = user
    ? db.bookmarks.some(
        (b) => b.userId === user.id && b.itemType === "TOPIC" && b.itemId === topic.id
      )
    : false;
  const notes = user
    ? db.studentNotes.filter((n) => n.userId === user.id && n.topicId === topic.id)
    : [];
  const flashcards = user
    ? db.flashcards.filter((f) => f.userId === user.id && f.topicId === topic.id)
    : [];

  return NextResponse.json({
    topic: {
      ...topic,
      authorName: topic.authorName || "MPSC MASTER Editorial Team",
      reviewerName: topic.reviewerName || "Senior Subject Reviewer",
      sourceName: topic.sourceName || mappedVersions[0]?.sourceDocument || "MPSC Official Syllabus",
      sourceUrl: topic.sourceUrl || mappedVersions[0]?.sourceUrl || "https://mpsc.gov.in",
      lastReviewedAt: topic.lastReviewedAt || "2025-11-15",
      version: topic.version || 1,
    },
    chapter,
    subject,
    resources,
    questions: topicQuestions,
    relatedTopics,
    mappedVersions,
    applicability: app
      ? {
          isShared: app.isShared,
          postCodes: app.mappedPostIds.map((pid) => postCodeMap.get(pid) || pid),
          examGroups: app.examGroups,
        }
      : null,
    progress,
    isBookmarked,
    notes,
    flashcards,
  });
}
