import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createSeedData } from "../src/lib/db/seed";
import type { User } from "../src/types/domain";
import {
  adaptPlanOnAvailabilityChange,
  adaptPlanOnEarlyCompletion,
  analyzeGoalRequirements,
  createRecoveryProposal,
  evaluateAutomaticPlanAdjustments,
  generateStudyPlanForGoal,
  getMappedTopicsForGoal,
  getOverrideForOption,
  getTopicApplicabilityMap,
  previewStudyPlanDraft,
  recommendPlanOptionsForGoal,
  resolvePlanProposal,
  scoreTopicPriority,
} from "../src/services/planner.service";
import {
  applyCommitmentWithAutoShift,
  buildDefault24hRoutineForUser,
  calculateFeasibilityReport,
  compute24hPieMetrics,
  computeFreeStudyWindowsFrom24h,
  estimatePreparationBreakdown,
  findCommitmentOverlaps,
  ROUTINE_CATEGORY_META,
  validateAvailabilityConflicts,
} from "../src/services/availability.service";
import {
  instantiateTemplateRoutineForUser,
  ROUTINE_TEMPLATES,
} from "../src/services/routine-templates";
import {
  buildRoutineActivityDocPayload,
  buildStudentRoutineDocPayload,
  isMongoConfigured,
  mapActivityDocToCommitment,
} from "../src/services/routine-persistence.service";
import { parseJsonBody } from "../src/lib/api/request";
import {
  CustomStudyChapterModel,
  CustomStudySubjectModel,
  DailyStudyTaskModel,
  DailyTimeEntryModel,
  RoutineActivityModel,
  RoutineTemplateModel,
  StudentRoutineModel,
} from "../src/models";
import {
  computeDailyTaskProgress,
  createCustomChapterForUser,
  createCustomSubjectForUser,
  createDailyStudyTasksForUser,
  deleteDailyStudyTaskForUser,
  generateSuggestedDailyTasksForDate,
  getStudentDailySessions,
  getSubjectAndChapterCatalogForUser,
  setDailyPlanningModeForUser,
  updateDailyStudyTaskForUser,
} from "../src/services/daily-task-planner.service";
import {
  getIstClockParts,
  getIstDateKey,
  getIstDayKeyFromDateIso,
} from "../src/lib/utils/ist-time";
import {
  buildDailyTimesheetView,
  computeEntryElapsedSeconds,
  logManualDailyTaskEntry,
  pauseDailyTaskTimer,
  resumeDailyTaskTimer,
  startDailyTaskTimer,
  stopDailyTaskTimer,
} from "../src/services/timesheet.service";
import {
  summarizeCombinedTodayTasks,
  summarizeDailyStudyTaskBuckets,
} from "../src/services/progress-metrics.service";
import {
  buildBreadcrumbTrail,
  pickBreadcrumbLabel,
} from "../src/lib/utils/breadcrumbs";
import {
  availabilitySchema,
  commitmentSchema,
  goalSchema,
  weeklyAvailabilitySchema,
} from "../src/validators/schemas";
import { syncSmartNotificationsForUser } from "../src/services/notification.service";
import {
  applyAdaptiveRevisionOutcome,
  REVISION_INTERVALS,
} from "../src/services/revision.service";
import { computeStudentAnalytics } from "../src/services/analytics.service";
import {
  buildUnifiedStudyHistoryAndPlanProgress,
  markLinkedTaskInProgress,
  stopRunningTimeEntriesForTask,
  syncDailyTaskCompletionToHistory,
  syncStudyPlanWithLatestProgress,
} from "../src/services/study-sync.service";
import { addDaysIso } from "../src/lib/utils/format";
import {
  getDailyQuestionLimit,
  getEffectiveAiMonthlyQuota,
  getRequiredPlanForRoute,
  hasAyushiModuleAccess,
  hasMpscModuleAccess,
  hasPlanAccess,
  hasPlanFeature,
  isRouteAllowedForPlan,
  normalizeModuleAccess,
} from "../src/lib/permissions/entitlements";
import {
  MAINS_PATTERN_400_MARKS,
  PATTERN_EVOLUTION_2016_2025,
  PRELIMS_VERIFIED_TAGGED_TOTAL,
  PRELIMS_WEIGHTAGE_2023_2025,
  STUDY_TIME_PRIORITY_2027,
} from "../src/lib/content/mpsc-weightage-analysis";
import { readDb, resolveWritableDataDir } from "../src/lib/db/store";
import {
  mergeNormalizedOperationalIntoDb,
  mergeNormalizedUsersIntoDb,
  takeDbSnapshot,
  SYNCED_COLLECTION_KEYS,
} from "../src/lib/db/mongo-sync";
import {
  getEmailProviderSummary,
  isEmailProviderConfigured,
  shouldAllowOtpPreview,
} from "../src/services/email.service";
import {
  isAuthSecretConfigured,
  maskIpAddress,
  verifyPassword,
  hashPassword,
} from "../src/lib/auth/crypto";
import { issueOtpInDraft } from "../src/lib/auth/otp-dispatch";
import { isUserOnboardingCompleted } from "../src/lib/auth/onboarding";
import {
  MistakeLogModel,
  NotificationModel,
  OtpModel,
  PaymentModel,
  PlatformSettingsStateModel,
  PlatformStoreRecordModel,
  StudentNoteModel,
  SubscriptionModel,
  TestAttemptModel,
  UserConsentModel,
  UserModel,
  UserSessionModel,
} from "../src/models";
import {
  getRazorpayKeyId,
  getRazorpayMode,
  getRazorpayWebhookSecret,
  isDummyPaymentAllowed,
  isRazorpayConfigured,
} from "../src/lib/payments/config";
import {
  activateVerifiedOrderInDraft,
  processRazorpayWebhook,
  reconcileUnpaidPlanInDraft,
} from "../src/lib/payments/service";
import {
  applyAdminUserMutationInDraft,
  buildAdminOverviewData,
  deleteUserPermanentlyInDraft,
  purgeDemoAndDummyArtifactsInDraft,
  revokeAdminSessionInDraft,
  sendAdminNotificationInDraft,
} from "../src/lib/admin/service";
import {
  isProtectedRedirectHref,
  resolvePostAuthRedirectHref,
  resolveSafeInternalHref,
  toAuthGateHref,
} from "../src/lib/auth/redirect-gate";
import {
  AyushiChapterModel,
  AyushiExamModel,
  AyushiExamVariantModel,
  AyushiStudyRecordModel,
  AyushiStudySessionLogModel,
  AyushiSubjectModel,
  AyushiTopicModel,
  AyushiTopicProgressModel,
  AyushiUserExamModel,
} from "../src/models";
import {
  calculatePlannedMinutesFromHm,
  computeSessionActiveSeconds,
  createAyushiStudyRecord,
  deleteAyushiStudyRecord,
  executeAdminAyushiAction,
  executeAyushiTimerAction,
  executeStudentSyllabusAction,
  getActiveAyushiTimerForUser,
  getStudentAyushiExamsState,
  getStudentAyushiSyllabus,
  saveStudentAyushiExams,
  updateAyushiStudyRecord,
} from "../src/services/ayushi-aim.service";
import {
  deleteAyushiSessionLog,
  getAyushiAnalyticsReport,
  getAyushiDailyDashboard,
  getAyushiStudyHistory,
  updateAyushiSessionLog,
} from "../src/services/ayushi-aim-analytics.service";
import { buildAdminStudentDashboardSnapshot } from "../src/services/admin-student-dashboard.service";
import { buildAyushiHistoryExcelSheets } from "../src/lib/utils/ayushi-history-sheet";
import { buildMpscHistoryExcelSheets } from "../src/lib/utils/mpsc-history-sheet";
import { buildXlsxWorkbookBytes } from "../src/lib/utils/xlsx";
import {
  deleteMpscHistoryTimeEntry,
  getMpscStudyHistory,
  updateMpscHistoryRecordRow,
  updateMpscHistoryTimeEntry,
} from "../src/services/mpsc-history.service";
import { buildCsvString } from "../src/lib/utils/csv";
import { runAiTutor } from "../src/services/ai.service";
import { runFreeChatbot } from "../src/services/chatbot.service";
import { MAINS_HISTORY_UNITS, PRELIMS_HISTORY_UNITS } from "../src/lib/content/mpsc-history-syllabus";
import {
  MAHARASHTRA_MAP_PRACTICE_TOPICS,
  MAINS_GEOGRAPHY_UNITS,
  PRELIMS_GEOGRAPHY_UNITS,
} from "../src/lib/content/mpsc-geography-syllabus";
import {
  ECONOMY_FORMULAS_AND_TERMS,
  KEY_ECONOMIC_INSTITUTIONS,
  MAINS_ECONOMY_UNITS,
  PRELIMS_ECONOMY_UNITS,
} from "../src/lib/content/mpsc-economy-syllabus";
import {
  GENERAL_SCIENCE_PILLARS,
  SCIENCE_EIGHT_WEEK_TIMETABLE,
  SCIENCE_MINI_TEST_QUESTIONS,
} from "../src/lib/content/mpsc-science-syllabus";
import {
  ENVIRONMENT_ACTS_AND_CONVENTIONS,
  ENVIRONMENT_MINI_TEST_QUESTIONS,
  ENVIRONMENT_SECTIONS,
  MAHARASHTRA_PROTECTED_SITES,
} from "../src/lib/content/mpsc-environment-syllabus";
import {
  CA_DAILY_NOTE_FIELDS,
  CURRENT_AFFAIRS_MINI_TEST,
  CURRENT_AFFAIRS_PILLARS,
} from "../src/lib/content/mpsc-current-affairs-framework";
import {
  ENGLISH_30_DAY_TIMETABLE,
  ENGLISH_MINI_TEST_QUESTIONS,
  ENGLISH_PARTS,
} from "../src/lib/content/mpsc-english-syllabus";
import {
  MARATHI_30_DAY_TIMETABLE,
  MARATHI_MINI_TEST_QUESTIONS,
  MARATHI_PARTS,
  MARATHI_SANDHI_SAMAS_DRILLS,
} from "../src/lib/content/mpsc-marathi-syllabus";
import { POLITY_MINI_TEST_QUESTIONS, POLITY_UNITS } from "../src/lib/content/mpsc-polity-syllabus";
import { APTITUDE_MINI_TEST_QUESTIONS, APTITUDE_PILLARS } from "../src/lib/content/mpsc-aptitude-syllabus";
import { MPSC_ALL_11_SUBJECTS } from "../src/lib/content/mpsc-master-subjects";
import { getExactTranslation, LANGUAGE_OPTIONS, translateLocalFallback } from "../src/lib/i18n/translations";
import { translateTexts } from "../src/services/translate.service";
import { noteSchema, registerSchema, translateSchema, verifyOtpSchema } from "../src/validators/schemas";
import { getStudentCommandCentre, isTopicCompletedOrMastered } from "../src/services/command-centre.service";
import { pruneAutoTemplateSessionsInDraft } from "../src/services/progress-metrics.service";

test("1. Multi-exam topic graph deduplicates shared topics across Group B and C", () => {
  const db = createSeedData();
  const goal = {
    ...db.userGoals[0],
    examGroup: "BOTH" as const,
    targetPostIds: ["post_sti", "post_psi", "post_clerk"],
  };

  const mapped = getMappedTopicsForGoal(db, goal);
  const uniqueIds = new Set(mapped.map((t) => t.id));
  assert.equal(mapped.length, uniqueIds.size, "Mapped topics must be deduplicated");
  assert.ok(mapped.length > 0, "Should return mapped published topics");

  const appMap = getTopicApplicabilityMap(db, goal);
  assert.ok(appMap.size > 0, "Applicability map should cover syllabus mappings");
});

test("2. Draft plan preview does not mutate DB and confirm creates new version while keeping completed history", () => {
  const db = createSeedData();
  const userId = "usr_student_demo";
  const initialPlanCount = db.studyPlans.filter((p) => p.userId === userId).length;
  const completedBefore = db.studySessions.filter(
    (s) => s.userId === userId && s.status === "COMPLETED"
  ).length;

  const draft = previewStudyPlanDraft(db, userId, db.userGoals[0]);
  assert.equal(draft.plan.status, "DRAFT");
  assert.ok((draft.plan.assumptions?.length ?? 0) > 0);
  assert.equal(
    db.studyPlans.filter((p) => p.userId === userId).length,
    initialPlanCount,
    "Preview must not persist a plan"
  );

  const generated = generateStudyPlanForGoal(db, userId, db.userGoals[0]);
  assert.equal(generated.plan.status, "ACTIVE");
  assert.equal(generated.plan.version, initialPlanCount + 1);

  const completedAfter = db.studySessions.filter(
    (s) => s.userId === userId && s.status === "COMPLETED"
  ).length;
  assert.equal(completedAfter, completedBefore, "Completed sessions must be preserved");
});

test("3. Adaptive recovery protects revisions/mocks and requires student approval", () => {
  const db = createSeedData();
  const userId = "usr_student_demo";
  const proposal = createRecoveryProposal(db, userId);

  assert.ok(proposal, "Seeded demo has missed session ses_3");
  assert.equal(proposal.status, "PENDING");
  assert.ok(proposal.protectedCount >= 1, "Must protect revision/mock blocks");

  const missedBeforeApproval = db.studySessions.find((s) => s.id === "ses_3");
  assert.equal(missedBeforeApproval?.status, "MISSED", "Plan must not mutate before approval");

  const resolved = resolvePlanProposal(db, userId, proposal.id, "APPROVED");
  assert.ok(resolved && resolved.appliedCount >= 1);
  const afterApproval = db.studySessions.find((s) => s.id === "ses_3");
  assert.equal(afterApproval?.status, "PENDING", "Approved recovery moves missed item to PENDING");
});

test("4. Spaced repetition adapts intervals based on recall rating and confidence", () => {
  const db = createSeedData();
  const rev = { ...db.revisionSchedules[0], stageIndex: 2, intervalDays: 7 };

  const goodOutcome = applyAdaptiveRevisionOutcome(rev, 90, "EASY", 5);
  assert.ok(goodOutcome.stageIndex > 2);
  assert.ok(goodOutcome.intervalDays >= REVISION_INTERVALS[3]);
  assert.ok((goodOutcome.reviewHistory?.length ?? 0) === 1);

  const failedOutcome = applyAdaptiveRevisionOutcome(goodOutcome, 30, "AGAIN", 1);
  assert.equal(failedOutcome.stageIndex, 0);
  assert.equal(failedOutcome.intervalDays, 1);
});

test("5. Explainable readiness computes WMPD and flags low sample sizes", () => {
  const db = createSeedData();
  const analytics = computeStudentAnalytics(db, "usr_student_demo");

  assert.ok(analytics.study.wmpd >= 0 && analytics.study.wmpd <= 7);
  assert.equal(analytics.readiness.formulaVersion, "v1.1");
  assert.equal(analytics.readiness.isLowSample, true, "Demo student has 1 test (<2), so low sample flagged");
  assert.ok(analytics.readiness.disclaimer.includes("not an official MPSC score"));
});

test("6. Centralized entitlements enforce plan hierarchy and AI quotas", () => {
  assert.equal(hasPlanAccess({ role: "student", planCode: "FREE" }, "PRO"), false);
  assert.equal(hasPlanAccess({ role: "student", planCode: "AI_COACH" }, "STARTER"), true);
  assert.equal(hasPlanAccess({ role: "student", planCode: "PRO" }, "PRO"), true);
  assert.equal(hasPlanAccess({ role: "content_editor", planCode: "FREE" }, "PRO"), true);

  assert.equal(getEffectiveAiMonthlyQuota("FREE"), 5);
  assert.equal(getEffectiveAiMonthlyQuota("STARTER"), 25);
  assert.equal(getEffectiveAiMonthlyQuota("AI_COACH"), 150);
  assert.equal(getEffectiveAiMonthlyQuota("PRO"), 500);
});

test("7. AI Tutor guardrail refuses to fabricate official exam dates", async () => {
  const db = createSeedData();
  const res = await runAiTutor(
    db,
    "When is the exact MPSC Group B exam date and cutoff?",
    "EN"
  );
  assert.ok(res.uncertaintyNotice, "Must emit uncertainty notice for unverified official fact query");
  assert.ok(
    res.reply.includes("mpsc.gov.in"),
    "Must direct student to official MPSC portal"
  );
});

test("8. Selected plan scopes visible routes and features strictly to that plan", () => {
  const freeUser = { role: "student" as const, planCode: "FREE" as const };
  const starterUser = { role: "student" as const, planCode: "STARTER" as const };
  const coachUser = { role: "student" as const, planCode: "AI_COACH" as const };
  const proUser = { role: "student" as const, planCode: "PRO" as const };

  // FREE: only basic syllabus, planner, practice, sample tests
  assert.equal(isRouteAllowedForPlan(freeUser, "/syllabus"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/practice"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/revision"), false);
  assert.equal(isRouteAllowedForPlan(freeUser, "/ai-tutor"), false);
  assert.equal(isRouteAllowedForPlan(freeUser, "/performance"), false);
  assert.equal(hasPlanFeature(freeUser, "ADAPTIVE_RECOVERY"), false);

  // STARTER: unlocks revision, timer, recovery, current affairs; hides AI Coach & Pro
  assert.equal(isRouteAllowedForPlan(starterUser, "/revision"), true);
  assert.equal(isRouteAllowedForPlan(starterUser, "/calendar"), true);
  assert.equal(isRouteAllowedForPlan(starterUser, "/current-affairs"), true);
  assert.equal(hasPlanFeature(starterUser, "ADAPTIVE_RECOVERY"), true);
  assert.equal(isRouteAllowedForPlan(starterUser, "/ai-tutor"), false);
  assert.equal(isRouteAllowedForPlan(starterUser, "/mains"), false);

  // AI_COACH: unlocks AI Tutor; hides Pro-only PYQ, Mains, Performance
  assert.equal(isRouteAllowedForPlan(coachUser, "/ai-tutor"), true);
  assert.equal(isRouteAllowedForPlan(coachUser, "/revision"), true);
  assert.equal(isRouteAllowedForPlan(coachUser, "/pyq"), false);
  assert.equal(isRouteAllowedForPlan(coachUser, "/mains"), false);
  assert.equal(isRouteAllowedForPlan(coachUser, "/performance"), false);

  // PRO: unlocks everything
  assert.equal(isRouteAllowedForPlan(proUser, "/pyq"), true);
  assert.equal(isRouteAllowedForPlan(proUser, "/mains"), true);
  assert.equal(isRouteAllowedForPlan(proUser, "/performance"), true);
  assert.equal(isRouteAllowedForPlan(proUser, "/ai-tutor"), true);
});

test("9. Persisted store hydrates all 4 student plan demo accounts with scoped tests and daily limits", () => {
  const prevDir = process.env.DATA_DIR;
  const prevCache = global._mpscDbCache;
  const prevVer = global._mpscDbVersion;
  const prevDemo = global._mpscDbDemoMode;
  const prevResolved = global._mpscResolvedDir;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mpsc-store-test9-"));
  let db: ReturnType<typeof readDb>;
  try {
    process.env.DATA_DIR = tempDir;
    global._mpscDbCache = undefined;
    global._mpscDbVersion = undefined;
    global._mpscDbDemoMode = undefined;
    global._mpscResolvedDir = undefined;
    db = readDb();
  } finally {
    if (prevDir !== undefined) process.env.DATA_DIR = prevDir;
    else delete process.env.DATA_DIR;
    global._mpscDbCache = prevCache;
    global._mpscDbVersion = prevVer;
    global._mpscDbDemoMode = prevDemo;
    global._mpscResolvedDir = prevResolved;
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  }
  const expectedDemos = [
    { email: "free@mpscmaster.in", planCode: "FREE", dailyLimit: 15 },
    { email: "starter@mpscmaster.in", planCode: "STARTER", dailyLimit: 100 },
    { email: "coach@mpscmaster.in", planCode: "AI_COACH", dailyLimit: 250 },
    { email: "student@mpscmaster.in", planCode: "PRO", dailyLimit: 1000 },
  ] as const;

  for (const demo of expectedDemos) {
    const user = db.users.find((u) => u.email === demo.email);
    assert.ok(user, `Demo user ${demo.email} must exist in store`);
    assert.equal(user.planCode, demo.planCode);
    assert.equal(getDailyQuestionLimit(user.planCode), demo.dailyLimit);
    assert.ok(
      db.studySessions.some((s) => s.userId === user.id),
      `Demo user ${demo.email} must have seeded study sessions`
    );
  }

  const publishedTests = db.tests.filter((t) => t.publicationStatus === "PUBLISHED");
  const freeTests = publishedTests.filter((t) => hasPlanAccess({ role: "student", planCode: "FREE" }, t.accessLevel));
  const starterTests = publishedTests.filter((t) => hasPlanAccess({ role: "student", planCode: "STARTER" }, t.accessLevel));
  const coachTests = publishedTests.filter((t) => hasPlanAccess({ role: "student", planCode: "AI_COACH" }, t.accessLevel));
  const proTests = publishedTests.filter((t) => hasPlanAccess({ role: "student", planCode: "PRO" }, t.accessLevel));

  assert.equal(freeTests.some((t) => t.id === "test_polity_eco_sectional"), false);
  assert.equal(freeTests.some((t) => t.id === "test_mains_lang"), false);
  assert.equal(starterTests.some((t) => t.id === "test_polity_eco_sectional"), true);
  assert.equal(starterTests.some((t) => t.id === "test_mains_lang"), false);
  assert.equal(coachTests.some((t) => t.id === "test_mains_lang"), false);
  assert.equal(proTests.some((t) => t.id === "test_mains_lang"), true);
});

test("10. Free Chatbot gives accurate answers for syllabus, articles, GK, math, dates & general queries", async () => {
  const db = createSeedData();

  const mathRes = await runFreeChatbot(db, "25% of 480", [], "EN", null);
  assert.ok(mathRes.reply.includes("120"), "Math query should return computed 120");

  const yearRangeRes = await runFreeChatbot(db, "What happened in 1857-1947?", [], "EN", null);
  assert.ok(!yearRangeRes.reply.includes("-90"), "Year range must NOT be misread as subtraction");

  const artRes = await runFreeChatbot(db, "What is Article 21?", [], "EN", null);
  assert.ok(artRes.reply.includes("Protection of Life"), "Article lookup must return Art. 21 directly");

  const factRes = await runFreeChatbot(db, "Who is the father of Indian Constitution?", [], "EN", null);
  assert.ok(factRes.reply.includes("Ambedkar"), "Fact lookup must return Dr. B. R. Ambedkar");

  const capRes = await runFreeChatbot(db, "What is the capital of India?", [], "EN", null);
  assert.ok(capRes.reply.includes("New Delhi"), "Must return New Delhi, not unrelated syllabus topic");

  const syllabusRes = await runFreeChatbot(db, "give me the coplete mpsc exam syllabus", [], "BOTH", null);
  assert.ok(
    syllabusRes.reply.includes("Complete MPSC Exam Syllabus") &&
      syllabusRes.reply.includes("Indian Constitution"),
    "Must handle typos ('coplete') and return complete MPSC syllabus"
  );

  const topicRes = await runFreeChatbot(db, "Explain Fundamental Rights Articles 12-35", [], "BOTH", null);
  assert.ok(topicRes.reply.includes("Fundamental Rights"), "Topic query should match syllabus");

  const writsRes = await runFreeChatbot(db, "What are the 5 Constitutional Writs?", [], "EN", null);
  assert.ok(writsRes.reply.includes("Habeas Corpus"), "Knowledge card should answer writs");

  const dateRes = await runFreeChatbot(db, "When is the next MPSC exam date?", [], "EN", null);
  assert.ok(dateRes.reply.includes("mpsc.gov.in"), "Official date query must defer to mpsc.gov.in");

  const freeStudent = db.users.find((u) => u.email === "free@mpscmaster.in") || null;
  const studentRes = await runFreeChatbot(db, "What should I study today?", [], "EN", freeStudent);
  assert.ok(studentRes.reply.includes("FREE Plan"), "Free student should get personalized plan snapshot");

  const unitRes = await runFreeChatbot(db, "convert 5 km to m", [], "EN", null);
  assert.ok(unitRes.reply.includes("5000 m"), "mathjs must convert 5 km to 5000 m");

  const workRes = await runFreeChatbot(db, "A completes work in 10 days and B in 15 days", [], "EN", null);
  assert.ok(workRes.reply.includes("6 days"), "Aptitude solver must solve Time & Work to 6 days");

  const derivRes = await runFreeChatbot(db, "derivative of x^3 + 2*x", [], "EN", null);
  assert.ok(derivRes.reply.includes("3 * x ^ 2 + 2"), "mathjs must differentiate polynomial");

  const codeRes = await runFreeChatbot(db, "write a python program for prime number", [], "EN", null);
  assert.ok(codeRes.reply.includes("def is_prime"), "Code assistant must return Python prime code");

  const historyChaptersRes = await runFreeChatbot(db, "give me the history all chapters", [{ role: "assistant", content: syllabusRes.reply }], "BOTH", null);
  assert.ok(
    historyChaptersRes.reply.includes("History") &&
      (historyChaptersRes.reply.includes("1857") || historyChaptersRes.reply.includes("Social Reformers")),
    "Must list History chapters and topics even after long assistant reply in history"
  );
});

test("11. Complete MPSC Guide knowledge, Mains Paper 1/2 & RTI/RTS topics hydrate into DB and chatbot", async () => {
  const db = readDb();
  assert.ok(db.topics.some((t) => t.id === "top_pol_rti"), "RTI Act 2005 topic must be hydrated");
  assert.ok(db.topics.some((t) => t.id === "top_pol_rts"), "Maharashtra RTS Act 2015 topic must be hydrated");
  assert.ok(db.exams.some((e) => e.id === "exam_gb_mains_p1"), "Group B Mains Paper 1 exam must be hydrated");

  const booksRes = await runFreeChatbot(db, "what books should I study for MPSC?", [], "EN", null);
  assert.ok(booksRes.reply.includes("Laxmikanth") && booksRes.reply.includes("Spectrum"));

  const typingRes = await runFreeChatbot(db, "what is the typing speed for clerk typist?", [], "EN", null);
  assert.ok(typingRes.reply.includes("30 WPM") && typingRes.reply.includes("40 WPM"));

  const cycleRes = await runFreeChatbot(db, "what is group c 2026 prelims status?", [], "EN", null);
  assert.ok(cycleRes.reply.includes("017/2026") && cycleRes.reply.includes("mpsc.gov.in"));
});

test("12. History Module contains 10 Prelims Units (26 Ch), 6 Mains Units (29 Ch), and Chatbot answers", async () => {
  const prelimsChaptersCount = PRELIMS_HISTORY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  const mainsChaptersCount = MAINS_HISTORY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  assert.equal(PRELIMS_HISTORY_UNITS.length, 10);
  assert.equal(prelimsChaptersCount, 26);
  assert.equal(MAINS_HISTORY_UNITS.length, 6);
  assert.equal(mainsChaptersCount, 29);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/history"), true);

  const db = readDb();
  const histRes = await runFreeChatbot(db, "give me the history all chapters", [], "BOTH", null);
  assert.ok(histRes.reply.includes("26 Chapters") && histRes.reply.includes("29 Chapters"));

  const ancientRes = await runFreeChatbot(db, "is ancient history compulsory for MPSC group B?", [], "EN", null);
  assert.ok(ancientRes.reply.toLowerCase().includes("supplementary"));

  const pplRes = await runFreeChatbot(db, "maharashtra personalities list", [], "EN", null);
  assert.ok(pplRes.reply.includes("Balshastri Jambhekar") && pplRes.reply.includes("Nana Patil"));
});

test("13. Geography Module contains 9 Prelims Units (40 Ch), 8 Mains Units (32 Ch), Map Drills & Chatbot", async () => {
  const prelimsChaptersCount = PRELIMS_GEOGRAPHY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  const mainsChaptersCount = MAINS_GEOGRAPHY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  assert.equal(PRELIMS_GEOGRAPHY_UNITS.length, 9);
  assert.equal(prelimsChaptersCount, 40);
  assert.equal(MAINS_GEOGRAPHY_UNITS.length, 8);
  assert.equal(mainsChaptersCount, 32);
  assert.equal(MAHARASHTRA_MAP_PRACTICE_TOPICS.length, 10);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/geography"), true);

  const db = readDb();
  const geoRes = await runFreeChatbot(db, "give me the geography all chapters", [], "BOTH", null);
  assert.ok(geoRes.reply.includes("40 Chapters") && geoRes.reply.includes("32 Chapters"));

  const mapRes = await runFreeChatbot(db, "maharashtra map practice mountain passes", [], "EN", null);
  assert.ok(mapRes.reply.includes("Thal Ghat") && mapRes.reply.includes("Bhor Ghat"));
});

test("14. Economy Module contains 11 Prelims Units (44 Ch), 10 Mains/STI Units (40 Ch), Formulas, Institutions & Chatbot", async () => {
  const prelimsEcoCount = PRELIMS_ECONOMY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  const mainsEcoCount = MAINS_ECONOMY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  assert.equal(PRELIMS_ECONOMY_UNITS.length, 11);
  assert.equal(prelimsEcoCount, 44);
  assert.equal(MAINS_ECONOMY_UNITS.length, 10);
  assert.equal(mainsEcoCount, 40);
  assert.equal(MAINS_ECONOMY_UNITS.some((u) => u.isStiSpecial && u.chapters.length === 4), true);
  assert.equal(ECONOMY_FORMULAS_AND_TERMS.length, 13);
  assert.equal(KEY_ECONOMIC_INSTITUTIONS.length, 10);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/economy"), true);

  const db = readDb();
  const ecoRes = await runFreeChatbot(db, "give me the economy all chapters", [], "BOTH", null);
  assert.ok(ecoRes.reply.includes("44 Chapters") && ecoRes.reply.includes("40 Chapters"));

  const formulaRes = await runFreeChatbot(db, "fiscal deficit formula and institutions", [], "EN", null);
  assert.ok(
    formulaRes.reply.includes("Primary deficit") &&
      formulaRes.reply.includes("NABARD") &&
      formulaRes.reply.includes("Goods and Services Tax (GST)")
  );
});

test("15. General Science Module contains 6 Pillars (56 Ch: 46 Prelims + 10 Mains Tech), Mini Test & Chatbot", async () => {
  const totalSciChapters = GENERAL_SCIENCE_PILLARS.reduce((acc, p) => acc + p.chapters.length, 0);
  const prelimsSciChapters = GENERAL_SCIENCE_PILLARS.filter((p) => p.id !== "technology").reduce(
    (acc, p) => acc + p.chapters.length,
    0
  );
  assert.equal(GENERAL_SCIENCE_PILLARS.length, 6);
  assert.equal(prelimsSciChapters, 46);
  assert.equal(totalSciChapters, 56);
  assert.equal(SCIENCE_EIGHT_WEEK_TIMETABLE.length, 8);
  assert.equal(SCIENCE_MINI_TEST_QUESTIONS.length, 5);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/science"), true);

  const db = readDb();
  const sciRes = await runFreeChatbot(db, "give me the general science all chapters", [], "BOTH", null);
  assert.ok(
    sciRes.reply.includes("56 Chapters Total") &&
      sciRes.reply.includes("Remote Sensing") &&
      sciRes.reply.includes("Geographic Information System (GIS)")
  );

  const planRes = await runFreeChatbot(db, "science timetable and remote sensing books", [], "EN", null);
  assert.ok(planRes.reply.includes("Week 8") && planRes.reply.includes("NCERT Science"));
});

test("16. Environment Module contains 8 Sections (49 Ch), MH Protected Sites, Acts & Chatbot", async () => {
  const totalEnvChapters = ENVIRONMENT_SECTIONS.reduce((acc, s) => acc + s.chapters.length, 0);
  assert.equal(ENVIRONMENT_SECTIONS.length, 8);
  assert.equal(totalEnvChapters, 49);
  assert.equal(MAHARASHTRA_PROTECTED_SITES.length, 12);
  assert.equal(ENVIRONMENT_ACTS_AND_CONVENTIONS.length, 12);
  assert.equal(ENVIRONMENT_MINI_TEST_QUESTIONS.length, 5);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/environment"), true);

  const db = readDb();
  const envRes = await runFreeChatbot(db, "give me the environment all chapters", [], "BOTH", null);
  assert.ok(envRes.reply.includes("49 Chapters Total") && envRes.reply.includes("Biodiversity"));

  const actsRes = await runFreeChatbot(db, "tiger reserves and ramsar maharashtra environmental acts", [], "EN", null);
  assert.ok(actsRes.reply.includes("Tadoba-Andhari") && actsRes.reply.includes("Wildlife (Protection) Act"));
});

test("17. Current Affairs Framework contains 6 Pillars (36 Ch), Note Template, Mini Test & Chatbot", async () => {
  const totalCaChapters = CURRENT_AFFAIRS_PILLARS.reduce((acc, p) => acc + p.chapters.length, 0);
  assert.equal(CURRENT_AFFAIRS_PILLARS.length, 6);
  assert.equal(totalCaChapters, 36);
  assert.equal(CA_DAILY_NOTE_FIELDS.length, 10);
  assert.equal(CURRENT_AFFAIRS_MINI_TEST.length, 5);

  const db = readDb();
  const caRes = await runFreeChatbot(db, "give me current affairs all chapters", [], "BOTH", null);
  assert.ok(caRes.reply.includes("36 Chapters Total") && caRes.reply.includes("Maharashtra Current Affairs"));

  const stratRes = await runFreeChatbot(db, "how much current affairs strategy and note template", [], "EN", null);
  assert.ok(stratRes.reply.includes("12–18 months") && stratRes.reply.includes("Static connection"));
});

test("18. English Grammar Module contains 3 Parts (26 Ch), Flashcards, 30-Day Plan, Mini Test & Chatbot", async () => {
  const totalEngChapters = ENGLISH_PARTS.reduce((acc, p) => acc + p.chapters.length, 0);
  assert.equal(ENGLISH_PARTS.length, 3);
  assert.equal(totalEngChapters, 26);
  assert.equal(ENGLISH_30_DAY_TIMETABLE.length, 13);
  assert.equal(ENGLISH_MINI_TEST_QUESTIONS.length, 5);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/english"), true);

  const db = readDb();
  const engRes = await runFreeChatbot(db, "give me english grammar all chapters", [], "BOTH", null);
  assert.ok(engRes.reply.includes("26 Bilingual Chapters Total") && engRes.reply.includes("Active and Passive Voice"));

  const vocabRes = await runFreeChatbot(db, "idioms and phrases one word substitution english books", [], "EN", null);
  assert.ok(vocabRes.reply.includes("Bibliophile") && vocabRes.reply.includes("S.P. Bakshi"));
});

test("19. Marathi Grammar Module contains 4 Parts (28 Ch), Proverbs/Idioms, Sandhi/Samas Lab, 30-Day Plan, Mini Test & Chatbot", async () => {
  const totalMarChapters = MARATHI_PARTS.reduce((acc, p) => acc + p.chapters.length, 0);
  const totalSubtopics = MARATHI_PARTS.reduce(
    (acc, p) => acc + p.chapters.reduce((s, ch) => s + ch.topics.length, 0),
    0
  );
  assert.equal(MARATHI_PARTS.length, 4);
  assert.equal(totalMarChapters, 28);
  assert.ok(totalSubtopics >= 270);
  assert.equal(MARATHI_SANDHI_SAMAS_DRILLS.length, 4);
  assert.equal(MARATHI_30_DAY_TIMETABLE.length, 12);
  assert.equal(MARATHI_MINI_TEST_QUESTIONS.length, 5);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/marathi"), true);

  const db = readDb();
  const marRes = await runFreeChatbot(db, "give me marathi grammar all chapters", [], "BOTH", null);
  assert.ok(marRes.reply.includes("28 Chapters Total") && marRes.reply.includes("वर्णविचार"));

  const mhaniRes = await runFreeChatbot(db, "marathi mhani vakprachar walimbe books", [], "BOTH", null);
  assert.ok(mhaniRes.reply.includes("अति तिथे माती") && mhaniRes.reply.includes("मो. रा. वाळिंबे"));
});

test("20. Complete Master 11-Subject Hub + Polity (30 Ch) + Maths/Reasoning (34 Ch) + Chatbot", async () => {
  const polChapters = POLITY_UNITS.reduce((acc, u) => acc + u.chapters.length, 0);
  const aptChapters = APTITUDE_PILLARS.reduce((acc, p) => acc + p.chapters.length, 0);
  assert.equal(MPSC_ALL_11_SUBJECTS.length, 11);
  assert.equal(POLITY_UNITS.length, 6);
  assert.equal(polChapters, 30);
  assert.equal(APTITUDE_PILLARS.length, 2);
  assert.equal(aptChapters, 34);
  assert.equal(POLITY_MINI_TEST_QUESTIONS.length, 5);
  assert.equal(APTITUDE_MINI_TEST_QUESTIONS.length, 5);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/polity"), true);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "FREE" }, "/aptitude"), true);

  const db = readDb();
  const polRes = await runFreeChatbot(db, "give me polity all chapters", [], "BOTH", null);
  assert.ok(polRes.reply.includes("30 Chapters Total") && polRes.reply.includes("Fundamental Rights"));

  const aptRes = await runFreeChatbot(db, "give me maths and reasoning all chapters", [], "EN", null);
  assert.ok(aptRes.reply.includes("34 Chapters") && aptRes.reply.includes("Clocks & Calendar"));

  const allRes = await runFreeChatbot(db, "show all 11 mpsc subjects prelims and mains", [], "EN", null);
  assert.ok(allRes.reply.includes("Master Subjects Directory") && allRes.reply.includes("/polity") && allRes.reply.includes("/aptitude"));
});

test("21. AI Study Architect: 5-Plan System, 5-Factor Priority, Work-Shift Scheduling & Feasibility Checks", () => {
  const db = createSeedData();
  const userId = "usr_student_demo";
  const baseGoal = db.userGoals.find((g) => g.userId === userId) || db.userGoals[0];
  const appMap = getTopicApplicabilityMap(db, baseGoal);
  const topics = getMappedTopicsForGoal(db, baseGoal);
  assert.ok(topics.length >= 10);

  // A. 5-factor formula checks on weak/high-weightage vs completed/low-weightage topics
  const sampleTopic = topics[0];
  const highUrgencyGoal = {
    ...baseGoal,
    subjectConfidence: { ...baseGoal.subjectConfidence, [sampleTopic.subjectId]: 1 },
    subjectRatings: { [sampleTopic.subjectId]: "WEAK" as const },
  };
  const urgentScore = scoreTopicPriority(db, userId, sampleTopic, highUrgencyGoal, appMap, 30);
  const relaxedGoal = {
    ...baseGoal,
    subjectConfidence: { ...baseGoal.subjectConfidence, [sampleTopic.subjectId]: 5 },
    subjectRatings: { [sampleTopic.subjectId]: "GOOD" as const },
  };
  const relaxedScore = scoreTopicPriority(db, userId, sampleTopic, relaxedGoal, appMap, 365);
  assert.ok(urgentScore.score > relaxedScore.score, "Weak + 30-day urgent topic must score strictly higher");
  assert.ok(urgentScore.reason.includes("P="), "Priority reason explains P=0.30W+0.25G+0.20D+0.15R+0.10U");

  // B. Persona: Beginner with 2 hours/day vs Beginner with 7 hours/day for 3 months
  const goal2h = {
    ...baseGoal,
    id: "goal_2h",
    dailyHours: 2,
    durationMonths: 3,
    targetExamDate: undefined,
    preparationLevel: "BEGINNER" as const,
    weeklyAvailability: undefined,
    architectProfile: {
      targetStages: ["PRELIMS", "MAINS"],
      appearedPreviously: false,
      wakeUpTime: "06:30",
      sleepTime: "22:30",
      currentlyWorking: false,
    },
  };
  const { plan: plan2h } = generateStudyPlanForGoal(db, userId, goal2h);
  const r2h = plan2h.architectReport!;
  assert.ok(r2h.plan1CourseRoadmap.phases.length === 8, "Must build 8 course roadmap phases");
  assert.equal(r2h.plan2ExamRoadmap.length, 3, "Must build 3-stage Exam Stage Roadmap");
  assert.ok(r2h.plan3MonthlyTargets.length >= 1, "Must build Monthly Targets");
  assert.equal(r2h.plan4WeeklyTimetable.length, 7, "Weekly timetable covers all 7 days");
  assert.ok(r2h.plan5DailyTemplate.length >= 1, "Daily conflict-free template generated");
  assert.equal(
    r2h.plan1CourseRoadmap.isFeasibleWithinWindow,
    false,
    "2h/day for 3 months over full MPSC syllabus must flag honest feasibility risk"
  );

  const goal7h = {
    ...goal2h,
    id: "goal_7h",
    dailyHours: 7,
  };
  const { plan: plan7h } = generateStudyPlanForGoal(db, userId, goal7h);
  assert.equal(
    plan7h.architectReport!.plan1CourseRoadmap.isFeasibleWithinWindow,
    true,
    "7h/day for 3 months increases weekly capacity cleanly into feasible range"
  );

  // C. Working student with 09:30–18:00 shift + 45m commute + 4h/day outside work hours
  const workingGoal = {
    ...baseGoal,
    id: "goal_work",
    dailyHours: 4,
    durationMonths: 9,
    workSituation: "FULL_TIME_JOB" as const,
    commuteMinutes: 45,
    architectProfile: {
      targetStages: ["PRELIMS", "MAINS"],
      appearedPreviously: false,
      wakeUpTime: "05:30",
      sleepTime: "22:30",
      currentlyWorking: true,
      workHoursStart: "09:30",
      workHoursEnd: "18:00",
    },
  };
  const { plan: workPlan } = generateStudyPlanForGoal(db, userId, workingGoal);
  const workDaily = workPlan.architectReport!.plan5DailyTemplate;
  assert.ok(workDaily.length >= 2, "Working student gets morning + evening study blocks");
  const hasOfficeCollision = workDaily.some(
    (slot) => slot.timeSlot.includes("11:") || slot.timeSlot.includes("02:") || slot.timeSlot.includes("03:")
  );
  assert.equal(hasOfficeCollision, false, "No daily block may overlap 9:30 AM – 6:00 PM work shift");

  // D. Unknown exam date labels roadmap stages as tentative estimates (never fake official dates)
  const unknownDateGoal = {
    ...baseGoal,
    id: "goal_unknown_date",
    dailyHours: 5,
    durationMonths: 6,
    targetExamDate: undefined,
    isConfirmedOfficialDate: false,
    architectProfile: {
      targetStages: ["PRELIMS", "MAINS"],
      appearedPreviously: false,
    },
  };
  const { plan: tentativePlan } = generateStudyPlanForGoal(db, userId, unknownDateGoal);
  assert.ok(
    tentativePlan.architectReport!.plan2ExamRoadmap.some((s) => s.isTentative),
    "Unknown exam date marks exam timeline milestones as tentative"
  );
  assert.ok(
    tentativePlan.architectReport!.honestFeedbackSummary.toLowerCase().includes("no") ||
      tentativePlan.architectReport!.distinctions.aiEstimates.some((d) =>
        d.toLowerCase().includes("guarantee") || d.toLowerCase().includes("estimate")
      ),
    "Includes explicit honest disclaimer against fake selection guarantees"
  );
});

test("22. AI Study Architect: Confidence-Accuracy Gap, 70% Revision Priority, Recovery Log & Honest Weekly Analytics", () => {
  const db = createSeedData();
  const userId = "usr_student_demo";
  const goal = db.userGoals.find((g) => g.userId === userId) || db.userGoals[0];

  // A. Student claims 5/5 confidence in Polity & Economy, but baseline diagnostic reveals poor accuracy (25%)
  db.preparationAssessments = [
    {
      id: "diag_test_1",
      userId,
      examGroup: "GROUP_B",
      targetPostIds: goal.targetPostIds,
      totalQuestions: 8,
      correctAnswers: 2,
      incorrectAnswers: 6,
      unattempted: 0,
      accuracyPct: 25,
      timeSpentSeconds: 320,
      subjectBreakdown: [
        {
          subjectId: "sub_pol",
          subjectName: "Indian Polity",
          correct: 1,
          total: 4,
          accuracyPct: 25,
          selfConfidenceRating: 5,
          confidenceGapNote: "Overconfidence gap — high self-rating (5/5) vs 25% accuracy.",
        },
        {
          subjectId: "sub_econ",
          subjectName: "Economy",
          correct: 1,
          total: 4,
          accuracyPct: 25,
          selfConfidenceRating: 4,
          confidenceGapNote: "Overconfidence gap — needs concept + PYQ revision.",
        },
      ],
      weakTopicIds: [],
      createdAt: new Date().toISOString(),
    },
  ];
  goal.latestAssessmentId = "diag_test_1";
  goal.subjectConfidence = { ...goal.subjectConfidence, sub_pol: 5, sub_econ: 4 };

  // Also test 70% syllabus completion with due revisions -> revisions protected & prioritized
  const topics = getMappedTopicsForGoal(db, goal);
  const completedCount = Math.floor(topics.length * 0.7);
  db.topicProgress = topics.map((t, i) => ({
    id: `tp_70_${i}`,
    userId,
    topicId: t.id,
    chapterId: t.chapterId,
    subjectId: t.subjectId,
    status: i < completedCount ? ("COMPLETED" as const) : ("IN_PROGRESS" as const),
    timeSpentMinutes: i < completedCount ? 90 : 20,
    lastActivityAt: new Date().toISOString(),
    completedAt: i < completedCount ? new Date().toISOString() : undefined,
  }));

  const { plan } = generateStudyPlanForGoal(db, userId, goal);
  assert.ok((db.planAdjustmentLogs || []).length >= 1, "Plan generation writes PlanAdjustmentLog");
  assert.ok(plan.architectReport!.plan1CourseRoadmap.completedTopics >= completedCount);

  // B. Missed-week adaptive recovery proposal -> resolve APPROVED -> appends audit adjustment log
  db.planProposals = db.planProposals.filter((p) => p.userId !== userId);
  const userSessions = db.studySessions.filter((s) => s.userId === userId && s.status === "PENDING");
  userSessions.slice(0, 4).forEach((s) => {
    s.status = "MISSED";
  });
  const prop = createRecoveryProposal(db, userId);
  assert.ok(prop, "Missed sessions trigger explicit recovery proposal");
  const resolved = resolvePlanProposal(db, userId, prop!.id, "APPROVED");
  assert.ok(resolved && resolved.appliedCount >= 1);
  assert.ok(
    (db.planAdjustmentLogs || []).some((l) => l.triggerReason.includes("Approved by Student")),
    "Approving recovery logs an Adaptive Recovery PlanAdjustmentLog entry"
  );

  // C. Weekly analytics computes structured study logs + honest recommendations
  db.studySessions.push({
    id: "sess_struct_test",
    planId: plan.id,
    userId,
    subjectId: "sub_pol",
    title: "Polity Parliament Structured Drill",
    chapterLabel: "Parliament & Committees",
    sessionType: "PRACTICE",
    date: new Date().toISOString().slice(0, 10),
    scheduledMinutes: 60,
    actualMinutes: 55,
    status: "COMPLETED",
    completionOutcome: "YES",
    understandingRating: 2,
    questionsAttempted: 20,
    correctAnswers: 7,
    incorrectAnswers: 13,
    revisionRequired: true,
    difficultyNotes: "Money bill vs Financial bill article confusion",
    nextStudyFocus: "Revise Articles 109-117 + solve 25 PYQs",
    clientSessionToken: "tok_struct_22",
  });

  const analytics = computeStudentAnalytics(db, userId);
  assert.ok(analytics.dailySummary.mcqsAttempted >= 20, "Daily summary aggregates structured MCQs");
  assert.ok(analytics.dailySummary.reviewNeededCount >= 1, "Daily summary counts review flags");
  assert.ok(analytics.weeklyReport.subjects.length >= 1, "Weekly subject report populated");
  assert.ok(
    analytics.honestCoachMessage.length > 20,
    "Analytics emits honest evidence-based coach feedback"
  );
  assert.equal(analytics.latestAssessment?.id, "diag_test_1");
});

test("23. Software-Wide Trilingual Translator (English, Hindi & Marathi) + Hindi Chatbot Support", async () => {
  assert.deepEqual(
    LANGUAGE_OPTIONS.map((o) => o.code),
    ["EN", "HI", "MR", "BOTH"]
  );

  // Bidirectional curated MPSC & UI dictionary + parenthetical count preservation
  assert.equal(getExactTranslation("Dashboard", "HI"), "डैशबोर्ड");
  assert.equal(getExactTranslation("Dashboard", "MR"), "डॅशबोर्ड");
  assert.equal(getExactTranslation("डैशबोर्ड", "EN"), "Dashboard");
  assert.equal(
    getExactTranslation("Polity & RTI/RTS (30 Ch)", "HI"),
    "राजव्यवस्था और RTI/RTS (30 Ch)"
  );
  assert.equal(
    getExactTranslation("History (26+29 Ch)", "MR"),
    "इतिहास (26+29 Ch)"
  );
  assert.equal(
    getExactTranslation("Indian Polity, Constitution & Governance", "HI"),
    "भारतीय राजव्यवस्था, संविधान और शासन"
  );
  assert.equal(getExactTranslation("Syllabus Progress", "HI"), "पाठ्यक्रम प्रगति");
  assert.equal(getExactTranslation("Syllabus Progress", "MR"), "अभ्यासक्रम प्रगती");
  assert.equal(getExactTranslation("Daily Goal: 8 hrs/day • Duration: 6 months", "HI"), "दैनिक लक्ष्य: 8 घंटे/दिन • अवधि: 6 महीने");
  assert.ok(getExactTranslation("6 Units • 30 Chapters", "HI")?.includes("इकाइयाँ") && getExactTranslation("6 Units • 30 Chapters", "HI")?.includes("अध्याय"));
  assert.ok(getExactTranslation("10 Prelims Units (26 Ch) + 6 Mains Units (29 Ch)", "MR")?.includes("पूर्व घटक"));

  // Offline MPSC glossary fallback translates domain terms cleanly
  const hiGlossary = translateLocalFallback("Indian Constitution Fundamental Rights Revision", "HI");
  assert.ok(hiGlossary.includes("भारतीय संविधान") && hiGlossary.includes("मौलिक अधिकार"));
  const mrGlossary = translateLocalFallback("Indian Constitution Fundamental Rights Revision", "MR");
  assert.ok(mrGlossary.includes("भारतीय संविधान") && mrGlossary.includes("मूलभूत हक्क"));

  // Translation service preserves order, whitespace, and supports HI & MR batches
  const batchRes = await translateTexts({
    texts: [" My Study Plan ", "Mock Tests"],
    from: "EN",
    to: "HI",
  });
  assert.equal(batchRes.translations[0], " मेरी अध्ययन योजना ");
  assert.equal(batchRes.translations[1], "मॉक टेस्ट");

  // Zod schemas accept HI alongside EN, MR, BOTH
  assert.equal(translateSchema.safeParse({ text: "Dashboard", to: "HI" }).success, true);
  assert.equal(
    noteSchema.safeParse({ title: "Polity Note", content: "Article 21 notes", language: "HI" }).success,
    true
  );

  // Chatbot supports native Hindi greeting and Constitutional Article answers
  const db = createSeedData();
  const hiGreet = await runFreeChatbot(db, "hello", [], "HI", null);
  assert.ok(hiGreet.reply.includes("AI सहायक") || hiGreet.reply.includes("हिंदी"));

  const hiArt21 = await runFreeChatbot(db, "अनुच्छेद 21", [], "HI", null);
  assert.equal(hiArt21.language, "HI");
  assert.ok(hiArt21.reply.length > 10);
});

test("24. Onboarding End-to-End Integration: Every Section Field Shapes Plan & Daily Performance Targets", () => {
  const db = createSeedData();
  const userId = "usr_student_demo";
  const baseGoal = db.userGoals.find((g) => g.userId === userId) || db.userGoals[0];

  const customGoal = {
    ...baseGoal,
    id: "goal_full_wired",
    dailyHours: 5,
    durationMonths: 6,
    preferredSessionMinutes: 40,
    architectProfile: {
      targetYear: 2027,
      attemptNumber: "SECOND" as const,
      targetStages: ["PRELIMS", "MAINS_1", "MAINS_2"],
      mainPreparationGoal: "REVISION" as const,
      syllabusCompletedBefore: "YES" as const,
      pyqFrequency: "NEVER" as const,
      averageMockScore: 48,
      maintainsHandwrittenNotes: true,
      biggestProblems: ["Difficulty in mathematics", "Poor revision"],
      wakeUpTime: "06:00",
      sleepTime: "22:30",
      householdMinutes: 45,
      preferredBreaksCount: 3,
      weekendAvailability: "NO" as const,
      dailyMcqTarget: 45,
      targetScoreBenchmark: 72,
      consistentDaysPerWeek: 6,
      preferredRestDay: "Saturday & Sunday",
      missSessionCause: "Evening fatigue",
      priorityFocus: "REVISION" as const,
      wantsWeeklyMockTests: false,
      customResources: [{ title: "Personal Polity Notebook", verificationStatus: "STUDENT_ADDED_UNVERIFIED" as const }],
    },
  };

  const { plan, sessions } = generateStudyPlanForGoal(db, userId, customGoal);
  const report = plan.architectReport!;

  // 1. Custom resources, bottlenecks, rest day & daily MCQ target flow into Plan distinctions & sessions
  assert.ok(
    report.distinctions.studentReported.some((line) => line.includes("Personal Polity Notebook") && line.includes("Unverified")),
    "Custom student resources appear clearly marked Unverified in report"
  );
  assert.ok(
    report.distinctions.studentReported.some((line) => line.includes("Difficulty in mathematics") && line.includes("Evening fatigue")),
    "Bottlenecks and missSessionCause surface directly in plan distinctions"
  );
  assert.ok(
    sessions.some((s) => s.title.includes("45 MCQ") || s.title.includes("PYQ Archive")),
    "Daily MCQ target (45) and PYQ catch-up reflect in generated practice blocks"
  );
  assert.equal(
    sessions.some((s) => s.sessionType === "MOCK"),
    false,
    "wantsWeeklyMockTests: false respects user preference and skips Sunday mock"
  );
  // 2. Weekend unavailability ("NO") skips Sat/Sun sessions
  const weekendSession = sessions.find((s) => {
    const dow = new Date(`${s.date}T00:00:00.000Z`).getUTCDay();
    return dow === 0 || dow === 6;
  });
  assert.equal(weekendSession, undefined, "weekendAvailability: NO skips Saturday & Sunday");

  // 3. Daily performance tracker analytics integrates targetMcqs, targetScorePct & consistentDaysPerWeek
  const analytics = computeStudentAnalytics(db, userId);
  assert.ok(analytics.dailySummary.targetMcqs >= 30);
  assert.ok(analytics.dailySummary.targetScorePct >= 50);
  assert.ok(analytics.dailySummary.targetConsistencyDays >= 1);
});

test("25. Student Command Centre: Single Source of Truth, 5 Login Answers, 11-Field Tasks, Mastery Stages & New Routes", () => {
  const db = createSeedData();
  const userId = "usr_student_demo";

  // Reading a lesson ("LEARNING_COMPLETED") must NOT equate to Mastered / Completed
  assert.equal(isTopicCompletedOrMastered("LEARNING_COMPLETED"), false);
  assert.equal(isTopicCompletedOrMastered("PRACTICE_COMPLETED"), true);
  assert.equal(isTopicCompletedOrMastered("REVISED"), true);
  assert.equal(isTopicCompletedOrMastered("MASTERED"), true);

  // Add a live mistake entry & compute Command Centre single source of truth
  db.mistakeLogs = [
    {
      id: "err_demo_1",
      userId,
      subjectId: "sub_pol",
      questionText: "Money Bill Article?",
      wrongAnswer: "Art. 112",
      correctAnswer: "Art. 110",
      reason: "Confused Annual Financial Statement with Money Bill",
      resolved: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const cc = getStudentCommandCentre(db, userId);
  assert.ok(cc.fiveQuestions.targetExamLabel.length > 0);
  assert.ok(cc.fiveQuestions.dailyMcqTarget >= 15);
  assert.ok(cc.planOverview.totalTopics >= 5);
  assert.ok(cc.planOverview.subjectAllocations.length >= 1);
  assert.ok(cc.planOverview.chapterDeadlines.length >= 1);
  assert.ok(cc.examGuideMatrix.length >= 4);
  assert.equal(cc.performanceDeepDive.unresolvedMistakesCount, 1);
  assert.ok(
    cc.guidanceActions.some((g) => g.trigger === "Repeated mistakes" && g.href === "/mistakes"),
    "Unresolved mistake triggers automatic Mistake Notebook guidance"
  );

  // Verify today's tasks carry all 11 actionable fields
  if (cc.todayTasks.length > 0) {
    const t = cc.todayTasks[0];
    assert.ok(t.subjectName.length > 0 && t.chapterName.length > 0 && t.topicTitle.length > 0);
    assert.ok(t.learningObjective.length > 0 && t.checklistSteps.length >= 2);
    assert.ok(t.practiceTargetMcqs >= 5 && t.completionCriteria.length > 0);
  }

  // Verify new command centre route entitlements cleanly preserve FREE vs PRO scope
  const freeUser = { role: "student" as const, planCode: "FREE" as const };
  assert.equal(isRouteAllowedForPlan(freeUser, "/today"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/learning"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/mistakes"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/mock-tests"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/my-notes"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/settings/study"), true);
  assert.equal(isRouteAllowedForPlan(freeUser, "/ai-coach"), false);
  assert.equal(isRouteAllowedForPlan({ role: "student", planCode: "AI_COACH" }, "/ai-coach"), true);
});

test("26. Goal filter analysis calculates system-recommended hours independently and generates 4 selectable plans", () => {
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  const goal = db.userGoals.find((g) => g.userId === student.id && g.isActive)!;

  // User guesses only 2h/day despite large syllabus & 80%+ goal -> analyzer must recommend independently > 2h
  const lowGuessScore80Goal = {
    ...goal,
    dailyHours: 2,
    durationMonths: 6,
    goalFilter: "SCORE_80_PLUS" as const,
    targetAccuracyPct: 82,
    workSituation: "FULL_TIME_PREP" as const,
  };

  const score80Analysis = analyzeGoalRequirements(db, student.id, lowGuessScore80Goal);
  assert.ok(
    score80Analysis.systemRecommendedDailyHours >= 4.5,
    `System recommended hours (${score80Analysis.systemRecommendedDailyHours}) should reflect workload instead of user's 2h guess`
  );
  assert.ok(
    score80Analysis.systemRecommendedDailyHours <= score80Analysis.maxSafeFreeHoursPerDay,
    "Recommended hours must never exceed awake conflict-free ceiling"
  );
  assert.equal(score80Analysis.targetAccuracyPct, 82);
  assert.ok(score80Analysis.analysisReasons.length >= 3);

  const fastTrackAnalysis = analyzeGoalRequirements(db, student.id, {
    ...lowGuessScore80Goal,
    goalFilter: "FAST_TRACK_REVISION" as const,
    targetAccuracyPct: 75,
  });
  assert.notEqual(
    score80Analysis.estimatedRequiredTotalHours,
    fastTrackAnalysis.estimatedRequiredTotalHours,
    "Different goal filters must yield distinct workload estimates"
  );

  // Recommend 5 curated selectable plans (4–5 options)
  const { planOptions } = recommendPlanOptionsForGoal(db, student.id, lowGuessScore80Goal);
  assert.equal(planOptions.length, 5, "Must return 5 distinct curated study plan options");

  const optionKeys = new Set(planOptions.map((o) => o.optionKey));
  assert.equal(optionKeys.size, 5, "All 5 plan option keys must be unique");

  for (const opt of planOptions) {
    assert.ok(opt.recommendedDailyHours >= 2.5);
    assert.ok(opt.recommendedDurationMonths >= 2);
    assert.ok(opt.dailyMcqTarget >= 25);
    assert.ok(opt.sessionsCount > 0);
    assert.ok(opt.plan.architectReport && opt.plan.architectReport.plan5DailyTemplate.length >= 3);
    assert.equal(
      opt.allocationSplit.learnPct + opt.allocationSplit.revisePct + opt.allocationSplit.practicePct,
      100
    );
  }

  // Verify user selecting ACCURACY_MOCK_HEAVY activates and persists planOptionKey & goalFilter
  const pickedOverride = getOverrideForOption(lowGuessScore80Goal, "ACCURACY_MOCK_HEAVY", score80Analysis);
  const { plan: activatedPlan } = generateStudyPlanForGoal(
    db,
    student.id,
    {
      ...lowGuessScore80Goal,
      goalFilter: "SCORE_80_PLUS",
      selectedPlanOptionKey: "ACCURACY_MOCK_HEAVY",
      dailyHours: pickedOverride.dailyHoursOverride ?? score80Analysis.systemRecommendedDailyHours,
      durationMonths: pickedOverride.durationMonthsOverride ?? score80Analysis.recommendedDurationMonths,
    },
    [],
    pickedOverride
  );
  assert.equal(activatedPlan.planOptionKey, "ACCURACY_MOCK_HEAVY");
  assert.equal(activatedPlan.goalFilter, "SCORE_80_PLUS");
  assert.equal(
    activatedPlan.dailyTargetMinutes,
    Math.round((pickedOverride.dailyHoursOverride ?? score80Analysis.systemRecommendedDailyHours) * 60)
  );
});

test("27. Phases 1-4: Automatic plan adjustments, monthly reports & smart deduplicated notifications", () => {
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  const goal = db.userGoals.find((g) => g.userId === student.id && g.isActive)!;
  goal.targetAccuracyPct = 78;

  // Clear any seeded missed sessions first via recovery, then verify accuracy drop triggers AI_COACH remediation
  const firstProp = evaluateAutomaticPlanAdjustments(db, student.id);
  if (firstProp) {
    assert.equal(firstProp.kind, "RECOVERY");
    resolvePlanProposal(db, student.id, firstProp.id, "APPROVED");
  }

  // Trigger automatic adjustment proposal from low mock subject accuracy
  const proposal = evaluateAutomaticPlanAdjustments(db, student.id, {
    latestAccuracy: 52,
    subjectBreakdown: [
      { subjectId: "sub_pol", subjectName: "Indian Polity", accuracy: 48, total: 10 },
      { subjectId: "sub_hist", subjectName: "History", accuracy: 82, total: 10 },
    ],
  });
  assert.ok(proposal, "Low accuracy below targetAccuracyPct must create remediation proposal");
  assert.equal(proposal.kind, "AI_SUGGESTION");
  assert.ok(proposal.proposedChanges.length >= 1);

  const beforeLogs = (db.planAdjustmentLogs || []).length;
  const resolved = resolvePlanProposal(db, student.id, proposal.id, "APPROVED");
  assert.ok(resolved && resolved.appliedCount >= 1);
  assert.equal((db.planAdjustmentLogs || []).length, beforeLogs + 1);

  // Verify 30-day monthly report calculation in analytics
  const analytics = computeStudentAnalytics(db, student.id);
  assert.ok(analytics.monthlyReport);
  assert.equal(analytics.monthlyReport.weeklyBreakdown.length, 4);
  assert.ok(analytics.monthlyReport.summaryNote.includes("30 days"));
  assert.ok(analytics.monthlyReport.plannedHours > 0);

  // Verify smart contextual notifications sync idempotently without duplicating daily entries
  const firstSync = syncSmartNotificationsForUser(db, student.id);
  const countAfterFirst = firstSync.length;
  const secondSync = syncSmartNotificationsForUser(db, student.id);
  assert.equal(secondSync.length, countAfterFirst, "Smart notifications must deduplicate per day");
});

test("28. 24h daily routine, overlap validation, 9-part estimate, 4-tier feasibility & adaptive rescheduling", () => {
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  const goal = db.userGoals.find((g) => g.userId === student.id && g.isActive)!;

  // Build 24h daily activities: Sleep, Fresh/Bath, Breakfast, Work, Lunch, Gym, Cooking, Dinner
  const { availability, commitments } = buildDefault24hRoutineForUser(student.id, "FULL_TIME_JOB", goal);
  const monCalc = computeFreeStudyWindowsFrom24h("mon", commitments, 6);
  assert.ok(monCalc.blockedMinutes >= 12 * 60, "Full-time routine should block >= 12h/day cleanly");
  assert.ok(monCalc.freeSlots.length >= 2, "Must auto-extract conflict-free study windows around daily routine");

  // Detect overlapping commitment conflicts strictly
  const overlapErr = validateAvailabilityConflicts({
    commitments: [
      ...commitments,
      {
        id: "cmt_overlap",
        userId: student.id,
        title: "Overlapping Evening Errand",
        category: "OTHER",
        days: ["mon"],
        startHm: "18:15",
        endHm: "19:00",
        isRecurring: true,
        createdAt: new Date().toISOString(),
      },
    ],
  });
  assert.ok(overlapErr && overlapErr.includes("MON"), "Overlapping activity on Monday must return conflict message");

  // Deterministic 9-part estimation & 4-tier feasibility check
  const mappedTopics = getMappedTopicsForGoal(db, goal);
  const breakdown = estimatePreparationBreakdown(db, student.id, goal, mappedTopics);
  assert.ok(breakdown.conceptLearningHours > 0);
  assert.ok(breakdown.chapterCompletionHours > 0);
  assert.ok(breakdown.practiceQuestionsHours > 0);
  assert.ok(breakdown.previousYearQuestionsHours > 0);
  assert.ok(breakdown.revisionHours > 0);
  assert.ok(breakdown.mockTestsHours > 0);
  assert.ok(breakdown.mockTestAnalysisHours > 0);
  assert.ok(breakdown.weakTopicImprovementHours > 0);
  assert.ok(breakdown.bufferHours > 0);

  const shortGoal = { ...goal, durationMonths: 1, dailyHours: 2, targetExamDate: undefined };
  const deficitReport = calculateFeasibilityReport(db, student.id, shortGoal, availability, breakdown, mappedTopics);
  assert.equal(deficitReport.status, "NOT_CURRENTLY_FEASIBLE");
  assert.ok(deficitReport.timeDeficitHours > 0 && deficitReport.additionalHoursNeededPerWeek > 0);
  assert.ok(deficitReport.alternativeStrategies.length >= 2);

  // Adaptive availability recalculation preserves completed sessions and updates plannedTimeSlots
  db.studentAvailabilities = [availability];
  db.studentCommitments = commitments;
  const completedCountBefore = db.studySessions.filter(
    (s) => s.userId === student.id && s.status === "COMPLETED"
  ).length;
  const recalc = adaptPlanOnAvailabilityChange(db, student.id);
  assert.ok(recalc && recalc.sessionsCount > 0);
  const completedCountAfter = db.studySessions.filter(
    (s) => s.userId === student.id && s.status === "COMPLETED"
  ).length;
  assert.equal(completedCountAfter, completedCountBefore, "Completed sessions must never be deleted on recalculation");

  const nextStudy = db.studySessions.find(
    (s) => s.userId === student.id && s.status === "PENDING" && s.sessionType === "STUDY" && s.topicId
  );
  if (nextStudy?.topicId) {
    const promoted = adaptPlanOnEarlyCompletion(db, student.id, nextStudy.topicId);
    assert.ok(promoted >= 1, "Finishing a topic early promotes next priority topic into freed slot");
  }
});

test("29. Five routine templates, all 22 activity categories, unallocatedUsagePct guard & 5-plan schedule splits", () => {
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  const goal = db.userGoals.find((g) => g.userId === student.id && g.isActive)!;

  // 1. All 22 predefined activity categories must validate cleanly in ROUTINE_CATEGORY_META + Zod
  const categories = ROUTINE_CATEGORY_META.map((m) => m.category);
  assert.equal(categories.length, 22, "Routine builder must define all 22 predefined activity categories");
  for (const cat of categories) {
    const parsed = commitmentSchema.safeParse({
      title: `Routine Item ${cat}`,
      category: cat,
      days: ["mon"],
      startHm: "07:00",
      endHm: "07:30",
      flexibility: "FIXED",
      recurrence: "DAILY",
      customCategory: cat === "OTHER" ? "Custom Meditation" : undefined,
      description: "Routine validation check",
    });
    assert.equal(parsed.success, true, `Category ${cat} must pass commitmentSchema`);
  }

  // 2. All 5 Ready-Made Routine Templates must instantiate conflict-free weekly routines
  assert.equal(ROUTINE_TEMPLATES.length, 5);
  for (const tpl of ROUTINE_TEMPLATES) {
    const instantiated = instantiateTemplateRoutineForUser(student.id, tpl.id);
    assert.equal(instantiated.availability.selectedTemplateId, tpl.id);
    assert.ok(instantiated.commitments.length >= 6, `Template ${tpl.id} must define full daily activities`);
    const err = validateAvailabilityConflicts({ commitments: instantiated.commitments });
    assert.equal(err, null, `Template ${tpl.id} commitments must never overlap: ${err}`);

    // Verify unallocatedUsagePct guard separates confirmed STUDY_LEARNING from raw unassigned time
    const zeroUnalloc = computeFreeStudyWindowsFrom24h("mon", instantiated.commitments, tpl.maxDailyHours, 0);
    const fullUnalloc = computeFreeStudyWindowsFrom24h("mon", instantiated.commitments, tpl.maxDailyHours, 100);
    assert.ok(
      zeroUnalloc.confirmedStudyMinutes > 0,
      `Template ${tpl.id} must explicitly schedule confirmed study blocks`
    );
    assert.ok(
      fullUnalloc.cappedStudyMinutes >= zeroUnalloc.confirmedStudyMinutes || zeroUnalloc.cappedStudyMinutes > 0,
      `Template ${tpl.id} must honor unallocatedUsagePct guard cleanly`
    );
    assert.ok(
      zeroUnalloc.fixedMinutes + zeroUnalloc.flexibleMinutes + zeroUnalloc.confirmedStudyMinutes > 0
    );
  }

  // 3. Apply WORKING_PRO template and verify Plan Options include AM/Afternoon/Evening, est date, advantages & trade-offs
  const workingInst = instantiateTemplateRoutineForUser(student.id, "WORKING_PRO");
  db.studentAvailabilities = [workingInst.availability];
  db.studentCommitments = workingInst.commitments;

  const reco = recommendPlanOptionsForGoal(db, student.id, {
    ...goal,
    goalFilter: "BALANCED_EXAM_READY",
  });
  assert.equal(reco.planOptions.length, 5);
  for (const opt of reco.planOptions) {
    assert.ok(opt.estimatedCompletionDate && /^\d{4}-\d{2}-\d{2}$/.test(opt.estimatedCompletionDate));
    assert.ok(opt.feasibilityStatus);
    assert.ok(Array.isArray(opt.advantages) && opt.advantages.length > 0);
    assert.ok(Array.isArray(opt.tradeOffs) && opt.tradeOffs.length > 0);
    assert.ok(
      (opt.morningHoursPerWeek ?? 0) +
        (opt.afternoonHoursPerWeek ?? 0) +
        (opt.eveningHoursPerWeek ?? 0) >
        0,
      "Each recommended plan must surface AM/Afternoon/Evening weekly distribution"
    );
  }

  // 4. Command Centre must surface selectedRoutineLabel, todayAvailableHours & nextAvailableSlot
  const cc = getStudentCommandCentre(db, student.id);
  assert.ok(cc.availabilityOverview.selectedRoutineLabel.includes("Working Professional"));
  assert.ok(cc.availabilityOverview.todayAvailableHours >= 0);
  assert.ok(cc.availabilityOverview.nextAvailableSlot.length > 0);
});

test("30. Phase 1 Routine Builder: MongoDB Mongoose models, round-trip mapping, midnight overlaps & zero-duration guard", async () => {
  const userId = "usr_routine_mongo_test";
  const inst = instantiateTemplateRoutineForUser(userId, "EARLY_BIRD");

  // 1. Validate StudentRoutineModel with Mongoose schema
  const routineDocPayload = buildStudentRoutineDocPayload(inst.availability);
  const routineModel = new StudentRoutineModel(routineDocPayload);
  await routineModel.validate();

  // 2. Validate RoutineActivityModel + lossless round-trip mapping
  for (const act of inst.commitments) {
    const actPayload = buildRoutineActivityDocPayload(userId, act);
    const actModel = new RoutineActivityModel(actPayload);
    await actModel.validate();

    const restored = mapActivityDocToCommitment(actPayload);
    assert.equal(restored.id, act.id);
    assert.equal(restored.title, act.title);
    assert.equal(restored.category, act.category);
    assert.equal(restored.startHm, act.startHm);
    assert.equal(restored.endHm, act.endHm);
    assert.equal(restored.flexibility, act.flexibility);
    assert.deepEqual(restored.days, act.days);
  }

  // 3. Validate all 5 templates match RoutineTemplateModel schema cleanly
  for (const tpl of ROUTINE_TEMPLATES) {
    const tplModel = new RoutineTemplateModel({
      templateKey: tpl.id,
      name: tpl.name,
      badge: tpl.badge,
      tagline: tpl.tagline,
      studyHoursPerDay: tpl.studyHoursPerDay,
      weeklyStudyHours: tpl.weeklyStudyHours,
      availableSlotsSummary: tpl.availableSlotsSummary,
      restDaysLabel: tpl.restDaysLabel,
      learningRevisionDistribution: tpl.learningRevisionDistribution,
      preferredSessionMinutes: tpl.preferredSessionMinutes,
      breakMinutes: tpl.breakMinutes,
      maxDailyHours: tpl.maxDailyHours,
      unallocatedUsagePct: tpl.unallocatedUsagePct,
    });
    await tplModel.validate();
  }

  // 4. Reject identical start/end time & detect overlaps across midnight boundaries
  const equalErr = validateAvailabilityConflicts({
    commitments: [
      {
        id: "c_eq",
        userId,
        title: "Zero Duration Block",
        category: "OTHER",
        days: ["mon"],
        startHm: "09:00",
        endHm: "09:00",
        flexibility: "FIXED",
        isRecurring: true,
        createdAt: new Date().toISOString(),
      },
    ],
  });
  assert.ok(equalErr && equalErr.includes("cannot be the same"));

  const midnightConflict = validateAvailabilityConflicts({
    commitments: [
      {
        id: "c_sleep",
        userId,
        title: "Overnight Sleep",
        category: "SLEEP",
        days: ["mon"],
        startHm: "23:00",
        endHm: "06:00",
        flexibility: "FIXED",
        isRecurring: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "c_early_conflict",
        userId,
        title: "Too Early Jog",
        category: "EXERCISE",
        days: ["mon"],
        startHm: "05:30",
        endHm: "06:30",
        flexibility: "FLEXIBLE",
        isRecurring: true,
        createdAt: new Date().toISOString(),
      },
    ],
  });
  assert.ok(
    midnightConflict && midnightConflict.includes("Overnight Sleep"),
    "Morning activity at 05:30 must conflict with overnight sleep ending at 06:00"
  );

  const adjacentMidnightOk = validateAvailabilityConflicts({
    commitments: [
      {
        id: "c_sleep_ok",
        userId,
        title: "Overnight Sleep",
        category: "SLEEP",
        days: ["mon"],
        startHm: "23:00",
        endHm: "06:00",
        flexibility: "FIXED",
        isRecurring: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: "c_wake_ok",
        userId,
        title: "Morning Walk",
        category: "EXERCISE",
        days: ["mon"],
        startHm: "06:00",
        endHm: "06:45",
        flexibility: "FLEXIBLE",
        isRecurring: true,
        createdAt: new Date().toISOString(),
      },
    ],
  });
  assert.equal(adjacentMidnightOk, null, "Activity starting exactly at 06:00 after sleep must be valid");
});

test("31. Security & robustness guards: safe JSON parsing, Mongo config detection & entitlement consistency", async () => {
  const validReq = new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hello: "world", count: 3 }),
  });
  const parsedValid = await parseJsonBody<{ hello: string; count: number }>(validReq);
  assert.deepEqual(parsedValid, { hello: "world", count: 3 });

  const invalidReq = new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{ malformed json",
  });
  const parsedInvalid = await parseJsonBody(invalidReq);
  assert.equal(parsedInvalid, null, "Malformed JSON must return null cleanly without throwing");

  const emptyReq = new Request("http://localhost/api/test", {
    method: "POST",
    body: "",
  });
  assert.equal(await parseJsonBody(emptyReq), null);

  const prevUri = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  assert.equal(isMongoConfigured(), false);
  process.env.MONGODB_URI = "mongodb+srv://demo.example.mongodb.net/mpsc";
  assert.equal(isMongoConfigured(), true);
  if (prevUri !== undefined) process.env.MONGODB_URI = prevUri;
  else delete process.env.MONGODB_URI;

  const db = createSeedData();
  const freeUser = db.users.find((u) => u.planCode === "FREE")!;
  const starterUser = db.users.find((u) => u.planCode === "STARTER")!;
  assert.equal(hasPlanFeature(freeUser, "ADAPTIVE_RECOVERY"), false);
  assert.equal(hasPlanFeature(starterUser, "ADAPTIVE_RECOVERY"), true);
});

test("32. Serverless store fallback resolves writable temp directory when VERCEL=1", () => {
  const prevVercel = process.env.VERCEL;
  const prevResolved = global._mpscResolvedDir;
  try {
    process.env.VERCEL = "1";
    global._mpscResolvedDir = undefined;
    const dir = resolveWritableDataDir();
    assert.ok(dir && dir.includes("mpsc-master-data"), "Vercel serverless must resolve tmp dir rather than read-only cwd/.data");
  } finally {
    if (prevVercel !== undefined) process.env.VERCEL = prevVercel;
    else delete process.env.VERCEL;
    global._mpscResolvedDir = prevResolved;
  }
});

test("33. MongoDB sync engine snapshots auth/student collections and validates production guards", () => {
  const db = createSeedData();
  const snap = takeDbSnapshot(db);
  for (const requiredKey of ["users", "sessions", "otpVerifications", "userGoals", "studyPlans", "studySessions", "studentNotes"] as const) {
    assert.ok(SYNCED_COLLECTION_KEYS.includes(requiredKey), `${requiredKey} must be synced to MongoDB`);
    assert.ok(snap.arrays[requiredKey] instanceof Map, `${requiredKey} snapshot must exist`);
  }
  assert.ok(PlatformStoreRecordModel.schema.path("collectionKey"), "PlatformStoreRecord schema exists");
  assert.ok(PlatformStoreRecordModel.schema.path("recordId"), "PlatformStoreRecord recordId exists");
  assert.ok(OtpModel.schema.path("purpose"), "OtpModel schema accepts login_otp");

  const prevEmail = process.env.EMAIL_API_KEY;
  const prevResend = process.env.RESEND_API_KEY;
  const prevBrevo = process.env.BREVO_API_KEY;
  const prevSecret = process.env.AUTH_SECRET;
  try {
    delete process.env.EMAIL_API_KEY;
    delete process.env.RESEND_API_KEY;
    delete process.env.BREVO_API_KEY;
    assert.equal(isEmailProviderConfigured(), false);
    process.env.RESEND_API_KEY = "re_test_key";
    assert.equal(isEmailProviderConfigured(), true);

    process.env.AUTH_SECRET = "change-this-to-a-secure-32-char-random-secret";
    assert.equal(isAuthSecretConfigured(), false);
    process.env.AUTH_SECRET = "9f8e7d6c5b4a3210fedcba9876543210";
    assert.equal(isAuthSecretConfigured(), true);
  } finally {
    if (prevEmail !== undefined) process.env.EMAIL_API_KEY = prevEmail;
    else delete process.env.EMAIL_API_KEY;
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
    else delete process.env.RESEND_API_KEY;
    if (prevBrevo !== undefined) process.env.BREVO_API_KEY = prevBrevo;
    else delete process.env.BREVO_API_KEY;
    if (prevSecret !== undefined) process.env.AUTH_SECRET = prevSecret;
    else delete process.env.AUTH_SECRET;
  }
});

test("34. Production auth, SMTP/Brevo/Resend email detection, OTP guards & normalized Mongo schemas", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevPreview = process.env.ALLOW_DEV_OTP_PREVIEW;
  const prevGmailUser = process.env.GMAIL_USER;
  const prevGmailPass = process.env.GMAIL_APP_PASSWORD;
  const prevResend = process.env.RESEND_API_KEY;
  const prevBrevo = process.env.BREVO_API_KEY;

  try {
    // 1. Email provider detection including Gmail App Password SMTP
    delete process.env.GMAIL_USER;
    delete process.env.GMAIL_APP_PASSWORD;
    delete process.env.RESEND_API_KEY;
    delete process.env.BREVO_API_KEY;
    delete process.env.EMAIL_API_KEY;
    assert.equal(getEmailProviderSummary().configured, false);
    assert.equal(getEmailProviderSummary().activeProvider, "none");

    process.env.GMAIL_USER = "myprepmaster.test@gmail.com";
    process.env.GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop";
    assert.equal(getEmailProviderSummary().configured, true);
    assert.equal(getEmailProviderSummary().activeProvider, "smtp");

    // 2. Production OTP preview guard must NEVER leak OTPs in production unless explicitly overridden
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.ALLOW_DEV_OTP_PREVIEW;
    assert.equal(shouldAllowOtpPreview(true), false);
    assert.equal(shouldAllowOtpPreview(false), false, "Production must never leak OTP preview to client");
    process.env.ALLOW_DEV_OTP_PREVIEW = "true";
    assert.equal(shouldAllowOtpPreview(false), true);
    assert.equal(shouldAllowOtpPreview(true), false, "Sent emails never expose preview OTP");

    // 3. OTP issuing invalidates old codes and enforces 60s resend cooldown
    const db = createSeedData();
    const first = issueOtpInDraft(db, {
      email: "aspirant@example.com",
      purpose: "verify_email",
      enforceCooldown: true,
    });
    assert.ok("otp" in first && first.otp.length === 6);

    const secondImmediate = issueOtpInDraft(db, {
      email: "aspirant@example.com",
      purpose: "verify_email",
      enforceCooldown: true,
    });
    assert.ok("rateLimitedSeconds" in secondImmediate && secondImmediate.rateLimitedSeconds > 0);

    // 4. Password hashing & masked IP checks
    const pwHash = hashPassword("StrongPass@2027");
    assert.equal(verifyPassword("StrongPass@2027", pwHash), true);
    assert.equal(verifyPassword("WrongPass", pwHash), false);
    assert.equal(maskIpAddress("203.0.113.42, 10.0.0.1"), "203.0.113.0");

    // 5. Normalized Mongoose collections validate cleanly
    await new UserModel({
      userId: "usr_test_1",
      fullName: "Test Aspirant",
      email: "aspirant@example.com",
      passwordHash: pwHash,
      role: "student",
      emailVerified: true,
      planCode: "FREE",
    }).validate();
    await new UserSessionModel({
      sessionId: "sess_test_1",
      userId: "usr_test_1",
      tokenHash: "abc123",
      ipAddress: "203.0.113.0",
      expiresAt: new Date(Date.now() + 86400000),
    }).validate();
    await new SubscriptionModel({
      subscriptionId: "sub_test_1",
      userId: "usr_test_1",
      planCode: "FREE",
      status: "ACTIVE",
    }).validate();
    await new UserConsentModel({ consentId: "con_1", userId: "usr_test_1" }).validate();
    await new StudentNoteModel({ noteId: "note_1", userId: "usr_test_1", title: "Note" }).validate();
    await new TestAttemptModel({ attemptId: "att_1", userId: "usr_test_1", testId: "t_1" }).validate();
    await new MistakeLogModel({ mistakeId: "mis_1", userId: "usr_test_1" }).validate();
    await new NotificationModel({ notificationId: "not_1", userId: "usr_test_1" }).validate();
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
    if (prevPreview !== undefined) process.env.ALLOW_DEV_OTP_PREVIEW = prevPreview;
    else delete process.env.ALLOW_DEV_OTP_PREVIEW;
    if (prevGmailUser !== undefined) process.env.GMAIL_USER = prevGmailUser;
    else delete process.env.GMAIL_USER;
    if (prevGmailPass !== undefined) process.env.GMAIL_APP_PASSWORD = prevGmailPass;
    else delete process.env.GMAIL_APP_PASSWORD;
    if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
    else delete process.env.RESEND_API_KEY;
    if (prevBrevo !== undefined) process.env.BREVO_API_KEY = prevBrevo;
    else delete process.env.BREVO_API_KEY;
  }
});

test("35. Phone auth removal, email-only schemas & first-time vs returning onboarding state", async () => {
  const validReg = registerSchema.safeParse({
    fullName: "Nikhil Deshpande",
    email: "nikhil@example.com",
    password: "Password@123",
    confirmPassword: "Password@123",
    planCode: "PRO",
    acceptedTerms: true,
  });
  assert.equal(validReg.success, true, "Registration must succeed cleanly with email & password only");
  if (validReg.success) {
    assert.equal("phone" in validReg.data, false, "Phone field must not be present in registerSchema");
  }

  assert.equal(verifyOtpSchema.safeParse({ otp: "123456", purpose: "verify_email" }).success, false, "verifyOtpSchema must require email");
  assert.equal(verifyOtpSchema.safeParse({ email: "nikhil@example.com", otp: "123456", purpose: "login_otp" }).success, true);

  const db = createSeedData();
  const newStudent = {
    id: "usr_new_test",
    fullName: "Nikhil Deshpande",
    email: "nikhil@example.com",
    passwordHash: hashPassword("Password@123"),
    role: "student" as const,
    emailVerified: true,
    onboardingCompleted: false,
    status: "active" as const,
    preferredLanguage: "MR" as const,
    planCode: "PRO" as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.users.push(newStudent);

  assert.equal(
    isUserOnboardingCompleted(db, newStudent),
    false,
    "New verified student without onboarding/goal must be routed to onboarding"
  );

  // Simulate onboarding completion
  newStudent.onboardingCompleted = true;
  assert.equal(
    isUserOnboardingCompleted(db, newStudent),
    true,
    "Returning student with onboardingCompleted=true must skip onboarding straight to dashboard"
  );

  // Validate UserModel defaults & email-only OTP enum
  const userDoc = new UserModel({
    userId: newStudent.id,
    fullName: newStudent.fullName,
    email: newStudent.email,
    passwordHash: newStudent.passwordHash,
    planCode: "PRO",
  });
  assert.equal(userDoc.get("onboardingCompleted"), false);
  await userDoc.validate();

  const badOtp = new OtpModel({
    otpId: "otp_bad",
    email: "nikhil@example.com",
    channel: "PHONE",
    otpHash: "hash",
    purpose: "login_otp",
    expiresAt: new Date(Date.now() + 60000),
  });
  await assert.rejects(() => badOtp.validate(), "PHONE channel must fail Mongoose enum validation");
});

test("36. Unified /auth pending registration delays user creation until OTP verification", async () => {
  const db = createSeedData();
  const initialUserCount = db.users.length;
  const email = "pending.user@example.com";
  const pwHash = hashPassword("SecurePass@2027");

  // Issuing verify_email OTP stores pendingRegistration without adding a User yet
  const issued1 = issueOtpInDraft(db, {
    email,
    purpose: "verify_email",
    pendingRegistration: {
      fullName: "Pending Student",
      passwordHash: pwHash,
      planCode: "AI_COACH",
    },
  });
  assert.ok("otp" in issued1);
  assert.equal(db.users.length, initialUserCount, "User must NOT exist before OTP verification");

  const otpDoc = db.otpVerifications.find((o) => o.email === email && !o.consumedAt);
  assert.ok(otpDoc?.pendingRegistration);
  assert.equal(otpDoc.pendingRegistration?.planCode, "AI_COACH");

  // Re-issuing / resending OTP carries pendingRegistration forward cleanly
  const issued2 = issueOtpInDraft(db, {
    email,
    purpose: "verify_email",
    enforceCooldown: false,
  });
  assert.ok("otp" in issued2);
  const latestOtp = [...db.otpVerifications].reverse().find((o) => o.email === email && !o.consumedAt);
  assert.equal(latestOtp?.pendingRegistration?.fullName, "Pending Student");
  assert.equal(latestOtp?.pendingRegistration?.planCode, "AI_COACH");

  // Mongoose OtpModel accepts pendingRegistration cleanly
  await new OtpModel({
    otpId: "otp_pending_schema",
    email,
    channel: "EMAIL",
    otpHash: latestOtp?.otpHash || "hash",
    purpose: "verify_email",
    pendingRegistration: latestOtp?.pendingRegistration,
    expiresAt: new Date(Date.now() + 60000),
  }).validate();
});

test("37. Dummy and Razorpay payment config & normalized MongoDB PaymentModel validation", async () => {
  assert.equal(SYNCED_COLLECTION_KEYS.includes("payments"), true);
  assert.equal(isDummyPaymentAllowed(), true);
  assert.equal(typeof isRazorpayConfigured(), "boolean");

  await new PaymentModel({
    recordId: "pay_dummy_test_1",
    userId: "usr_test_1",
    planCode: "PRO",
    billingCycle: "ANNUAL",
    amountInr: 1999,
    orderId: "order_dummy_123",
    paymentId: "pay_dummy_abc",
    invoiceNumber: "INV-2026-0009",
    gateway: "DUMMY",
    paymentMethod: "UPI",
    paymentDetailsLabel: "Dummy UPI • aspirant@okaxis",
    signatureVerified: true,
    status: "PAID",
  }).validate();

  await new PaymentModel({
    recordId: "pay_dummy_fail_1",
    userId: "usr_test_1",
    planCode: "STARTER",
    billingCycle: "MONTHLY",
    amountInr: 99,
    orderId: "order_dummy_fail_123",
    gateway: "DUMMY",
    failureReason: "Simulated UPI failure",
    status: "FAILED",
  }).validate();
});

test("38. Razorpay test/live mode detection and raw-body webhook signature guards", async () => {
  const prevKeyId = process.env.RAZORPAY_KEY_ID;
  const prevPublicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const prevSecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const mutableEnv = process.env as Record<string, string | undefined>;
  const prevNodeEnv = mutableEnv.NODE_ENV;

  try {
    process.env.RAZORPAY_KEY_ID = "rzp_test_demo12345";
    delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_12345";
    assert.equal(getRazorpayKeyId(), "rzp_test_demo12345");
    assert.equal(getRazorpayMode(), "test");
    assert.equal(isRazorpayConfigured(), true);

    process.env.RAZORPAY_KEY_ID = "rzp_live_prod12345";
    assert.equal(getRazorpayMode(), "live");
    assert.equal(isRazorpayConfigured(), true);

    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    assert.equal(getRazorpayMode(), "unconfigured");
    assert.equal(isRazorpayConfigured(), false);
    assert.equal(getRazorpayWebhookSecret(), null);

    mutableEnv.NODE_ENV = "production";
    const missingSecretProdRes = await processRazorpayWebhook({
      rawBody: JSON.stringify({ event: "payment.captured" }),
      signature: "invalid_sig",
    });
    assert.equal(missingSecretProdRes.ok, false);
    assert.equal(missingSecretProdRes.status, 503);

    mutableEnv.NODE_ENV = "test";
    const badSigRes = await processRazorpayWebhook({
      rawBody: JSON.stringify({ event: "payment.captured" }),
      signature: "tampered_hmac_signature",
      overrideWebhookSecret: "whsec_unit_test_secret",
    });
    assert.equal(badSigRes.ok, false);
    assert.equal(badSigRes.status, 401);

    const { createHmac } = await import("node:crypto");
    const rawInvalidJson = "{invalid-json";
    const validSigForBadJson = createHmac("sha256", "whsec_unit_test_secret")
      .update(rawInvalidJson)
      .digest("hex");
    const badPayloadRes = await processRazorpayWebhook({
      rawBody: rawInvalidJson,
      signature: validSigForBadJson,
      overrideWebhookSecret: "whsec_unit_test_secret",
    });
    assert.equal(badPayloadRes.ok, false);
    assert.equal(badPayloadRes.status, 400);
  } finally {
    if (prevKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = prevKeyId;
    if (prevPublicKeyId === undefined) delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    else process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = prevPublicKeyId;
    if (prevSecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = prevSecret;
    if (prevWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    if (prevNodeEnv === undefined) delete mutableEnv.NODE_ENV;
    else mutableEnv.NODE_ENV = prevNodeEnv;
  }
});

test("39. Plan pricing/feature entitlements and duplicate-safe payment/webhook activation", async () => {
  const db = createSeedData();
  const byCode = new Map(db.subscriptionPlans.map((p) => [p.code, p]));
  assert.equal(byCode.get("FREE")?.monthlyPriceInr, 0);
  assert.equal(byCode.get("STARTER")?.monthlyPriceInr, 99);
  assert.equal(byCode.get("AI_COACH")?.monthlyPriceInr, 199);
  assert.equal(byCode.get("PRO")?.monthlyPriceInr, 299);

  // Entitlement enforcement: Free cannot unlock Starter/AI Coach/Pro features
  const freeStudent = { role: "student" as const, planCode: "FREE" as const };
  assert.equal(hasPlanFeature(freeStudent, "SPACED_REVISION"), false);
  assert.equal(hasPlanFeature(freeStudent, "AI_COACH"), false);
  assert.equal(hasPlanFeature(freeStudent, "PYQ_LIBRARY"), false);
  assert.equal(hasPlanFeature(freeStudent, "MAINS_EVAL"), false);

  const starterStudent = { role: "student" as const, planCode: "STARTER" as const };
  assert.equal(hasPlanFeature(starterStudent, "SPACED_REVISION"), true);
  assert.equal(hasPlanFeature(starterStudent, "AI_COACH"), false);

  const coachStudent = { role: "student" as const, planCode: "AI_COACH" as const };
  assert.equal(hasPlanFeature(coachStudent, "AI_COACH"), true);
  assert.equal(hasPlanFeature(coachStudent, "MAINS_EVAL"), false);

  const targetUser = db.users.find((u) => u.email === "free@mpscmaster.in");
  assert.ok(targetUser);
  db.payments.unshift({
    id: "pay_rec_dup_test",
    userId: targetUser.id,
    planCode: "PRO",
    billingCycle: "MONTHLY",
    amountInr: 299,
    orderId: "order_rzp_dup_1",
    invoiceNumber: "INV-2026-9991",
    gateway: "RAZORPAY",
    signatureVerified: false,
    status: "CREATED",
    createdAt: new Date().toISOString(),
  });

  const subsBefore = db.subscriptions.length;
  const notifsBefore = db.notifications.length;
  const auditsBefore = db.auditLogs.length;

  const firstActivation = activateVerifiedOrderInDraft(db, {
    orderId: "order_rzp_dup_1",
    paymentId: "pay_rzp_dup_1",
    paymentMethod: "UPI",
    paymentDetailsLabel: "Razorpay UPI • success@razorpay",
    sourceLabel: "webhook:payment.captured",
    webhookEventId: "evt_rzp_001",
  });
  assert.equal("error" in firstActivation, false);
  assert.equal("alreadyProcessed" in firstActivation, false);
  assert.equal(targetUser.planCode, "PRO");
  assert.equal(db.subscriptions.length, subsBefore + 1);
  assert.equal(db.notifications.length, notifsBefore + 1);
  assert.equal(db.auditLogs.length, auditsBefore + 1);

  // Overlapping duplicate event (e.g. order.paid or retry) must NOT duplicate subscriptions/notifications
  const secondActivation = activateVerifiedOrderInDraft(db, {
    orderId: "order_rzp_dup_1",
    paymentId: "pay_rzp_dup_1",
    paymentMethod: "UPI",
    paymentDetailsLabel: "Razorpay UPI • success@razorpay",
    sourceLabel: "webhook:order.paid",
    webhookEventId: "evt_rzp_002",
  });
  assert.equal("alreadyProcessed" in secondActivation && secondActivation.alreadyProcessed, true);
  assert.equal(db.subscriptions.length, subsBefore + 1);
  assert.equal(db.notifications.length, notifsBefore + 1);
  assert.equal(db.auditLogs.length, auditsBefore + 1);

  const savedOrder = db.payments.find((p) => p.orderId === "order_rzp_dup_1");
  assert.deepEqual(savedOrder?.processedWebhookEvents, ["evt_rzp_001", "evt_rzp_002"]);

  await new PaymentModel({
    recordId: "pay_rzp_model_events",
    userId: targetUser.id,
    planCode: "PRO",
    billingCycle: "MONTHLY",
    amountInr: 299,
    orderId: "order_rzp_dup_1",
    paymentId: "pay_rzp_dup_1",
    gateway: "RAZORPAY",
    signatureVerified: true,
    processedWebhookEvents: ["evt_rzp_001", "evt_rzp_002"],
    status: "PAID",
  }).validate();
});

test("40. Unpaid legacy student accounts revert to FREE while PAID/Admin/Demo tiers remain active", () => {
  const db = createSeedData();
  const unpaidUserId = "usr_unpaid_legacy_1";
  const paidUserId = "usr_paid_real_1";
  const nowIso = new Date().toISOString();

  db.users.push(
    {
      id: unpaidUserId,
      fullName: "Legacy Unpaid",
      email: "legacy.unpaid@gmail.com",
      passwordHash: "hash",
      role: "student",
      emailVerified: true,
      onboardingCompleted: true,
      status: "active",
      preferredLanguage: "EN",
      planCode: "PRO",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: paidUserId,
      fullName: "Paid Student",
      email: "paid.student@gmail.com",
      passwordHash: "hash",
      role: "student",
      emailVerified: true,
      onboardingCompleted: true,
      status: "active",
      preferredLanguage: "EN",
      planCode: "PRO",
      createdAt: nowIso,
      updatedAt: nowIso,
    }
  );

  db.subscriptions.unshift(
    {
      id: "sub_unpaid_1",
      userId: unpaidUserId,
      planCode: "PRO",
      billingCycle: "MONTHLY",
      status: "ACTIVE",
      startedAt: "2026-12-15",
      expiresAt: "2027-01-14",
      autoRenew: true,
    },
    {
      id: "sub_paid_1",
      userId: paidUserId,
      planCode: "PRO",
      billingCycle: "MONTHLY",
      status: "ACTIVE",
      startedAt: "2026-12-15",
      expiresAt: "2027-01-14",
      autoRenew: true,
    }
  );

  db.payments.unshift({
    id: "pay_real_1",
    userId: paidUserId,
    planCode: "PRO",
    billingCycle: "MONTHLY",
    amountInr: 299,
    orderId: "order_real_1",
    paymentId: "pay_real_rzp_1",
    gateway: "RAZORPAY",
    signatureVerified: true,
    status: "PAID",
    createdAt: nowIso,
  });

  const changed = reconcileUnpaidPlanInDraft(db);
  assert.equal(changed, true);

  assert.equal(db.users.find((u) => u.id === unpaidUserId)?.planCode, "FREE");
  assert.equal(db.subscriptions.find((s) => s.id === "sub_unpaid_1")?.planCode, "FREE");

  assert.equal(db.users.find((u) => u.id === paidUserId)?.planCode, "PRO");
  assert.equal(db.subscriptions.find((s) => s.id === "sub_paid_1")?.planCode, "PRO");

  // Seeded demo accounts must retain their showcase tiers
  assert.equal(db.users.find((u) => u.email === "student@mpscmaster.in")?.planCode, "PRO");
  assert.equal(db.users.find((u) => u.email === "coach@mpscmaster.in")?.planCode, "AI_COACH");
  assert.equal(db.users.find((u) => u.email === "starter@mpscmaster.in")?.planCode, "STARTER");
});

test("41. Admin overview metrics, user mutations, self-lock guard & admin grant persistence", () => {
  const db = createSeedData();
  const admin = db.users.find((u) => u.email === "admin@mpscmaster.in")!;
  const targetStudent = db.users.find((u) => u.email === "free@mpscmaster.in")!;
  assert.ok(admin && targetStudent);

  // Add a pending OTP registration and verify overview reports it accurately
  issueOtpInDraft(db, {
    email: "future.aspirant@gmail.com",
    purpose: "verify_email",
    pendingRegistration: {
      fullName: "Future Aspirant",
      passwordHash: "hash",
      planCode: "PRO",
    },
  });

  const overviewBefore = buildAdminOverviewData(db, { includeDemo: true });
  assert.equal(overviewBefore.metrics.pendingOtpSignupsCount >= 1, true);
  assert.equal(overviewBefore.planBreakdown.FREE >= 1, true);

  // Self-suspension must be blocked cleanly
  const selfBlock = applyAdminUserMutationInDraft(db, admin, {
    userId: admin.id,
    status: "suspended",
  });
  assert.equal("error" in selfBlock && selfBlock.status === 400, true);

  // Admin upgrades a student to PRO + unlocks account
  targetStudent.failedLoginAttempts = 4;
  targetStudent.lockedUntil = new Date(Date.now() + 60000).toISOString();

  const updated = applyAdminUserMutationInDraft(db, admin, {
    userId: targetStudent.id,
    planCode: "PRO",
    billingCycle: "ANNUAL",
    preferredLanguage: "MR",
    unlockAccount: true,
    revokeSessions: true,
  });
  assert.equal("user" in updated, true);
  if ("user" in updated) {
    assert.equal(updated.user.planCode, "PRO");
    assert.equal(updated.user.preferredLanguage, "MR");
    assert.equal(updated.user.isLocked, false);
    assert.equal(updated.user.activeSubscription?.planCode, "PRO");
    assert.equal(updated.user.activeSubscription?.billingCycle, "ANNUAL");
  }

  // Non-demo account granted by admin via UPDATE_USER_ACCOUNT is preserved by reconcileUnpaidPlanInDraft
  const realUser = {
    ...targetStudent,
    id: "usr_real_granted_1",
    email: "granted.user@gmail.com",
    planCode: "FREE" as const,
  };
  db.users.push(realUser);
  applyAdminUserMutationInDraft(db, admin, { userId: realUser.id, planCode: "AI_COACH" });
  reconcileUnpaidPlanInDraft(db, realUser.id);
  assert.equal(db.users.find((u) => u.id === realUser.id)?.planCode, "AI_COACH");
});

test("42. Manual edits in MongoDB users collection reconcile into platform store without reverting", () => {
  const db = createSeedData();
  const target = db.users.find((u) => u.email === "free@mpscmaster.in")!;
  const origUpdated = target.updatedAt;

  // Simulate manual Data Explorer edit elevating role -> super_admin even without bumping updatedAt
  const modified = mergeNormalizedUsersIntoDb(db, [
    {
      userId: target.id,
      email: target.email,
      role: "super_admin",
      status: "active",
      planCode: "FREE",
      updatedAt: origUpdated,
    },
  ]);

  assert.equal(modified.length, 1);
  assert.equal(target.role, "super_admin");

  // Simulate newer timestamp edit on status/planCode in MongoDB users collection
  const newerIso = new Date(new Date(origUpdated).getTime() + 10_000).toISOString();
  const modified2 = mergeNormalizedUsersIntoDb(db, [
    {
      userId: target.id,
      email: target.email,
      role: "super_admin",
      status: "active",
      planCode: "PRO",
      updatedAt: newerIso,
    },
  ]);
  assert.equal(modified2.length, 1);
  assert.equal(target.planCode, "PRO");
});

test("43. Admin overview scope filtering, CSV escaping, broadcast notifications, and session revocation", () => {
  const db = createSeedData();
  const admin = db.users.find((u) => u.role === "super_admin")!;
  const templateStudent = db.users.find((u) => u.email === "free@mpscmaster.in")!;

  const nowIso = new Date().toISOString();
  const liveStudent = {
    ...templateStudent,
    id: "usr_live_student_1",
    fullName: "Live Aspirant",
    email: "live.aspirant@gmail.com",
    planCode: "STARTER" as const,
    emailVerified: true,
    onboardingCompleted: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.users.push(liveStudent);
  db.sessions.push({
    id: "sess_live_1",
    userId: liveStudent.id,
    tokenHash: "hash_live_1",
    ipAddress: "127.0.0.1",
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    lastActiveAt: nowIso,
    createdAt: nowIso,
  });

  // Live scope excludes @mpscmaster.in seeded accounts while reporting demoUsersCount
  const liveOverview = buildAdminOverviewData(db, { includeDemo: false });
  assert.equal(liveOverview.scope, "live");
  assert.equal(liveOverview.metrics.totalStudents, 1);
  assert.ok(liveOverview.demoUsersCount >= 1);
  assert.equal(liveOverview.dailySeries.length, 14);
  assert.equal(liveOverview.activeSessions.length, 1);

  // All scope includes seeded demo students as well
  const allOverview = buildAdminOverviewData(db, { includeDemo: true });
  assert.equal(allOverview.scope, "all");
  assert.ok(allOverview.metrics.totalStudents > liveOverview.metrics.totalStudents);

  // Broadcast notification delivers to matching real student(s)
  const sent = sendAdminNotificationInDraft(db, admin, {
    targetType: "SINGLE_USER",
    targetUserId: liveStudent.id,
    title: "Mains Schedule Update",
    message: "Prelims revision mock is ready.",
    href: "/mock-tests",
  });
  assert.ok("sentCount" in sent && sent.sentCount === 1);
  assert.equal(
    db.notifications.some(
      (n) => n.userId === liveStudent.id && n.title === "Mains Schedule Update"
    ),
    true
  );

  // Revoke session marks revokedAt and drops activeSessions count
  const revoked = revokeAdminSessionInDraft(db, admin, "sess_live_1");
  assert.ok("revoked" in revoked && revoked.revoked);
  const afterRevoke = buildAdminOverviewData(db, { includeDemo: false });
  assert.equal(afterRevoke.activeSessions.length, 0);

  // CSV formula-injection neutralization
  const csv = buildCsvString(
    ["Name", "Formula", "CommaFormula"],
    [["=SUM(A1:A2)", "+CMD|calc", "=SUM(1,2)"]]
  );
  assert.ok(csv.includes("'=SUM(A1:A2)"));
  assert.ok(csv.includes("'+CMD|calc"));
  assert.ok(csv.includes("\"'=SUM(1,2)\""));
});

test("44. Production real-DB seed mode excludes all demo users, fake orders, tickets, and audits", () => {
  const realSeed = createSeedData({ includeDemoData: false });

  // Operational demo records must be strictly empty
  assert.equal(realSeed.users.length, 0);
  assert.equal(realSeed.payments.length, 0);
  assert.equal(realSeed.subscriptions.length, 0);
  assert.equal(realSeed.supportTickets.length, 0);
  assert.equal(realSeed.auditLogs.length, 0);
  assert.equal(realSeed.testAttempts.length, 0);
  assert.equal(realSeed.studySessions.length, 0);
  assert.equal(realSeed.aiContentReviews.length, 0);

  // Official MPSC educational catalog & SaaS plans must stay intact
  assert.ok(realSeed.posts.length >= 6);
  assert.ok(realSeed.subjects.length >= 11);
  assert.ok(realSeed.topics.length >= 18);
  assert.ok(realSeed.questions.length >= 16);
  assert.ok(realSeed.subscriptionPlans.some((p) => p.code === "PRO"));

  const overview = buildAdminOverviewData(realSeed, { includeDemo: false });
  assert.equal(overview.metrics.totalUsers, 0);
  assert.equal(overview.metrics.totalRevenueInr, 0);
  assert.equal(overview.metrics.openSupportTickets, 0);
  assert.equal(overview.recentAuditLogs.length, 0);
});

test("45. Two-way MongoDB normalization imports Atlas records and purge removes demo/dummy artifacts", () => {
  const db = createSeedData({ includeDemoData: false });
  const nowIso = new Date().toISOString();

  // Direct Atlas insert into `users` & `payments` should hydrate cleanly even when absent from PlatformStoreRecord
  const insertedUsers = mergeNormalizedUsersIntoDb(db, [
    {
      userId: "usr_atlas_direct_1",
      fullName: "Atlas Real Student",
      email: "atlas.student@gmail.com",
      passwordHash: hashPassword("AtlasPass@123"),
      role: "student",
      status: "active",
      planCode: "PRO",
      emailVerified: true,
      onboardingCompleted: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ]);
  assert.equal(insertedUsers.length, 1);
  assert.equal(db.users.length, 1);

  const syncedOps = mergeNormalizedOperationalIntoDb(db, {
    payments: [
      {
        recordId: "pay_rzp_atlas_1",
        userId: "usr_atlas_direct_1",
        planCode: "PRO",
        billingCycle: "MONTHLY",
        amountInr: 299,
        orderId: "order_RzpAtlas001",
        paymentId: "pay_RzpAtlas001",
        gateway: "RAZORPAY",
        status: "PAID",
        signatureVerified: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        recordId: "pay_dummy_atlas_1",
        userId: "usr_atlas_direct_1",
        planCode: "PRO",
        billingCycle: "MONTHLY",
        amountInr: 299,
        orderId: "order_dummy_atlas_001",
        gateway: "DUMMY",
        status: "PAID",
        signatureVerified: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
  });
  assert.equal(syncedOps, 2);
  assert.equal(db.payments.length, 2);

  // Purge removes dummy payment + keeps real user and verified Razorpay order intact
  const adminActor = {
    id: "usr_atlas_admin",
    email: "owner@gmail.com",
    role: "super_admin" as const,
  };
  const purged = purgeDemoAndDummyArtifactsInDraft(db, adminActor, {
    removeDummyPayments: true,
  });
  assert.equal(purged.paymentsRemoved, 1);
  assert.equal(db.payments.length, 1);
  assert.equal(db.payments[0].gateway, "RAZORPAY");
  assert.equal(db.users.length, 1);
});

test("46. Logged-in user plan updates reflect in overview/subscriptions and permanent deletion purges DB records", () => {
  const db = createSeedData({ includeDemoData: true });
  const admin = db.users.find((u) => u.role === "super_admin")!;
  const target = db.users.find((u) => u.email === "free@mpscmaster.in")!;
  const targetEmail = target.email;

  // Give target an active login session & OTP entry & study goal
  db.sessions.push({
    id: "sess_live_plan_test",
    userId: target.id,
    tokenHash: "tok_hash_test",
    ipAddress: "10.0.0.5",
    userAgent: "Chrome",
    lastActiveAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    createdAt: new Date().toISOString(),
  });
  db.otpVerifications.push({
    id: "otp_del_test",
    email: targetEmail,
    channel: "EMAIL",
    otpHash: "h1",
    purpose: "login_otp",
    expiresAt: new Date(Date.now() + 600000).toISOString(),
    attempts: 0,
    lastSentAt: new Date().toISOString(),
  });

  // Update logged-in user's plan FREE -> PRO -> STARTER cleanly
  const upgraded = applyAdminUserMutationInDraft(db, admin, {
    userId: target.id,
    planCode: "PRO",
  });
  assert.equal("user" in upgraded, true);
  assert.equal(target.planCode, "PRO");

  const overviewAfterUpgrade = buildAdminOverviewData(db, { includeDemo: true });
  const sessionEntry = overviewAfterUpgrade.activeSessions.find((s) => s.userId === target.id);
  assert.equal(sessionEntry?.planCode, "PRO");

  const downgraded = applyAdminUserMutationInDraft(db, admin, {
    userId: target.id,
    planCode: "STARTER",
  });
  assert.equal("user" in downgraded, true);
  if ("user" in downgraded) {
    assert.equal(downgraded.user.planCode, "STARTER");
    assert.equal(downgraded.user.activeSubscription?.planCode, "STARTER");
  }
  const activeSubsCount = db.subscriptions.filter(
    (s) => s.userId === target.id && s.status === "ACTIVE"
  ).length;
  assert.equal(activeSubsCount, 1);

  // Self-delete must be rejected
  const selfDel = deleteUserPermanentlyInDraft(db, admin, admin.id);
  assert.equal("error" in selfDel && selfDel.status === 400, true);

  // Permanent delete removes user and all associated records from DB
  const deleted = deleteUserPermanentlyInDraft(db, admin, target.id);
  assert.equal("deleted" in deleted && deleted.deleted, true);
  assert.equal(db.users.some((u) => u.id === target.id), false);
  assert.equal(db.sessions.some((s) => s.userId === target.id), false);
  assert.equal(db.otpVerifications.some((o) => o.email === targetEmail), false);
  assert.equal(db.subscriptions.some((s) => s.userId === target.id), false);
  assert.equal(db.payments.some((p) => p.userId === target.id), false);
  assert.equal(db.userGoals.some((g) => g.userId === target.id), false);
  assert.equal(db.studyPlans.some((p) => p.userId === target.id), false);
  assert.equal(db.notifications.some((n) => n.userId === target.id), false);
  assert.equal(
    db.auditLogs.some((a) => a.action === "ADMIN_DELETE_USER" && a.entityId === target.id),
    true
  );
});

test("47. Login-first redirection gate & post-login plan selection flow", () => {
  // Protected redirection destinations must route unauthenticated visitors through /auth first
  for (const route of [
    "/exams",
    "/exams?group=GROUP_B&post=sti",
    "/exam-guide",
    "/onboarding",
    "/onboarding/custom-routine",
    "/onboarding/templates",
    "/pricing",
    "/subscription",
    "/tests",
    "/pyq",
    "/polity",
    "/my-plan",
    "/dashboard",
    "/docs",
  ]) {
    assert.equal(isProtectedRedirectHref(route), true, `${route} must require login first`);
    const gated = toAuthGateHref(route, false);
    assert.equal(
      gated,
      `/auth?next=${encodeURIComponent(route)}`,
      `Logged-out click to ${route} must gate via /auth`
    );
    assert.equal(
      toAuthGateHref(route, true),
      route,
      `Authenticated click to ${route} must navigate directly`
    );
  }

  // Legal/trust links & homepage stay accessible cleanly without infinite loops
  for (const openRoute of ["/", "#pricing", "/privacy", "/terms", "/refund", "/disclaimer", "/contact"]) {
    assert.equal(toAuthGateHref(openRoute, false), openRoute);
  }

  // Open redirects must be blocked
  assert.equal(resolveSafeInternalHref("//evil.com"), null);
  assert.equal(resolveSafeInternalHref("https://evil.com/phish"), null);
  assert.equal(resolveSafeInternalHref("/auth"), null);

  // New or non-onboarded student must go to /subscription plan selection first after login
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: false,
    }),
    "/subscription?welcome=1&after=%2Fonboarding"
  );

  // Student who clicked a redirection link while logged out selects plan first, then resumes target
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: false,
      nextParam: "/exams?group=GROUP_B",
    }),
    "/subscription?welcome=1&after=%2Fexams%3Fgroup%3DGROUP_B"
  );

  // Student clicking a paid plan card while logged out lands on plan selection with tier highlighted
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      nextParam: "/subscription?upgrade=PRO&billing=ANNUAL",
      selectedPlan: "PRO",
      billing: "ANNUAL",
      activePlanCode: "FREE",
      checkoutSelected: false,
    }),
    "/subscription?welcome=1&upgrade=PRO&billing=ANNUAL&after=%2Fdashboard"
  );

  // Returning onboarded student resumes requested target or dashboard
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      nextParam: "/tests",
      activePlanCode: "STARTER",
    }),
    "/tests"
  );
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      activePlanCode: "PRO",
    }),
    "/dashboard"
  );

  // Staff/Admin accounts bypass student plan selection directly into admin console
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "super_admin",
      onboardingCompleted: false,
      nextParam: "/exams",
    }),
    "/admin"
  );
});

test("48. Performance readiness: optimized WebP assets exist and PlatformSettingsState supports syncRevision", async () => {
  const settingsDoc = new PlatformSettingsStateModel({
    singletonKey: "primary",
    schemaVersion: 6,
    syncRevision: 42,
    payloadJson: "{}",
  });
  await settingsDoc.validate();
  assert.equal(settingsDoc.get("syncRevision"), 42);

  for (const [webpPath, maxBytes] of [
    ["public/images/hero_image.webp", 250 * 1024],
    ["public/images/hero_image_mobile_view.webp", 250 * 1024],
    ["public/images/chatbot-mascot.webp", 50 * 1024],
    ["public/images/myprepmaster-logo.webp", 80 * 1024],
  ] as const) {
    const abs = path.join(process.cwd(), webpPath);
    assert.equal(fs.existsSync(abs), true, `${webpPath} must exist`);
    const size = fs.statSync(abs).size;
    assert.ok(size > 1024 && size <= maxBytes, `${webpPath} size ${size} must be <= ${maxBytes}`);
  }
});

test("49. 24h routine auto-shifts overlapping activities and recalculates dynamic study hours live", () => {
  const { commitments } = buildDefault24hRoutineForUser("usr_autoshift", "FULL_TIME_PREP");
  const sleep = commitments.find((c) => c.category === "SLEEP")!;
  const fresh = commitments.find((c) => c.category === "FRESH_BATH")!;
  assert.equal(sleep.endHm, "06:00");
  assert.equal(fresh.startHm, "06:00");
  assert.equal(fresh.endHm, "06:45");

  // User extends Night Sleep from 6:00 AM -> 7:00 AM (overlaps 06:00-06:45 Fresh & Bath)
  const editedSleep = { ...sleep, endHm: "07:00" };
  const overlaps = findCommitmentOverlaps(commitments, editedSleep, sleep.id);
  assert.equal(overlaps.length, 7, "Should detect overlap across all 7 days cleanly");
  assert.equal(overlaps[0]?.suggestedStartHm, "07:00");

  const resolved = applyCommitmentWithAutoShift(commitments, editedSleep, sleep.id);
  if (!resolved.ok) throw new Error(resolved.error);
  assert.equal(resolved.ok, true);
  assert.equal(validateAvailabilityConflicts({ commitments: resolved.commitments }), null);

  const shiftedFresh = resolved.commitments.find((c) => c.id === fresh.id)!;
  assert.equal(shiftedFresh.startHm, "07:00");
  assert.equal(shiftedFresh.endHm, "07:45");

  // With Auto (14h) cap, Light (40%), Balanced (70%), Focused (90%), and extra work hours MUST all produce distinct live hours
  const light = computeFreeStudyWindowsFrom24h("mon", resolved.commitments, 14, 40).cappedStudyMinutes;
  const balanced = computeFreeStudyWindowsFrom24h("mon", resolved.commitments, 14, 70).cappedStudyMinutes;
  const focused = computeFreeStudyWindowsFrom24h("mon", resolved.commitments, 14, 90).cappedStudyMinutes;
  assert.ok(light < balanced && balanced < focused, `Hours must respond to usage % (${light} < ${balanced} < ${focused})`);

  // Extending sleep by 1h (10:30 PM / 11:00 PM -> 8:00 AM) shrinks available study minutes accordingly
  const longerSleep = applyCommitmentWithAutoShift(
    resolved.commitments,
    { ...editedSleep, endHm: "08:00" },
    editedSleep.id
  );
  assert.equal(longerSleep.ok, true);
  if (longerSleep.ok) {
    const afterLongSleep = computeFreeStudyWindowsFrom24h("mon", longerSleep.commitments, 14, 70).cappedStudyMinutes;
    assert.ok(afterLongSleep < balanced, "Extending sleep by 1h must decrease calculated daily study minutes");
  }
});

test("50. 24h Pie Chart reconciliation, 24h schema unlock, plan slots & dashboard adaptation on routine edit", () => {
  // 1. Validate that up-to-24h study cap passes availabilitySchema, weeklyAvailabilitySchema & goalSchema
  const availParsed = availabilitySchema.safeParse({
    routineMode: "DETAILED_24H",
    maxDailyHours: 24,
    unallocatedUsagePct: 100,
    commitments: [
      {
        title: "Night Sleep",
        category: "SLEEP",
        days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
        startHm: "00:00",
        endHm: "07:00",
        flexibility: "FIXED",
        recurrence: "DAILY",
      },
    ],
  });
  assert.equal(availParsed.success, true, "availabilitySchema must allow maxDailyHours up to 24");

  const goalParsed = goalSchema.safeParse({
    examGroup: "GROUP_B",
    targetPostIds: ["post_sti"],
    preparationLevel: "INTERMEDIATE",
    durationMonths: 6,
    dailyHours: 17,
    preferredLanguage: "BOTH",
    workSituation: "FULL_TIME_PREP",
    weeklyAvailability: { mon: 17, tue: 17, wed: 17, thu: 17, fri: 17, sat: 17, sun: 17 },
  });
  assert.equal(goalParsed.success, true, "goalSchema & weeklyAvailabilitySchema must allow 17h open capacity");
  assert.equal(weeklyAvailabilitySchema.safeParse({ mon: 24, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 }).success, true);

  // 2. Verify Night Sleep 00:00-07:00 (420m) 24h Pie Chart metrics sum strictly to 1440 min (24 hrs)
  const sleepOnlyCommitment = [
    {
      id: "cmt_sleep_only",
      userId: "usr_pie_test",
      title: "Night Sleep",
      category: "SLEEP" as const,
      days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const,
      startHm: "00:00",
      endHm: "07:00",
      flexibility: "FIXED" as const,
      recurrence: "DAILY" as const,
      isRecurring: true,
      createdAt: "2026-12-28T00:00:00.000Z",
    },
  ];
  const fullPie = compute24hPieMetrics({
    dayKey: "mon",
    commitments: sleepOnlyCommitment.map((c) => ({ ...c, days: [...c.days] })),
    maxDailyHours: 24,
    unallocatedUsagePct: 100,
  });
  assert.equal(fullPie.fixedMinutes, 420);
  assert.equal(fullPie.studyTotalMinutes, 1020, "Unlocking cap allows full 17h (1020m) open capacity");
  assert.equal(fullPie.restBufferMinutes, 0);
  assert.equal(
    fullPie.fixedMinutes + fullPie.flexibleMinutes + fullPie.studyTotalMinutes + fullPie.restBufferMinutes,
    1440
  );

  const balancedPie = compute24hPieMetrics({
    dayKey: "mon",
    commitments: sleepOnlyCommitment.map((c) => ({ ...c, days: [...c.days] })),
    maxDailyHours: 24,
    unallocatedUsagePct: 70,
  });
  assert.equal(balancedPie.fixedMinutes, 420);
  assert.equal(balancedPie.studyTotalMinutes, 714);
  assert.equal(balancedPie.restBufferMinutes, 306);
  assert.equal(
    balancedPie.fixedMinutes +
      balancedPie.flexibleMinutes +
      balancedPie.studyTotalMinutes +
      balancedPie.restBufferMinutes,
    1440
  );

  // 3. Verify saved routine edit flows cleanly into daily sessions, plannedTimeSlots, 5-plan template & Dashboard CommandCentre
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  db.studentCommitments = sleepOnlyCommitment.map((c) => ({
    ...c,
    userId: student.id,
    days: [...c.days],
  }));
  db.studentAvailabilities = [
    {
      id: "av_custom_test",
      userId: student.id,
      routineMode: "DETAILED_24H",
      weeklySlots: {
        mon: [{ id: "sl_mon", startHm: "07:00", endHm: "24:00" }],
        tue: [{ id: "sl_tue", startHm: "07:00", endHm: "24:00" }],
        wed: [{ id: "sl_wed", startHm: "07:00", endHm: "24:00" }],
        thu: [{ id: "sl_thu", startHm: "07:00", endHm: "24:00" }],
        fri: [{ id: "sl_fri", startHm: "07:00", endHm: "24:00" }],
        sat: [{ id: "sl_sat", startHm: "07:00", endHm: "24:00" }],
        sun: [{ id: "sl_sun", startHm: "07:00", endHm: "24:00" }],
      },
      weeklyHolidays: [],
      unavailableDates: [],
      preferredSessionMinutes: 45,
      breakMinutes: 10,
      maxDailyHours: 24,
      unallocatedUsagePct: 100,
      preferredLanguage: "BOTH",
      updatedAt: "2026-12-28T00:00:00.000Z",
    },
  ];

  const adapted = adaptPlanOnAvailabilityChange(db, student.id);
  assert.ok(adapted && adapted.sessionsCount > 0);
  const firstTemplateSlot = adapted.plan.architectReport?.plan5DailyTemplate[0]?.timeSlot || "";
  assert.ok(
    firstTemplateSlot.startsWith("7:00 AM"),
    `Sample Daily Slot should start cleanly after 7 AM sleep end (got "${firstTemplateSlot}")`
  );

  const futureSessions = db.studySessions.filter(
    (s) => s.userId === student.id && s.status === "PENDING"
  );
  assert.ok(futureSessions.length > 0);
  for (const s of futureSessions.slice(0, 6)) {
    const startHm = (s.plannedTimeSlot || "").split("–")[0]?.trim() || "";
    assert.ok(
      startHm >= "07:00",
      `No scheduled study session may intrude into 12AM-7AM sleep (got "${s.plannedTimeSlot}")`
    );
  }

  const cc = getStudentCommandCentre(db, student.id);
  assert.equal(cc.availabilityOverview.todayAvailableHours, 17);
  assert.ok(cc.availabilityOverview.allDaysBreakdown);
  assert.equal(cc.availabilityOverview.allDaysBreakdown?.mon.fixedMinutes, 420);
  assert.equal(cc.availabilityOverview.allDaysBreakdown?.mon.studyTotalMinutes, 1020);
  assert.equal(cc.availabilityOverview.todayCommitments?.length, 1);
  assert.equal(cc.availabilityOverview.todayCommitments?.[0].startHm, "00:00");
  assert.equal(cc.availabilityOverview.todayCommitments?.[0].endHm, "07:00");
});

test("51. Global breadcrumbs return Home ('/') first on every non-home route and empty on '/'", () => {
  assert.deepEqual(buildBreadcrumbTrail("/"), []);
  assert.deepEqual(buildBreadcrumbTrail(""), []);

  const routesToVerify = [
    ["/auth", ["Home", "Sign In / Get Started"]],
    ["/pricing?plan=PRO", ["Home", "Pricing & Plans"]],
    ["/exams", ["Home", "MPSC Exams & Pattern"]],
    ["/docs", ["Home", "Documentation"]],
    ["/contact", ["Home", "Contact & Support"]],
    ["/onboarding", ["Home", "Study Setup"]],
    ["/onboarding/custom-routine", ["Home", "Study Setup", "Custom 24h Routine"]],
    ["/onboarding/templates", ["Home", "Study Setup", "5 Ready-Made Plans"]],
    ["/onboarding/exam-setup", ["Home", "Study Setup", "Exam & Study Plan"]],
    ["/dashboard", ["Home", "Student Dashboard"]],
    ["/today", ["Home", "Student Dashboard", "Today's Study"]],
    ["/my-plan", ["Home", "Student Dashboard", "My Study Plan"]],
    ["/timesheet", ["Home", "Student Dashboard", "Daily Timesheet"]],
    ["/polity", ["Home", "Student Dashboard", "11-Subject Exam Guide", "Polity & RTI/RTS"]],
    ["/settings/study", ["Home", "Student Dashboard", "Account Settings", "24h Routine & Study Settings"]],
    ["/study/top_123", ["Home", "Student Dashboard", "Syllabus Explorer", "Topic Lesson"]],
    ["/tests/test_123", ["Home", "Student Dashboard", "Mock Tests", "Test Attempt"]],
    ["/results/att_123", ["Home", "Student Dashboard", "Mock Tests", "Test Result"]],
    ["/admin", ["Home", "Admin Console"]],
    ["/admin/users", ["Home", "Admin Console", "Users & Registrations"]],
  ] as const;

  for (const [route, expectedLabels] of routesToVerify) {
    const trail = buildBreadcrumbTrail(route);
    assert.equal(trail[0]?.href, "/", `First breadcrumb for ${route} must link back to '/'`);
    assert.deepEqual(
      trail.map((item) => item.label),
      expectedLabels,
      `Unexpected breadcrumb trail for ${route}`
    );
  }

  const mrDashboard = buildBreadcrumbTrail("/dashboard");
  assert.equal(pickBreadcrumbLabel(mrDashboard[0], "MR"), "मुख्यपृष्ठ");
  assert.equal(pickBreadcrumbLabel(mrDashboard[0], "HI"), "होम");
});

test("52. Custom Option A onboarding honors exact user inputs while Option B surfaces 5-plan choices", () => {
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  const baseGoal = db.userGoals.find((g) => g.userId === student.id && g.isActive)!;

  // Option A: Custom routine with 2.4h avg/day across custom weeklyAvailability (12h on Mon)
  const customGoal = {
    ...baseGoal,
    id: "goal_custom_inputs",
    routineMode: "DETAILED_24H" as const,
    dailyHours: 2.4,
    durationMonths: 8,
    weeklyAvailability: { mon: 12, tue: 0.8, wed: 0.8, thu: 0.8, fri: 0.8, sat: 0.8, sun: 0.8 },
  };
  const customDraft = previewStudyPlanDraft(db, student.id, customGoal, []);
  assert.equal(customDraft.plan.weeklyHours, 16.8, "Custom plan must preserve user's exact 16.8h weekly input sum");
  assert.ok(customDraft.sessions.length > 0, "Custom plan must schedule sessions directly from user inputs");

  // Option B: QUICK_CURATED explicitly exposes all 5 curated blueprint choices
  const curated = recommendPlanOptionsForGoal(db, student.id, {
    ...baseGoal,
    routineMode: "QUICK_CURATED",
  });
  assert.equal(curated.planOptions.length, 5);
});

test("53. Daily task tracking timesheet, IST clock helper, auto-switch timer & Mongoose model validation", async () => {
  // 1. Live Indian Standard Time (Asia/Kolkata = UTC+05:30) accuracy check
  // 2026-12-28T00:30:00.000Z === 06:00:00 AM IST on 2026-12-28 (Monday)
  const utcWake = Date.parse("2026-12-28T00:30:00.000Z");
  const istParts = getIstClockParts(utcWake);
  assert.equal(istParts.dateIso, "2026-12-28");
  assert.equal(istParts.dayKey, "mon");
  assert.equal(istParts.hours24, 6);
  assert.equal(istParts.minutes, 0);
  assert.equal(istParts.period, "AM");
  assert.equal(getIstDateKey(utcWake), "2026-12-28");
  assert.equal(getIstDayKeyFromDateIso("2026-12-28"), "mon");

  // 2. Wake Up -> Gym auto-transition -> Stop Gym -> Manual Meal -> End-of-day view with saved routine & study tasks
  const db = createSeedData();
  const student = db.users.find((u) => u.role === "student")!;
  const routine = buildDefault24hRoutineForUser(student.id, "FULL_TIME_PREP");
  db.studentCommitments = routine.commitments;

  const wakeTimeMs = Date.parse("2026-12-28T00:30:00.000Z"); // 06:00 AM IST
  const gymStartMs = Date.parse("2026-12-28T01:15:00.000Z"); // 06:45 AM IST (45m later)
  const gymStopMs = Date.parse("2026-12-28T02:15:00.000Z");  // 07:45 AM IST (60m gym)

  const { startedEntry: wakeRun } = startDailyTaskTimer(
    db,
    student.id,
    {
      taskTitle: "Wake Up & Fresh",
      category: "FRESH_BATH",
      sourceType: "ROUTINE",
      sourceRefId: routine.commitments.find((c) => c.category === "FRESH_BATH")?.id,
      plannedMinutes: 45,
      date: "2026-12-28",
    },
    wakeTimeMs
  );
  assert.equal(wakeRun.status, "RUNNING");

  const { startedEntry: gymRun, autoStoppedEntry } = startDailyTaskTimer(
    db,
    student.id,
    {
      taskTitle: "Gym Workout",
      category: "GYM",
      sourceType: "CUSTOM",
      date: "2026-12-28",
    },
    gymStartMs
  );
  assert.ok(autoStoppedEntry && autoStoppedEntry.id === wakeRun.id);
  assert.equal(autoStoppedEntry.status, "COMPLETED");
  assert.equal(autoStoppedEntry.durationSeconds, 2700, "Wake Up & Fresh ran exactly 45 min (2700s)");
  assert.equal(gymRun.status, "RUNNING");

  const stoppedGym = stopDailyTaskTimer(db, student.id, gymRun.id, "Morning strength session", gymStopMs);
  assert.ok(stoppedGym && stoppedGym.status === "COMPLETED");
  assert.equal(stoppedGym.durationSeconds, 3600, "Gym ran exactly 60 min (3600s)");

  // Manual past entry in IST
  const lunchEntry = logManualDailyTaskEntry(db, student.id, {
    taskTitle: "Lunch Break",
    category: "LUNCH",
    sourceType: "ROUTINE",
    date: "2026-12-28",
    startHm: "13:00",
    endHm: "13:45",
  });
  assert.equal(lunchEntry.durationSeconds, 2700);

  const view = buildDailyTimesheetView({
    db,
    userId: student.id,
    date: "2026-12-28",
    routineCommitments: routine.commitments,
  });
  assert.equal(view.activeRunningEntry, null);
  assert.equal(view.entries.length, 3);
  assert.ok(view.routineTasks.length > 0, "Timesheet must populate presets from previously saved 24h routine");
  assert.equal(view.summary.totalTrackedSeconds, 9000, "45m + 60m + 45m = 150m (9000s)");
  assert.equal(view.summary.fitnessHealthTrackedSeconds, 3600);
  assert.equal(view.summary.routineEssentialTrackedSeconds, 5400);

  // 3. Mongoose DailyTimeEntryModel validation
  const doc = new DailyTimeEntryModel({
    entryId: stoppedGym.id,
    userId: student.id,
    date: stoppedGym.date,
    taskTitle: stoppedGym.taskTitle,
    category: stoppedGym.category,
    sourceType: stoppedGym.sourceType,
    startedAtIso: stoppedGym.startedAtIso,
    endedAtIso: stoppedGym.endedAtIso,
    durationSeconds: stoppedGym.durationSeconds,
    status: stoppedGym.status,
    notes: stoppedGym.notes,
  });
  await doc.validate();
});

test("54. MPSC Weightage Analysis dataset sums cleanly to 296 Prelims Qs, 400 Mains Marks, 100% Priority, and unlocks on Free plan", () => {
  const y2023Sum = PRELIMS_WEIGHTAGE_2023_2025.reduce((s, r) => s + r.y2023, 0);
  const y2024Sum = PRELIMS_WEIGHTAGE_2023_2025.reduce((s, r) => s + r.y2024, 0);
  const y2025Sum = PRELIMS_WEIGHTAGE_2023_2025.reduce((s, r) => s + r.y2025, 0);
  const grandTotal = PRELIMS_WEIGHTAGE_2023_2025.reduce((s, r) => s + r.totalQuestions, 0);

  assert.equal(y2023Sum, PRELIMS_VERIFIED_TAGGED_TOTAL.y2023);
  assert.equal(y2024Sum, PRELIMS_VERIFIED_TAGGED_TOTAL.y2024);
  assert.equal(y2025Sum, PRELIMS_VERIFIED_TAGGED_TOTAL.y2025);
  assert.equal(grandTotal, 296);

  const topFiveSum = PRELIMS_WEIGHTAGE_2023_2025.slice(0, 5).reduce((s, r) => s + r.totalQuestions, 0);
  assert.equal(topFiveSum, PRELIMS_VERIFIED_TAGGED_TOTAL.topFiveCombinedQuestions);
  assert.equal(topFiveSum, 241);

  const mainsQuestions = MAINS_PATTERN_400_MARKS.reduce((s, r) => s + r.questions, 0);
  const mainsMarks = MAINS_PATTERN_400_MARKS.reduce((s, r) => s + r.marks, 0);
  assert.equal(mainsQuestions, 200);
  assert.equal(mainsMarks, 400);

  const prioritySum = STUDY_TIME_PRIORITY_2027.reduce((s, r) => s + r.recommendedPct, 0);
  assert.equal(prioritySum, 100);
  assert.equal(PATTERN_EVOLUTION_2016_2025.length, 5);

  assert.equal(getRequiredPlanForRoute("/weightage"), "FREE");
  const trail = buildBreadcrumbTrail("/weightage");
  assert.deepEqual(
    trail.map((t) => t.href),
    ["/", "/dashboard", "/weightage"]
  );
});

test("55. Authenticated students bypass /auth cleanly for all subject and chapter explorer routes", () => {
  const subjectAndChapterRoutes = [
    "/syllabus",
    "/learning",
    "/exam-guide",
    "/weightage",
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
    "/study/top_pol_fr",
    "/study/top_hist_reformers",
    "/practice",
  ];

  for (const href of subjectAndChapterRoutes) {
    assert.equal(
      toAuthGateHref(href, true),
      href,
      `Authenticated user clicking ${href} must navigate directly without re-login`
    );
    assert.equal(
      resolvePostAuthRedirectHref({
        role: "student",
        onboardingCompleted: true,
        nextParam: href,
      }),
      href,
      `Returning student resuming ${href} must land directly on subject/chapter view`
    );
  }
});

test("56. Personalized Daily Study Task Planner supports self-created topics, custom subjects/chapters, capacity warning, explicit completion, Option B suggestions, ownership isolation, and Mongoose validation", async () => {
  const db = createSeedData();
  const studentA = db.users.find((u) => u.role === "student")!;
  const otherUserId = "usr_other_student_isolation";
  const dateStr = "2026-12-29";

  // 1. Built-in Subject -> Chapter catalog contains all key Polity chapters
  const initialCatalog = getSubjectAndChapterCatalogForUser(db, studentA.id);
  const polityChapters = initialCatalog.chaptersBySubject["sub_polity"] || [];
  assert.ok(polityChapters.some((c) => c.titleEn === "Fundamental Rights"));
  assert.ok(polityChapters.some((c) => c.titleEn === "Historical Background"));
  assert.ok(polityChapters.some((c) => c.titleEn === "Judiciary"));

  // 2. Custom subject + custom chapter creation (idempotent against duplicate titles)
  const customSub = createCustomSubjectForUser(db, studentA.id, {
    nameEn: "Maharashtra Local Governance Acts",
  });
  assert.ok(customSub.id.startsWith("csub_"));
  const customSubDup = createCustomSubjectForUser(db, studentA.id, {
    nameEn: "maharashtra local governance acts",
  });
  assert.equal(customSubDup.id, customSub.id);

  const customChap = createCustomChapterForUser(db, studentA.id, {
    subjectId: customSub.id,
    titleEn: "Gram Panchayat & Municipal Powers",
  });
  assert.ok(customChap && customChap.id.startsWith("cch_"));

  // 3. Session calculation & multi-topic creation under Indian Polity -> Fundamental Rights
  const sessionInfo = getStudentDailySessions(db, studentA.id, dateStr);
  assert.ok(sessionInfo.sessions.length >= 2);
  const frChapter = polityChapters.find((c) => c.titleEn === "Fundamental Rights")!;

  const createdRes = createDailyStudyTasksForUser(db, studentA.id, {
    studyDate: dateStr,
    subjectId: "sub_polity",
    chapterId: frChapter.id,
    topics: [
      { topicName: "Article 12 – Definition of State", durationMinutes: 45, priority: "HIGH" },
      { topicName: "Article 13 – Judicial Review", durationMinutes: 45, priority: "HIGH" },
      { topicName: "Article 14 – Right to Equality", durationMinutes: 60, priority: "MEDIUM" },
    ],
    sessionName: sessionInfo.sessions[0].sessionName,
    sessionStartTime: sessionInfo.sessions[0].startTime,
    sessionEndTime: sessionInfo.sessions[0].endTime,
    idempotencyKey: "idem_pol_fr_1",
  });
  assert.equal(createdRes.createdTasks.length, 3);
  assert.ok(createdRes.createdTasks.every((t) => t.status === "PENDING" && !t.completedAt));

  // Retrying same idempotencyKey must NOT create duplicate tasks
  const retryRes = createDailyStudyTasksForUser(db, studentA.id, {
    studyDate: dateStr,
    subjectId: "sub_polity",
    chapterId: frChapter.id,
    topics: [{ topicName: "Duplicate should be skipped", durationMinutes: 30 }],
    sessionName: sessionInfo.sessions[0].sessionName,
    sessionStartTime: sessionInfo.sessions[0].startTime,
    sessionEndTime: sessionInfo.sessions[0].endTime,
    idempotencyKey: "idem_pol_fr_1",
  });
  assert.equal(retryRes.createdTasks.length, 3);
  assert.equal(
    (db.dailyStudyTasks || []).filter((t) => t.userId === studentA.id && t.studyDate === dateStr).length,
    3
  );

  // 4. Exceeding available daily study hours triggers honest capacity warning
  const heavyRes = createDailyStudyTasksForUser(db, studentA.id, {
    studyDate: dateStr,
    subjectId: customSub.id,
    chapterId: customChap.id,
    topicName: "Full Intensive Mock + Revision Marathon",
    durationMinutes: 540,
    sessionName: "Evening",
    sessionStartTime: "18:00",
    sessionEndTime: "20:00",
  });
  assert.equal(heavyRes.capacity.exceedsAvailable, true);
  assert.ok(heavyRes.capacity.warningMessage && heavyRes.capacity.excessMinutes > 0);

  // Ownership guard: other user cannot update or delete studentA's task
  const task1 = createdRes.createdTasks[0];
  assert.equal(updateDailyStudyTaskForUser(db, otherUserId, task1.id, { status: "COMPLETED" }), null);
  assert.equal(deleteDailyStudyTaskForUser(db, otherUserId, task1.id), false);

  // Explicit completion & reopen rules
  const inProg = updateDailyStudyTaskForUser(db, studentA.id, task1.id, { status: "IN_PROGRESS" });
  assert.equal(inProg?.status, "IN_PROGRESS");
  assert.equal(inProg?.completedAt, undefined);

  const completed = updateDailyStudyTaskForUser(db, studentA.id, task1.id, { status: "COMPLETED" });
  assert.equal(completed?.status, "COMPLETED");
  assert.ok(completed?.completedAt);

  // Rescheduling & editing another task moves it cleanly to tomorrow
  const task2 = createdRes.createdTasks[1];
  const rescheduled = updateDailyStudyTaskForUser(db, studentA.id, task2.id, {
    studyDate: "2026-12-30",
    durationMinutes: 55,
  });
  assert.equal(rescheduled?.studyDate, "2026-12-30");
  assert.equal(rescheduled?.durationMinutes, 55);

  // Delete heavy task so dateStr returns to 2 remaining tasks (1 Completed + 1 Pending)
  assert.equal(deleteDailyStudyTaskForUser(db, studentA.id, heavyRes.createdTasks[0].id), true);

  // 5. Progress analytics + Option B switching preserves self-created tasks
  const prog = computeDailyTaskProgress(db, studentA.id, dateStr);
  assert.equal(prog.totalTasks, 2);
  assert.equal(prog.completedTasks, 1);
  assert.equal(prog.remainingTasks, 1);
  assert.equal(prog.dailyCompletionPct, 50);
  assert.equal(prog.subjectProgress.length, 1);
  assert.equal(prog.chapterProgress[0].chapterName, "Fundamental Rights");

  setDailyPlanningModeForUser(db, studentA.id, "MYPREPMASTER_SUGGESTIONS");
  const suggested = generateSuggestedDailyTasksForDate(db, studentA.id, dateStr);
  assert.ok(suggested.createdTasks.length > 0);
  assert.ok(suggested.createdTasks.every((t) => t.source === "MYPREPMASTER_SUGGESTED"));
  assert.ok(
    (db.dailyStudyTasks || []).some((t) => t.id === task1.id && t.source === "SELF_CREATED"),
    "Generating Option B suggestions must preserve existing self-created tasks"
  );

  // 6. Mongoose DailyStudyTaskModel, CustomStudySubjectModel & CustomStudyChapterModel validation
  const cSubDoc = new CustomStudySubjectModel({
    subjectId: customSub.id,
    userId: studentA.id,
    nameEn: customSub.nameEn,
    slug: customSub.slug,
  });
  await cSubDoc.validate();

  const cChDoc = new CustomStudyChapterModel({
    chapterId: customChap.id,
    userId: studentA.id,
    subjectId: customSub.id,
    subjectName: customSub.nameEn,
    titleEn: customChap.titleEn,
  });
  await cChDoc.validate();

  const taskDoc = new DailyStudyTaskModel({
    taskId: task1.id,
    userId: studentA.id,
    examType: task1.examType,
    studyDate: task1.studyDate,
    subjectId: task1.subjectId,
    subjectName: task1.subjectName,
    chapterId: task1.chapterId,
    chapterName: task1.chapterName,
    topicName: task1.topicName,
    durationMinutes: task1.durationMinutes,
    sessionName: task1.sessionName,
    sessionStartTime: task1.sessionStartTime,
    sessionEndTime: task1.sessionEndTime,
    priority: task1.priority,
    status: task1.status,
    source: task1.source,
    completedAt: task1.completedAt,
  });
  await taskDoc.validate();
});

test("57. Cross-Sync Engine links Today Daily Tasks, IST Timesheet, Calendar Study History & Overview without double-counting", () => {
  const db = createSeedData();
  const studentA = db.users.find((u) => u.role === "student")!;
  const todayStr = getIstDateKey();

  // Clear today's seeded study records for deterministic verification
  db.studySessions = db.studySessions.filter((s) => !(s.userId === studentA.id && s.date === todayStr));
  db.dailyTimeEntries = (db.dailyTimeEntries || []).filter((e) => e.userId !== studentA.id);
  db.dailyStudyTasks = [];

  // 1. Create two Today Daily Study Tasks (one will run live timer; one completed directly)
  const created = createDailyStudyTasksForUser(db, studentA.id, {
    studyDate: todayStr,
    subjectId: "sub_pol",
    subjectName: "Indian Polity",
    chapterId: "ch_pol_fr",
    chapterName: "Fundamental Rights",
    sessionName: "Morning",
    sessionStartTime: "06:00",
    sessionEndTime: "08:00",
    topics: [
      { topicName: "Article 19 Freedoms", durationMinutes: 40, priority: "HIGH" },
      { topicName: "Article 21 Due Process", durationMinutes: 30, priority: "MEDIUM" },
    ],
  });
  assert.equal(created.createdTasks.length, 2);
  const [taskA, taskB] = created.createdTasks;

  // 2. Timesheet view surfaces both DailyStudyTasks under Study Plan Tasks
  const tsBefore = buildDailyTimesheetView({ db, userId: studentA.id, date: todayStr });
  assert.ok(
    tsBefore.studyPlanTasks.some((p) => p.sourceRefId === taskA.id && p.key === `dtk_${taskA.id}`),
    "DailyStudyTask must appear inside Timesheet Study Plan Tasks"
  );

  // 3. Starting taskA from Today / Timesheet marks task IN_PROGRESS & launches live IST entry
  const started = startDailyTaskTimer(db, studentA.id, {
    taskTitle: `${taskA.subjectName}: ${taskA.topicName}`,
    category: "STUDY_LEARNING",
    sourceType: "STUDY_PLAN",
    sourceRefId: taskA.id,
    plannedMinutes: taskA.durationMinutes,
    date: todayStr,
  });
  markLinkedTaskInProgress(db, studentA.id, started.startedEntry.sourceRefId);
  assert.equal(taskA.status, "IN_PROGRESS");

  // Backdate startedAtIso by 15 minutes so stopwatch records 15 real studied minutes
  started.startedEntry.startedAtIso = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  // 4. Stopping timer from Timesheet credits actualMinutes, keeps task IN_PROGRESS (explicit rule!),
  // creates 1 StudySession history record (`dte_...`), and updates Overview + Analytics immediately
  const stopped = stopDailyTaskTimer(db, studentA.id, started.startedEntry.id, "Reviewed Article 19(1)(a)");
  assert.ok(stopped);
  assert.equal(taskA.status, "IN_PROGRESS", "Timer stop must NOT mark DailyStudyTask complete automatically");
  assert.ok((taskA.actualMinutes || 0) >= 14 && (taskA.actualMinutes || 0) <= 16);

  const historyRowsAfterStop = db.studySessions.filter(
    (s) => s.userId === studentA.id && s.dailyTaskId === taskA.id && s.status === "COMPLETED"
  );
  assert.equal(historyRowsAfterStop.length, 1);
  assert.equal(historyRowsAfterStop[0].clientSessionToken, `dte_${stopped!.id}`);
  assert.equal(historyRowsAfterStop[0].completionOutcome, "PARTIAL");

  const cmdAfterStop = getStudentCommandCentre(db, studentA.id);
  const anaAfterStop = computeStudentAnalytics(db, studentA.id);
  assert.ok(cmdAfterStop.fiveQuestions.studyTimeTodayMinutes >= 15);
  assert.equal(cmdAfterStop.fiveQuestions.tasksCompletedCount, 0);
  assert.equal(cmdAfterStop.fiveQuestions.tasksTotalCount, 2);
  assert.equal(anaAfterStop.dailySummary.actualMinutes, cmdAfterStop.fiveQuestions.studyTimeTodayMinutes);

  // Timesheet Study Plan Tasks must NOT list auto-created `dte_` history rows as extra preset tasks
  const tsAfterStop = buildDailyTimesheetView({ db, userId: studentA.id, date: todayStr });
  assert.equal(tsAfterStop.studyPlanTasks.length, 2);

  // 5. Explicitly marking taskA COMPLETED upgrades its synced session outcome without double-counting minutes
  const minsBeforeComplete = computeStudentAnalytics(db, studentA.id).dailySummary.actualMinutes;
  const completedTaskA = updateDailyStudyTaskForUser(db, studentA.id, taskA.id, { status: "COMPLETED" })!;
  syncDailyTaskCompletionToHistory(db, studentA.id, completedTaskA, "IN_PROGRESS");

  const minsAfterComplete = computeStudentAnalytics(db, studentA.id).dailySummary.actualMinutes;
  assert.equal(minsAfterComplete, minsBeforeComplete, "Completing an already-timed task must not double-count minutes");
  assert.equal(historyRowsAfterStop[0].completionOutcome, "YES");

  const cmdAfterComplete = getStudentCommandCentre(db, studentA.id);
  assert.equal(cmdAfterComplete.fiveQuestions.tasksCompletedCount, 1);

  // 6. Calendar stop flow (`stopRunningTimeEntriesForTask` with skipHistoryInsert) closes running timer cleanly
  const startedB = startDailyTaskTimer(db, studentA.id, {
    taskTitle: `${taskB.subjectName}: ${taskB.topicName}`,
    category: "STUDY_LEARNING",
    sourceType: "STUDY_PLAN",
    sourceRefId: taskB.id,
    plannedMinutes: taskB.durationMinutes,
    date: todayStr,
  });
  const closedEntries = stopRunningTimeEntriesForTask(db, studentA.id, {
    dailyTaskId: taskB.id,
    timesheetEntryId: startedB.startedEntry.id,
    overrideDurationMinutes: 25,
    markTaskCompleted: true,
    skipHistoryInsert: true,
  });
  assert.equal(closedEntries.length, 1);
  assert.equal(closedEntries[0].status, "COMPLETED");
  assert.equal(closedEntries[0].durationSeconds, 25 * 60);
  assert.equal(taskB.status, "COMPLETED");
  assert.equal(taskB.actualMinutes, 25);
  assert.equal(
    db.studySessions.some((s) => s.clientSessionToken === `dte_${startedB.startedEntry.id}`),
    false,
    "Calendar skipHistoryInsert must prevent duplicate dte_ StudySession creation"
  );
});

test("58. Overview & My Study Plan share cumulative hours till date, multi-day history, and auto-sync plan progression", () => {
  const db = createSeedData();
  const studentA = db.users.find((u) => u.role === "student")!;
  const todayStr = getIstDateKey();
  const yesterdayStr = addDaysIso(todayStr, -1);

  db.studySessions = db.studySessions.filter((s) => s.userId !== studentA.id);
  db.dailyTimeEntries = (db.dailyTimeEntries || []).filter((e) => e.userId !== studentA.id);
  db.dailyStudyTasks = [];

  const activeGoal = db.userGoals.find((g) => g.userId === studentA.id && g.isActive)!;
  const generated = generateStudyPlanForGoal(db, studentA.id, activeGoal, []);
  const firstTopicId = generated.sessions.find((s) => s.topicId)?.topicId;
  assert.ok(firstTopicId, "Generated plan must include mapped topic sessions");

  // Yesterday: 90m completed study session (Polity)
  db.studySessions.push({
    id: "ses_yday_hist",
    planId: generated.plan.id,
    userId: studentA.id,
    date: yesterdayStr,
    subjectId: "sub_pol",
    title: "Laxmikanth Fundamental Rights Revision",
    sessionType: "STUDY",
    scheduledMinutes: 90,
    actualMinutes: 90,
    completionOutcome: "YES",
    questionsAttempted: 20,
    correctAnswers: 16,
    incorrectAnswers: 4,
    status: "COMPLETED",
    completedAt: `${yesterdayStr}T14:00:00.000Z`,
  });

  // Today: create a custom Daily Study Task (45m) linked to topicId & complete it via Daily Task + Timer
  const created = createDailyStudyTasksForUser(db, studentA.id, {
    studyDate: todayStr,
    subjectId: "sub_econ",
    subjectName: "Economics",
    chapterId: "ch_econ_1",
    chapterName: "Fiscal Policy & Budget",
    sessionName: "Morning",
    sessionStartTime: "06:00",
    sessionEndTime: "08:00",
    topics: [{ topicName: "FRBM Act & Deficits", durationMinutes: 45, priority: "HIGH" }],
  });
  const todayTask = created.createdTasks[0];
  todayTask.topicId = firstTopicId;

  const started = startDailyTaskTimer(db, studentA.id, {
    taskTitle: `${todayTask.subjectName}: ${todayTask.topicName}`,
    category: "STUDY_LEARNING",
    sourceType: "STUDY_PLAN",
    sourceRefId: todayTask.id,
    plannedMinutes: 45,
    date: todayStr,
  });
  started.startedEntry.startedAtIso = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  stopDailyTaskTimer(db, studentA.id, started.startedEntry.id, "Reviewed FRBM deficit targets");

  const doneTask = updateDailyStudyTaskForUser(db, studentA.id, todayTask.id, { status: "COMPLETED" })!;
  syncDailyTaskCompletionToHistory(db, studentA.id, doneTask, "IN_PROGRESS");

  // Cumulative summary till current date: 90m (yesterday) + 30m (today) = 120m = 2.0h
  const summary = buildUnifiedStudyHistoryAndPlanProgress(db, studentA.id);
  assert.equal(summary.totalStudyMinutesTillDate, 120);
  assert.equal(summary.totalStudyHoursTillDate, 2);
  assert.equal(summary.todayStudyMinutes, 30);
  assert.equal(summary.activeStudyDaysCount, 2);
  assert.equal(summary.dailyTasksTillDate.completed, 1);
  assert.equal(summary.dailyTasksTillDate.total, 1);
  assert.ok(summary.dailyHistory[0].date === todayStr && summary.dailyHistory[0].isToday);
  assert.ok(summary.dailyHistory.some((d) => d.date === yesterdayStr && d.totalMinutesStudied === 90));
  assert.ok(summary.subjectHoursTillDate.some((sh) => sh.subjectId === "sub_pol" && sh.totalMinutes === 90));
  assert.ok(summary.subjectHoursTillDate.some((sh) => sh.subjectId === "sub_econ" && sh.totalMinutes === 30));

  // Add a past pending session + verify syncStudyPlanWithLatestProgress updates plan & adjustment logs
  db.studySessions.push({
    id: "ses_future_same_topic",
    planId: generated.plan.id,
    userId: studentA.id,
    date: addDaysIso(todayStr, 2),
    topicId: firstTopicId,
    subjectId: "sub_pol",
    title: "Duplicate Scheduled Topic Block",
    sessionType: "STUDY",
    scheduledMinutes: 60,
    actualMinutes: 0,
    status: "PENDING",
  });

  const syncResult = syncStudyPlanWithLatestProgress(db, studentA.id);
  assert.ok(syncResult.promotedCount >= 1, "Completed DailyTask topicId must promote redundant future plan blocks");
  assert.ok((db.planAdjustmentLogs || []).length >= 1, "Plan adjustment log must record sync event");

  const cmd = getStudentCommandCentre(db, studentA.id);
  assert.equal(cmd.studySummary.totalStudyHoursTillDate, 2);
  assert.equal(cmd.planOverview.totalStudyHoursTillDate, 2);
  assert.ok(cmd.planOverview.subjectAllocations.length > 0);
});

test("59. Production dashboard shows zero fake metrics, zero unsaved routine commitments, and respects CUSTOM_SELF without 56 generic blocks", () => {
  const db = createSeedData({ includeDemoData: false });
  assert.equal(db.users.length, 0, "Production seed must not include demo users");
  assert.equal(db.studySessions.length, 0, "Production seed must not include demo sessions");
  assert.equal(db.testAttempts.length, 0, "Production seed must not include demo test attempts");

  const realUserId = "usr_real_new_1";
  db.users.push({
    id: realUserId,
    fullName: "Real Aspirant",
    email: "real@example.com",
    passwordHash: "hash",
    role: "student",
    planCode: "PRO",
    status: "active",
    emailVerified: true,
    onboardingCompleted: false,
    preferredLanguage: "EN",
    timezone: "Asia/Kolkata",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // 1. Brand-new student with NO goal and NO saved routine gets zero fake defaults
  const cmdEmpty = getStudentCommandCentre(db, realUserId);
  const anaEmpty = computeStudentAnalytics(db, realUserId);
  assert.equal(cmdEmpty.performanceDeepDive.avgSecondsPerQuestion, 0, "Must never invent fake 42s avg speed");
  assert.equal(cmdEmpty.fiveQuestions.nextTaskMinutes, 0, "Must never invent fake 45m task");
  assert.equal(cmdEmpty.fiveQuestions.dailyMcqTarget, 0);
  assert.equal(cmdEmpty.availabilityOverview.selectedRoutineLabel, "Not Configured");
  assert.equal(cmdEmpty.availabilityOverview.todayCommitments?.length ?? 0, 0, "Must never display invented commitments");
  assert.equal(cmdEmpty.availabilityOverview.allDaysBreakdown, undefined, "Must not fake a 24h pie chart before routine is saved");
  assert.equal(anaEmpty.weeklyReport.plannedHours, 0);
  assert.equal(anaEmpty.monthlyReport.plannedHours, 0);
  assert.ok(
    anaEmpty.weeklyReport.subjects.every((s) => s.accuracyPct === 0),
    "Unattempted subjects must report 0% measured accuracy"
  );

  // 2. Onboarding with dailyPlanningMode CUSTOM_SELF does NOT pre-dump 56 template StudySessions
  const customGoal = {
    id: "goal_real_1",
    userId: realUserId,
    examGroup: "GROUP_B" as const,
    targetPostIds: ["post_sti"],
    isConfirmedOfficialDate: false,
    preparationLevel: "BEGINNER" as const,
    durationMonths: 6,
    dailyHours: 4,
    dailyPlanningMode: "CUSTOM_SELF" as const,
    preferredLanguage: "EN" as const,
    workSituation: "FULL_TIME_PREP" as const,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.userGoals.push(customGoal);
  const customPlanRes = generateStudyPlanForGoal(db, realUserId, customGoal, [], undefined, {
    skipAutoSessionPopulation: true,
  });
  assert.equal(customPlanRes.sessions.length, 0, "CUSTOM_SELF goal must not pre-populate template study sessions");
  assert.equal(
    db.studySessions.filter((s) => s.userId === realUserId).length,
    0,
    "Zero auto-generated backlog blocks stored for CUSTOM_SELF student"
  );
});

test("60. Mutually exclusive task progress invariant & strict separation from syllabus mastery", () => {
  const db = createSeedData({ includeDemoData: false });
  const userId = "usr_prog_test_1";
  db.users.push({
    id: userId,
    fullName: "Progress Test Student",
    email: "progress@example.com",
    passwordHash: "hash",
    role: "student",
    planCode: "PRO",
    status: "active",
    emailVerified: true,
    onboardingCompleted: true,
    preferredLanguage: "EN",
    timezone: "Asia/Kolkata",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  const todayStr = getIstDateKey();

  // Create 5 custom topics: mark 1 COMPLETED, 2 IN_PROGRESS, leave 2 PENDING => Total=5, Comp=1, InProg=2, Pend=2, Pct=20%
  const created = createDailyStudyTasksForUser(db, userId, {
    studyDate: todayStr,
    subjectId: "sub_pol",
    subjectName: "Indian Polity",
    chapterId: "ch_pol_fr",
    chapterName: "Fundamental Rights",
    sessionName: "Morning",
    sessionStartTime: "06:00",
    sessionEndTime: "08:00",
    topics: [
      { topicName: "Article 12", durationMinutes: 30, priority: "HIGH" },
      { topicName: "Article 13", durationMinutes: 30, priority: "HIGH" },
      { topicName: "Article 14", durationMinutes: 30, priority: "MEDIUM" },
      { topicName: "Article 19", durationMinutes: 30, priority: "MEDIUM" },
      { topicName: "Article 21", durationMinutes: 30, priority: "LOW" },
    ],
  });
  assert.equal(created.createdTasks.length, 5);
  const [t1, t2, t3] = created.createdTasks;
  // Link first task to a syllabus topicId to assert explicit separation of Daily Task vs Topic Mastery
  const sampleTopic = db.topics.find((t) => t.status === "PUBLISHED")!;
  t1.topicId = sampleTopic.id;

  updateDailyStudyTaskForUser(db, userId, t1.id, { status: "COMPLETED" });
  updateDailyStudyTaskForUser(db, userId, t2.id, { status: "IN_PROGRESS" });
  updateDailyStudyTaskForUser(db, userId, t3.id, { status: "IN_PROGRESS" });

  const dailyProg = computeDailyTaskProgress(db, userId, todayStr);
  assert.equal(dailyProg.totalTasks, 5);
  assert.equal(dailyProg.completedTasks, 1);
  assert.equal(dailyProg.inProgressTasks, 2);
  assert.equal(dailyProg.pendingTasks, 2);
  assert.equal(
    dailyProg.completedTasks + dailyProg.inProgressTasks + dailyProg.pendingTasks,
    dailyProg.totalTasks
  );
  assert.equal(dailyProg.dailyCompletionPct, 20);

  // Command centre and shared helper must agree 100%, and lesson-only LEARNING_COMPLETED stays In Progress
  const cmd = getStudentCommandCentre(db, userId);
  assert.equal(cmd.fiveQuestions.tasksTotalCount, 5);
  assert.equal(cmd.fiveQuestions.tasksCompletedCount, 1);
  assert.equal(cmd.fiveQuestions.tasksInProgressCount, 2);
  assert.equal(cmd.fiveQuestions.tasksPendingCount, 2);
  assert.equal(cmd.fiveQuestions.tasksCompletionPct, 20);

  const combinedWithLearning = summarizeCombinedTodayTasks(created.createdTasks, [
    { status: "LEARNING_COMPLETED" },
    { status: "PRACTICE_COMPLETED" },
  ]);
  assert.equal(combinedWithLearning.total, 7);
  assert.equal(combinedWithLearning.completed, 2);
  assert.equal(combinedWithLearning.inProgress, 3);
  assert.equal(combinedWithLearning.pending, 2);

  // Completing custom daily task MUST NOT mark TopicProgress MASTERED
  const tp = db.topicProgress.find((p) => p.userId === userId && p.topicId === sampleTopic.id);
  assert.equal(tp, undefined, "Daily task completion must never auto-mark official TopicProgress MASTERED");
  assert.equal(summarizeDailyStudyTaskBuckets([]).completionPct, 0);
});

test("61. Idempotent recovery proposals preserve history and pause/resume timer excludes paused idle time", async () => {
  const db = createSeedData({ includeDemoData: false });
  const userId = "usr_rec_timer_1";
  db.users.push({
    id: userId,
    fullName: "Timer & Recovery Student",
    email: "timerrec@example.com",
    passwordHash: "hash",
    role: "student",
    planCode: "PRO",
    status: "active",
    emailVerified: true,
    onboardingCompleted: true,
    preferredLanguage: "EN",
    timezone: "Asia/Kolkata",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  db.studyPlans.push({
    id: "plan_v3",
    userId,
    goalId: "goal_1",
    version: 3,
    dailyTargetMinutes: 240,
    startDate: "2026-12-01",
    endDate: "2027-03-01",
    totalDays: 90,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  });
  db.studySessions.push({
    id: "ses_missed_1",
    planId: "plan_v3",
    userId,
    date: "2026-12-10",
    title: "Missed Polity Lecture",
    sessionType: "STUDY",
    scheduledMinutes: 60,
    actualMinutes: 0,
    status: "MISSED",
  });

  // 1. Recovery proposal must be strictly idempotent across repeated triggers (page refreshes/retries)
  const p1 = createRecoveryProposal(db, userId);
  const p2 = createRecoveryProposal(db, userId);
  assert.ok(p1 && p2);
  assert.equal(p1.id, p2.id, "Repeated recovery evaluation must return identical proposal id");
  assert.equal(p1.planId, "plan_v3");
  assert.equal(p1.planVersion, 3);
  assert.ok(p1.recoverySignature && p1.recoverySignature.includes("ses_missed_1"));

  // Declining suppresses auto-recreation on background check while preserving history
  resolvePlanProposal(db, userId, p1.id, "DECLINED");
  const afterDeclineAuto = createRecoveryProposal(db, userId, { force: false });
  assert.equal(afterDeclineAuto, null, "Must not re-spam identical proposal right after decline");
  assert.equal(
    db.planProposals.filter((p) => p.userId === userId && p.status === "DECLINED").length,
    1
  );

  // Explicit user request with force:true creates new proposal without erasing DECLINED history
  const forcedProp = createRecoveryProposal(db, userId, { force: true });
  assert.ok(forcedProp && forcedProp.id !== p1.id);
  resolvePlanProposal(db, userId, forcedProp.id, "APPROVED");
  assert.equal(db.planProposals.filter((p) => p.userId === userId).length, 2, "Must retain both DECLINED and APPROVED history");

  // 2. Timer Start -> Pause (after 20m) -> 30m Idle Break -> Resume -> Run 10m -> Stop = 30m exact (not 60m)
  const tStart = Date.parse("2026-12-30T04:00:00.000Z");
  const tPause = Date.parse("2026-12-30T04:20:00.000Z"); // +20m active
  const tResume = Date.parse("2026-12-30T04:50:00.000Z"); // +30m paused break
  const tStop = Date.parse("2026-12-30T05:00:00.000Z"); // +10m active

  const started = startDailyTaskTimer(
    db,
    userId,
    { taskTitle: "Constitutional Bodies", category: "STUDY_LEARNING", sourceType: "CUSTOM", date: "2026-12-30" },
    tStart
  );
  const paused = pauseDailyTaskTimer(db, userId, started.startedEntry.id, tPause);
  assert.ok(paused);
  assert.equal(paused.status, "PAUSED");
  assert.equal(paused.accumulatedSeconds, 1200);
  assert.equal(computeEntryElapsedSeconds(paused, tResume), 1200, "Paused timer must NOT accrue elapsed time while idle");

  // Verify Mongoose DailyTimeEntryModel validates PAUSED status
  const pausedDoc = new DailyTimeEntryModel({
    entryId: paused.id,
    userId,
    date: paused.date,
    taskTitle: paused.taskTitle,
    category: paused.category,
    sourceType: paused.sourceType,
    startedAtIso: paused.startedAtIso,
    pausedAtIso: paused.pausedAtIso,
    accumulatedSeconds: paused.accumulatedSeconds,
    durationSeconds: paused.durationSeconds,
    status: "PAUSED",
  });
  await pausedDoc.validate();

  const resumed = resumeDailyTaskTimer(db, userId, paused.id, tResume);
  assert.ok(resumed && resumed.status === "RUNNING");
  assert.equal(resumed.accumulatedSeconds, 1200);

  const stopped = stopDailyTaskTimer(db, userId, resumed.id, "Completed Constitutional Bodies", tStop);
  assert.ok(stopped && stopped.status === "COMPLETED");
  assert.equal(stopped.durationSeconds, 1800, "20m + 10m = 1800s (30m break excluded)");

  const view = buildDailyTimesheetView({ db, userId, date: "2026-12-30" });
  assert.equal(view.activeRunningEntry, null);
  assert.equal(view.activeTimerEntry, null);
});

test("62. Ayushi Aim: 5 exam groups, conditional variants, zero invented/dummy data, admin syllabus import & exam switching preservation", async () => {
  const db = createSeedData({ includeDemoData: false });
  const userId = "usr_ayushi_a";
  const adminUser = {
    id: "usr_super_admin",
    fullName: "Admin",
    email: "admin@example.com",
    passwordHash: "hash",
    role: "super_admin" as const,
    emailVerified: true,
    onboardingCompleted: true,
    status: "active" as const,
    preferredLanguage: "EN" as const,
    timezone: "Asia/Kolkata",
    mfaEnabled: false,
    planCode: "PRO" as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Zero invented official syllabus topics & zero dummy study logs in production seed
  assert.equal(db.ayushiExams.length, 5);
  assert.deepEqual(
    db.ayushiExams.map((e) => e.code).sort(),
    ["CHO", "CRPF", "ESIC", "NORCET", "RRB"]
  );
  assert.equal(db.ayushiExams.find((e) => e.code === "NORCET")?.hasVariants, false);
  assert.equal(db.ayushiExams.find((e) => e.code === "CHO")?.hasVariants, false);
  assert.equal(db.ayushiExams.find((e) => e.code === "RRB")?.hasVariants, true);
  assert.equal(db.ayushiExams.find((e) => e.code === "CRPF")?.hasVariants, true);
  assert.equal(db.ayushiExams.find((e) => e.code === "ESIC")?.hasVariants, true);
  assert.equal(db.ayushiSubjects.length, 0);
  assert.equal(db.ayushiTopics.length, 0);
  assert.equal(db.ayushiStudyRecords.length, 0);
  assert.equal(db.ayushiStudySessionLogs.length, 0);

  // Admin imports verified syllabus data idempotently and updates version
  const imp1 = executeAdminAyushiAction(db, adminUser, {
    action: "import-syllabus",
    syllabusVersion: "2026-official-v1",
    items: [
      {
        examCode: "NORCET",
        subjectName: "Medical Surgical Nursing",
        chapterName: "Cardiovascular Nursing",
        topicName: "Acute Coronary Syndrome & ECG",
        difficulty: "HARD",
      },
      {
        examCode: "RRB",
        variantCode: "RRB_NURSING_SUPT",
        subjectName: "Community Health Nursing",
        chapterName: "Immunization & National Programs",
        topicName: "Universal Immunization Schedule",
        difficulty: "MEDIUM",
      },
    ],
  });
  assert.ok("imported" in imp1 && imp1.imported);
  assert.equal(imp1.imported.subjectsAdded, 2);
  assert.equal(imp1.imported.chaptersAdded, 2);
  assert.equal(imp1.imported.topicsAdded, 2);

  // Re-importing identical verified batch must not create duplicate entries
  const imp2 = executeAdminAyushiAction(db, adminUser, {
    action: "import-syllabus",
    items: [
      {
        examCode: "NORCET",
        subjectName: "Medical Surgical Nursing",
        chapterName: "Cardiovascular Nursing",
        topicName: "Acute Coronary Syndrome & ECG",
      },
    ],
  });
  assert.ok("imported" in imp2 && imp2.imported);
  assert.equal(imp2.imported.topicsAdded, 0);

  // Validate Mongoose models for Ayushi Aim collections
  await Promise.all([
    new AyushiExamModel({ examId: "e1", code: "NORCET", name: "AIIMS NORCET" }).validate(),
    new AyushiExamVariantModel({ variantId: "v1", examId: "e1", code: "V1", name: "Post 1" }).validate(),
    new AyushiSubjectModel({ subjectId: "s1", examId: "e1", name: "Nursing" }).validate(),
    new AyushiChapterModel({ chapterId: "c1", examId: "e1", subjectId: "s1", name: "Ch 1" }).validate(),
    new AyushiTopicModel({ topicId: "t1", examId: "e1", subjectId: "s1", chapterId: "c1", name: "Topic 1" }).validate(),
    new AyushiUserExamModel({ userExamId: "ue1", userId, examId: "e1" }).validate(),
    new AyushiTopicProgressModel({
      progressId: "tp1",
      userId,
      examId: "e1",
      subjectId: "s1",
      chapterId: "c1",
      topicId: "t1",
      topicName: "Topic 1",
    }).validate(),
    new AyushiStudyRecordModel({
      recordId: "r1",
      userId,
      studyDate: "2026-12-30",
      examId: "e1",
      examName: "NORCET",
      subjectId: "s1",
      subjectName: "Nursing",
      chapterId: "c1",
      chapterName: "Ch 1",
      topicName: "Topic 1",
    }).validate(),
    new AyushiStudySessionLogModel({
      sessionLogId: "l1",
      userId,
      recordId: "r1",
      examId: "e1",
      subjectId: "s1",
      chapterId: "c1",
      topicName: "Topic 1",
      studyDate: "2026-12-30",
      startedAt: new Date().toISOString(),
    }).validate(),
  ]);

  // Multi-exam selection & subsequent switching must preserve records cleanly
  const sel1 = saveStudentAyushiExams(db, userId, [
    { examId: "ayex_norcet", isPrimary: true },
    { examId: "ayex_rrb", variantId: "ayvar_rrb_nursing_supt" },
  ]);
  assert.ok("ok" in sel1 && sel1.ok);

  const rec = createAyushiStudyRecord(db, userId, {
    studyDate: "2026-12-30",
    examId: "ayex_norcet",
    subjectId: db.ayushiSubjects.find((s) => s.examId === "ayex_norcet")!.id,
    chapterId: db.ayushiChapters.find((c) => c.examId === "ayex_norcet")!.id,
    topicId: db.ayushiTopics.find((t) => t.examId === "ayex_norcet")!.id,
    plannedStartHm: "08:00",
    plannedEndHm: "09:30",
    studyMethod: "CONCEPT_STUDY",
  });
  assert.ok("record" in rec);

  // Switch selected exam to CHO + ESIC (deselect NORCET) -> NORCET record MUST NOT be deleted
  const sel2 = saveStudentAyushiExams(db, userId, [
    { examId: "ayex_cho", isPrimary: true },
    { examId: "ayex_esic", variantId: "ayvar_esic_nursing_officer" },
  ]);
  assert.ok("ok" in sel2 && sel2.ok);
  assert.equal(db.ayushiStudyRecords.filter((r) => r.userId === userId).length, 1);
  assert.equal(getStudentAyushiExamsState(db, userId).recordsByExam.ayex_norcet, 1);
});

test("63. Ayushi Aim: Planned entry auto/manual duration, custom topics, Live Timer Pause/Resume/Stop, dedupe & ownership isolation", () => {
  const db = createSeedData({ includeDemoData: false });
  const userA = "usr_ayushi_a";
  const userB = "usr_ayushi_b";

  // Midnight-crossing & normal planned time duration math
  assert.equal(calculatePlannedMinutesFromHm("06:15", "07:45"), 90);
  assert.equal(calculatePlannedMinutesFromHm("22:30", "01:00"), 150);

  // Student creates a custom Subject + Chapter + Topic inline cleanly
  const recA = createAyushiStudyRecord(db, userA, {
    studyDate: "2026-12-30",
    examId: "ayex_cho",
    customSubjectName: "Community Maternal Care",
    customChapterName: "Antenatal Care",
    topicName: "High-Risk Pregnancy Screening",
    plannedStartHm: "22:30",
    plannedEndHm: "23:45",
    studyMethod: "CONCEPT_STUDY",
    clientRequestToken: "req_unique_1",
  });
  assert.ok("record" in recA);
  assert.equal(recA.record.plannedMinutes, 75);
  assert.equal(recA.record.isCustomTopic, true);

  // Retrying same request token deduplicates
  const recADup = createAyushiStudyRecord(db, userA, {
    studyDate: "2026-12-30",
    examId: "ayex_cho",
    customSubjectName: "Community Maternal Care",
    customChapterName: "Antenatal Care",
    topicName: "High-Risk Pregnancy Screening",
    studyMethod: "CONCEPT_STUDY",
    clientRequestToken: "req_unique_1",
  });
  assert.ok("record" in recADup && recADup.idempotent === true);
  assert.equal(recADup.record.id, recA.record.id);

  // Second record to verify duplicate running timer guard
  const recA2 = createAyushiStudyRecord(db, userA, {
    studyDate: "2026-12-30",
    examId: "ayex_cho",
    subjectId: recA.record.subjectId,
    chapterId: recA.record.chapterId,
    topicName: "Postnatal Follow-Up",
    plannedMinutes: 45,
    studyMethod: "MCQ_PRACTICE",
  });
  assert.ok("record" in recA2);

  // Start -> +40m active -> Pause -> +25m idle -> Resume -> +20m active -> Stop = 60m (3600s) exact
  const t0 = Date.parse("2026-12-30T04:00:00.000Z");
  const t1 = Date.parse("2026-12-30T04:40:00.000Z");
  const t2 = Date.parse("2026-12-30T05:05:00.000Z");
  const t3 = Date.parse("2026-12-30T05:25:00.000Z");

  const startRes = executeAyushiTimerAction(db, userA, { action: "start", recordId: recA.record.id }, t0);
  assert.ok(!("error" in startRes) && startRes.session.status === "RUNNING");

  // Starting a DIFFERENT record while RUNNING is rejected (409)
  const dupGuard = executeAyushiTimerAction(db, userA, { action: "start", recordId: recA2.record.id }, t0 + 10000);
  assert.ok("error" in dupGuard && dupGuard.status === 409);

  // Ownership isolation: User B cannot touch User A's record or timer
  const unauthPatch = updateAyushiStudyRecord(db, userB, recA.record.id, { topicName: "Tamper" });
  assert.ok("error" in unauthPatch && unauthPatch.status === 404);
  const unauthDel = deleteAyushiStudyRecord(db, userB, recA.record.id);
  assert.ok("error" in unauthDel && unauthDel.status === 404);

  // Refresh simulation while active returns live elapsed seconds accurately
  const activeMid = getActiveAyushiTimerForUser(db, userA, t1);
  assert.ok(activeMid && activeMid.elapsedSeconds === 2400);

  const pauseRes = executeAyushiTimerAction(db, userA, { action: "pause", recordId: recA.record.id }, t1);
  assert.ok(!("error" in pauseRes) && pauseRes.session.status === "PAUSED");
  assert.equal(computeSessionActiveSeconds(pauseRes.session, t2), 2400, "Idle break must not add time");

  const resumeRes = executeAyushiTimerAction(db, userA, { action: "resume", recordId: recA.record.id }, t2);
  assert.ok(!("error" in resumeRes) && resumeRes.session.status === "RUNNING");

  // Stop without passing completionStatus -> NEVER auto-marks COMPLETED
  const stopRes = executeAyushiTimerAction(db, userA, { action: "stop", recordId: recA.record.id }, t3);
  assert.ok(!("error" in stopRes) && stopRes.elapsedSeconds === 3600);
  assert.equal(recA.record.actualSeconds, 3600);
  assert.equal(recA.record.actualMinutes, 60);
  assert.equal(recA.record.completionStatus, "IN_PROGRESS", "Timer elapsed must NOT auto-complete topic");

  // Logging manual 30m session on same topic accumulates sessionsCount = 2 & 90m actual
  const manualRes = executeAyushiTimerAction(db, userA, {
    action: "manual",
    recordId: recA.record.id,
    actualMinutes: 30,
    notes: "Revised notes manually",
  });
  assert.ok(!("error" in manualRes));
  assert.equal(recA.record.actualSeconds, 5400);
  assert.equal(recA.record.actualMinutes, 90);

  const syl = getStudentAyushiSyllabus(db, userA, "ayex_cho");
  assert.equal(syl.stats.completedTopics, 0);
  const tp = syl.topicProgress.find((p) => p.topicId === recA.record.topicId);
  assert.ok(tp && tp.sessionsCount === 2 && tp.totalActualSeconds === 5400);

  // Explicit status mark completes topic
  const doneRes = executeStudentSyllabusAction(db, userA, {
    action: "update-topic-status",
    topicId: recA.record.topicId!,
    status: "COMPLETED",
  });
  assert.ok(!("error" in doneRes));
  assert.equal(getStudentAyushiSyllabus(db, userA, "ayex_cho").stats.completedTopics, 1);
});

test("64. Ayushi Aim: Daily Dashboard, History edit/delete, Analytics 10 metrics, Breadcrumbs, MR/HI i18n, Home Dropdown & Direct Login", () => {
  const db = createSeedData({ includeDemoData: false });
  const userId = "usr_ayushi_analytics";
  saveStudentAyushiExams(db, userId, [
    { examId: "ayex_norcet", isPrimary: true },
    { examId: "ayex_crpf", variantId: "ayvar_crpf_si_nurse" },
  ]);

  const r1 = createAyushiStudyRecord(db, userId, {
    studyDate: "2026-12-29",
    examId: "ayex_norcet",
    customSubjectName: "Anatomy",
    customChapterName: "Renal System",
    topicName: "Nephron Filtration",
    plannedMinutes: 60,
    studyMethod: "CONCEPT_STUDY",
  });
  const r2 = createAyushiStudyRecord(db, userId, {
    studyDate: "2026-12-30",
    examId: "ayex_crpf",
    variantId: "ayvar_crpf_si_nurse",
    customSubjectName: "Pharmacology",
    customChapterName: "Antibiotics",
    topicName: "Beta-Lactam Drugs",
    plannedMinutes: 90,
    studyMethod: "REVISION",
  });
  if (!("record" in r1) || !("record" in r2)) throw new Error("Setup failed");

  executeAyushiTimerAction(db, userId, {
    action: "manual",
    recordId: r1.record.id,
    actualMinutes: 60,
    completionStatus: "COMPLETED",
  });
  const m2 = executeAyushiTimerAction(db, userId, {
    action: "manual",
    recordId: r2.record.id,
    actualMinutes: 90,
  });
  assert.ok(!("error" in m2) && m2.session);

  // Dashboard verification on 2026-12-30
  const dash = getAyushiDailyDashboard(db, userId, { date: "2026-12-30" });
  assert.equal(dash.kpis.plannedMinutesToday, 90);
  assert.equal(dash.kpis.actualMinutesToday, 90);
  assert.equal(dash.kpis.completedTopicsToday, 0);
  assert.equal(dash.kpis.pendingTopicsToday, 1);

  // History edit manual duration -> recalculates record & analytics cleanly
  updateAyushiSessionLog(db, userId, { logId: m2.session.id, durationMinutes: 120 });
  assert.equal(r2.record.actualMinutes, 120);

  const hist = getAyushiStudyHistory(db, userId, {
    rangeMode: "custom",
    startDate: "2026-12-29",
    endDate: "2026-12-30",
  });
  assert.equal(hist.summary.recordsCount, 2);
  assert.equal(hist.summary.totalActualMinutes, 180);

  // Analytics report verification across both days
  const report = getAyushiAnalyticsReport(db, userId, {
    startDate: "2026-12-29",
    endDate: "2026-12-30",
    nowMs: Date.parse("2026-12-30T10:00:00.000Z"),
  });
  assert.equal(report.totals.totalActualHours, 3);
  assert.equal(report.totals.totalPlannedHours, 2.5);
  assert.equal(report.totals.activeStudyDays, 2);
  assert.equal(report.totals.consistencyPct, 100);
  assert.equal(report.totals.currentStreakDays, 2);
  assert.equal(report.examHours.length, 2);
  assert.equal(report.subjectHours.length, 2);
  assert.equal(report.totals.completedTopics, 1);
  assert.equal(report.totals.remainingTopics, 1);

  // Delete session log cleanly resets record actuals to 0
  const delLog = deleteAyushiSessionLog(db, userId, m2.session.id);
  assert.ok("deletedId" in delLog);
  assert.equal(r2.record.actualSeconds, 0);

  // Direct login opens /ayushi-aim cleanly while preserving Test #47 defaults when omitted
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: false,
      directModuleHref: "/ayushi-aim",
    }),
    "/ayushi-aim"
  );
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      directModuleHref: "/ayushi-aim",
    }),
    "/ayushi-aim"
  );
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "super_admin",
      onboardingCompleted: true,
      directModuleHref: "/ayushi-aim",
    }),
    "/admin"
  );

  // Home Exams dropdown, Next proxy, breadcrumbs & MR/HI translation check
  const navSource = fs.readFileSync(
    path.join(process.cwd(), "src/components/layout/PublicHeaderNav.tsx"),
    "utf8"
  );
  assert.equal(navSource.includes("/ayushi-aim"), true, "Home Exams dropdown must include /ayushi-aim");
  const proxySource = fs.readFileSync(path.join(process.cwd(), "src/proxy.ts"), "utf8");
  assert.equal(proxySource.includes("/ayushi-aim/:path*"), true, "Proxy must protect /ayushi-aim/*");
  const trail = buildBreadcrumbTrail("/ayushi-aim/timesheet");
  assert.equal(trail.length, 3);
  assert.equal(pickBreadcrumbLabel(trail[2], "MR"), "दैनंदिन वेळापत्रक नोंद");
  assert.equal(getExactTranslation("Ayushi Aim", "MR"), "आयुषी एम");
});

test("65. Admin-controlled moduleAccess defaults to MPSC_ONLY, supports MPSC_ONLY/AYUSHI_ONLY/BOTH, and enforces login redirects & Mongoose schema", async () => {
  const db = createSeedData({ includeDemoData: false });
  const nowIso = new Date().toISOString();

  const adminActor = {
    id: "usr_super_admin_test",
    fullName: "Super Admin",
    email: "admin@test.local",
    passwordHash: "hash",
    role: "super_admin" as const,
    emailVerified: true,
    onboardingCompleted: true,
    status: "active" as const,
    preferredLanguage: "EN" as const,
    planCode: "PRO" as const,
    moduleAccess: "BOTH" as const,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const studentUser: User = {
    id: "usr_mod_student",
    fullName: "Default Student",
    email: "student@test.local",
    passwordHash: "hash",
    role: "student" as const,
    emailVerified: true,
    onboardingCompleted: true,
    status: "active" as const,
    preferredLanguage: "EN" as const,
    planCode: "FREE" as const,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.users.push(adminActor, studentUser);

  // 1. Default student account without moduleAccess field strictly resolves to MPSC_ONLY
  assert.equal(normalizeModuleAccess(studentUser), "MPSC_ONLY");
  assert.equal(hasMpscModuleAccess(studentUser), true);
  assert.equal(hasAyushiModuleAccess(studentUser), false);

  // Staff/Admin defaults to BOTH
  assert.equal(normalizeModuleAccess({ role: "super_admin" }), "BOTH");
  assert.equal(hasAyushiModuleAccess(adminActor), true);

  // MPSC_ONLY student must NOT land on /ayushi-aim even if ?next=/ayushi-aim was requested
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      moduleAccess: "MPSC_ONLY",
      nextParam: "/ayushi-aim",
    }),
    "/dashboard"
  );
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: false,
      moduleAccess: "MPSC_ONLY",
    }),
    "/subscription?welcome=1&after=%2Fonboarding"
  );

  // 2. Admin grants AYUSHI_ONLY -> opens /ayushi-aim directly, blocks MPSC access
  const grantAyushiOnly = applyAdminUserMutationInDraft(db, adminActor, {
    userId: studentUser.id,
    moduleAccess: "AYUSHI_ONLY",
  });
  assert.ok("user" in grantAyushiOnly);
  assert.equal(studentUser.moduleAccess, "AYUSHI_ONLY");
  assert.equal(hasAyushiModuleAccess(studentUser), true);
  assert.equal(hasMpscModuleAccess(studentUser), false);
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: false,
      moduleAccess: studentUser.moduleAccess,
      nextParam: "/dashboard",
    }),
    "/ayushi-aim"
  );

  // 3. Admin grants BOTH -> user has access to both MPSC & Ayushi Aim
  const grantBoth = applyAdminUserMutationInDraft(db, adminActor, {
    userId: studentUser.id,
    moduleAccess: "BOTH",
  });
  assert.ok("user" in grantBoth);
  assert.equal(studentUser.moduleAccess, "BOTH");
  assert.equal(hasAyushiModuleAccess(studentUser), true);
  assert.equal(hasMpscModuleAccess(studentUser), true);
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      moduleAccess: studentUser.moduleAccess,
      nextParam: "/ayushi-aim",
    }),
    "/ayushi-aim"
  );
  assert.equal(
    resolvePostAuthRedirectHref({
      role: "student",
      onboardingCompleted: true,
      moduleAccess: studentUser.moduleAccess,
    }),
    "/dashboard"
  );

  // 4. Admin can revert to MPSC_ONLY cleanly & Mongoose UserModel validates moduleAccess enum
  const revokeBack = applyAdminUserMutationInDraft(db, adminActor, {
    userId: studentUser.id,
    moduleAccess: "MPSC_ONLY",
  });
  assert.ok("user" in revokeBack);
  assert.equal(hasAyushiModuleAccess(studentUser), false);

  const userDoc = new UserModel({
    userId: studentUser.id,
    fullName: studentUser.fullName,
    email: studentUser.email,
    passwordHash: studentUser.passwordHash,
    moduleAccess: "AYUSHI_ONLY",
  });
  await userDoc.validate();
  assert.equal(userDoc.get("moduleAccess"), "AYUSHI_ONLY");
});

test("66. Admin Student Dashboard Inspector loads any student's live MPSC & Ayushi Aim data with audit trail and 404 guard", () => {
  const db = createSeedData({ includeDemoData: true });
  const adminActor = {
    id: "usr_super_admin",
    fullName: "Admin",
    email: "admin@mpscmaster.in",
    role: "super_admin" as const,
  };
  const targetId = "usr_student_demo";
  const target = db.users.find((u) => u.id === targetId)!;
  target.moduleAccess = "BOTH";

  saveStudentAyushiExams(db, targetId, [{ examId: "ayex_norcet", isPrimary: true }]);
  const recRes = createAyushiStudyRecord(db, targetId, {
    studyDate: "2026-12-30",
    examId: "ayex_norcet",
    customSubjectName: "Medical Surgical",
    customChapterName: "Respiratory Care",
    topicName: "Mechanical Ventilation Settings",
    plannedMinutes: 75,
    studyMethod: "CONCEPT_STUDY",
  });
  assert.ok("record" in recRes);
  executeAyushiTimerAction(db, targetId, {
    action: "manual",
    recordId: recRes.record.id,
    actualMinutes: 60,
  });

  const snap = buildAdminStudentDashboardSnapshot(db, adminActor, targetId, {
    date: "2026-12-30",
    recordAudit: true,
    includeDemoUsers: true,
  });
  assert.ok(!("error" in snap));
  assert.equal(snap.user.id, targetId);
  assert.equal(snap.user.moduleAccess, "BOTH");
  assert.ok(snap.selectableUsers.some((u) => u.id === targetId));
  assert.ok(snap.mpsc.commandCentre.planOverview.totalTopics > 0);
  assert.equal(snap.ayushi.dailyDashboard.kpis.plannedMinutesToday, 75);
  assert.equal(snap.ayushi.dailyDashboard.kpis.actualSecondsToday, 3600);
  assert.equal(snap.ayushi.examsState.selectedExams.length, 1);
  assert.ok(
    db.auditLogs.some((a) => a.action === "ADMIN_VIEW_USER_DASHBOARD" && a.entityId === targetId)
  );

  // Unknown user returns cleanly with 404
  const missing = buildAdminStudentDashboardSnapshot(db, adminActor, "usr_nonexistent");
  assert.ok("error" in missing && missing.status === 404);
});

test("67. Ayushi Aim Study History Excel Sheet auto-fills sheets, calculates variance/SUM formulas & generates valid OOXML .xlsx binary", () => {
  const db = createSeedData({ includeDemoData: false });
  const userId = "usr_ayushi_excel";
  saveStudentAyushiExams(db, userId, [{ examId: "ayex_norcet", isPrimary: true }]);

  const r1 = createAyushiStudyRecord(db, userId, {
    studyDate: "2026-12-30",
    examId: "ayex_norcet",
    customSubjectName: "Midwifery & OBG",
    customChapterName: "Labour Stages",
    topicName: "Partograph Interpretation",
    plannedMinutes: 60,
    studyMethod: "CONCEPT_STUDY",
    notes: "=HYPERLINK(\"bad\") note check",
  });
  assert.ok("record" in r1);

  executeAyushiTimerAction(db, userId, {
    action: "manual",
    recordId: r1.record.id,
    actualMinutes: 75,
    completionStatus: "COMPLETED",
    notes: "Finished 25 MCQs",
  });

  const hist = getAyushiStudyHistory(db, userId, {
    rangeMode: "daily",
    date: "2026-12-30",
  });
  const sheets = buildAyushiHistoryExcelSheets(hist);
  assert.equal(sheets.length, 3);
  assert.equal(sheets[0].name, "Study History Sheet");
  assert.equal(sheets[0].rows.length, 1);
  assert.equal(sheets[0].rows[0][5], "Partograph Interpretation");
  assert.equal(sheets[0].rows[0][9], 60); // Planned (Min)
  assert.equal(sheets[0].rows[0][10], 75); // Actual (Min)
  assert.equal(sheets[0].rows[0][12], 15); // Variance (+15)
  assert.equal(sheets[0].totalsRow?.[9], "=SUM(J2:J2)");
  assert.equal(sheets[0].totalsRow?.[10], "=SUM(K2:K2)");

  assert.equal(sheets[1].name, "Session Logs");
  assert.equal(sheets[1].rows.length, 1);
  assert.equal(sheets[1].rows[0][7], 75);

  const xlsxBytes = buildXlsxWorkbookBytes(sheets);
  // PKZIP local file header signature ("PK\x03\x04")
  assert.equal(xlsxBytes[0], 0x50);
  assert.equal(xlsxBytes[1], 0x4b);
  assert.equal(xlsxBytes[2], 0x03);
  assert.equal(xlsxBytes[3], 0x04);

  // Confirm required OOXML parts & formula-injection safe prefixing inside XML payload
  const decoded = new TextDecoder().decode(xlsxBytes);
  assert.ok(decoded.includes("[Content_Types].xml"));
  assert.ok(decoded.includes("xl/workbook.xml"));
  assert.ok(decoded.includes("xl/worksheets/sheet1.xml"));
  assert.ok(decoded.includes("xl/worksheets/sheet2.xml"));
  assert.ok(decoded.includes("xl/worksheets/sheet3.xml"));
  assert.ok(decoded.includes("<f>SUM(J2:J2)</f>"));
  assert.ok(decoded.includes("&apos;=HYPERLINK"));
});

test("68. MPSC Study History combines DailyTasks, Plan Sessions & TimeEntries into auto-filled Excel workbook with inline updates", () => {
  const db = createSeedData({ includeDemoData: true });
  const userId = "usr_mpsc_excel";
  const otherUser = "usr_mpsc_other";

  const created = createDailyStudyTasksForUser(db, userId, {
    examType: "GROUP_B",
    studyDate: "2026-12-30",
    subjectId: "sub_polity",
    chapterId: "ch_polity_1",
    sessionName: "Morning",
    sessionStartTime: "06:00",
    sessionEndTime: "08:00",
    topics: [{ topicName: "Preamble & Basic Structure", durationMinutes: 60, priority: "HIGH" }],
  });
  const taskId = created.createdTasks[0].id;

  const manualEntry = logManualDailyTaskEntry(db, userId, {
    taskTitle: "Indian Polity — Preamble & Basic Structure",
    category: "STUDY_LEARNING",
    sourceType: "STUDY_PLAN",
    sourceRefId: taskId,
    date: "2026-12-30",
    startHm: "06:00",
    endHm: "07:15",
    notes: "Revised notes",
  });

  const hist = getMpscStudyHistory(db, userId, {
    rangeMode: "daily",
    date: "2026-12-30",
  });
  assert.equal(hist.summary.recordsCount, 1);
  assert.equal(hist.summary.totalPlannedMinutes, 60);
  assert.equal(hist.summary.sessionsCount, 1);
  assert.equal(hist.summary.timerTrackedMinutes, 75);

  // Inline update from Excel Sheet row
  const rowPatch = updateMpscHistoryRecordRow(db, userId, {
    kind: "DAILY_TASK",
    recordId: taskId,
    actualMinutes: 75,
    status: "COMPLETED",
    notes: "Completed 30 PYQs",
  });
  assert.ok("updatedTask" in rowPatch);

  // Ownership isolation: another user cannot modify or delete this user's records
  const unauthPatch = updateMpscHistoryRecordRow(db, otherUser, {
    kind: "DAILY_TASK",
    recordId: taskId,
    status: "PENDING",
  });
  assert.ok("error" in unauthPatch && unauthPatch.status === 404);

  // Timer log edit & Excel workbook build
  const editLog = updateMpscHistoryTimeEntry(db, userId, {
    entryId: manualEntry.id,
    durationMinutes: 80,
    notes: "Updated timer duration",
  });
  assert.ok("updatedEntry" in editLog && editLog.updatedEntry && editLog.updatedEntry.durationSeconds === 4800);

  const histAfter = getMpscStudyHistory(db, userId, {
    rangeMode: "daily",
    date: "2026-12-30",
  });
  const mpscSheets = buildMpscHistoryExcelSheets(histAfter);
  assert.equal(mpscSheets.length, 3);
  assert.equal(mpscSheets[0].name, "MPSC Study Sheet");
  assert.equal(mpscSheets[0].rows[0][5], "Preamble & Basic Structure");
  assert.equal(mpscSheets[0].rows[0][8], 60);
  assert.equal(mpscSheets[0].rows[0][9], 75);
  assert.equal(mpscSheets[0].totalsRow?.[8], "=SUM(I2:I2)");
  assert.equal(mpscSheets[0].totalsRow?.[9], "=SUM(J2:J2)");
  assert.equal(mpscSheets[1].name, "Timer Logs");
  assert.equal(mpscSheets[1].rows[0][7], 80);

  const xlsxBytes = buildXlsxWorkbookBytes(mpscSheets);
  assert.equal(xlsxBytes[0], 0x50);
  assert.equal(xlsxBytes[1], 0x4b);

  const delLog = deleteMpscHistoryTimeEntry(db, userId, manualEntry.id);
  assert.ok("deletedId" in delLog);
});

test("69. Eliminates generic template spam in Study History & My Study Plan, removes fabricated deadlines, and prunes stale custom-plan clutter", () => {
  const db = createSeedData({ includeDemoData: false });
  const userId = "usr_real_clean_69";
  const today = getIstDateKey();
  const yesterday = addDaysIso(today, -1);

  db.users.push({
    id: userId,
    fullName: "Clean Data Student",
    email: "clean69@example.com",
    passwordHash: "hash",
    role: "student",
    planCode: "PRO",
    status: "active",
    emailVerified: true,
    onboardingCompleted: true,
    preferredLanguage: "EN",
    timezone: "Asia/Kolkata",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // 1. Even with an active goal & plan, ZERO fabricated chapterDeadlines should appear before the user adds real chapter tasks
  const goal = {
    id: "goal_clean_69",
    userId,
    examGroup: "GROUP_B" as const,
    targetPostIds: ["post_sti"],
    isConfirmedOfficialDate: false,
    preparationLevel: "BEGINNER" as const,
    durationMonths: 6,
    dailyHours: 4,
    dailyPlanningMode: "MYPREPMASTER_SUGGESTIONS" as "CUSTOM_SELF" | "MYPREPMASTER_SUGGESTIONS",
    preferredLanguage: "EN" as const,
    workSituation: "FULL_TIME_PREP" as const,
    isActive: true,
    createdAt: `${yesterday}T08:00:00.000Z`,
    updatedAt: `${yesterday}T08:00:00.000Z`,
  };
  db.userGoals.push(goal);
  // Before generating a suggested schedule or adding custom tasks, ZERO fabricated chapterDeadlines exist
  const cmdInitial = getStudentCommandCentre(db, userId);
  assert.equal(
    cmdInitial.planOverview.chapterDeadlines.length,
    0,
    "Must never fabricate synthetic chapter deadlines before user schedules real topics"
  );

  generateStudyPlanForGoal(db, userId, goal, []);

  // Inject legacy past-due untouched auto-generated template spam (e.g. "Sahyadri Ranges", "Daily PYQ Archive")
  db.studySessions.push(
    {
      id: "ses_tpl_old_1",
      planId: db.studyPlans[0].id,
      userId,
      date: yesterday,
      subjectId: "sub_geography",
      title: "Study: Sahyadri Ranges & River Basins of Maharashtra",
      sessionType: "STUDY",
      scheduledMinutes: 45,
      actualMinutes: 0,
      status: "MISSED",
    },
    {
      id: "ses_tpl_today_2",
      planId: db.studyPlans[0].id,
      userId,
      date: today,
      subjectId: "sub_geography",
      title: "Daily PYQ Archive + 40 MCQ Recall",
      sessionType: "PRACTICE",
      scheduledMinutes: 60,
      actualMinutes: 0,
      status: "PENDING",
    }
  );

  // Study History MUST exclude untouched auto-generated template blocks even in MYPREPMASTER_SUGGESTIONS mode
  const histRaw = getMpscStudyHistory(db, userId, {
    rangeMode: "weekly",
    date: today,
  });
  assert.equal(
    histRaw.summary.recordsCount,
    0,
    "Study History must never list untouched auto-generated Sahyadri/PYQ template rows"
  );

  // Switching to CUSTOM_SELF BEFORE adding tasks must also hide all untouched auto-template blocks & deadlines
  goal.dailyPlanningMode = "CUSTOM_SELF";
  const cmdCustomEmpty = getStudentCommandCentre(db, userId);
  assert.equal(
    cmdCustomEmpty.planOverview.chapterDeadlines.length,
    0,
    "CUSTOM_SELF mode must show 0 chapter deadlines before user creates daily tasks"
  );
  assert.equal(cmdCustomEmpty.fiveQuestions.missedBacklogCount, 0);

  // 2. Add a real Daily Study Task + a manual timer log + a COMPLETED session (legacy subjectId sub_pol -> maps to sub_polity)
  const taskCreated = createDailyStudyTasksForUser(db, userId, {
    examType: "GROUP_B",
    studyDate: today,
    subjectId: "sub_pol",
    subjectName: "Indian Constitution & Polity",
    chapterId: "ch_polity_real",
    chapterName: "Fundamental Rights",
    sessionName: "Morning",
    sessionStartTime: "06:00",
    sessionEndTime: "08:00",
    topics: [{ topicName: "Articles 14 to 18 Equality", durationMinutes: 60, priority: "HIGH" }],
  });
  const realTaskId = taskCreated.createdTasks[0].id;

  logManualDailyTaskEntry(db, userId, {
    taskTitle: "Indian Constitution & Polity: Articles 14 to 18 Equality",
    category: "STUDY_LEARNING",
    sourceType: "STUDY_PLAN",
    sourceRefId: realTaskId,
    date: today,
    startHm: "06:00",
    endHm: "07:30",
    notes: "Completed Article 14-18",
  });

  db.studySessions.push({
    id: "ses_real_completed",
    planId: db.studyPlans[0].id,
    userId,
    date: yesterday,
    subjectId: "sub_pol",
    chapterLabel: "Making of Constitution",
    title: "Constituent Assembly Notes",
    sessionType: "STUDY",
    scheduledMinutes: 60,
    actualMinutes: 60,
    status: "COMPLETED",
    completedAt: `${yesterday}T11:00:00.000Z`,
  });

  // 3. Switch to CUSTOM_SELF: untouched template sessions are immediately hidden from Command Centre/Analytics & pruned
  goal.dailyPlanningMode = "CUSTOM_SELF";
  const cmdCustom = getStudentCommandCentre(db, userId);
  assert.equal(cmdCustom.fiveQuestions.missedBacklogCount, 0, "CUSTOM_SELF must show 0 template backlog");
  assert.equal(cmdCustom.studySummary.planStats.missedBacklogSessions, 0);
  assert.equal(cmdCustom.planOverview.chapterDeadlines.length, 2, "Only real user chapters appear in chapterDeadlines");
  assert.ok(
    cmdCustom.planOverview.chapterDeadlines.some(
      (c) => c.chapterTitle === "Fundamental Rights" && c.plannedDate === today
    )
  );
  assert.ok(
    cmdCustom.planOverview.subjectAllocations.some(
      (sa) => sa.subjectId === "sub_polity" && sa.loggedHoursTillDate > 0
    ),
    "Legacy sub_pol logs map cleanly into canonical sub_polity logged hours"
  );

  // Study History shows ONLY the 1 DailyTask + 1 Completed real session + 1 Timer Log (0 template spam!)
  const histReal = getMpscStudyHistory(db, userId, {
    rangeMode: "weekly",
    date: today,
  });
  assert.equal(histReal.summary.recordsCount, 2);
  assert.equal(histReal.summary.sessionsCount, 1);

  // Prune removes untouched auto-generated template blocks while keeping completed & task-linked sessions intact
  const prunedCount = pruneAutoTemplateSessionsInDraft(db, userId);
  assert.ok(prunedCount >= 2, "Prune removes untouched auto-template rows");
  assert.ok(
    db.studySessions.some((s) => s.id === "ses_real_completed" && s.status === "COMPLETED"),
    "Completed study history must remain untouched"
  );

  // Admin purge also cleans stale CUSTOM_SELF template sessions safely
  db.studySessions.push({
    id: "ses_tpl_leftover_admin",
    planId: db.studyPlans[0].id,
    userId,
    date: yesterday,
    title: "Study: Leftover Template Block",
    sessionType: "STUDY",
    scheduledMinutes: 45,
    actualMinutes: 0,
    status: "MISSED",
  });
  const purgeRes = purgeDemoAndDummyArtifactsInDraft(
    db,
    { id: "adm_1", email: "owner@gmail.com", role: "super_admin" },
    { removeDummyPayments: true }
  );
  assert.equal(purgeRes.templateSessionsRemoved, 1);
});

test("70. Admin Overview & Complete Ayushi Aim User Inspector expose syllabus progress, custom/monthly history & user summary", () => {
  const db = createSeedData({ includeDemoData: false });
  const nowIso = new Date().toISOString();
  const adminId = "usr_adm_70";
  const studentId = "usr_ayushi_70";

  db.users.push(
    {
      id: adminId,
      fullName: "Platform Owner",
      email: "owner70@gmail.com",
      passwordHash: "hash",
      role: "super_admin",
      planCode: "PRO",
      moduleAccess: "BOTH",
      status: "active",
      emailVerified: true,
      onboardingCompleted: true,
      preferredLanguage: "EN",
      timezone: "Asia/Kolkata",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: studentId,
      fullName: "Ayushi Student",
      email: "ayushi70@gmail.com",
      passwordHash: "hash",
      role: "student",
      planCode: "PRO",
      moduleAccess: "AYUSHI_ONLY",
      status: "active",
      emailVerified: true,
      onboardingCompleted: true,
      preferredLanguage: "EN",
      timezone: "Asia/Kolkata",
      createdAt: nowIso,
      updatedAt: nowIso,
    }
  );

  saveStudentAyushiExams(db, studentId, [
    { examId: "ayex_norcet", isPrimary: true, targetExamDate: "2027-04-15" },
  ]);

  const subRes = executeStudentSyllabusAction(db, studentId, {
    action: "create-subject",
    examId: "ayex_norcet",
    name: "Anatomy & Physiology",
  });
  assert.ok("subject" in subRes && subRes.subject);
  const chapRes = executeStudentSyllabusAction(db, studentId, {
    action: "create-chapter",
    subjectId: subRes.subject.id,
    name: "Cardiovascular System",
  });
  assert.ok("chapter" in chapRes && chapRes.chapter);
  const topRes = executeStudentSyllabusAction(db, studentId, {
    action: "create-topic",
    chapterId: chapRes.chapter.id,
    name: "Cardiac Cycle & ECG",
  });
  assert.ok("topic" in topRes && topRes.topic);

  executeStudentSyllabusAction(db, studentId, {
    action: "update-topic-status",
    topicId: topRes.topic.id,
    status: "COMPLETED",
    notes: "Mastered PQRST wave intervals",
  });

  // Two study records: one from 12 days ago (monthly window) and one today
  const today = "2027-01-01";
  const oldDate = "2026-12-20";
  const oldRec = createAyushiStudyRecord(db, studentId, {
    studyDate: oldDate,
    examId: "ayex_norcet",
    subjectId: subRes.subject.id,
    chapterId: chapRes.chapter.id,
    topicId: topRes.topic.id,
    topicName: "Cardiac Cycle & ECG",
    plannedMinutes: 60,
    studyMethod: "CONCEPT_STUDY",
  });
  assert.ok("record" in oldRec);
  executeAyushiTimerAction(db, studentId, {
    action: "manual",
    recordId: oldRec.record.id,
    actualMinutes: 90,
  });

  const todayRec = createAyushiStudyRecord(db, studentId, {
    studyDate: today,
    examId: "ayex_norcet",
    subjectId: subRes.subject.id,
    chapterId: chapRes.chapter.id,
    topicId: topRes.topic.id,
    topicName: "Cardiac Cycle & ECG",
    plannedMinutes: 45,
    studyMethod: "MCQ_PRACTICE",
  });
  assert.ok("record" in todayRec);
  executeAyushiTimerAction(db, studentId, {
    action: "manual",
    recordId: todayRec.record.id,
    actualMinutes: 45,
  });

  // 1. Admin Executive Overview includes live ayushiSummary & enriched user summary
  const overview = buildAdminOverviewData(db, { includeDemo: false });
  assert.equal(overview.ayushiSummary.enabledUsersCount, 2);
  assert.equal(overview.ayushiSummary.activeRecordsCount, 2);
  assert.equal(overview.ayushiSummary.totalStudyHours, 2.25);
  const studentSummary = overview.ayushiSummary.users.find((u) => u.id === studentId)!;
  assert.equal(studentSummary.ayushiHoursLogged, 2.25);
  assert.equal(studentSummary.ayushiRecordsCount, 2);
  assert.deepEqual(studentSummary.ayushiSelectedExams, ["NORCET"]);

  // 2. Complete Admin Ayushi Aim User Inspector exposes syllabusByExam, monthly/custom history, and analytics
  const snapMonthly = buildAdminStudentDashboardSnapshot(
    db,
    { id: adminId, email: "owner70@gmail.com", role: "super_admin" },
    studentId,
    {
      date: today,
      historyRangeMode: "monthly",
      ayushiExamId: "ayex_norcet",
    }
  );
  assert.ok(!("error" in snapMonthly));
  assert.equal(snapMonthly.ayushi.totalAyushiRecordsCount, 2);
  assert.equal(snapMonthly.ayushi.recentHistory.summary.recordsCount, 2);
  assert.equal(snapMonthly.ayushi.syllabusByExam.length, 1);
  assert.equal(snapMonthly.ayushi.syllabusByExam[0].stats.completedTopics, 1);
  assert.equal(snapMonthly.ayushi.syllabusByExam[0].stats.completionPct, 100);
  assert.equal(snapMonthly.ayushi.selectableSubjects.length, 1);
  assert.ok(snapMonthly.ayushi.analytics.dailySeries.length >= 2);
  assert.ok(snapMonthly.ayushi.analytics.examHours.some((e) => e.actualHours === 2.25));
  assert.ok(snapMonthly.ayushi.analytics.studyMethods.length === 2);
  assert.ok(
    snapMonthly.selectableUsers.some(
      (u) => u.id === studentId && u.ayushiRecordsCount === 2 && u.ayushiHoursLogged === 2.25
    )
  );
});
