import type { ModuleAccess, PlanCode, User } from "@/types/domain";

export const PLAN_RANK: Record<PlanCode, number> = {
  FREE: 0,
  STARTER: 1,
  AI_COACH: 2,
  PREMIUM: 2,
  PRO: 3,
  AI_PREMIUM: 3,
};

export type PlanFeatureKey =
  | "SYLLABUS"
  | "BASIC_PLANNER"
  | "BASIC_PRACTICE"
  | "STUDY_TIMER"
  | "ADAPTIVE_RECOVERY"
  | "SPACED_REVISION"
  | "CURRENT_AFFAIRS"
  | "AI_COACH"
  | "FULL_MOCKS"
  | "PYQ_LIBRARY"
  | "MAINS_EVAL"
  | "ADVANCED_ANALYTICS";

const FEATURE_MIN_PLAN: Record<PlanFeatureKey, PlanCode> = {
  SYLLABUS: "FREE",
  BASIC_PLANNER: "FREE",
  BASIC_PRACTICE: "FREE",
  STUDY_TIMER: "STARTER",
  ADAPTIVE_RECOVERY: "STARTER",
  SPACED_REVISION: "STARTER",
  CURRENT_AFFAIRS: "STARTER",
  AI_COACH: "AI_COACH",
  FULL_MOCKS: "PRO",
  PYQ_LIBRARY: "PRO",
  MAINS_EVAL: "PRO",
  ADVANCED_ANALYTICS: "PRO",
};

const ROUTE_MIN_PLAN: Array<{ prefix: string; minPlan: PlanCode }> = [
  { prefix: "/ayushi-aim", minPlan: "FREE" },
  { prefix: "/dashboard", minPlan: "FREE" },
  { prefix: "/today", minPlan: "FREE" },
  { prefix: "/timesheet", minPlan: "FREE" },
  { prefix: "/study-history", minPlan: "FREE" },
  { prefix: "/weightage", minPlan: "FREE" },
  { prefix: "/learning", minPlan: "FREE" },
  { prefix: "/mistakes", minPlan: "FREE" },
  { prefix: "/mock-tests", minPlan: "FREE" },
  { prefix: "/my-notes", minPlan: "FREE" },
  { prefix: "/my-plan", minPlan: "FREE" },
  { prefix: "/syllabus", minPlan: "FREE" },
  { prefix: "/polity", minPlan: "FREE" },
  { prefix: "/aptitude", minPlan: "FREE" },
  { prefix: "/history", minPlan: "FREE" },
  { prefix: "/geography", minPlan: "FREE" },
  { prefix: "/economy", minPlan: "FREE" },
  { prefix: "/science", minPlan: "FREE" },
  { prefix: "/environment", minPlan: "FREE" },
  { prefix: "/english", minPlan: "FREE" },
  { prefix: "/marathi", minPlan: "FREE" },
  { prefix: "/exam-guide", minPlan: "FREE" },
  { prefix: "/study", minPlan: "FREE" },
  { prefix: "/practice", minPlan: "FREE" },
  { prefix: "/tests", minPlan: "FREE" },
  { prefix: "/results", minPlan: "FREE" },
  { prefix: "/bookmarks", minPlan: "FREE" },
  { prefix: "/notes", minPlan: "FREE" },
  { prefix: "/support", minPlan: "FREE" },
  { prefix: "/subscription", minPlan: "FREE" },
  { prefix: "/settings", minPlan: "FREE" },
  { prefix: "/onboarding", minPlan: "FREE" },
  { prefix: "/calendar", minPlan: "STARTER" },
  { prefix: "/revision", minPlan: "STARTER" },
  { prefix: "/current-affairs", minPlan: "STARTER" },
  { prefix: "/ai-tutor", minPlan: "AI_COACH" },
  { prefix: "/ai-coach", minPlan: "AI_COACH" },
  { prefix: "/pyq", minPlan: "PRO" },
  { prefix: "/mains", minPlan: "PRO" },
  { prefix: "/performance", minPlan: "PRO" },
];

export function normalizePlanCode(code?: PlanCode | string | null): "FREE" | "STARTER" | "AI_COACH" | "PRO" {
  switch (code) {
    case "STARTER":
      return "STARTER";
    case "AI_COACH":
    case "PREMIUM":
      return "AI_COACH";
    case "PRO":
    case "AI_PREMIUM":
      return "PRO";
    default:
      return "FREE";
  }
}

export function hasPlanAccess(user: Pick<User, "role" | "planCode">, required: PlanCode): boolean {
  if (user.role !== "student") return true;
  const userRank = PLAN_RANK[user.planCode] ?? 0;
  const reqRank = PLAN_RANK[required] ?? 0;
  return userRank >= reqRank;
}

export function hasPlanFeature(
  user: Pick<User, "role" | "planCode">,
  feature: PlanFeatureKey
): boolean {
  return hasPlanAccess(user, FEATURE_MIN_PLAN[feature]);
}

export function getRequiredPlanForRoute(pathname: string): PlanCode {
  const match = ROUTE_MIN_PLAN.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`)
  );
  return match ? match.minPlan : "FREE";
}

export function isRouteAllowedForPlan(
  user: Pick<User, "role" | "planCode">,
  pathname: string
): boolean {
  return hasPlanAccess(user, getRequiredPlanForRoute(pathname));
}

export function getEffectiveAiMonthlyQuota(planCode: PlanCode, configuredQuota?: number): number {
  const norm = normalizePlanCode(planCode);
  if (typeof configuredQuota === "number" && configuredQuota > 0) return configuredQuota;
  switch (norm) {
    case "PRO":
      return 500;
    case "AI_COACH":
      return 150;
    case "STARTER":
      return 25;
    default:
      return 5;
  }
}

export function getDailyQuestionLimit(planCode: PlanCode): number {
  const norm = normalizePlanCode(planCode);
  switch (norm) {
    case "PRO":
      return 1000;
    case "AI_COACH":
      return 250;
    case "STARTER":
      return 100;
    default:
      return 15;
  }
}

export function canAccessMainsEvaluation(user: Pick<User, "role" | "planCode">): boolean {
  return hasPlanAccess(user, "PRO");
}

export function canDownloadOfflineAssets(user: Pick<User, "role" | "planCode">): boolean {
  return hasPlanAccess(user, "STARTER");
}

/**
 * Resolves a user's permitted platform modules; students default strictly to MPSC_ONLY
 * unless an administrator explicitly grants AYUSHI_ONLY or BOTH.
 */
export function normalizeModuleAccess(
  user?: { role?: User["role"]; moduleAccess?: ModuleAccess | string | null } | null
): ModuleAccess {
  if (!user) return "MPSC_ONLY";
  const raw = user.moduleAccess;
  if (user.role && user.role !== "student") {
    if (raw === "MPSC_ONLY" || raw === "AYUSHI_ONLY" || raw === "BOTH") return raw;
    return "BOTH";
  }
  if (raw === "AYUSHI_ONLY" || raw === "BOTH" || raw === "MPSC_ONLY") return raw;
  return "MPSC_ONLY";
}

export function hasAyushiModuleAccess(
  user?: { role?: User["role"]; moduleAccess?: ModuleAccess | string | null } | null
): boolean {
  if (!user) return false;
  const access = normalizeModuleAccess(user);
  return access === "AYUSHI_ONLY" || access === "BOTH";
}

export function hasMpscModuleAccess(
  user?: { role?: User["role"]; moduleAccess?: ModuleAccess | string | null } | null
): boolean {
  if (!user) return false;
  const access = normalizeModuleAccess(user);
  return access === "MPSC_ONLY" || access === "BOTH";
}
