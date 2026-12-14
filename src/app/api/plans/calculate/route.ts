import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { readDbAsync } from "@/lib/db/store";
import {
  calculateFeasibilityReport,
  estimatePreparationBreakdown,
  getOrBuildStudentAvailability,
} from "@/services/availability.service";
import {
  getMappedTopicsForGoal,
  recommendPlanOptionsForGoal,
} from "@/services/planner.service";
import type { UserGoal } from "@/types/domain";
import { goalSchema } from "@/validators/schemas";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => ({}));
    const db = await readDbAsync();
    const existingGoal = db.userGoals.find((g) => g.userId === auth.user.id && g.isActive);

    let evalGoal: UserGoal;
    if (body && typeof body === "object" && body.examGroup && body.targetPostIds) {
      const parsed = goalSchema.safeParse(body);
      if (!parsed.success) {
        return apiError(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message || "Invalid calculation payload",
          400
        );
      }
      const nowIso = new Date().toISOString();
      evalGoal = {
        id: existingGoal?.id || "goal_calc",
        userId: auth.user.id,
        ...parsed.data,
        isActive: false,
        createdAt: existingGoal?.createdAt || nowIso,
        updatedAt: nowIso,
      };
    } else if (existingGoal) {
      evalGoal = {
        ...existingGoal,
        ...(body.goalFilter ? { goalFilter: body.goalFilter } : {}),
        ...(body.targetExamDate !== undefined ? { targetExamDate: body.targetExamDate || undefined } : {}),
        ...(typeof body.durationMonths === "number" ? { durationMonths: body.durationMonths } : {}),
        ...(typeof body.dailyHours === "number" ? { dailyHours: body.dailyHours } : {}),
      };
    } else {
      return apiError("GOAL_REQUIRED", "Complete onboarding or pass goal parameters first.", 400);
    }

    const mappedTopics = getMappedTopicsForGoal(db, evalGoal);
    const { availability } = getOrBuildStudentAvailability(db, auth.user.id);
    const timeBreakdown = estimatePreparationBreakdown(db, auth.user.id, evalGoal, mappedTopics);
    const feasibilityReport = calculateFeasibilityReport(
      db,
      auth.user.id,
      evalGoal,
      availability,
      timeBreakdown,
      mappedTopics
    );
    const { analysis, planOptions } = recommendPlanOptionsForGoal(
      db,
      auth.user.id,
      evalGoal,
      evalGoal.unavailableDates || availability.unavailableDates
    );

    return NextResponse.json({
      timeBreakdown,
      feasibilityReport,
      analysis,
      planOptions,
    });
  } catch {
    return apiError("PLAN_CALC_ERROR", "Could not calculate preparation estimate", 500);
  }
}
