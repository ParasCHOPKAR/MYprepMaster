import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireAuth } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import {
  analyzeGoalRequirements,
  createRecoveryProposal,
  evaluateAutomaticPlanAdjustments,
  generateStudyPlanForGoal,
  getOverrideForOption,
  previewStudyPlanDraft,
  recommendPlanOptionsForGoal,
  rescheduleMissedSessions,
  resolvePlanProposal,
} from "@/services/planner.service";
import type { GoalFilterType, GoalPlanOptionStrategy } from "@/types/domain";
import { todayIsoDate } from "@/lib/utils/format";
import { apiError, parseJsonBody } from "@/lib/api/response";
import { hasPlanFeature } from "@/lib/permissions/entitlements";
import { getStudentCommandCentre } from "@/services/command-centre.service";
import { computeStudentAnalytics } from "@/services/analytics.service";
import {
  buildUnifiedStudyHistoryAndPlanProgress,
  reconcileActivePlanMetrics,
  syncStudyPlanWithLatestProgress,
} from "@/services/study-sync.service";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const userPlans = db.studyPlans
    .filter((p) => p.userId === auth.user.id)
    .sort((a, b) => b.version - a.version);
  const plan =
    userPlans.find((p) => p.status === "ACTIVE") ??
    userPlans.find((p) => p.status === "PAUSED") ??
    null;
  const goal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive) ?? null;

  const today = todayIsoDate();
  const sessions = db.studySessions
    .filter((s) => s.userId === auth.user.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const todaySessions = sessions.filter((s) => s.date === today);
  const missedCount = sessions.filter(
    (s) => s.status === "MISSED" || (s.status === "PENDING" && s.date < today)
  ).length;

  const pendingProposals = db.planProposals.filter(
    (p) => p.userId === auth.user.id && p.status === "PENDING"
  );
  const proposalHistory = db.planProposals
    .filter((p) => p.userId === auth.user.id && p.status !== "PENDING")
    .sort((a, b) =>
      (b.resolvedAt || b.createdAt).localeCompare(a.resolvedAt || a.createdAt)
    )
    .slice(0, 30);
  const todayCheckin =
    db.eveningCheckins.find((c) => c.userId === auth.user.id && c.date === today) ?? null;

  // Hydrate architectReport, timeBreakdown & feasibilityReport on-the-fly for seeded plans
  const enrichedPlan = (() => {
    if (!plan) return null;
    if (plan.architectReport && plan.timeBreakdown && plan.feasibilityReport) return plan;
    if (!goal) return plan;
    const draft = previewStudyPlanDraft(db, auth.user.id, goal, goal.unavailableDates || []).plan;
    return {
      ...plan,
      architectReport: plan.architectReport ?? draft.architectReport,
      timeBreakdown: plan.timeBreakdown ?? draft.timeBreakdown,
      feasibilityReport: plan.feasibilityReport ?? draft.feasibilityReport,
    };
  })();

  const adjustmentLogs = (db.planAdjustmentLogs || [])
    .filter((l) => l.userId === auth.user.id)
    .slice(0, 15);
  const latestAssessment =
    (db.preparationAssessments || [])
      .filter((a) => a.userId === auth.user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

  const commandCentre = getStudentCommandCentre(db, auth.user.id);
  const analytics = computeStudentAnalytics(db, auth.user.id);
  const dailyStudyTasks = (db.dailyStudyTasks || [])
    .filter((t) => t.userId === auth.user.id)
    .sort((a, b) => b.studyDate.localeCompare(a.studyDate) || a.sessionStartTime.localeCompare(b.sessionStartTime));

  return NextResponse.json({
    plan: enrichedPlan,
    planVersions: userPlans,
    goal,
    today,
    todaySessions,
    sessions,
    dailyStudyTasks,
    missedCount,
    pendingProposals,
    proposalHistory,
    todayCheckin,
    adjustmentLogs,
    latestAssessment,
    planOverview: commandCentre.planOverview,
    studySummary: commandCentre.studySummary,
    analytics,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => ({}));
  const action = body.action || "generate";

  if (action === "history") {
    const db = await readDbAsync();
    const adjustmentLogs = (db.planAdjustmentLogs || [])
      .filter((l) => l.userId === auth.user.id)
      .slice(0, 30);
    const planVersions = db.studyPlans
      .filter((p) => p.userId === auth.user.id)
      .sort((a, b) => b.version - a.version);
    return NextResponse.json({ adjustmentLogs, planVersions });
  }

  if (action === "sync-progress") {
    const syncOutcome = await mutateDbAsync((db) =>
      syncStudyPlanWithLatestProgress(db, auth.user.id, {
        rescheduleMissed: Boolean(body.rescheduleMissed),
      })
    );
    const updatedDb = await readDbAsync();
    const updatedCommandCentre = getStudentCommandCentre(updatedDb, auth.user.id);
    const activePlan =
      updatedDb.studyPlans.find((p) => p.userId === auth.user.id && p.status === "ACTIVE") ??
      null;
    return NextResponse.json({
      ...syncOutcome,
      plan: activePlan,
      planOverview: updatedCommandCentre.planOverview,
      studySummary: updatedCommandCentre.studySummary,
      message: syncOutcome.summaryMessage,
    });
  }

  if (action === "propose-recovery") {
    if (!hasPlanFeature(auth.user, "ADAPTIVE_RECOVERY")) {
      return NextResponse.json(
        { error: "Adaptive Recovery requires the STARTER plan or higher." },
        { status: 403 }
      );
    }
    const proposal = await mutateDbAsync((db) =>
      createRecoveryProposal(db, auth.user.id, { force: body.force !== false })
    );
    if (!proposal) {
      return NextResponse.json({
        proposal: null,
        message: "No missed sessions found — you are right on track!",
      });
    }
    return NextResponse.json({ proposal });
  }

  if (action === "auto-adjust") {
    if (!hasPlanFeature(auth.user, "ADAPTIVE_RECOVERY")) {
      return NextResponse.json(
        { error: "Adaptive plan adjustments require the STARTER plan or higher." },
        { status: 403 }
      );
    }
    const proposal = await mutateDbAsync((db) => evaluateAutomaticPlanAdjustments(db, auth.user.id));
    if (!proposal) {
      return NextResponse.json({
        proposal: null,
        message: "Your schedule, mock accuracy, and revision queue are currently balanced — no automatic adjustment needed.",
      });
    }
    return NextResponse.json({
      proposal,
      message: `Generated adjustment proposal: "${proposal.title}". Approve below to update your timetable.`,
    });
  }

  if (action === "resolve-proposal") {
    const { proposalId, decision } = body;
    if (!proposalId || !["APPROVED", "DECLINED"].includes(decision)) {
      return NextResponse.json({ error: "proposalId and decision required" }, { status: 400 });
    }
    const result = await mutateDbAsync((db) => {
      const outcome = resolvePlanProposal(db, auth.user.id, proposalId, decision);
      if (outcome && decision === "APPROVED") {
        reconcileActivePlanMetrics(db, auth.user.id);
      }
      return outcome;
    });
    if (!result) return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    return NextResponse.json({
      proposal: result.proposal,
      appliedCount: result.appliedCount,
      message:
        decision === "APPROVED"
          ? `Approved and applied ${result.appliedCount} schedule update(s).`
          : "Proposal declined. Your existing plan remains unchanged.",
    });
  }

  if (action === "reschedule") {
    if (!hasPlanFeature(auth.user, "ADAPTIVE_RECOVERY")) {
      return NextResponse.json(
        { error: "Adaptive Recovery requires the STARTER plan or higher." },
        { status: 403 }
      );
    }
    const count = await mutateDbAsync((db) => rescheduleMissedSessions(db, auth.user.id));
    return NextResponse.json({
      message: `Rescheduled ${count} missed session(s) safely`,
      rescheduledCount: count,
    });
  }

  if (action === "add-manual-block") {
    if (!hasPlanFeature(auth.user, "ADAPTIVE_RECOVERY")) {
      return NextResponse.json(
        { error: "Manual schedule blocks require the STARTER plan or higher." },
        { status: 403 }
      );
    }
    const { title, date, minutes, sessionType = "STUDY", topicId, subjectId } = body;
    const validTypes = ["STUDY", "REVISION", "PRACTICE", "MOCK"];
    const safeMinutes = Number(minutes);
    if (
      !title ||
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(String(date)) ||
      !Number.isFinite(safeMinutes) ||
      safeMinutes < 15 ||
      safeMinutes > 480
    ) {
      return NextResponse.json(
        { error: "Title, YYYY-MM-DD date, and duration (15–480 min) are required" },
        { status: 400 }
      );
    }
    const safeSessionType = validTypes.includes(String(sessionType))
      ? (String(sessionType) as "STUDY" | "REVISION" | "PRACTICE" | "MOCK")
      : "STUDY";

    const result = await mutateDbAsync((db) => {
      const activePlan = db.studyPlans.find(
        (p) => p.userId === auth.user.id && p.status === "ACTIVE"
      );
      const dayLoad = db.studySessions
        .filter((s) => s.userId === auth.user.id && s.date === date && s.status !== "MISSED")
        .reduce((acc, s) => acc + s.scheduledMinutes, 0);

      const maxCap = Math.round((activePlan?.dailyTargetMinutes ?? 240) * 1.25);
      const overloadWarning =
        dayLoad + safeMinutes > maxCap
          ? `Warning: Daily load on ${date} reaches ${dayLoad + safeMinutes}m (above recommended ${maxCap}m cap).`
          : undefined;

      const session = {
        id: generateId("ses"),
        planId: activePlan?.id || "manual",
        userId: auth.user.id,
        date: String(date),
        topicId,
        subjectId,
        title: String(title).trim(),
        sessionType: safeSessionType,
        scheduledMinutes: safeMinutes,
        actualMinutes: 0,
        isManual: true,
        priorityReason: "Manually added by student",
        status: "PENDING" as const,
      };
      db.studySessions.push(session);
      return { session, overloadWarning };
    });

    return NextResponse.json(result, { status: 201 });
  }

  if (action === "evening-checkin") {
    const today = todayIsoDate();
    const energyLevel = Math.min(5, Math.max(1, Number(body.energyLevel || 3))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    const blocker = body.blocker ? String(body.blocker).trim() : undefined;
    const note = body.note ? String(body.note).trim() : undefined;

    const outcome = await mutateDbAsync((db) => {
      const todaySessions = db.studySessions.filter(
        (s) => s.userId === auth.user.id && s.date === today
      );
      const completedCount = todaySessions.filter((s) => s.status === "COMPLETED").length;
      const missedCount = todaySessions.filter((s) => s.status !== "COMPLETED").length;

      // Mark remaining uncompleted today sessions if user marks check-in and requests recovery
      const checkin = {
        id: generateId("chk"),
        userId: auth.user.id,
        date: today,
        completedCount,
        missedCount,
        energyLevel,
        blocker,
        note,
        createdAt: new Date().toISOString(),
      };
      db.eveningCheckins = db.eveningCheckins.filter(
        (c) => !(c.userId === auth.user.id && c.date === today)
      );
      db.eveningCheckins.unshift(checkin);

      const proposal = hasPlanFeature(auth.user, "ADAPTIVE_RECOVERY")
        ? createRecoveryProposal(db, auth.user.id)
        : null;
      return { checkin, proposal };
    });

    return NextResponse.json(outcome, { status: 201 });
  }

  if (action === "recommend-options") {
    const db = await readDbAsync();
    const goal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive);
    if (!goal) {
      return NextResponse.json(
        { error: "Please complete onboarding first to create a study goal." },
        { status: 400 }
      );
    }
    const filterGoal = {
      ...goal,
      goalFilter: (body.goalFilter as GoalFilterType) || goal.goalFilter || "BALANCED_EXAM_READY",
      targetAccuracyPct:
        typeof body.targetAccuracyPct === "number" ? body.targetAccuracyPct : goal.targetAccuracyPct,
    };
    const unavailableDates: string[] = Array.isArray(body.unavailableDates)
      ? body.unavailableDates
      : goal.unavailableDates || [];
    const { analysis, planOptions } = recommendPlanOptionsForGoal(
      db,
      auth.user.id,
      filterGoal,
      unavailableDates
    );
    return NextResponse.json({ analysis, planOptions });
  }

  if (action === "activate-option") {
    const chosenKey = body.selectedPlanOptionKey as GoalPlanOptionStrategy | undefined;
    if (!chosenKey) {
      return NextResponse.json({ error: "selectedPlanOptionKey is required" }, { status: 400 });
    }
    const outcome = await mutateDbAsync((db) => {
      const goal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive);
      if (!goal) {
        return { error: "Please complete onboarding first to create a study goal.", status: 400 };
      }
      if (body.goalFilter) goal.goalFilter = body.goalFilter as GoalFilterType;
      if (typeof body.targetAccuracyPct === "number") {
        goal.targetAccuracyPct = body.targetAccuracyPct;
      }
      const analysis = analyzeGoalRequirements(db, auth.user.id, goal);
      const override = getOverrideForOption(goal, chosenKey, analysis);
      goal.goalFilter = analysis.goalFilter;
      goal.selectedPlanOptionKey = chosenKey;
      goal.systemRecommendedDailyHours = analysis.systemRecommendedDailyHours;
      goal.targetAccuracyPct = analysis.targetAccuracyPct;
      goal.dailyHours = override.dailyHoursOverride ?? analysis.systemRecommendedDailyHours;
      goal.durationMonths = override.durationMonthsOverride ?? analysis.recommendedDurationMonths;
      goal.updatedAt = new Date().toISOString();

      const { plan, sessions } = generateStudyPlanForGoal(
        db,
        auth.user.id,
        goal,
        goal.unavailableDates || [],
        override
      );
      reconcileActivePlanMetrics(db, auth.user.id);
      const studySummary = buildUnifiedStudyHistoryAndPlanProgress(db, auth.user.id);
      return { plan, goal, analysis, sessionsCount: sessions.length, studySummary };
    });
    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json(outcome);
  }

  if (action === "preview") {
    const db = await readDbAsync();
    const goal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive);
    if (!goal) {
      return NextResponse.json(
        { error: "Please complete onboarding first to create a study goal." },
        { status: 400 }
      );
    }
    const previewGoal = {
      ...goal,
      dailyHours: typeof body.dailyHours === "number" ? body.dailyHours : goal.dailyHours,
      durationMonths:
        typeof body.durationMonths === "number" ? body.durationMonths : goal.durationMonths,
      targetExamDate:
        body.targetExamDate !== undefined ? body.targetExamDate || undefined : goal.targetExamDate,
    };
    const unavailableDates: string[] = Array.isArray(body.unavailableDates)
      ? body.unavailableDates
      : [];
    const draft = previewStudyPlanDraft(db, auth.user.id, previewGoal, unavailableDates);
    return NextResponse.json({
      preview: true,
      plan: draft.plan,
      sessionsCount: draft.sessions.length,
      sampleSessions: draft.sessions.slice(0, 8),
    });
  }

  const outcome = await mutateDbAsync((db) => {
    const goal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive);
    if (!goal) {
      return { error: "Please complete onboarding first to create a study goal.", status: 400 };
    }

    if (typeof body.dailyHours === "number" && body.dailyHours >= 1) {
      goal.dailyHours = body.dailyHours;
    }
    if (typeof body.durationMonths === "number" && body.durationMonths >= 1) {
      goal.durationMonths = body.durationMonths;
    }
    if (body.targetExamDate !== undefined) {
      goal.targetExamDate = body.targetExamDate || undefined;
    }
    goal.updatedAt = new Date().toISOString();

    const unavailableDates: string[] = Array.isArray(body.unavailableDates)
      ? body.unavailableDates
      : [];
    const { plan, sessions } = generateStudyPlanForGoal(
      db,
      auth.user.id,
      goal,
      unavailableDates
    );
    reconcileActivePlanMetrics(db, auth.user.id);
    const studySummary = buildUnifiedStudyHistoryAndPlanProgress(db, auth.user.id);
    return { plan, sessionsCount: sessions.length, studySummary };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(outcome);
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const body = await parseJsonBody<{ status?: string; sessionId?: string; newDate?: string }>(req);
  if (!body) {
    return apiError("INVALID_JSON", "Invalid JSON payload", 400);
  }
  const { status, sessionId, newDate } = body;

  if (sessionId && newDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(newDate))) {
      return apiError("VALIDATION_ERROR", "newDate must use YYYY-MM-DD format", 400);
    }
    const moved = await mutateDbAsync((db) => {
      const s = db.studySessions.find(
        (x) => x.id === sessionId && x.userId === auth.user.id
      );
      if (!s) return null;
      s.date = String(newDate);
      s.status = "PENDING";
      s.notes = `Manually moved to ${newDate}`;
      return s;
    });
    if (!moved) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    return NextResponse.json({ session: moved });
  }

  if (!status || !["ACTIVE", "PAUSED"].includes(status)) {
    return NextResponse.json({ error: "Invalid plan status" }, { status: 400 });
  }

  const updated = await mutateDbAsync((db) => {
    const plan = db.studyPlans.find(
      (p) => p.userId === auth.user.id && (p.status === "ACTIVE" || p.status === "PAUSED")
    );
    if (!plan) return null;
    plan.status = status as "ACTIVE" | "PAUSED";
    return plan;
  });

  if (!updated) return NextResponse.json({ error: "No active plan found" }, { status: 404 });
  return NextResponse.json({ plan: updated });
}
