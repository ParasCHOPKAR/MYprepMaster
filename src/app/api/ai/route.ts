import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import {
  checkAndLogAiQuota,
  generateAiFlashcardsForTopic,
  generateAiNotesSummary,
  generateCoachPlanProposal,
  runAiTutor,
} from "@/services/ai.service";
import { computeStudentAnalytics } from "@/services/analytics.service";
import { hasPlanFeature } from "@/lib/permissions/entitlements";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "AI_COACH")) {
    return NextResponse.json(
      { error: "AI Learning Coach requires the AI Coach or Pro plan." },
      { status: 403 }
    );
  }

  const db = await readDbAsync();
  const plan = db.subscriptionPlans.find((p) => p.code === auth.user.planCode);
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const used = db.aiUsageLogs.filter(
    (l) => l.userId === auth.user.id && l.createdAt.startsWith(monthPrefix)
  ).length;

  return NextResponse.json({
    quota: { used, limit: plan?.aiMonthlyQuota ?? 5, planCode: auth.user.planCode },
    topics: db.topics.filter((t) => t.status === "PUBLISHED"),
    subjects: db.subjects.filter((s) => s.status === "PUBLISHED"),
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!hasPlanFeature(auth.user, "AI_COACH")) {
    return NextResponse.json(
      { error: "AI Learning Coach requires the AI Coach or Pro plan." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const action = body.action || "TUTOR";
  const language = body.language || "BOTH";
  const topicId = body.topicId;

  const db = await readDbAsync();
  const featureKey =
    action === "SUMMARISE"
      ? "SUMMARISE"
      : action === "QUIZ"
      ? "QUIZ"
      : action === "FLASHCARDS"
      ? "FLASHCARDS"
      : action === "COACH"
      ? "COACH"
      : "TUTOR";

  const quotaCheck = await mutateDbAsync((draft) =>
    checkAndLogAiQuota(draft, auth.user, featureKey, body.prompt || action)
  );
  if (!quotaCheck.allowed) {
    return NextResponse.json(
      {
        error: `AI monthly quota reached (${quotaCheck.used}/${quotaCheck.limit}). Upgrade to AI Coach or Pro to continue.`,
        upgradeRequired: true,
      },
      { status: 403 }
    );
  }

  if (action === "TUTOR") {
    const res = await runAiTutor(
      db,
      String(body.prompt || ""),
      language,
      topicId,
      auth.user.id
    );
    return NextResponse.json({ ...res, quota: quotaCheck });
  }

  if (action === "SUMMARISE") {
    const topic = db.topics.find((t) => t.id === topicId) || db.topics[0];
    const summary = generateAiNotesSummary(topic, language);
    return NextResponse.json({ topicTitle: topic.titleEn, ...summary, quota: quotaCheck });
  }

  if (action === "FLASHCARDS") {
    const topic = db.topics.find((t) => t.id === topicId) || db.topics[0];
    const generated = generateAiFlashcardsForTopic(topic);
    await mutateDbAsync((draft) => {
      for (const c of generated) {
        draft.flashcards.unshift({
          id: generateId("fc"),
          userId: auth.user.id,
          topicId: topic.id,
          subjectId: topic.subjectId,
          front: c.front,
          back: c.back,
          source: "AI",
          createdAt: new Date().toISOString(),
        });
      }
      draft.aiContentReviews.unshift({
        id: generateId("airev"),
        kind: "FLASHCARD",
        topicId: topic.id,
        subjectId: topic.subjectId,
        title: `AI Flashcards (${generated.length}): ${topic.titleEn}`,
        payloadJson: JSON.stringify(generated),
        status: "UNDER_REVIEW",
        createdByUserId: auth.user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    });
    return NextResponse.json({ flashcards: generated, topicTitle: topic.titleEn, quota: quotaCheck });
  }

  if (action === "QUIZ") {
    const topic = db.topics.find((t) => t.id === topicId);
    const subjectId = body.subjectId || topic?.subjectId;
    const count = Math.min(10, Math.max(1, Number(body.count || 5)));

    let pool = db.questions.filter((q) => q.publicationStatus === "PUBLISHED");
    if (topic) {
      const topicPool = pool.filter((q) => q.topicId === topic.id);
      if (topicPool.length > 0) pool = topicPool;
    } else if (subjectId) {
      const subPool = pool.filter((q) => q.subjectId === subjectId);
      if (subPool.length > 0) pool = subPool;
    }

    const quizQuestions = pool.slice(0, count).map((q) => ({
      ...q,
      aiGeneratedLabel: "AI-Curated Practice Set (Grounded in MPSC Syllabus)",
    }));
    return NextResponse.json({ questions: quizQuestions, quota: quotaCheck });
  }

  if (action === "COACH") {
    const analytics = computeStudentAnalytics(db, auth.user.id);
    const recommendations: string[] = [];
    if (analytics.revisions.overdueCount > 0) {
      recommendations.push(
        `Clear ${analytics.revisions.overdueCount} overdue spaced-repetition topic(s) first to retain memory.`
      );
    }
    if (analytics.weakTopics.length > 0) {
      recommendations.push(
        `Focus next quiz on weak topic: ${analytics.weakTopics[0].titleEn} (${analytics.weakTopics[0].reason}).`
      );
    }
    recommendations.push(
      `Your WMPD is ${analytics.study.wmpd}/7 days, syllabus coverage is ${analytics.syllabus.coveragePct}%, and test accuracy is ${analytics.tests.averageAccuracy}%.`
    );

    const proposal = body.proposePlanChange
      ? await mutateDbAsync((draft) => generateCoachPlanProposal(draft, auth.user.id))
      : null;

    return NextResponse.json({
      recommendations,
      readinessEstimate: analytics.readiness,
      proposal,
      quota: quotaCheck,
    });
  }

  return NextResponse.json({ error: "Unsupported AI action" }, { status: 400 });
}
