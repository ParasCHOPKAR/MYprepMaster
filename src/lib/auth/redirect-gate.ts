import type { ModuleAccess, PlanCode } from "@/types/domain";

export const PROTECTED_ROUTE_PREFIXES = [
  "/ayushi-aim",
  "/dashboard",
  "/today",
  "/my-plan",
  "/weightage",
  "/timesheet",
  "/study-history",
  "/calendar",
  "/syllabus",
  "/learning",
  "/practice",
  "/revision",
  "/mock-tests",
  "/tests",
  "/pyq",
  "/mains",
  "/mistakes",
  "/performance",
  "/ai-coach",
  "/ai-tutor",
  "/bookmarks",
  "/notes",
  "/my-notes",
  "/settings",
  "/subscription",
  "/support",
  "/admin",
  "/polity",
  "/history",
  "/geography",
  "/economy",
  "/science",
  "/environment",
  "/aptitude",
  "/current-affairs",
  "/english",
  "/marathi",
  "/results",
  "/study",
  "/exams",
  "/exam-guide",
  "/onboarding",
  "/pricing",
  "/docs",
] as const;

/**
 * Resolves a safe app-internal relative URL so open redirects are never allowed.
 */
export function resolveSafeInternalHref(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/auth") ||
    trimmed.startsWith("/login") ||
    trimmed.startsWith("/register")
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Returns true if the target href belongs to an application feature that requires
 * signing in before access.
 */
export function isProtectedRedirectHref(targetHref: string): boolean {
  const safe = resolveSafeInternalHref(targetHref);
  if (!safe) return false;
  const pathname = safe.split(/[?#]/)[0] || "/";
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Converts protected app redirection links into `/auth?next=...` when the user
 * is not authenticated, keeping already-authenticated navigation seamless.
 */
export function toAuthGateHref(targetHref: string, isAuthenticated: boolean): string {
  if (isAuthenticated) return targetHref;
  if (!targetHref || targetHref === "/" || targetHref.startsWith("#")) {
    return targetHref || "/auth";
  }
  if (
    targetHref.startsWith("/auth") ||
    targetHref.startsWith("/login") ||
    targetHref.startsWith("/register")
  ) {
    return targetHref;
  }
  if (isProtectedRedirectHref(targetHref)) {
    return `/auth?next=${encodeURIComponent(targetHref)}`;
  }
  return targetHref;
}

/**
 * Computes the destination immediately after authentication (password login,
 * email OTP sign-in, or signup OTP verification) so students select a plan first
 * before onboarding or entering requested modules.
 */
export function resolvePostAuthRedirectHref(input: {
  role: string;
  onboardingCompleted: boolean;
  nextParam?: string | null;
  preferredDest?: string | null;
  selectedPlan?: PlanCode | string | null;
  billing?: "MONTHLY" | "ANNUAL";
  activePlanCode?: PlanCode | string | null;
  checkoutSelected?: boolean;
  directModuleHref?: string | null;
  moduleAccess?: ModuleAccess | string | null;
}): string {
  const safeNextRaw = resolveSafeInternalHref(input.nextParam);
  const safePreferred = resolveSafeInternalHref(input.preferredDest);
  const safeDirect = resolveSafeInternalHref(input.directModuleHref);

  const normModule: ModuleAccess | null =
    input.moduleAccess === "AYUSHI_ONLY" ||
    input.moduleAccess === "BOTH" ||
    input.moduleAccess === "MPSC_ONLY"
      ? input.moduleAccess
      : null;

  if (input.role !== "student") {
    if (safePreferred) return safePreferred;
    if (safeNextRaw && (safeNextRaw.startsWith("/admin") || safeNextRaw.startsWith("/ayushi-aim"))) {
      return safeNextRaw;
    }
    return "/admin";
  }

  // Strictly block MPSC_ONLY students from landing on /ayushi-aim
  const safeNext =
    normModule === "MPSC_ONLY" && safeNextRaw?.startsWith("/ayushi-aim")
      ? null
      : safeNextRaw;

  if (normModule === "AYUSHI_ONLY") {
    if (safePreferred?.startsWith("/ayushi-aim")) return safePreferred;
    if (safeNextRaw?.startsWith("/ayushi-aim")) return safeNextRaw;
    return "/ayushi-aim";
  }

  const normalizedSelected =
    input.selectedPlan === "STARTER" ||
    input.selectedPlan === "AI_COACH" ||
    input.selectedPlan === "PRO"
      ? input.selectedPlan
      : "FREE";
  const normalizedActive =
    input.activePlanCode === "STARTER" ||
    input.activePlanCode === "AI_COACH" ||
    input.activePlanCode === "PRO"
      ? input.activePlanCode
      : "FREE";
  const billing = input.billing === "ANNUAL" ? "ANNUAL" : "MONTHLY";

  const requestedPlanRoute = Boolean(
    safeNext && (safeNext.startsWith("/pricing") || safeNext.startsWith("/subscription"))
  );
  const defaultAfter =
    safeNext &&
    !safeNext.startsWith("/pricing") &&
    !safeNext.startsWith("/subscription")
      ? safeNext
      : safeDirect
      ? safeDirect
      : input.onboardingCompleted
      ? "/dashboard"
      : "/onboarding";

  if (
    input.checkoutSelected &&
    normalizedSelected !== "FREE" &&
    normalizedActive !== normalizedSelected
  ) {
    return `/subscription?welcome=1&upgrade=${normalizedSelected}&billing=${billing}&checkout=1&after=${encodeURIComponent(defaultAfter)}`;
  }

  if (
    requestedPlanRoute ||
    (normalizedSelected !== "FREE" && normalizedActive !== normalizedSelected)
  ) {
    const upgradeSuffix =
      normalizedSelected !== "FREE"
        ? `&upgrade=${normalizedSelected}&billing=${billing}`
        : "";
    return `/subscription?welcome=1${upgradeSuffix}&after=${encodeURIComponent(defaultAfter)}`;
  }

  if (safeDirect) {
    if (safePreferred) return safePreferred;
    if (safeNext && !safeNext.startsWith("/pricing") && !safeNext.startsWith("/subscription")) {
      return safeNext;
    }
    return safeDirect;
  }

  if (!input.onboardingCompleted) {
    const afterDest = safeNext || "/onboarding";
    return `/subscription?welcome=1&after=${encodeURIComponent(afterDest)}`;
  }

  return safePreferred || safeNext || "/dashboard";
}
