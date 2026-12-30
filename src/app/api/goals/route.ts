import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireMpscAccess, sanitizeUser } from "@/lib/auth/session";
import { appendAuditLog } from "@/lib/auth/audit";
import { generateId } from "@/lib/auth/crypto";
import { goalSchema } from "@/validators/schemas";
import {
  analyzeGoalRequirements,
  generateStudyPlanForGoal,
  getOverrideForOption,
  previewStudyPlanDraft,
  recommendPlanOptionsForGoal,
} from "@/services/planner.service";
import type { GoalPlanOptionStrategy, UserGoal } from "@/types/domain";
import { apiError } from "@/lib/api/response";

export async function GET() {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const activeGoal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive) ?? null;
  return NextResponse.json({ activeGoal });
}

export async function POST(req: Request) {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const previewOnly = Boolean(body.previewOnly);
    const parsed = goalSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid goal input",
        400
      );
    }

    const nowIso = new Date().toISOString();

    if (previewOnly) {
      const db = await readDbAsync();
      const draftGoal: UserGoal = {
        id: "goal_preview",
        userId: auth.user.id,
        ...parsed.data,
        isActive: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (body.recommendOptions) {
        const { analysis, planOptions } = recommendPlanOptionsForGoal(
          db,
          auth.user.id,
          draftGoal,
          parsed.data.unavailableDates || []
        );
        const primary = planOptions[0];
        return NextResponse.json({
          preview: true,
          recommendOptions: true,
          goal: draftGoal,
          analysis,
          planOptions,
          plan: primary.plan,
          sessionsCount: primary.sessionsCount,
          sampleSessions: primary.sampleSessions,
        });
      }
      const { plan, sessions } = previewStudyPlanDraft(
        db,
        auth.user.id,
        draftGoal,
        parsed.data.unavailableDates || []
      );
      return NextResponse.json({
        preview: true,
        goal: draftGoal,
        plan,
        sessionsCount: sessions.length,
        sampleSessions: sessions.slice(0, 8),
      });
    }

    const isCustomUserInputs = body.respectUserInputs === true;
    const useAnalyzedPlan = isCustomUserInputs
      ? false
      : Boolean(parsed.data.selectedPlanOptionKey || body.useSystemRecommendedHours);

    const outcome = await mutateDbAsync((db) => {
      for (const g of db.userGoals) {
        if (g.userId === auth.user.id) g.isActive = false;
      }

      const goal: UserGoal = {
        id: generateId("goal"),
        userId: auth.user.id,
        ...parsed.data,
        isActive: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      let selectedOverride = undefined;
      let analysisSummary = undefined;
      if (useAnalyzedPlan) {
        analysisSummary = analyzeGoalRequirements(db, auth.user.id, goal);
        const chosenKey: GoalPlanOptionStrategy =
          parsed.data.selectedPlanOptionKey ?? "RECOMMENDED_OPTIMAL";
        selectedOverride = getOverrideForOption(goal, chosenKey, analysisSummary);
        goal.goalFilter = analysisSummary.goalFilter;
        goal.selectedPlanOptionKey = chosenKey;
        goal.systemRecommendedDailyHours = analysisSummary.systemRecommendedDailyHours;
        goal.targetAccuracyPct = analysisSummary.targetAccuracyPct;
        goal.dailyHours =
          selectedOverride.dailyHoursOverride ?? analysisSummary.systemRecommendedDailyHours;
        goal.durationMonths =
          selectedOverride.durationMonthsOverride ?? analysisSummary.recommendedDurationMonths;
      } else if (isCustomUserInputs) {
        // Strictly honor the user's entered availability, dailyHours, and durationMonths without overriding
        goal.selectedPlanOptionKey = undefined;
      }

      db.userGoals.push(goal);

      const user = db.users.find((u) => u.id === auth.user.id);
      if (user) {
        user.preferredLanguage = parsed.data.preferredLanguage;
        user.onboardingCompleted = true;
        user.updatedAt = nowIso;
        appendAuditLog(db, {
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          action: "AUTH_ONBOARDING_COMPLETED",
          entityType: "User",
          entityId: user.id,
          details: `Completed onboarding for ${goal.examGroup} with language ${goal.preferredLanguage}`,
        });
      }

      // Sync opt-in AI goal memory if consent permits
      const consent = db.consents.find((c) => c.userId === auth.user.id);
      if (!consent || consent.aiMemory) {
        const postNames = db.posts
          .filter((p) => parsed.data.targetPostIds.includes(p.id))
          .map((p) => p.code)
          .join(", ");
        const goalMem = db.aiMemory.find(
          (m) => m.userId === auth.user.id && m.category === "GOAL"
        );
        const valueStr = `${goal.examGroup} (${postNames}) • ${goal.dailyHours}h/day • ${goal.goalFilter ?? "BALANCED"} • ${goal.preferredLanguage}`;
        if (goalMem) {
          goalMem.value = valueStr;
          goalMem.updatedAt = nowIso;
        } else {
          db.aiMemory.unshift({
            id: generateId("aimem"),
            userId: auth.user.id,
            category: "GOAL",
            label: "Primary Target Posts",
            value: valueStr,
            optIn: true,
            updatedAt: nowIso,
          });
        }
      }

      const { plan, sessions } = generateStudyPlanForGoal(
        db,
        auth.user.id,
        goal,
        parsed.data.unavailableDates || [],
        selectedOverride,
        { skipAutoSessionPopulation: goal.dailyPlanningMode === "CUSTOM_SELF" }
      );
      return {
        goal,
        plan,
        analysis: analysisSummary,
        sessionsCount: sessions.length,
        onboardingCompleted: true,
        user: user ? sanitizeUser(user, true) : undefined,
      };
    });

    return NextResponse.json(outcome, { status: 201 });
  } catch {
    return apiError("GOAL_SAVE_ERROR", "Failed to save goal", 500);
  }
}

export async function PATCH(req: Request) {
  return POST(req);
}
