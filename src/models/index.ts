import mongoose, { Schema } from "mongoose";

const UserSchema = new Schema(
  {
    userId: { type: String, index: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["student", "content_editor", "ai_reviewer", "super_admin"],
      default: "student",
    },
    emailVerified: { type: Boolean, default: false },
    onboardingCompleted: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "suspended", "deleted"], default: "active" },
    preferredLanguage: { type: String, enum: ["EN", "HI", "MR", "BOTH"], default: "BOTH" },
    timezone: String,
    mfaEnabled: { type: Boolean, default: false },
    planCode: {
      type: String,
      enum: ["FREE", "STARTER", "AI_COACH", "PRO", "PREMIUM", "AI_PREMIUM"],
      default: "FREE",
    },
    moduleAccess: {
      type: String,
      enum: ["MPSC_ONLY", "AYUSHI_ONLY", "BOTH"],
      default: "MPSC_ONLY",
    },
    lastLoginAt: Date,
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: Date,
  },
  { timestamps: true }
);

const OtpVerificationSchema = new Schema({
  otpId: { type: String, index: true },
  email: { type: String, required: true, index: true },
  channel: { type: String, enum: ["EMAIL"], default: "EMAIL" },
  otpHash: { type: String, required: true },
  purpose: { type: String, enum: ["verify_email", "reset_password", "login_otp"], required: true },
  pendingRegistration: {
    type: {
      fullName: String,
      passwordHash: String,
      planCode: String,
    },
    _id: false,
    default: undefined,
  },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, default: Date.now },
  consumedAt: Date,
});

const PostSchema = new Schema({
  name: { type: String, required: true },
  nameMr: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  examGroup: { type: String, enum: ["GROUP_B", "GROUP_C"], required: true },
  description: String,
  eligibilityRef: String,
  notificationRef: String,
  status: { type: String, enum: ["ACTIVE", "ARCHIVED"], default: "ACTIVE" },
});

const SyllabusVersionSchema = new Schema(
  {
    name: { type: String, required: true },
    examGroup: { type: String, enum: ["GROUP_B", "GROUP_C"], required: true },
    postIds: [{ type: String }],
    stage: { type: String, enum: ["PRELIMS", "MAINS_1", "MAINS_2"], required: true },
    notificationYear: { type: Number, required: true },
    sourceDocument: String,
    sourceUrl: String,
    effectiveDate: String,
    verificationStatus: { type: String, enum: ["VERIFIED", "PENDING"], default: "VERIFIED" },
    publicationStatus: {
      type: String,
      enum: ["DRAFT", "UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED", "PUBLISHED", "RETIRED", "ARCHIVED"],
      default: "DRAFT",
    },
  },
  { timestamps: true }
);

const SubjectSchema = new Schema({
  nameEn: { type: String, required: true },
  nameMr: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  color: String,
  order: { type: Number, default: 0 },
  status: { type: String, default: "PUBLISHED" },
});

const ChapterSchema = new Schema({
  subjectId: { type: String, required: true, index: true },
  titleEn: { type: String, required: true },
  titleMr: { type: String, required: true },
  order: { type: Number, default: 0 },
  estimatedMinutes: { type: Number, default: 60 },
  status: { type: String, default: "PUBLISHED" },
});

const TopicSchema = new Schema({
  chapterId: { type: String, required: true, index: true },
  subjectId: { type: String, required: true, index: true },
  titleEn: { type: String, required: true },
  titleMr: { type: String, required: true },
  summaryEn: String,
  summaryMr: String,
  objectivesEn: [String],
  notesEn: String,
  notesMr: String,
  importantFactsEn: [String],
  importantFactsMr: [String],
  examplesEn: [String],
  difficulty: { type: String, enum: ["EASY", "MEDIUM", "HARD"], default: "MEDIUM" },
  estimatedMinutes: { type: Number, default: 45 },
  order: { type: Number, default: 0 },
  status: { type: String, default: "PUBLISHED" },
});

const SyllabusMappingSchema = new Schema({
  syllabusVersionId: { type: String, required: true },
  topicId: { type: String, required: true },
  weightage: { type: Number, default: 1 },
  isRequired: { type: Boolean, default: true },
});
SyllabusMappingSchema.index({ syllabusVersionId: 1, topicId: 1 }, { unique: true });

const TopicProgressSchema = new Schema({
  userId: { type: String, required: true, index: true },
  topicId: { type: String, required: true },
  chapterId: { type: String, required: true },
  subjectId: { type: String, required: true },
  status: {
    type: String,
    enum: [
      "NOT_STARTED",
      "IN_PROGRESS",
      "LEARNING_COMPLETED",
      "PRACTICE_COMPLETED",
      "REVISED",
      "MASTERED",
      "COMPLETED",
      "NEEDS_REVISION",
    ],
    default: "NOT_STARTED",
  },
  timeSpentMinutes: { type: Number, default: 0 },
  practiceAttemptsCount: { type: Number, default: 0 },
  practiceAccuracyPct: Number,
  lastActivityAt: Date,
  completedAt: Date,
});
TopicProgressSchema.index({ userId: 1, topicId: 1 }, { unique: true });

const QuestionSchema = new Schema({
  type: { type: String, required: true },
  textEn: { type: String, required: true },
  textMr: { type: String, required: true },
  options: [{ id: String, textEn: String, textMr: String }],
  correctOptionIds: [String],
  explanationEn: String,
  explanationMr: String,
  subjectId: { type: String, index: true },
  chapterId: String,
  topicId: { type: String, index: true },
  examGroup: String,
  stage: String,
  difficulty: String,
  sourceType: {
    type: String,
    enum: ["OFFICIAL_PYQ", "ADMIN_CREATED", "AI_GENERATED", "THIRD_PARTY"],
  },
  year: Number,
  paperName: String,
  verificationStatus: String,
  publicationStatus: String,
});

const AuditLogSchema = new Schema({
  auditId: { type: String, index: true },
  actorId: String,
  actorEmail: String,
  actorRole: String,
  action: String,
  entityType: String,
  entityId: String,
  details: String,
  ipAddress: String,
  createdAt: { type: Date, default: Date.now },
});

const AiMemorySchema = new Schema({
  memoryId: { type: String, index: true },
  userId: { type: String, required: true, index: true },
  category: { type: String, enum: ["GOAL", "SCHEDULE", "LEARNING", "CONVERSATION"], required: true },
  label: String,
  value: String,
  optIn: { type: Boolean, default: true },
  updatedAt: { type: Date, default: Date.now },
  expiresAt: Date,
});

const SupportTicketSchema = new Schema(
  {
    ticketId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    userEmail: String,
    category: { type: String, enum: ["CONTENT_ERROR", "TECHNICAL", "BILLING", "SUGGESTION"] },
    subject: String,
    description: String,
    relatedEntityType: String,
    relatedEntityId: String,
    status: { type: String, enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"], default: "OPEN" },
    priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM" },
    responses: [{ authorEmail: String, authorRole: String, message: String, createdAt: Date }],
  },
  { timestamps: true }
);

const PlanProposalSchema = new Schema({
  proposalId: { type: String, index: true },
  userId: { type: String, required: true, index: true },
  planId: String,
  planVersion: Number,
  recoverySignature: { type: String, index: true },
  kind: { type: String, enum: ["RECOVERY", "AI_SUGGESTION", "SYLLABUS_MIGRATION"] },
  title: String,
  reason: String,
  summary: String,
  movedCount: Number,
  protectedCount: Number,
  deferredCount: Number,
  isMinimumViable: Boolean,
  tradeOffs: [String],
  status: { type: String, enum: ["PENDING", "APPROVED", "DECLINED"], default: "PENDING" },
  createdAt: { type: Date, default: Date.now },
  resolvedAt: Date,
});
PlanProposalSchema.index({ userId: 1, kind: 1, status: 1 });

export const UserModel = mongoose.models.User || mongoose.model("User", UserSchema);
export const OtpModel =
  mongoose.models.OtpVerification || mongoose.model("OtpVerification", OtpVerificationSchema);
export const PostModel = mongoose.models.Post || mongoose.model("Post", PostSchema);
export const SyllabusVersionModel =
  mongoose.models.SyllabusVersion || mongoose.model("SyllabusVersion", SyllabusVersionSchema);
export const SubjectModel = mongoose.models.Subject || mongoose.model("Subject", SubjectSchema);
export const ChapterModel = mongoose.models.Chapter || mongoose.model("Chapter", ChapterSchema);
export const TopicModel = mongoose.models.Topic || mongoose.model("Topic", TopicSchema);
export const SyllabusMappingModel =
  mongoose.models.SyllabusMapping || mongoose.model("SyllabusMapping", SyllabusMappingSchema);
export const TopicProgressModel =
  mongoose.models.TopicProgress || mongoose.model("TopicProgress", TopicProgressSchema);
export const QuestionModel =
  mongoose.models.Question || mongoose.model("Question", QuestionSchema);
export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema);
export const AiMemoryModel =
  mongoose.models.AiMemory || mongoose.model("AiMemory", AiMemorySchema);
export const SupportTicketModel =
  mongoose.models.SupportTicket || mongoose.model("SupportTicket", SupportTicketSchema);
export const PlanProposalModel =
  mongoose.models.PlanProposal || mongoose.model("PlanProposal", PlanProposalSchema);

const AvailabilitySlotSubSchema = new Schema(
  {
    id: { type: String, required: true },
    startHm: { type: String, required: true },
    endHm: { type: String, required: true },
    label: String,
  },
  { _id: false }
);

const StudentAvailabilitySchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    routineMode: { type: String, enum: ["DETAILED_24H", "QUICK_CURATED"], default: "DETAILED_24H" },
    weeklySlots: {
      mon: [AvailabilitySlotSubSchema],
      tue: [AvailabilitySlotSubSchema],
      wed: [AvailabilitySlotSubSchema],
      thu: [AvailabilitySlotSubSchema],
      fri: [AvailabilitySlotSubSchema],
      sat: [AvailabilitySlotSubSchema],
      sun: [AvailabilitySlotSubSchema],
    },
    weeklyHolidays: [String],
    unavailableDates: [String],
    preferredSessionMinutes: { type: Number, default: 45 },
    breakMinutes: { type: Number, default: 10 },
    maxDailyHours: { type: Number, default: 8 },
    preferredLanguage: { type: String, enum: ["EN", "HI", "MR", "BOTH"], default: "BOTH" },
  },
  { timestamps: true }
);

const StudentCommitmentsSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "SLEEP",
        "FRESH_BATH",
        "MEALS",
        "WORK",
        "COLLEGE",
        "COMMUTE",
        "GYM_SPORTS",
        "COOKING_CHORES",
        "OTHER",
        "PERSONAL",
      ],
      default: "OTHER",
    },
    days: [String],
    startHm: { type: String, required: true },
    endHm: { type: String, required: true },
    isRecurring: { type: Boolean, default: true },
  },
  { timestamps: true }
);
StudentCommitmentsSchema.index({ userId: 1, category: 1 });

const ExamEnrollmentSchema = new Schema(
  {
    goalId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    examGroup: { type: String, enum: ["GROUP_B", "GROUP_C", "BOTH"], required: true },
    targetPostIds: [String],
    preparationLevel: { type: String, enum: ["BEGINNER", "INTERMEDIATE", "ADVANCED"], required: true },
    targetExamDate: String,
    durationMonths: { type: Number, default: 6 },
    dailyHours: Number,
    goalFilter: String,
    selectedPlanOptionKey: String,
    preferredLanguage: String,
    workSituation: String,
    isConfirmedOfficialDate: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);
ExamEnrollmentSchema.index({ userId: 1, isActive: 1 });

const PreparationAssessmentSchema = new Schema(
  {
    assessmentId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    examGroup: { type: String, enum: ["GROUP_B", "GROUP_C", "BOTH"] },
    totalQuestions: Number,
    correctAnswers: Number,
    accuracyPct: Number,
    timeSpentSeconds: Number,
    weakTopicIds: [String],
  },
  { timestamps: true }
);

const StudyPlanSchema = new Schema(
  {
    planId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    goalId: { type: String, required: true },
    version: { type: Number, required: true },
    planOptionKey: String,
    planTitle: String,
    goalFilter: String,
    startDate: String,
    endDate: String,
    totalDays: Number,
    dailyTargetMinutes: Number,
    weeklyHours: Number,
    feasibilityStatus: String,
    totalRequiredHours: Number,
    totalAvailableHours: Number,
    status: { type: String, enum: ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"], default: "ACTIVE" },
  },
  { timestamps: true }
);
StudyPlanSchema.index({ userId: 1, status: 1, version: -1 });

const StudyPlanTaskSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    planId: { type: String, required: true, index: true },
    topicId: { type: String, index: true },
    subjectId: String,
    chapterLabel: String,
    title: { type: String, required: true },
    taskType: { type: String, enum: ["STUDY", "REVISION", "PRACTICE", "MOCK"], default: "STUDY" },
    plannedMinutes: Number,
    plannedTimeSlot: String,
    scheduledDate: { type: String, index: true },
    reason: String,
    status: {
      type: String,
      enum: ["NOT_STARTED", "IN_PROGRESS", "LEARNING_COMPLETED", "PRACTICE_COMPLETED", "MASTERED"],
      default: "NOT_STARTED",
    },
  },
  { timestamps: true }
);

const StudySessionSchema = new Schema(
  {
    sessionId: { type: String, index: true },
    planId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    topicId: String,
    subjectId: String,
    chapterLabel: String,
    title: { type: String, required: true },
    sessionType: { type: String, enum: ["STUDY", "REVISION", "PRACTICE", "MOCK"], default: "STUDY" },
    scheduledMinutes: Number,
    actualMinutes: { type: Number, default: 0 },
    plannedTimeSlot: String,
    priorityScore: Number,
    priorityReason: String,
    status: { type: String, enum: ["PENDING", "COMPLETED", "MISSED"], default: "PENDING" },
    completedAt: Date,
  },
  { timestamps: true }
);
StudySessionSchema.index({ userId: 1, date: 1, status: 1 });
StudySessionSchema.index({ userId: 1, dailyTaskId: 1 }, { sparse: true });

const RevisionScheduleSchema = new Schema(
  {
    scheduleId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    topicId: { type: String, required: true, index: true },
    stageIndex: { type: Number, default: 0 },
    intervalDays: { type: Number, default: 1 },
    nextDueDate: { type: String, required: true, index: true },
    lastAccuracy: Number,
    lastRecallRating: String,
    paused: { type: Boolean, default: false },
    status: { type: String, enum: ["DUE", "UPCOMING", "OVERDUE", "COMPLETED"], default: "UPCOMING" },
  },
  { timestamps: true }
);
RevisionScheduleSchema.index({ userId: 1, nextDueDate: 1 });

const PlanAdjustmentLogSchema = new Schema(
  {
    logId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    planId: { type: String, required: true },
    planVersion: Number,
    triggerReason: String,
    summary: String,
  },
  { timestamps: true }
);

export const StudentAvailabilityModel =
  mongoose.models.StudentAvailability || mongoose.model("StudentAvailability", StudentAvailabilitySchema);
export const StudentCommitmentsModel =
  mongoose.models.StudentCommitments || mongoose.model("StudentCommitments", StudentCommitmentsSchema);
export const ExamEnrollmentModel =
  mongoose.models.ExamEnrollment || mongoose.model("ExamEnrollment", ExamEnrollmentSchema);
export const PreparationAssessmentModel =
  mongoose.models.PreparationAssessment || mongoose.model("PreparationAssessment", PreparationAssessmentSchema);
export const StudyPlanModel =
  mongoose.models.StudyPlan || mongoose.model("StudyPlan", StudyPlanSchema);
export const StudyPlanTaskModel =
  mongoose.models.StudyPlanTask || mongoose.model("StudyPlanTask", StudyPlanTaskSchema);
export const StudySessionModel =
  mongoose.models.StudySession || mongoose.model("StudySession", StudySessionSchema);
export const RevisionScheduleModel =
  mongoose.models.RevisionSchedule || mongoose.model("RevisionSchedule", RevisionScheduleSchema);
export const PlanAdjustmentLogModel =
  mongoose.models.PlanAdjustmentLog || mongoose.model("PlanAdjustmentLog", PlanAdjustmentLogSchema);

const StudentRoutineSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    routineMode: { type: String, enum: ["DETAILED_24H", "QUICK_CURATED"], default: "DETAILED_24H" },
    selectedTemplateId: String,
    unallocatedUsagePct: { type: Number, default: 70 },
    weeklySlots: { type: Schema.Types.Mixed, default: {} },
    weeklyHolidays: [String],
    unavailableDates: [String],
    maxDailyHours: { type: Number, default: 8 },
    preferredSessionMinutes: { type: Number, default: 45 },
    breakMinutes: { type: Number, default: 10 },
    preferredLanguage: { type: String, enum: ["EN", "HI", "MR", "BOTH"], default: "BOTH" },
  },
  { timestamps: true }
);

const RoutineActivitySchema = new Schema(
  {
    activityId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    customCategory: String,
    days: [{ type: String, index: true }],
    startHm: { type: String, required: true },
    endHm: { type: String, required: true },
    flexibility: { type: String, enum: ["FIXED", "FLEXIBLE"], default: "FIXED" },
    recurrence: { type: String, enum: ["DAILY", "WEEKDAYS", "WEEKENDS", "CUSTOM"], default: "CUSTOM" },
    isRecurring: { type: Boolean, default: true },
    description: String,
  },
  { timestamps: true }
);
RoutineActivitySchema.index({ userId: 1, category: 1 });

const RoutineTemplateSchema = new Schema(
  {
    templateKey: {
      type: String,
      required: true,
      unique: true,
      enum: ["EARLY_BIRD", "NIGHT_OWL", "WORKING_PRO", "COLLEGE_STUDENT", "FULL_TIME_ASPIRANT"],
    },
    name: { type: String, required: true },
    badge: String,
    tagline: String,
    studyHoursPerDay: Number,
    weeklyStudyHours: Number,
    availableSlotsSummary: [String],
    restDaysLabel: String,
    learningRevisionDistribution: String,
    preferredSessionMinutes: { type: Number, default: 45 },
    breakMinutes: { type: Number, default: 10 },
    maxDailyHours: { type: Number, default: 7 },
    unallocatedUsagePct: { type: Number, default: 70 },
  },
  { timestamps: true }
);

const PreparationRequirementSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    goalId: { type: String, required: true },
    conceptLearningHours: Number,
    chapterCompletionHours: Number,
    practiceQuestionsHours: Number,
    previousYearQuestionsHours: Number,
    revisionHours: Number,
    mockTestsHours: Number,
    mockTestAnalysisHours: Number,
    weakTopicImprovementHours: Number,
    bufferHours: Number,
    totalEstimatedHours: Number,
    explanationNotes: [String],
  },
  { timestamps: true }
);

const PlanRecommendationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    planOptionKey: String,
    title: String,
    recommendedDailyHours: Number,
    weeklyHours: Number,
    morningHoursPerWeek: Number,
    afternoonHoursPerWeek: Number,
    eveningHoursPerWeek: Number,
    feasibilityStatus: String,
    estimatedCompletionDate: String,
    whyRecommended: String,
  },
  { timestamps: true }
);

export const StudentRoutineModel =
  mongoose.models.StudentRoutine || mongoose.model("StudentRoutine", StudentRoutineSchema);
export const RoutineActivityModel =
  mongoose.models.RoutineActivity || mongoose.model("RoutineActivity", RoutineActivitySchema);
export const RoutineTemplateModel =
  mongoose.models.RoutineTemplate || mongoose.model("RoutineTemplate", RoutineTemplateSchema);
export const PreparationRequirementModel =
  mongoose.models.PreparationRequirement || mongoose.model("PreparationRequirement", PreparationRequirementSchema);
export const PlanRecommendationModel =
  mongoose.models.PlanRecommendation || mongoose.model("PlanRecommendation", PlanRecommendationSchema);

const PlatformStoreRecordSchema = new Schema(
  {
    collectionKey: { type: String, required: true, index: true },
    recordId: { type: String, required: true },
    payloadJson: { type: String, required: true },
  },
  { timestamps: true }
);
PlatformStoreRecordSchema.index({ collectionKey: 1, recordId: 1 }, { unique: true });

const PlatformSettingsStateSchema = new Schema(
  {
    singletonKey: { type: String, required: true, unique: true, default: "primary" },
    schemaVersion: { type: Number, default: 6 },
    syncRevision: { type: Number, default: 1 },
    payloadJson: { type: String, required: true },
  },
  { timestamps: true }
);

export const PlatformStoreRecordModel =
  mongoose.models.PlatformStoreRecord || mongoose.model("PlatformStoreRecord", PlatformStoreRecordSchema);
export const PlatformSettingsStateModel =
  mongoose.models.PlatformSettingsState || mongoose.model("PlatformSettingsState", PlatformSettingsStateSchema);

const UserSessionSchema = new Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true },
    userAgent: String,
    ipAddress: String,
    lastActiveAt: Date,
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
  },
  { timestamps: true }
);

const SubscriptionSchema = new Schema(
  {
    subscriptionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    planCode: { type: String, required: true },
    billingCycle: { type: String, default: "MONTHLY" },
    status: { type: String, default: "ACTIVE" },
    startedAt: String,
    expiresAt: String,
    autoRenew: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const UserConsentSchema = new Schema(
  {
    consentId: { type: String, required: true },
    userId: { type: String, required: true, unique: true, index: true },
    essential: { type: Boolean, default: true },
    analytics: { type: Boolean, default: true },
    aiMemory: { type: Boolean, default: true },
    marketing: { type: Boolean, default: false },
    updatedAtIso: String,
  },
  { timestamps: true }
);

const StudentNoteSchema = new Schema(
  {
    noteId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: String,
    content: String,
    topicId: String,
    subjectId: String,
    language: String,
  },
  { timestamps: true }
);

const TestAttemptSchema = new Schema(
  {
    attemptId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    testId: { type: String, required: true, index: true },
    status: String,
    scorePct: Number,
    correctCount: Number,
    wrongCount: Number,
    unansweredCount: Number,
    startedAt: String,
    submittedAt: String,
  },
  { timestamps: true }
);

const MistakeLogSchema = new Schema(
  {
    mistakeId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    topicId: String,
    subjectId: String,
    questionId: String,
    reason: String,
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const NotificationSchema = new Schema(
  {
    notificationId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: String,
    message: String,
    type: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const PaymentSchema = new Schema(
  {
    recordId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    planCode: { type: String, required: true },
    billingCycle: { type: String, default: "MONTHLY" },
    amountInr: { type: Number, required: true },
    orderId: { type: String, required: true, index: true },
    paymentId: String,
    invoiceNumber: String,
    gateway: { type: String, enum: ["RAZORPAY", "ADMIN_GRANT", "DUMMY"], default: "RAZORPAY" },
    paymentMethod: String,
    paymentDetailsLabel: String,
    failureReason: String,
    paidAt: String,
    signatureVerified: { type: Boolean, default: false },
    processedWebhookEvents: { type: [String], default: [] },
    status: { type: String, enum: ["CREATED", "PAID", "FAILED", "REFUNDED"], default: "CREATED" },
  },
  { timestamps: true }
);

export const UserSessionModel =
  mongoose.models.UserSession || mongoose.model("UserSession", UserSessionSchema);
export const SubscriptionModel =
  mongoose.models.Subscription || mongoose.model("Subscription", SubscriptionSchema);
export const UserConsentModel =
  mongoose.models.UserConsent || mongoose.model("UserConsent", UserConsentSchema);
export const StudentNoteModel =
  mongoose.models.StudentNote || mongoose.model("StudentNote", StudentNoteSchema);
export const TestAttemptModel =
  mongoose.models.TestAttempt || mongoose.model("TestAttempt", TestAttemptSchema);
export const MistakeLogModel =
  mongoose.models.MistakeLog || mongoose.model("MistakeLog", MistakeLogSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model("Notification", NotificationSchema);
export const PaymentModel =
  mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);

const DailyTimeEntrySchema = new Schema(
  {
    entryId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    taskTitle: { type: String, required: true },
    category: { type: String, default: "OTHER" },
    customCategory: String,
    sourceType: { type: String, enum: ["ROUTINE", "STUDY_PLAN", "CUSTOM"], default: "CUSTOM" },
    sourceRefId: String,
    plannedMinutes: Number,
    startedAtIso: { type: String, required: true },
    pausedAtIso: String,
    accumulatedSeconds: { type: Number, default: 0 },
    endedAtIso: String,
    durationSeconds: { type: Number, default: 0 },
    status: { type: String, enum: ["RUNNING", "PAUSED", "COMPLETED"], default: "RUNNING" },
    notes: String,
  },
  { timestamps: true }
);
DailyTimeEntrySchema.index({ userId: 1, date: 1, status: 1 });

export const DailyTimeEntryModel =
  mongoose.models.DailyTimeEntry || mongoose.model("DailyTimeEntry", DailyTimeEntrySchema);

const CustomStudySubjectSchema = new Schema(
  {
    subjectId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    nameEn: { type: String, required: true, trim: true },
    nameMr: { type: String, trim: true },
    slug: { type: String, required: true },
    color: { type: String, default: "#7a0d27" },
  },
  { timestamps: true }
);
CustomStudySubjectSchema.index({ userId: 1, nameEn: 1 });

const CustomStudyChapterSchema = new Schema(
  {
    chapterId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    subjectId: { type: String, required: true, index: true },
    subjectName: { type: String, required: true },
    titleEn: { type: String, required: true, trim: true },
    titleMr: { type: String, trim: true },
  },
  { timestamps: true }
);
CustomStudyChapterSchema.index({ userId: 1, subjectId: 1 });

const DailyStudyTaskSchema = new Schema(
  {
    taskId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    examType: { type: String, default: "GROUP_B" },
    studyDate: { type: String, required: true, index: true },
    subjectId: { type: String, required: true, index: true },
    subjectName: { type: String, required: true },
    isCustomSubject: { type: Boolean, default: false },
    chapterId: { type: String, required: true },
    chapterName: { type: String, required: true },
    isCustomChapter: { type: Boolean, default: false },
    topicName: { type: String, required: true, trim: true },
    topicId: String,
    durationMinutes: { type: Number, required: true, min: 5, max: 600 },
    actualMinutes: { type: Number, default: 0, min: 0 },
    sessionName: { type: String, required: true },
    sessionStartTime: { type: String, required: true },
    sessionEndTime: { type: String, required: true },
    priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM" },
    status: { type: String, enum: ["PENDING", "IN_PROGRESS", "COMPLETED"], default: "PENDING" },
    source: {
      type: String,
      enum: ["SELF_CREATED", "MYPREPMASTER_SUGGESTED"],
      default: "SELF_CREATED",
    },
    notes: String,
    idempotencyKey: String,
    completedAt: String,
  },
  { timestamps: true }
);
DailyStudyTaskSchema.index({ userId: 1, studyDate: 1 });
DailyStudyTaskSchema.index({ userId: 1, status: 1 });
DailyStudyTaskSchema.index({ userId: 1, subjectId: 1 });
DailyStudyTaskSchema.index({ userId: 1, studyDate: 1, idempotencyKey: 1 }, { sparse: true });

export const CustomStudySubjectModel =
  mongoose.models.CustomStudySubject || mongoose.model("CustomStudySubject", CustomStudySubjectSchema);
export const CustomStudyChapterModel =
  mongoose.models.CustomStudyChapter || mongoose.model("CustomStudyChapter", CustomStudyChapterSchema);
export const DailyStudyTaskModel =
  mongoose.models.DailyStudyTask || mongoose.model("DailyStudyTask", DailyStudyTaskSchema);

// ==================== AYUSHI AIM MODULE MODELS ====================

const AyushiExamSchema = new Schema(
  {
    examId: { type: String, required: true, unique: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    shortDescription: String,
    hasVariants: { type: Boolean, default: false },
    syllabusVersion: { type: String, default: "v1.0" },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 1 },
  },
  { timestamps: true }
);

const AyushiExamVariantSchema = new Schema(
  {
    variantId: { type: String, required: true, unique: true, index: true },
    examId: { type: String, required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: String,
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { timestamps: true }
);
AyushiExamVariantSchema.index({ examId: 1, sortOrder: 1 });

const AyushiSubjectSchema = new Schema(
  {
    subjectId: { type: String, required: true, unique: true, index: true },
    examId: { type: String, required: true, index: true },
    variantId: { type: String, default: null },
    userId: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    code: String,
    description: String,
    isCustom: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { timestamps: true }
);
AyushiSubjectSchema.index({ examId: 1, variantId: 1, userId: 1, sortOrder: 1 });

const AyushiChapterSchema = new Schema(
  {
    chapterId: { type: String, required: true, unique: true, index: true },
    examId: { type: String, required: true, index: true },
    variantId: { type: String, default: null },
    subjectId: { type: String, required: true, index: true },
    userId: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    description: String,
    isCustom: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { timestamps: true }
);
AyushiChapterSchema.index({ subjectId: 1, userId: 1, sortOrder: 1 });

const AyushiTopicSchema = new Schema(
  {
    topicId: { type: String, required: true, unique: true, index: true },
    examId: { type: String, required: true, index: true },
    variantId: { type: String, default: null },
    subjectId: { type: String, required: true, index: true },
    chapterId: { type: String, required: true, index: true },
    userId: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    description: String,
    difficulty: { type: String, enum: ["EASY", "MEDIUM", "HARD"], default: "MEDIUM" },
    isCustom: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 1 },
  },
  { timestamps: true }
);
AyushiTopicSchema.index({ chapterId: 1, userId: 1, sortOrder: 1 });

const AyushiUserExamSchema = new Schema(
  {
    userExamId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    examId: { type: String, required: true, index: true },
    variantId: { type: String, default: null },
    isPrimary: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    targetExamDate: String,
    selectedAt: String,
  },
  { timestamps: true }
);
AyushiUserExamSchema.index({ userId: 1, examId: 1 }, { unique: true });

const AyushiTopicProgressSchema = new Schema(
  {
    progressId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    examId: { type: String, required: true, index: true },
    variantId: { type: String, default: null },
    subjectId: { type: String, required: true, index: true },
    chapterId: { type: String, required: true, index: true },
    topicId: { type: String, required: true, index: true },
    topicName: { type: String, required: true },
    status: {
      type: String,
      enum: ["NOT_STARTED", "PLANNED", "IN_PROGRESS", "STUDIED", "REVISED", "COMPLETED"],
      default: "NOT_STARTED",
    },
    totalActualSeconds: { type: Number, default: 0, min: 0 },
    sessionsCount: { type: Number, default: 0, min: 0 },
    lastStudiedAt: String,
    completedAt: String,
    notes: String,
  },
  { timestamps: true }
);
AyushiTopicProgressSchema.index({ userId: 1, examId: 1, topicId: 1 }, { unique: true });

const AyushiStudyRecordSchema = new Schema(
  {
    recordId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    studyDate: { type: String, required: true, index: true },
    examId: { type: String, required: true, index: true },
    examName: { type: String, required: true },
    variantId: { type: String, default: null },
    variantName: { type: String, default: null },
    subjectId: { type: String, required: true, index: true },
    subjectName: { type: String, required: true },
    chapterId: { type: String, required: true },
    chapterName: { type: String, required: true },
    topicId: { type: String, default: null },
    topicName: { type: String, required: true, trim: true },
    isCustomTopic: { type: Boolean, default: false },
    plannedStartHm: String,
    plannedEndHm: String,
    plannedMinutes: { type: Number, default: 0, min: 0, max: 1440 },
    actualSeconds: { type: Number, default: 0, min: 0 },
    actualMinutes: { type: Number, default: 0, min: 0 },
    studyMethod: {
      type: String,
      enum: ["CONCEPT_STUDY", "REVISION", "MCQ_PRACTICE", "MOCK_TEST", "PYQ", "NOTES_MAKING", "OTHER"],
      default: "CONCEPT_STUDY",
    },
    timerStatus: {
      type: String,
      enum: ["IDLE", "RUNNING", "PAUSED", "STOPPED"],
      default: "IDLE",
    },
    activeSessionId: { type: String, default: null },
    completionStatus: {
      type: String,
      enum: ["PLANNED", "IN_PROGRESS", "STUDIED", "REVISED", "COMPLETED"],
      default: "PLANNED",
    },
    notes: String,
    clientRequestToken: String,
  },
  { timestamps: true }
);
AyushiStudyRecordSchema.index({ userId: 1, studyDate: -1 });
AyushiStudyRecordSchema.index({ userId: 1, examId: 1, studyDate: -1 });
AyushiStudyRecordSchema.index({ userId: 1, clientRequestToken: 1 }, { sparse: true });

const AyushiStudySessionLogSchema = new Schema(
  {
    sessionLogId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    recordId: { type: String, required: true, index: true },
    examId: { type: String, required: true, index: true },
    variantId: { type: String, default: null },
    subjectId: { type: String, required: true },
    chapterId: { type: String, required: true },
    topicId: { type: String, default: null },
    topicName: { type: String, required: true },
    studyDate: { type: String, required: true, index: true },
    studyMethod: {
      type: String,
      enum: ["CONCEPT_STUDY", "REVISION", "MCQ_PRACTICE", "MOCK_TEST", "PYQ", "NOTES_MAKING", "OTHER"],
      default: "CONCEPT_STUDY",
    },
    entryType: { type: String, enum: ["TIMER", "MANUAL"], default: "TIMER" },
    status: { type: String, enum: ["RUNNING", "PAUSED", "COMPLETED"], default: "RUNNING", index: true },
    startedAt: { type: String, required: true },
    lastResumedAt: { type: String, default: null },
    pausedAt: { type: String, default: null },
    endedAt: { type: String, default: null },
    accumulatedSeconds: { type: Number, default: 0, min: 0 },
    durationSeconds: { type: Number, default: 0, min: 0 },
    durationMinutes: { type: Number, default: 0, min: 0 },
    notes: String,
    clientSessionToken: String,
  },
  { timestamps: true }
);
AyushiStudySessionLogSchema.index({ userId: 1, status: 1 });
AyushiStudySessionLogSchema.index({ userId: 1, recordId: 1, createdAt: -1 });
AyushiStudySessionLogSchema.index({ userId: 1, clientSessionToken: 1 }, { sparse: true });

export const AyushiExamModel =
  mongoose.models.AyushiExam || mongoose.model("AyushiExam", AyushiExamSchema);
export const AyushiExamVariantModel =
  mongoose.models.AyushiExamVariant || mongoose.model("AyushiExamVariant", AyushiExamVariantSchema);
export const AyushiSubjectModel =
  mongoose.models.AyushiSubject || mongoose.model("AyushiSubject", AyushiSubjectSchema);
export const AyushiChapterModel =
  mongoose.models.AyushiChapter || mongoose.model("AyushiChapter", AyushiChapterSchema);
export const AyushiTopicModel =
  mongoose.models.AyushiTopic || mongoose.model("AyushiTopic", AyushiTopicSchema);
export const AyushiUserExamModel =
  mongoose.models.AyushiUserExam || mongoose.model("AyushiUserExam", AyushiUserExamSchema);
export const AyushiTopicProgressModel =
  mongoose.models.AyushiTopicProgress || mongoose.model("AyushiTopicProgress", AyushiTopicProgressSchema);
export const AyushiStudyRecordModel =
  mongoose.models.AyushiStudyRecord || mongoose.model("AyushiStudyRecord", AyushiStudyRecordSchema);
export const AyushiStudySessionLogModel =
  mongoose.models.AyushiStudySessionLog ||
  mongoose.model("AyushiStudySessionLog", AyushiStudySessionLogSchema);
