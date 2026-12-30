import { z } from "zod";

export const registerSchema = z
  .object({
    fullName: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    planCode: z.enum(["FREE", "STARTER", "AI_COACH", "PRO"]).default("FREE"),
    acceptedTerms: z.literal(true, {
      message: "You must accept Terms and Conditions",
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const verifyOtpSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  otp: z.string().length(6, "OTP must be 6 digits"),
  purpose: z
    .enum(["verify_email", "reset_password", "login_otp"])
    .default("verify_email"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

export const weeklyAvailabilitySchema = z.object({
  mon: z.number().min(0).max(24),
  tue: z.number().min(0).max(24),
  wed: z.number().min(0).max(24),
  thu: z.number().min(0).max(24),
  fri: z.number().min(0).max(24),
  sat: z.number().min(0).max(24),
  sun: z.number().min(0).max(24),
});

export const goalSchema = z.object({
  examGroup: z.enum(["GROUP_B", "GROUP_C", "BOTH"]),
  targetPostIds: z.array(z.string()).min(1, "Select at least one target post"),
  preparationLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  durationMonths: z.number().min(1).max(36),
  dailyHours: z.number().min(1).max(24),
  weeklyAvailability: weeklyAvailabilitySchema.optional(),
  preferredWindows: z
    .array(z.enum(["MORNING", "AFTERNOON", "EVENING", "NIGHT"]))
    .optional(),
  commuteMinutes: z.number().min(0).max(300).optional(),
  preferredSessionMinutes: z.number().min(15).max(180).optional(),
  unavailableDates: z.array(z.string()).optional(),
  subjectConfidence: z.record(z.string(), z.number().min(1).max(5)).optional(),
  subjectRatings: z
    .record(z.string(), z.enum(["NOT_STARTED", "WEAK", "AVERAGE", "GOOD"]))
    .optional(),
  architectProfile: z.record(z.string(), z.any()).optional(),
  latestAssessmentId: z.string().optional(),
  goalFilter: z
    .enum([
      "COMPLETE_SYLLABUS",
      "SCORE_80_PLUS",
      "BALANCED_EXAM_READY",
      "FAST_TRACK_REVISION",
      "TOP_RANK_INTENSIVE",
    ])
    .optional(),
  selectedPlanOptionKey: z
    .enum([
      "RECOMMENDED_OPTIMAL",
      "ACCELERATED_SPRINT",
      "ACCURACY_MOCK_HEAVY",
      "STEADY_SUSTAINABLE",
      "WEEKEND_BOOSTER",
    ])
    .optional(),
  routineMode: z.enum(["DETAILED_24H", "QUICK_CURATED"]).optional(),
  dailyPlanningMode: z.enum(["CUSTOM_SELF", "MYPREPMASTER_SUGGESTIONS"]).optional(),
  preferredStudySessions: z
    .array(
      z.object({
        sessionName: z.string().min(1).max(40),
        startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        endTime: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/),
        durationMinutes: z.number().min(15).max(720),
      })
    )
    .optional(),
  targetAccuracyPct: z.number().min(40).max(98).optional(),
  preferredLanguage: z.enum(["EN", "HI", "MR", "BOTH"]),
  workSituation: z.enum([
    "FULL_TIME_STUDENT",
    "PART_TIME_JOB",
    "FULL_TIME_JOB",
    "FULL_TIME_PREP",
  ]),
  targetExamDate: z.string().optional(),
  isConfirmedOfficialDate: z.boolean().default(false),
});

export const noteSchema = z.object({
  title: z.string().min(2),
  content: z.string().min(2),
  topicId: z.string().optional(),
  subjectId: z.string().optional(),
  language: z.enum(["EN", "HI", "MR", "BOTH"]).default("BOTH"),
});

export const translateSchema = z.object({
  text: z.string().max(4000).optional(),
  texts: z.array(z.string().max(1500)).max(50).optional(),
  from: z.enum(["auto", "EN", "HI", "MR"]).default("auto"),
  to: z.enum(["EN", "HI", "MR"]),
});

export const supportTicketSchema = z.object({
  category: z.enum(["CONTENT_ERROR", "TECHNICAL", "BILLING", "SUGGESTION"]),
  subject: z.string().min(4, "Subject must be at least 4 characters"),
  description: z.string().min(10, "Please describe the issue in at least 10 characters"),
  relatedEntityType: z.string().optional(),
  relatedEntityId: z.string().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
});

export const aiMemorySchema = z.object({
  category: z.enum(["GOAL", "SCHEDULE", "LEARNING", "CONVERSATION"]),
  label: z.string().min(2),
  value: z.string().min(1),
  optIn: z.boolean().default(true),
  expiresAt: z.string().optional(),
});

export const aiFeedbackSchema = z.object({
  feature: z.enum(["TUTOR", "SUMMARISE", "QUIZ", "FLASHCARDS", "COACH", "MAINS_EVAL"]),
  promptPreview: z.string().max(200),
  replyPreview: z.string().max(300),
  rating: z.enum(["UP", "DOWN"]),
  comment: z.string().max(500).optional(),
});

export const questionCreateSchema = z.object({
  type: z
    .enum([
      "SINGLE_CHOICE",
      "MULTIPLE_CHOICE",
      "TRUE_FALSE",
      "MATCH_FOLLOWING",
      "STATEMENT_BASED",
      "PASSAGE_BASED",
      "NUMERICAL",
    ])
    .default("SINGLE_CHOICE"),
  textEn: z.string().min(5),
  textMr: z.string().min(5),
  options: z
    .array(
      z.object({
        id: z.string(),
        textEn: z.string().min(1),
        textMr: z.string().min(1),
      })
    )
    .min(2),
  correctOptionIds: z.array(z.string()).min(1),
  explanationEn: z.string().min(2),
  explanationMr: z.string().min(2),
  subjectId: z.string().min(1),
  chapterId: z.string().optional(),
  topicId: z.string().optional(),
  examGroup: z.enum(["GROUP_B", "GROUP_C", "BOTH"]).default("BOTH"),
  stage: z.enum(["PRELIMS", "MAINS_1", "MAINS_2"]).default("PRELIMS"),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  sourceType: z
    .enum(["OFFICIAL_PYQ", "ADMIN_CREATED", "AI_GENERATED", "THIRD_PARTY"])
    .default("ADMIN_CREATED"),
  year: z.number().optional(),
  paperName: z.string().optional(),
});

const dayKeyEnum = z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const slotEndHmRegex = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;

export const availabilitySlotSchema = z.object({
  id: z.string().min(1),
  startHm: z.string().regex(hhmmRegex, "Use HH:MM 24h format"),
  endHm: z.string().regex(slotEndHmRegex, "Use HH:MM 24h format (or 24:00)"),
  label: z.string().max(80).optional(),
});

export const commitmentSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2, "Activity title required").max(80),
  category: z
    .enum([
      "SLEEP",
      "WAKE_UP",
      "FRESH_BATH",
      "BATH_READY",
      "BREAKFAST",
      "LUNCH",
      "DINNER",
      "COOKING",
      "WORK",
      "COLLEGE",
      "GYM",
      "EXERCISE",
      "SPORTS",
      "COMMUTE",
      "HOUSEHOLD",
      "FAMILY_TIME",
      "PERSONAL_TIME",
      "ENTERTAINMENT",
      "SOCIAL",
      "RELIGIOUS",
      "STUDY_LEARNING",
      "OTHER",
      "MEALS",
      "GYM_SPORTS",
      "COOKING_CHORES",
      "PERSONAL",
    ])
    .default("OTHER"),
  customCategory: z.string().max(50).optional(),
  days: z.array(dayKeyEnum).min(1, "Select at least 1 day"),
  startHm: z.string().regex(hhmmRegex, "Use HH:MM 24h format"),
  endHm: z.string().regex(hhmmRegex, "Use HH:MM 24h format"),
  flexibility: z.enum(["FIXED", "FLEXIBLE"]).default("FIXED"),
  recurrence: z.enum(["DAILY", "WEEKDAYS", "WEEKENDS", "CUSTOM"]).default("CUSTOM"),
  description: z.string().max(240).optional(),
  isRecurring: z.boolean().default(true),
});

export const availabilitySchema = z.object({
  routineMode: z.enum(["DETAILED_24H", "QUICK_CURATED"]).default("DETAILED_24H"),
  selectedTemplateId: z
    .enum(["EARLY_BIRD", "NIGHT_OWL", "WORKING_PRO", "COLLEGE_STUDENT", "FULL_TIME_ASPIRANT"])
    .optional(),
  unallocatedUsagePct: z.number().min(0).max(100).default(70),
  weeklySlots: z
    .object({
      mon: z.array(availabilitySlotSchema),
      tue: z.array(availabilitySlotSchema),
      wed: z.array(availabilitySlotSchema),
      thu: z.array(availabilitySlotSchema),
      fri: z.array(availabilitySlotSchema),
      sat: z.array(availabilitySlotSchema),
      sun: z.array(availabilitySlotSchema),
    })
    .optional(),
  autoDeriveSlotsFromRoutine: z.boolean().default(true),
  weeklyHolidays: z.array(dayKeyEnum).default([]),
  unavailableDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
  preferredSessionMinutes: z.number().min(20).max(180).default(45),
  breakMinutes: z.number().min(5).max(60).default(10),
  maxDailyHours: z.number().min(1).max(24).default(8),
  preferredLanguage: z.enum(["EN", "HI", "MR", "BOTH"]).optional(),
  commitments: z.array(commitmentSchema).default([]),
  recalculatePlan: z.boolean().optional(),
});

export const timesheetStartSchema = z.object({
  action: z.literal("start"),
  taskTitle: z.string().min(1, "Task title required").max(120),
  category: commitmentSchema.shape.category.default("OTHER"),
  customCategory: z.string().max(50).optional(),
  sourceType: z.enum(["ROUTINE", "STUDY_PLAN", "CUSTOM"]).default("CUSTOM"),
  sourceRefId: z.string().optional(),
  plannedMinutes: z.number().min(0).max(1440).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().max(300).optional(),
});

export const timesheetStopSchema = z.object({
  action: z.literal("stop"),
  entryId: z.string().min(1, "entryId required"),
  notes: z.string().max(300).optional(),
  markTaskCompleted: z.boolean().optional(),
});

export const timesheetPauseSchema = z.object({
  action: z.literal("pause"),
  entryId: z.string().optional(),
});

export const timesheetResumeSchema = z.object({
  action: z.literal("resume"),
  entryId: z.string().optional(),
});

export const timesheetManualSchema = z.object({
  action: z.literal("log-manual"),
  taskTitle: z.string().min(1, "Task title required").max(120),
  category: commitmentSchema.shape.category.default("OTHER"),
  customCategory: z.string().max(50).optional(),
  sourceType: z.enum(["ROUTINE", "STUDY_PLAN", "CUSTOM"]).default("CUSTOM"),
  sourceRefId: z.string().optional(),
  plannedMinutes: z.number().min(0).max(1440).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHm: z.string().regex(hhmmRegex, "Use HH:MM 24h format"),
  endHm: z.string().regex(slotEndHmRegex, "Use HH:MM 24h format"),
  notes: z.string().max(300).optional(),
});

export const timesheetUpdateSchema = z.object({
  action: z.literal("update-entry"),
  entryId: z.string().min(1),
  taskTitle: z.string().min(1).max(120).optional(),
  notes: z.string().max(300).optional(),
  durationMinutes: z.number().min(1).max(1440).optional(),
});

export const customSubjectSchema = z.object({
  nameEn: z.string().min(2, "Subject name is required").max(80),
  nameMr: z.string().max(80).optional(),
});

export const customChapterSchema = z.object({
  subjectId: z.string().min(1, "Subject is required"),
  titleEn: z.string().min(2, "Chapter name is required").max(120),
  titleMr: z.string().max(120).optional(),
});

export const dailyStudyTaskTopicItemSchema = z.object({
  topicName: z.string().min(2, "Topic name is required").max(160),
  durationMinutes: z.number().min(5, "Duration must be at least 5 min").max(600).default(45),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  notes: z.string().max(400).optional(),
});

export const dailyStudyTaskCreateSchema = z.object({
  action: z.literal("create").optional(),
  examType: z.string().max(40).optional(),
  studyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid YYYY-MM-DD study date required"),
  subjectId: z.string().min(1, "Subject is required"),
  subjectName: z.string().max(100).optional(),
  chapterId: z.string().min(1, "Chapter is required"),
  chapterName: z.string().max(140).optional(),
  topicName: z.string().min(2).max(160).optional(),
  topics: z.array(dailyStudyTaskTopicItemSchema).min(1).max(20).optional(),
  durationMinutes: z.number().min(5).max(600).default(45),
  sessionName: z.string().min(1, "Session required").max(50).default("Morning"),
  sessionStartTime: z.string().regex(hhmmRegex, "Use HH:MM 24h format").default("06:00"),
  sessionEndTime: z.string().regex(slotEndHmRegex, "Use HH:MM 24h format").default("08:00"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).default("PENDING"),
  notes: z.string().max(400).optional(),
  idempotencyKey: z.string().max(80).optional(),
});

export const dailyStudyTaskUpdateSchema = z.object({
  id: z.string().min(1, "Task id is required"),
  studyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  subjectId: z.string().min(1).optional(),
  subjectName: z.string().min(1).max(100).optional(),
  chapterId: z.string().min(1).optional(),
  chapterName: z.string().min(1).max(140).optional(),
  topicName: z.string().min(2).max(160).optional(),
  durationMinutes: z.number().min(5).max(600).optional(),
  sessionName: z.string().min(1).max(50).optional(),
  sessionStartTime: z.string().regex(hhmmRegex).optional(),
  sessionEndTime: z.string().regex(slotEndHmRegex).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).optional(),
  notes: z.string().max(400).optional(),
});

// ==================== AYUSHI AIM SCHEMAS ====================

export const ayushiStudyMethodEnum = z.enum([
  "CONCEPT_STUDY",
  "REVISION",
  "MCQ_PRACTICE",
  "MOCK_TEST",
  "PYQ",
  "NOTES_MAKING",
  "OTHER",
]);

export const ayushiTopicStatusEnum = z.enum([
  "NOT_STARTED",
  "PLANNED",
  "IN_PROGRESS",
  "STUDIED",
  "REVISED",
  "COMPLETED",
]);

export const ayushiSelectExamsSchema = z.object({
  selections: z
    .array(
      z.object({
        examId: z.string().min(1, "Exam is required"),
        variantId: z.string().nullable().optional(),
        isPrimary: z.boolean().optional(),
        targetExamDate: z.string().max(20).optional(),
      })
    )
    .min(1, "Select at least one examination"),
});

export const ayushiCreateCustomHierarchySchema = z.object({
  action: z.enum(["create-subject", "create-chapter", "create-topic", "update-topic-status"]),
  examId: z.string().min(1).optional(),
  variantId: z.string().nullable().optional(),
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  topicId: z.string().optional(),
  name: z.string().min(2).max(160).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  status: ayushiTopicStatusEnum.optional(),
  notes: z.string().max(400).optional(),
});

export const ayushiStudyRecordCreateSchema = z.object({
  studyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date"),
  examId: z.string().min(1, "Examination is required"),
  variantId: z.string().nullable().optional(),
  subjectId: z.string().optional(),
  customSubjectName: z.string().min(2).max(120).optional(),
  chapterId: z.string().optional(),
  customChapterName: z.string().min(2).max(140).optional(),
  topicId: z.string().nullable().optional(),
  topicName: z.string().min(2, "Topic name is required").max(180).optional(),
  plannedStartHm: z.string().regex(hhmmRegex, "Use HH:MM 24h format").optional(),
  plannedEndHm: z.string().regex(slotEndHmRegex, "Use HH:MM 24h format").optional(),
  plannedMinutes: z.number().min(1, "Planned duration must be at least 1 minute").max(1440).optional(),
  studyMethod: ayushiStudyMethodEnum.default("CONCEPT_STUDY"),
  notes: z.string().max(500).optional(),
  clientRequestToken: z.string().max(100).optional(),
});

export const ayushiStudyRecordUpdateSchema = z.object({
  studyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  examId: z.string().min(1).optional(),
  variantId: z.string().nullable().optional(),
  subjectId: z.string().optional(),
  subjectName: z.string().min(2).max(120).optional(),
  chapterId: z.string().optional(),
  chapterName: z.string().min(2).max(140).optional(),
  topicId: z.string().nullable().optional(),
  topicName: z.string().min(2).max(180).optional(),
  plannedStartHm: z.string().regex(hhmmRegex).optional(),
  plannedEndHm: z.string().regex(slotEndHmRegex).optional(),
  plannedMinutes: z.number().min(1).max(1440).optional(),
  actualMinutes: z.number().min(0).max(1440).optional(),
  studyMethod: ayushiStudyMethodEnum.optional(),
  completionStatus: ayushiTopicStatusEnum.exclude(["NOT_STARTED"]).optional(),
  notes: z.string().max(500).optional(),
});

export const ayushiTimerActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    recordId: z.string().min(1, "recordId required"),
    clientSessionToken: z.string().max(100).optional(),
  }),
  z.object({
    action: z.literal("pause"),
    recordId: z.string().optional(),
  }),
  z.object({
    action: z.literal("resume"),
    recordId: z.string().optional(),
  }),
  z.object({
    action: z.literal("stop"),
    recordId: z.string().optional(),
    notes: z.string().max(500).optional(),
    completionStatus: ayushiTopicStatusEnum.exclude(["NOT_STARTED"]).optional(),
  }),
  z.object({
    action: z.literal("manual"),
    recordId: z.string().min(1, "recordId required"),
    actualMinutes: z.number().min(1, "Actual duration must be at least 1 minute").max(1440),
    notes: z.string().max(500).optional(),
    completionStatus: ayushiTopicStatusEnum.exclude(["NOT_STARTED"]).optional(),
    clientSessionToken: z.string().max(100).optional(),
  }),
]);

export const ayushiSessionLogUpdateSchema = z.object({
  logId: z.string().min(1),
  durationMinutes: z.number().min(1).max(1440).optional(),
  studyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  studyMethod: ayushiStudyMethodEnum.optional(),
  notes: z.string().max(500).optional(),
});

export const ayushiAdminActionSchema = z.object({
  action: z.enum([
    "upsert-exam",
    "upsert-variant",
    "upsert-subject",
    "upsert-chapter",
    "upsert-topic",
    "toggle-active",
    "update-version",
    "import-syllabus",
    "delete-entity",
  ]),
  entityType: z.enum(["EXAM", "VARIANT", "SUBJECT", "CHAPTER", "TOPIC"]).optional(),
  id: z.string().optional(),
  isActive: z.boolean().optional(),
  examId: z.string().optional(),
  variantId: z.string().nullable().optional(),
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  code: z.string().max(40).optional(),
  name: z.string().max(200).optional(),
  shortDescription: z.string().max(400).optional(),
  description: z.string().max(500).optional(),
  hasVariants: z.boolean().optional(),
  syllabusVersion: z.string().max(60).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  sortOrder: z.number().min(0).max(9999).optional(),
  items: z
    .array(
      z.object({
        examCode: z.string().min(1),
        variantCode: z.string().optional(),
        subjectName: z.string().min(1),
        chapterName: z.string().min(1),
        topicName: z.string().min(1),
        difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
        description: z.string().optional(),
      })
    )
    .max(2000)
    .optional(),
});

export const mpscHistoryPatchSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("DAILY_TASK"),
    recordId: z.string().min(1),
    actualMinutes: z.number().min(0).max(1440).optional(),
    status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).optional(),
    notes: z.string().max(400).optional(),
  }),
  z.object({
    kind: z.literal("STUDY_PLAN"),
    recordId: z.string().min(1),
    actualMinutes: z.number().min(0).max(1440).optional(),
    status: z.enum(["PENDING", "COMPLETED", "MISSED"]).optional(),
    notes: z.string().max(400).optional(),
  }),
  z.object({
    kind: z.literal("TIME_ENTRY"),
    entryId: z.string().min(1),
    durationMinutes: z.number().min(1).max(1440).optional(),
    notes: z.string().max(300).optional(),
  }),
]);
