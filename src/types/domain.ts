export type UserRole = "student" | "content_editor" | "ai_reviewer" | "super_admin";
export type ModuleAccess = "MPSC_ONLY" | "AYUSHI_ONLY" | "BOTH";
export type AccountStatus = "active" | "suspended" | "deleted";
export type LanguagePref = "EN" | "HI" | "MR" | "BOTH";
export type ExamGroup = "GROUP_B" | "GROUP_C" | "BOTH";
export type ExamStage = "PRELIMS" | "MAINS_1" | "MAINS_2";
export type ContentLifecycle =
  | "DRAFT"
  | "UNDER_REVIEW"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "PUBLISHED"
  | "RETIRED"
  | "ARCHIVED";
export type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";
export type PlanCode =
  | "FREE"
  | "STARTER"
  | "AI_COACH"
  | "PRO"
  | "PREMIUM"
  | "AI_PREMIUM";
export type PrepLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type GoalFilterType =
  | "COMPLETE_SYLLABUS"
  | "SCORE_80_PLUS"
  | "BALANCED_EXAM_READY"
  | "FAST_TRACK_REVISION"
  | "TOP_RANK_INTENSIVE";
export type GoalPlanOptionStrategy =
  | "RECOMMENDED_OPTIMAL"
  | "ACCELERATED_SPRINT"
  | "ACCURACY_MOCK_HEAVY"
  | "STEADY_SUSTAINABLE"
  | "WEEKEND_BOOSTER";
export type RoutineMode = "DETAILED_24H" | "QUICK_CURATED";
export type DailyPlanningMode = "CUSTOM_SELF" | "MYPREPMASTER_SUGGESTIONS";
export type DailyTaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type DailyTaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface StudySessionWindow {
  sessionName: string;
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  durationMinutes: number;
}
export type RoutineTemplateId =
  | "EARLY_BIRD"
  | "NIGHT_OWL"
  | "WORKING_PRO"
  | "COLLEGE_STUDENT"
  | "FULL_TIME_ASPIRANT";
export type RoutineActivityCategory =
  | "SLEEP"
  | "WAKE_UP"
  | "FRESH_BATH"
  | "BATH_READY"
  | "BREAKFAST"
  | "LUNCH"
  | "DINNER"
  | "COOKING"
  | "WORK"
  | "COLLEGE"
  | "GYM"
  | "EXERCISE"
  | "SPORTS"
  | "COMMUTE"
  | "HOUSEHOLD"
  | "FAMILY_TIME"
  | "PERSONAL_TIME"
  | "ENTERTAINMENT"
  | "SOCIAL"
  | "RELIGIOUS"
  | "STUDY_LEARNING"
  | "OTHER"
  | "MEALS"
  | "GYM_SPORTS"
  | "COOKING_CHORES"
  | "PERSONAL";
export type WorkSituation =
  | "FULL_TIME_STUDENT"
  | "PART_TIME_JOB"
  | "FULL_TIME_JOB"
  | "FULL_TIME_PREP";

export interface CorrectionEntry {
  date: string;
  editorEmail: string;
  summary: string;
}

export interface WeeklyAvailability {
  mon: number;
  tue: number;
  wed: number;
  thu: number;
  fri: number;
  sat: number;
  sun: number;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  emailVerified: boolean;
  onboardingCompleted?: boolean;
  status: AccountStatus;
  preferredLanguage: LanguagePref;
  timezone?: string;
  mfaEnabled?: boolean;
  planCode: PlanCode;
  moduleAccess?: ModuleAccess;
  lastLoginAt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PendingRegistrationData {
  fullName: string;
  passwordHash: string;
  planCode: PlanCode;
}

export interface OtpVerification {
  id: string;
  email: string;
  channel?: "EMAIL";
  otpHash: string;
  purpose: "verify_email" | "reset_password" | "login_otp";
  pendingRegistration?: PendingRegistrationData;
  expiresAt: string;
  attempts: number;
  lastSentAt: string;
  consumedAt?: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent?: string;
  ipAddress?: string;
  lastActiveAt?: string;
  expiresAt: string;
  revokedAt?: string;
  createdAt: string;
}

export interface UserConsent {
  id: string;
  userId: string;
  essential: boolean;
  analytics: boolean;
  aiMemory: boolean;
  marketing: boolean;
  updatedAt: string;
}

export interface Post {
  id: string;
  name: string;
  nameMr: string;
  code: string;
  examGroup: "GROUP_B" | "GROUP_C";
  description: string;
  eligibilityRef: string;
  notificationRef: string;
  mainsPaper2Focus?: string;
  status: "ACTIVE" | "ARCHIVED";
}

export interface Exam {
  id: string;
  name: string;
  code: string;
  examGroup: "GROUP_B" | "GROUP_C";
  applicablePostIds: string[];
  stage: ExamStage;
  paperCode?: string;
  notificationYear: number;
  syllabusVersionId: string;
  questionCount: number;
  durationMinutes: number;
  totalMarks: number;
  negativeMarkingRatio: number;
  effectiveDate?: string;
  patternVersion?: number;
  languages: ("EN" | "HI" | "MR")[];
  status: "ACTIVE" | "ARCHIVED";
}

export interface SyllabusVersion {
  id: string;
  name: string;
  examGroup: "GROUP_B" | "GROUP_C";
  postIds: string[];
  stage: ExamStage;
  notificationYear: number;
  sourceDocument: string;
  sourceUrl: string;
  effectiveDate: string;
  changeSummary?: string;
  authorName?: string;
  reviewerName?: string;
  lastReviewedAt?: string;
  verificationStatus: "VERIFIED" | "PENDING";
  publicationStatus: ContentLifecycle;
  createdAt: string;
}

export interface Subject {
  id: string;
  nameEn: string;
  nameMr: string;
  slug: string;
  description: string;
  color: string;
  order: number;
  status: ContentLifecycle;
}

export interface Chapter {
  id: string;
  subjectId: string;
  titleEn: string;
  titleMr: string;
  order: number;
  estimatedMinutes: number;
  status: ContentLifecycle;
}

export interface Topic {
  id: string;
  chapterId: string;
  subjectId: string;
  canonicalCode?: string;
  titleEn: string;
  titleMr: string;
  summaryEn: string;
  summaryMr: string;
  objectivesEn: string[];
  notesEn: string;
  notesMr: string;
  importantFactsEn: string[];
  importantFactsMr: string[];
  examplesEn: string[];
  prerequisites?: string[];
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  order: number;
  version?: number;
  authorName?: string;
  reviewerName?: string;
  sourceName?: string;
  sourceUrl?: string;
  lastReviewedAt?: string;
  reviewNotes?: string;
  retirementReason?: string;
  correctionHistory?: CorrectionEntry[];
  status: ContentLifecycle;
}

export interface SyllabusMapping {
  id: string;
  syllabusVersionId: string;
  topicId: string;
  postId?: string;
  paperCode?: string;
  officialText?: string;
  mappingType?: "CORE" | "POST_SPECIFIC" | "OPTIONAL";
  weightage: number;
  isRequired: boolean;
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  chapterId?: string;
  topicId?: string;
  language: LanguagePref;
  resourceType:
    | "PDF_NOTES"
    | "CHAPTER_SUMMARY"
    | "IMAGE"
    | "VIDEO_LINK"
    | "AUDIO"
    | "WORKSHEET"
    | "REFERENCE_DOC";
  fileUrl: string;
  fileSizeKb?: number;
  accessLevel: PlanCode;
  uploadedBy: string;
  authorName?: string;
  reviewerName?: string;
  sourceName?: string;
  sourceUrl?: string;
  lastReviewedAt?: string;
  version?: number;
  verificationStatus: "VERIFIED" | "PENDING";
  publicationStatus: ContentLifecycle;
  publishedAt?: string;
}

export type SubjectProficiencyRating = "NOT_STARTED" | "WEAK" | "AVERAGE" | "GOOD";

export interface ArchitectStudentProfile {
  // Section A – Student Profile (no caste/religion/sensitive IDs)
  fullName?: string;
  age?: number;
  state?: string;
  districtOrCity?: string;
  highestQualification?: string;
  employmentStatus?: string;
  bilingualNeeded?: boolean;
  // Section B – Examination Details
  targetYear?: number;
  attemptNumber?: "FIRST" | "SECOND" | "THIRD" | "OTHER";
  targetStages?: string[];
  appearedPreviously?: boolean;
  clearedPreviousStage?: boolean;
  syllabusCompletedBefore?: "YES" | "PARTIALLY" | "NO";
  mainPreparationGoal?: "COMPLETE_SYLLABUS" | "IMPROVE_SCORE" | "REVISION" | "MOCK_TESTS";
  // Section C – Preparation History
  prepStartMonth?: string;
  seriousMonths?: number;
  joinedCoaching?: boolean;
  independentStudy?: boolean;
  completedSubjectIds?: string[];
  pyqFrequency?: "REGULARLY" | "SOMETIMES" | "NEVER";
  mocksAttemptedCount?: number;
  averageMockScore?: number | null;
  maintainsHandwrittenNotes?: boolean;
  biggestProblems?: string[];
  // Section D – Daily Availability & Commitments
  wakeUpTime?: string; // HH:MM
  sleepTime?: string; // HH:MM
  currentlyWorking?: boolean;
  workHoursStart?: string; // HH:MM
  workHoursEnd?: string; // HH:MM
  weekdaysAvailable?: string[];
  weekendAvailability?: "YES" | "PARTIALLY" | "NO";
  lighterWeekends?: boolean;
  wantsBufferDay?: boolean;
  householdMinutes?: number;
  preferredBreaksCount?: number;
  // Section F – Resources Checklist & Student Additions
  resourcesChecklist?: {
    textbooks?: boolean;
    coachingNotes?: boolean;
    pdfs?: boolean;
    videos?: boolean;
    onlineMocks?: boolean;
    pyqAccess?: boolean;
    wantMyPrepMasterMaterial?: boolean;
    wantAiRevisionNotes?: boolean;
    wantDailyCurrentAffairs?: boolean;
    wantDownloadableNotes?: boolean;
  };
  customResources?: Array<{ title: string; verificationStatus: "STUDENT_ADDED_UNVERIFIED" | "ADMIN_VERIFIED" }>;
  // Section G & H – Learning Preferences & Personal Targets
  learningStyle?: "READING" | "VIDEOS" | "PRACTICE" | "MIXED";
  revisionFrequency?: "DAILY" | "WEEKLY" | "ADAPTIVE";
  dailyMcqTarget?: number;
  wantsDailyQuizzes?: boolean;
  wantsWeeklyMockTests?: boolean;
  wantsAiExplanations?: boolean;
  remindersEnabled?: boolean;
  reminderTime?: string;
  targetScoreBenchmark?: number;
  whyExamSelected?: string;
  biggestChallenge?: string;
  missSessionCause?: string;
  consistentDaysPerWeek?: number;
  preferredRestDay?: string;
  priorityFocus?: "SYLLABUS_COMPLETION" | "REVISION" | "BALANCED";
  planReviewCadence?: "DAILY" | "WEEKLY";
}

export interface ArchitectCoursePhase {
  phaseNo: number;
  title: string;
  objective: string;
  estimatedDays: number;
}

export interface ArchitectMonthlyTarget {
  monthNo: number;
  label: string;
  subjects: string[];
  targetChapters: number;
  targetSessions: number;
  targetMcqs: number;
  revisionBlocks: number;
  mockCount: number;
  backlogBufferHours: number;
}

export interface ArchitectWeeklySlot {
  day: string;
  mainSubject: string;
  secondarySubject: string;
  practiceType: string;
  plannedHours: number;
  slotSummary: string;
}

export interface ArchitectDailyTimeSlot {
  timeSlot: string;
  blockTitle: string;
  sessionType: "STUDY" | "REVISION" | "PRACTICE" | "REVIEW";
  minutes: number;
  purpose: string;
}

export interface ArchitectPlanReport {
  plan1CourseRoadmap: {
    totalMappedTopics: number;
    completedTopics: number;
    remainingTopics: number;
    estimatedRemainingHours: number;
    estimatedCompletionDate: string;
    isFeasibleWithinWindow: boolean;
    riskTopicsCount: number;
    feasibilityNote: string;
    phases: ArchitectCoursePhase[];
  };
  plan2ExamRoadmap: Array<{
    stage: string;
    windowLabel: string;
    milestone: string;
    isTentative: boolean;
  }>;
  plan3MonthlyTargets: ArchitectMonthlyTarget[];
  plan4WeeklyTimetable: ArchitectWeeklySlot[];
  plan5DailyTemplate: ArchitectDailyTimeSlot[];
  priorityFormulaNote: string;
  honestFeedbackSummary: string;
  distinctions: {
    confirmedOfficial: string[];
    studentReported: string[];
    measuredEvidence: string[];
    aiEstimates: string[];
  };
}

export interface PreparationAssessment {
  id: string;
  userId: string;
  examGroup: ExamGroup;
  targetPostIds: string[];
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unattempted: number;
  accuracyPct: number;
  timeSpentSeconds: number;
  subjectBreakdown: Array<{
    subjectId: string;
    subjectName: string;
    correct: number;
    total: number;
    accuracyPct: number;
    selfConfidenceRating: number; // 1..5
    confidenceGapNote: string;
  }>;
  weakTopicIds: string[];
  createdAt: string;
}

export interface PlanAdjustmentLog {
  id: string;
  userId: string;
  planId: string;
  planVersion: number;
  triggerReason: string;
  summary: string;
  createdAt: string;
}

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface AvailabilitySlot {
  id: string;
  startHm: string; // e.g. "06:00"
  endHm: string;   // e.g. "08:30"
  label?: string;
}

export interface StudentCommitment {
  id: string;
  userId: string;
  title: string;
  category: RoutineActivityCategory;
  customCategory?: string;
  days: DayKey[];
  startHm: string;
  endHm: string;
  flexibility?: "FIXED" | "FLEXIBLE";
  recurrence?: "DAILY" | "WEEKDAYS" | "WEEKENDS" | "CUSTOM";
  description?: string;
  isRecurring: boolean;
  createdAt: string;
}

export interface StudentAvailability {
  id: string;
  userId: string;
  routineMode?: RoutineMode;
  selectedTemplateId?: RoutineTemplateId;
  unallocatedUsagePct?: number; // 0..100 comfortable % of unassigned 24h time
  weeklySlots: Record<DayKey, AvailabilitySlot[]>;
  weeklyHolidays: DayKey[];
  unavailableDates: string[]; // YYYY-MM-DD
  preferredSessionMinutes: number;
  breakMinutes: number;
  maxDailyHours: number;
  preferredLanguage: LanguagePref;
  updatedAt: string;
}

export interface RoutineTemplate {
  id: RoutineTemplateId;
  name: string;
  tagline: string;
  badge: string;
  studyHoursPerDay: number;
  weeklyStudyHours: number;
  availableSlotsSummary: string[];
  learningRevisionDistribution: string;
  restDaysLabel: string;
  expectedWorkloadNote: string;
  maxDailyHours: number;
  preferredSessionMinutes: number;
  breakMinutes: number;
  unallocatedUsagePct: number;
  weeklyHolidays: DayKey[];
  commitments: Omit<StudentCommitment, "id" | "userId" | "createdAt">[];
}

export interface PreparationTimeBreakdown {
  conceptLearningHours: number;
  chapterCompletionHours: number;
  practiceQuestionsHours: number;
  previousYearQuestionsHours: number;
  revisionHours: number;
  mockTestsHours: number;
  mockTestAnalysisHours: number;
  weakTopicImprovementHours: number;
  bufferHours: number;
  totalEstimatedHours: number;
  remainingTopicsCount: number;
  explanationNotes: string[];
}

export type FeasibilityStatus =
  | "ACHIEVABLE"
  | "ACHIEVABLE_WITH_ADJUSTMENTS"
  | "AT_RISK"
  | "NOT_CURRENTLY_FEASIBLE";

export interface FeasibilityReport {
  status: FeasibilityStatus;
  label: string;
  startDate: string;
  targetExamDate: string;
  totalDays: number;
  activeStudyDays: number;
  totalRequiredHours: number;
  totalAvailableHours: number;
  timeDeficitHours: number;
  additionalHoursNeededPerWeek: number;
  priorityTopicsToFocus: Array<{ topicId: string; title: string; subjectName: string; hoursNeeded: number }>;
  alternativeStrategies: string[];
  honestSummary: string;
}

export interface UserGoal {
  id: string;
  userId: string;
  examGroup: ExamGroup;
  targetPostIds: string[];
  preparationLevel: PrepLevel;
  durationMonths: number;
  dailyHours: number;
  weeklyAvailability?: WeeklyAvailability;
  preferredWindows?: ("MORNING" | "AFTERNOON" | "EVENING" | "NIGHT")[];
  commuteMinutes?: number;
  preferredSessionMinutes?: number;
  unavailableDates?: string[];
  subjectConfidence?: Record<string, number>;
  subjectRatings?: Record<string, SubjectProficiencyRating>;
  architectProfile?: ArchitectStudentProfile;
  latestAssessmentId?: string;
  goalFilter?: GoalFilterType;
  selectedPlanOptionKey?: GoalPlanOptionStrategy;
  routineMode?: RoutineMode;
  dailyPlanningMode?: DailyPlanningMode;
  preferredStudySessions?: StudySessionWindow[];
  systemRecommendedDailyHours?: number;
  targetAccuracyPct?: number;
  preferredLanguage: LanguagePref;
  workSituation: WorkSituation;
  targetExamDate?: string;
  isConfirmedOfficialDate: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudyPlan {
  id: string;
  userId: string;
  goalId: string;
  version: number;
  planOptionKey?: GoalPlanOptionStrategy;
  planTitle?: string;
  goalFilter?: GoalFilterType;
  syllabusVersionIds?: string[];
  startDate: string;
  endDate: string;
  totalDays: number;
  dailyTargetMinutes: number;
  weeklyHours?: number;
  sharedTopicsCount?: number;
  uniqueTopicsCount?: number;
  assumptions?: string[];
  tradeOffs?: string[];
  timeBreakdown?: PreparationTimeBreakdown;
  feasibilityReport?: FeasibilityReport;
  architectReport?: ArchitectPlanReport;
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED";
  createdAt: string;
}

export interface GoalAnalysisSummary {
  goalFilter: GoalFilterType;
  targetAccuracyPct: number;
  remainingTopics: number;
  totalMappedTopics: number;
  estimatedRequiredTotalHours: number;
  maxSafeFreeHoursPerDay: number;
  userEnteredDailyHours: number;
  systemRecommendedDailyHours: number;
  recommendedDurationMonths: number;
  baselineAccuracyPct: number | null;
  weakSubjectsCount: number;
  analysisHeadline: string;
  analysisReasons: string[];
}

export interface RecommendedPlanOption {
  optionKey: GoalPlanOptionStrategy;
  title: string;
  badge: string;
  tagline: string;
  recommendedDailyHours: number;
  recommendedDurationMonths: number;
  weeklyHours: number;
  morningHoursPerWeek?: number;
  afternoonHoursPerWeek?: number;
  eveningHoursPerWeek?: number;
  dailyMcqTarget: number;
  weeklyMockCount: number;
  allocationSplit: {
    learnPct: number;
    revisePct: number;
    practicePct: number;
  };
  estimatedCompletionDate?: string;
  feasibilityStatus?: FeasibilityStatus;
  feasibilityLabel: string;
  whyRecommended: string;
  advantages?: string[];
  tradeOffs?: string[];
  plan: StudyPlan;
  sessionsCount: number;
  sampleSessions: StudySession[];
}

export interface StudySession {
  id: string;
  planId: string;
  userId: string;
  date: string; // YYYY-MM-DD
  dailyTaskId?: string;
  topicId?: string;
  subjectId?: string;
  chapterLabel?: string;
  title: string;
  sessionType: "STUDY" | "REVISION" | "PRACTICE" | "MOCK";
  scheduledMinutes: number;
  actualMinutes: number;
  scheduledWindow?: string;
  plannedTimeSlot?: string;
  targetMcqs?: number;
  taskStatus?:
    | "NOT_STARTED"
    | "IN_PROGRESS"
    | "LEARNING_COMPLETED"
    | "PRACTICE_COMPLETED"
    | "MASTERED";
  priorityScore?: number;
  priorityReason?: string;
  completionOutcome?: "YES" | "PARTIAL" | "NO";
  understandingRating?: number; // 1..5
  questionsAttempted?: number;
  correctAnswers?: number;
  incorrectAnswers?: number;
  revisionRequired?: boolean;
  difficultyNotes?: string;
  nextStudyFocus?: string;
  isManual?: boolean;
  status: "PENDING" | "COMPLETED" | "MISSED";
  notes?: string;
  clientSessionToken?: string;
  completedAt?: string;
}

export interface PlanProposalChange {
  sessionId?: string;
  action: "RESCHEDULE" | "DEFER" | "ADD";
  title: string;
  fromDate?: string;
  toDate?: string;
  minutes: number;
  topicId?: string;
  subjectId?: string;
  sessionType?: "STUDY" | "REVISION" | "PRACTICE" | "MOCK";
}

export interface PlanProposal {
  id: string;
  userId: string;
  planId?: string;
  planVersion?: number;
  recoverySignature?: string;
  kind: "RECOVERY" | "AI_SUGGESTION" | "SYLLABUS_MIGRATION";
  title: string;
  reason: string;
  summary: string;
  movedCount: number;
  protectedCount: number;
  deferredCount: number;
  isMinimumViable: boolean;
  tradeOffs: string[];
  proposedChanges: PlanProposalChange[];
  status: "PENDING" | "APPROVED" | "DECLINED";
  createdAt: string;
  resolvedAt?: string;
}

export interface EveningCheckin {
  id: string;
  userId: string;
  date: string;
  completedCount: number;
  missedCount: number;
  energyLevel: 1 | 2 | 3 | 4 | 5;
  blocker?: string;
  note?: string;
  createdAt: string;
}

export type TopicMasteryStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "LEARNING_COMPLETED"
  | "PRACTICE_COMPLETED"
  | "REVISED"
  | "MASTERED"
  | "COMPLETED"
  | "NEEDS_REVISION";

export interface TopicProgress {
  id: string;
  userId: string;
  topicId: string;
  chapterId: string;
  subjectId: string;
  status: TopicMasteryStatus;
  timeSpentMinutes: number;
  practiceAttemptsCount?: number;
  practiceAccuracyPct?: number;
  lastActivityAt: string;
  completedAt?: string;
}

export interface MistakeLog {
  id: string;
  userId: string;
  subjectId: string;
  topicId?: string;
  questionId?: string;
  questionText: string;
  wrongAnswer: string;
  correctAnswer: string;
  reason: string;
  resolved: boolean;
  createdAt: string;
}

export type RecallRating = "AGAIN" | "HARD" | "GOOD" | "EASY";

export interface RevisionHistoryEntry {
  reviewedAt: string;
  recallRating: RecallRating;
  confidence: number;
  accuracyPercent: number;
  nextIntervalDays: number;
}

export interface RevisionSchedule {
  id: string;
  userId: string;
  topicId: string;
  sourceType?: "TOPIC" | "QUESTION" | "NOTE" | "FLASHCARD";
  sourceRefId?: string;
  stageIndex: number; // 0..5 -> 1,3,7,15,30,60 days
  intervalDays: number;
  nextDueDate: string; // YYYY-MM-DD
  lastReviewedAt?: string;
  lastAccuracy?: number;
  lastRecallRating?: RecallRating;
  lastConfidence?: number;
  paused?: boolean;
  reviewHistory?: RevisionHistoryEntry[];
  status: "DUE" | "UPCOMING" | "COMPLETED";
}

export type QuestionType =
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE"
  | "TRUE_FALSE"
  | "MATCH_FOLLOWING"
  | "STATEMENT_BASED"
  | "PASSAGE_BASED"
  | "NUMERICAL";

export type QuestionSource =
  | "OFFICIAL_PYQ"
  | "ADMIN_CREATED"
  | "AI_GENERATED"
  | "THIRD_PARTY";

export interface QuestionOption {
  id: string;
  textEn: string;
  textMr: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  textEn: string;
  textMr: string;
  options: QuestionOption[];
  correctOptionIds: string[];
  explanationEn: string;
  explanationMr: string;
  subjectId: string;
  chapterId?: string;
  topicId?: string;
  examGroup: "GROUP_B" | "GROUP_C" | "BOTH";
  stage: ExamStage;
  difficulty: DifficultyLevel;
  sourceType: QuestionSource;
  year?: number;
  paperName?: string;
  authorName?: string;
  reviewerName?: string;
  sourceUrl?: string;
  answerKeyVersion?: string;
  lastReviewedAt?: string;
  correctionHistory?: CorrectionEntry[];
  verificationStatus: "VERIFIED" | "PENDING";
  publicationStatus: ContentLifecycle;
}

export interface Test {
  id: string;
  title: string;
  testType:
    | "TOPIC_TEST"
    | "CHAPTER_TEST"
    | "SUBJECT_TEST"
    | "SECTIONAL_TEST"
    | "PRELIMS_MOCK"
    | "MAINS_MOCK"
    | "PYQ_PAPER"
    | "WEEKLY_TEST";
  examGroup: "GROUP_B" | "GROUP_C" | "BOTH";
  postId?: string;
  stage: ExamStage;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  positiveMark: number;
  negativeMark: number;
  scoringRuleVersion?: string;
  questionIds: string[];
  languages: ("EN" | "MR")[];
  accessLevel: PlanCode;
  instructions: string;
  publicationStatus: ContentLifecycle;
}

export type MistakeType =
  | "CONCEPTUAL"
  | "MEMORY"
  | "CALCULATION"
  | "MISREAD"
  | "TIME_MANAGEMENT";

export interface AttemptAnswer {
  questionId: string;
  selectedOptionIds: string[];
  markedForReview: boolean;
  timeSpentSec: number;
  confidence?: number;
  mistakeType?: MistakeType;
}

export interface TestAttempt {
  id: string;
  testId: string;
  userId: string;
  idempotencyKey?: string;
  scoringRuleVersion?: string;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "AUTO_SUBMITTED";
  answers: AttemptAnswer[];
  score: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracy: number;
  subjectBreakdown: Array<{
    subjectId: string;
    subjectName: string;
    total: number;
    correct: number;
    incorrect: number;
    accuracy: number;
  }>;
}

export interface MainsQuestion {
  id: string;
  examGroup: "GROUP_B" | "GROUP_C" | "BOTH";
  postId?: string;
  subjectId: string;
  topicId?: string;
  questionEn: string;
  questionMr: string;
  maxMarks: number;
  wordLimit: number;
  timeGuidanceMinutes?: number;
  rubricCriteria: string[];
  modelAnswerEn: string;
  modelAnswerMr: string;
  publicationStatus: ContentLifecycle;
}

export interface MainsSubmission {
  id: string;
  questionId: string;
  userId: string;
  answerText: string;
  wordCount: number;
  estimatedScore: number;
  maxMarks: number;
  feedback: {
    relevance: string;
    introduction: string;
    structure: string;
    factsAndExamples: string;
    conclusion: string;
    clarity: string;
    completeness: string;
    disclaimer: string;
  };
  flaggedForReview: boolean;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  itemType: "TOPIC" | "QUESTION" | "RESOURCE" | "PYQ" | "CURRENT_AFFAIRS" | "FLASHCARD";
  itemId: string;
  title: string;
  subtitle?: string;
  href?: string;
  createdAt: string;
}

export interface StudentNote {
  id: string;
  userId: string;
  topicId?: string;
  subjectId?: string;
  title: string;
  content: string;
  language: LanguagePref;
  updatedAt: string;
}

export interface Flashcard {
  id: string;
  userId: string;
  topicId?: string;
  subjectId?: string;
  front: string;
  back: string;
  source: "USER" | "AI";
  createdAt: string;
}

export interface AiContentReview {
  id: string;
  kind: "QUESTION" | "SUMMARY" | "FLASHCARD" | "TRANSLATION";
  topicId?: string;
  subjectId?: string;
  title: string;
  payloadJson: string;
  status: "GENERATED" | "UNDER_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "REJECTED" | "PUBLISHED";
  createdByUserId: string;
  reviewedByUserId?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiUsageLog {
  id: string;
  userId: string;
  feature: "TUTOR" | "SUMMARISE" | "QUIZ" | "FLASHCARDS" | "COACH" | "MAINS_EVAL";
  modelUsed?: string;
  estimatedTokens?: number;
  estimatedCostInr?: number;
  latencyMs?: number;
  promptPreview: string;
  createdAt: string;
}

export interface AiMemoryItem {
  id: string;
  userId: string;
  category: "GOAL" | "SCHEDULE" | "LEARNING" | "CONVERSATION";
  label: string;
  value: string;
  optIn: boolean;
  updatedAt: string;
  expiresAt?: string;
}

export interface AiFeedback {
  id: string;
  userId: string;
  feature: "TUTOR" | "SUMMARISE" | "QUIZ" | "FLASHCARDS" | "COACH" | "MAINS_EVAL";
  promptPreview: string;
  replyPreview: string;
  rating: "UP" | "DOWN";
  comment?: string;
  createdAt: string;
}

export interface CurrentAffair {
  id: string;
  titleEn: string;
  titleMr: string;
  summaryEn: string;
  summaryMr: string;
  bodyEn: string;
  bodyMr: string;
  category:
    | "MAHARASHTRA"
    | "NATIONAL"
    | "INTERNATIONAL"
    | "ECONOMY"
    | "SCIENCE_TECH"
    | "ENVIRONMENT"
    | "SCHEMES"
    | "AWARDS";
  digestType: "DAILY" | "WEEKLY" | "MONTHLY";
  examRelevance?: string[];
  sourceName: string;
  sourceUrl: string;
  eventDate?: string;
  publishedDate: string;
  expiryDate?: string;
  linkedQuestionIds: string[];
  publicationStatus: ContentLifecycle;
}

export interface SubscriptionPlan {
  id: string;
  code: PlanCode;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  dailyQuestionLimit: number;
  aiMonthlyQuota: number;
  features: string[];
  isActive: boolean;
}

export interface Subscription {
  id: string;
  userId: string;
  planCode: PlanCode;
  billingCycle: "MONTHLY" | "ANNUAL";
  status: "ACTIVE" | "CANCELLED" | "EXPIRED";
  startedAt: string;
  expiresAt: string;
  autoRenew: boolean;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  planCode: PlanCode;
  billingCycle: "MONTHLY" | "ANNUAL";
  amountInr: number;
  orderId: string;
  paymentId?: string;
  idempotencyKey?: string;
  invoiceNumber?: string;
  gateway?: "RAZORPAY" | "ADMIN_GRANT" | "DUMMY";
  paymentMethod?: "UPI" | "CARD" | "NETBANKING" | "WALLET" | "FREE";
  paymentDetailsLabel?: string;
  failureReason?: string;
  paidAt?: string;
  signatureVerified: boolean;
  processedWebhookEvents?: string[];
  status: "CREATED" | "PAID" | "FAILED" | "REFUNDED";
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type:
    | "STUDY_REMINDER"
    | "MISSED_SESSION"
    | "REVISION_DUE"
    | "TEST_RESULT"
    | "SUBSCRIPTION"
    | "CONTENT_UPDATE"
    | "SUPPORT_UPDATE";
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreference {
  userId: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
  dailyStudyReminder: boolean;
  revisionDueReminder: boolean;
  currentAffairsDigest: boolean;
  quietHoursEnabled?: boolean;
  quietStart?: string;
  quietEnd?: string;
}

export interface SupportTicketResponse {
  id: string;
  authorEmail: string;
  authorRole: UserRole;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  category: "CONTENT_ERROR" | "TECHNICAL" | "BILLING" | "SUGGESTION";
  subject: string;
  description: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  responses: SupportTicketResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface PlatformSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  enabledLanguages: ("EN" | "HI" | "MR")[];
  maxUploadMb: number;
  aiDailyFreeLimit: number;
  maintenanceMode: boolean;
  disclaimerText: string;
}

export type DailyTimeEntrySource = "ROUTINE" | "STUDY_PLAN" | "CUSTOM";
export type DailyTimeEntryStatus = "RUNNING" | "PAUSED" | "COMPLETED";

export interface DailyTimeEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD in Asia/Kolkata (IST)
  taskTitle: string;
  category: RoutineActivityCategory;
  customCategory?: string;
  sourceType: DailyTimeEntrySource;
  sourceRefId?: string;
  plannedMinutes?: number;
  startedAtIso: string;
  pausedAtIso?: string;
  accumulatedSeconds?: number;
  endedAtIso?: string;
  durationSeconds: number;
  status: DailyTimeEntryStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomStudySubject {
  id: string;
  userId: string;
  nameEn: string;
  nameMr?: string;
  slug: string;
  color?: string;
  createdAt: string;
}

export interface CustomStudyChapter {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  titleEn: string;
  titleMr?: string;
  createdAt: string;
}

export interface DailyStudyTask {
  id: string;
  userId: string;
  examType: string;
  studyDate: string; // YYYY-MM-DD (IST)
  subjectId: string;
  subjectName: string;
  isCustomSubject?: boolean;
  chapterId: string;
  chapterName: string;
  isCustomChapter?: boolean;
  topicName: string;
  topicId?: string;
  durationMinutes: number;
  actualMinutes?: number;
  sessionName: string;
  sessionStartTime: string;
  sessionEndTime: string;
  priority: DailyTaskPriority;
  status: DailyTaskStatus;
  source: "SELF_CREATED" | "MYPREPMASTER_SUGGESTED";
  notes?: string;
  idempotencyKey?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: User[];
  otpVerifications: OtpVerification[];
  sessions: SessionRecord[];
  consents: UserConsent[];
  posts: Post[];
  exams: Exam[];
  syllabusVersions: SyllabusVersion[];
  subjects: Subject[];
  chapters: Chapter[];
  topics: Topic[];
  syllabusMappings: SyllabusMapping[];
  resources: Resource[];
  userGoals: UserGoal[];
  studyPlans: StudyPlan[];
  studySessions: StudySession[];
  planProposals: PlanProposal[];
  eveningCheckins: EveningCheckin[];
  preparationAssessments?: PreparationAssessment[];
  planAdjustmentLogs?: PlanAdjustmentLog[];
  studentAvailabilities?: StudentAvailability[];
  studentCommitments?: StudentCommitment[];
  dailyTimeEntries?: DailyTimeEntry[];
  customSubjects?: CustomStudySubject[];
  customChapters?: CustomStudyChapter[];
  dailyStudyTasks?: DailyStudyTask[];
  mistakeLogs?: MistakeLog[];
  topicProgress: TopicProgress[];
  revisionSchedules: RevisionSchedule[];
  questions: Question[];
  tests: Test[];
  testAttempts: TestAttempt[];
  mainsQuestions: MainsQuestion[];
  mainsSubmissions: MainsSubmission[];
  bookmarks: Bookmark[];
  studentNotes: StudentNote[];
  flashcards: Flashcard[];
  aiContentReviews: AiContentReview[];
  aiUsageLogs: AiUsageLog[];
  aiMemory: AiMemoryItem[];
  aiFeedbacks: AiFeedback[];
  currentAffairs: CurrentAffair[];
  subscriptionPlans: SubscriptionPlan[];
  subscriptions: Subscription[];
  payments: PaymentRecord[];
  notifications: NotificationItem[];
  notificationPreferences: NotificationPreference[];
  supportTickets: SupportTicket[];
  featureFlags: FeatureFlag[];
  auditLogs: AuditLog[];
  platformSettings: PlatformSettings;
  ayushiExams: AyushiExam[];
  ayushiExamVariants: AyushiExamVariant[];
  ayushiSubjects: AyushiSubject[];
  ayushiChapters: AyushiChapter[];
  ayushiTopics: AyushiTopic[];
  ayushiUserExams: AyushiUserExam[];
  ayushiStudyRecords: AyushiStudyRecord[];
  ayushiStudySessionLogs: AyushiStudySessionLog[];
  ayushiTopicProgress: AyushiTopicProgress[];
}

export type AyushiStudyMethod =
  | "CONCEPT_STUDY"
  | "REVISION"
  | "MCQ_PRACTICE"
  | "MOCK_TEST"
  | "PYQ"
  | "NOTES_MAKING"
  | "OTHER";

export type AyushiTopicStatus =
  | "NOT_STARTED"
  | "PLANNED"
  | "IN_PROGRESS"
  | "STUDIED"
  | "REVISED"
  | "COMPLETED";

export type AyushiTimerState = "IDLE" | "RUNNING" | "PAUSED" | "STOPPED";

export interface AyushiExam {
  id: string;
  code: string;
  name: string;
  shortDescription?: string;
  hasVariants: boolean;
  syllabusVersion: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AyushiExamVariant {
  id: string;
  examId: string;
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AyushiSubject {
  id: string;
  examId: string;
  variantId?: string | null;
  userId?: string | null;
  name: string;
  code?: string;
  description?: string;
  isCustom?: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AyushiChapter {
  id: string;
  examId: string;
  variantId?: string | null;
  subjectId: string;
  userId?: string | null;
  name: string;
  description?: string;
  isCustom?: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AyushiTopic {
  id: string;
  examId: string;
  variantId?: string | null;
  subjectId: string;
  chapterId: string;
  userId?: string | null;
  name: string;
  description?: string;
  difficulty?: DifficultyLevel;
  isCustom?: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AyushiUserExam {
  id: string;
  userId: string;
  examId: string;
  variantId?: string | null;
  isPrimary: boolean;
  isActive: boolean;
  targetExamDate?: string;
  selectedAt: string;
  updatedAt: string;
}

export interface AyushiTopicProgress {
  id: string;
  userId: string;
  examId: string;
  variantId?: string | null;
  subjectId: string;
  chapterId: string;
  topicId: string;
  topicName: string;
  status: AyushiTopicStatus;
  totalActualSeconds: number;
  sessionsCount: number;
  lastStudiedAt?: string;
  completedAt?: string;
  notes?: string;
  updatedAt: string;
}

export interface AyushiStudyRecord {
  id: string;
  userId: string;
  studyDate: string; // YYYY-MM-DD (IST)
  examId: string;
  examName: string;
  variantId?: string | null;
  variantName?: string | null;
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterName: string;
  topicId?: string | null;
  topicName: string;
  isCustomTopic: boolean;
  plannedStartHm?: string;
  plannedEndHm?: string;
  plannedMinutes: number;
  actualSeconds: number;
  actualMinutes: number;
  studyMethod: AyushiStudyMethod;
  timerStatus: AyushiTimerState;
  activeSessionId?: string | null;
  completionStatus: Exclude<AyushiTopicStatus, "NOT_STARTED">;
  notes?: string;
  clientRequestToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AyushiStudySessionLog {
  id: string;
  userId: string;
  recordId: string;
  examId: string;
  variantId?: string | null;
  subjectId: string;
  chapterId: string;
  topicId?: string | null;
  topicName: string;
  studyDate: string; // YYYY-MM-DD (IST)
  studyMethod: AyushiStudyMethod;
  entryType: "TIMER" | "MANUAL";
  status: "RUNNING" | "PAUSED" | "COMPLETED";
  startedAt: string;
  lastResumedAt?: string | null;
  pausedAt?: string | null;
  endedAt?: string | null;
  accumulatedSeconds: number;
  durationSeconds: number;
  durationMinutes: number;
  notes?: string;
  clientSessionToken?: string;
  createdAt: string;
  updatedAt: string;
}
