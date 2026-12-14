import { NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { getTopicApplicabilityMap } from "@/services/planner.service";
import { isTopicCompletedOrMastered } from "@/services/command-centre.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const versionId = searchParams.get("versionId");
  const subjectSlug = searchParams.get("subject");

  const db = await readDbAsync();
  const user = await getSessionUser();
  const activeGoal = user
    ? db.userGoals.find((g) => g.userId === user.id && g.isActive) ?? null
    : null;

  const publishedVersions = db.syllabusVersions.filter(
    (v) => v.publicationStatus === "PUBLISHED"
  );

  let allowedTopicIds: Set<string> | null = null;
  if (versionId) {
    allowedTopicIds = new Set(
      db.syllabusMappings
        .filter((m) => m.syllabusVersionId === versionId)
        .map((m) => m.topicId)
    );
  }

  const applicabilityMap = getTopicApplicabilityMap(db, activeGoal);
  const postCodeMap = new Map(db.posts.map((p) => [p.id, p.code]));

  const subjects = db.subjects
    .filter((s) => s.status === "PUBLISHED" && (!subjectSlug || s.slug === subjectSlug))
    .sort((a, b) => a.order - b.order);

  const chapters = db.chapters
    .filter((c) => c.status === "PUBLISHED")
    .sort((a, b) => a.order - b.order);

  const topics = db.topics
    .filter(
      (t) =>
        t.status === "PUBLISHED" &&
        (!allowedTopicIds || allowedTopicIds.has(t.id))
    )
    .sort((a, b) => a.order - b.order);

  const progressByTopic = new Map<string, string>();
  if (user) {
    for (const tp of db.topicProgress) {
      if (tp.userId === user.id) progressByTopic.set(tp.topicId, tp.status);
    }
  }

  const revisionByTopic = new Map<string, { nextDueDate: string; stageIndex: number }>();
  if (user) {
    for (const r of db.revisionSchedules) {
      if (r.userId === user.id) {
        revisionByTopic.set(r.topicId, { nextDueDate: r.nextDueDate, stageIndex: r.stageIndex });
      }
    }
  }

  const activePlan = user
    ? db.studyPlans.find((p) => p.userId === user.id && p.status === "ACTIVE")
    : null;
  const planVersions = new Set(activePlan?.syllabusVersionIds ?? []);
  const newerVersions = activePlan
    ? publishedVersions.filter(
        (sv) =>
          !planVersions.has(sv.id) &&
          (!activeGoal || activeGoal.examGroup === "BOTH" || sv.examGroup === activeGoal.examGroup)
      )
    : [];

  return NextResponse.json({
    syllabusVersions: publishedVersions,
    posts: db.posts.filter((p) => p.status === "ACTIVE"),
    activeGoal,
    syllabusUpdateNotice:
      newerVersions.length > 0
        ? `${newerVersions.length} new/updated syllabus version(s) available since your plan v${activePlan?.version} was created.`
        : null,
    subjects: subjects.map((sub) => {
      const subChapters = chapters
        .filter((c) => c.subjectId === sub.id)
        .map((ch) => {
          const chTopics = topics
            .filter((t) => t.chapterId === ch.id)
            .map((t) => {
              const app = applicabilityMap.get(t.id);
              return {
                ...t,
                progressStatus: progressByTopic.get(t.id) || "NOT_STARTED",
                revision: revisionByTopic.get(t.id) || null,
                applicability: app
                  ? {
                      isShared: app.isShared,
                      isUniqueToSinglePost: app.isUniqueToSinglePost,
                      postCodes: app.mappedPostIds.map((pid) => postCodeMap.get(pid) || pid),
                      examGroups: app.examGroups,
                    }
                  : {
                      isShared: true,
                      isUniqueToSinglePost: false,
                      postCodes: [],
                      examGroups: [],
                    },
              };
            });
          const completed = chTopics.filter((t) => isTopicCompletedOrMastered(t.progressStatus)).length;
          return {
            ...ch,
            topics: chTopics,
            totalTopics: chTopics.length,
            completedTopics: completed,
            remainingMinutes: chTopics
              .filter((t) => !isTopicCompletedOrMastered(t.progressStatus))
              .reduce((acc, t) => acc + t.estimatedMinutes, 0),
          };
        })
        .filter((c) => c.topics.length > 0);

      const totalTopics = subChapters.reduce((a, c) => a + c.totalTopics, 0);
      const completedTopics = subChapters.reduce((a, c) => a + c.completedTopics, 0);

      return {
        ...sub,
        chapters: subChapters,
        totalTopics,
        completedTopics,
        progressPct: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      };
    }),
  });
}
