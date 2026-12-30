import type mongoose from "mongoose";
import { connectMongo } from "@/lib/db/mongoose";
import {
  AiMemoryModel,
  AuditLogModel,
  AyushiChapterModel,
  AyushiExamModel,
  AyushiExamVariantModel,
  AyushiStudyRecordModel,
  AyushiStudySessionLogModel,
  AyushiSubjectModel,
  AyushiTopicModel,
  AyushiTopicProgressModel,
  AyushiUserExamModel,
  CustomStudyChapterModel,
  CustomStudySubjectModel,
  DailyStudyTaskModel,
  DailyTimeEntryModel,
  ExamEnrollmentModel,
  MistakeLogModel,
  NotificationModel,
  OtpModel,
  PaymentModel,
  PlanAdjustmentLogModel,
  PlanProposalModel,
  PlanRecommendationModel,
  PlatformStoreRecordModel,
  PreparationAssessmentModel,
  RevisionScheduleModel,
  RoutineActivityModel,
  StudentAvailabilityModel,
  StudentCommitmentsModel,
  StudentNoteModel,
  StudentRoutineModel,
  StudyPlanModel,
  StudyPlanTaskModel,
  StudySessionModel,
  SubscriptionModel,
  SupportTicketModel,
  TestAttemptModel,
  TopicProgressModel,
  UserConsentModel,
  UserModel,
  UserSessionModel,
} from "@/models";
import type {
  AiMemoryItem,
  AuditLog,
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyRecord,
  AyushiStudySessionLog,
  AyushiSubject,
  AyushiTopic,
  AyushiTopicProgress,
  AyushiUserExam,
  CustomStudyChapter,
  CustomStudySubject,
  DailyStudyTask,
  DailyTimeEntry,
  DatabaseSchema,
  MistakeLog,
  NotificationItem,
  OtpVerification,
  PaymentRecord,
  PlanAdjustmentLog,
  PlanProposal,
  PreparationAssessment,
  RevisionSchedule,
  SessionRecord,
  StudentNote,
  StudyPlan,
  StudySession,
  Subscription,
  SupportTicket,
  TestAttempt,
  TopicProgress,
  User,
  UserConsent,
  UserGoal,
} from "@/types/domain";
import type { DbSnapshot } from "./mongo-sync";
import { bumpMongoSyncRevision } from "./mongo-sync";

interface CollectionSyncAdapter<T = unknown> {
  collectionKey: keyof DatabaseSchema;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: mongoose.Model<any>;
  getFilter: (item: T) => Record<string, unknown>;
  toDocument: (item: T) => Record<string, unknown>;
}

function asDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ADAPTERS: CollectionSyncAdapter<any>[] = [
  {
    collectionKey: "users",
    model: UserModel,
    getFilter: (u: User) => ({ email: u.email.toLowerCase().trim() }),
    toDocument: (u: User) => ({
      userId: u.id,
      fullName: u.fullName,
      email: u.email.toLowerCase().trim(),
      passwordHash: u.passwordHash,
      role: u.role,
      emailVerified: Boolean(u.emailVerified),
      onboardingCompleted: Boolean(u.onboardingCompleted),
      status: u.status,
      preferredLanguage: u.preferredLanguage,
      timezone: u.timezone,
      mfaEnabled: Boolean(u.mfaEnabled),
      planCode: u.planCode,
      moduleAccess: u.moduleAccess ?? (u.role !== "student" ? "BOTH" : "MPSC_ONLY"),
      lastLoginAt: asDate(u.lastLoginAt),
      failedLoginAttempts: u.failedLoginAttempts ?? 0,
      lockedUntil: asDate(u.lockedUntil),
    }),
  } as CollectionSyncAdapter<User>,
  {
    collectionKey: "otpVerifications",
    model: OtpModel,
    getFilter: (o: OtpVerification) => ({ otpId: o.id }),
    toDocument: (o: OtpVerification) => ({
      otpId: o.id,
      email: o.email.toLowerCase().trim(),
      channel: "EMAIL",
      otpHash: o.otpHash,
      purpose: o.purpose,
      pendingRegistration: o.pendingRegistration,
      expiresAt: asDate(o.expiresAt) ?? new Date(Date.now() + 10 * 60 * 1000),
      attempts: o.attempts ?? 0,
      lastSentAt: asDate(o.lastSentAt) ?? new Date(),
      consumedAt: asDate(o.consumedAt),
    }),
  } as CollectionSyncAdapter<OtpVerification>,
  {
    collectionKey: "sessions",
    model: UserSessionModel,
    getFilter: (s: SessionRecord) => ({ sessionId: s.id }),
    toDocument: (s: SessionRecord) => ({
      sessionId: s.id,
      userId: s.userId,
      tokenHash: s.tokenHash,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      lastActiveAt: asDate(s.lastActiveAt),
      expiresAt: asDate(s.expiresAt) ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      revokedAt: asDate(s.revokedAt),
    }),
  } as CollectionSyncAdapter<SessionRecord>,
  {
    collectionKey: "subscriptions",
    model: SubscriptionModel,
    getFilter: (s: Subscription) => ({ subscriptionId: s.id }),
    toDocument: (s: Subscription) => ({
      subscriptionId: s.id,
      userId: s.userId,
      planCode: s.planCode,
      billingCycle: s.billingCycle,
      status: s.status,
      startedAt: s.startedAt,
      expiresAt: s.expiresAt,
      autoRenew: Boolean(s.autoRenew),
    }),
  } as CollectionSyncAdapter<Subscription>,
  {
    collectionKey: "consents",
    model: UserConsentModel,
    getFilter: (c: UserConsent) => ({ userId: c.userId }),
    toDocument: (c: UserConsent) => ({
      consentId: c.id,
      userId: c.userId,
      essential: Boolean(c.essential),
      analytics: Boolean(c.analytics),
      aiMemory: Boolean(c.aiMemory),
      marketing: Boolean(c.marketing),
      updatedAtIso: c.updatedAt,
    }),
  } as CollectionSyncAdapter<UserConsent>,
  {
    collectionKey: "userGoals",
    model: ExamEnrollmentModel,
    getFilter: (g: UserGoal) => ({ goalId: g.id }),
    toDocument: (g: UserGoal) => ({
      goalId: g.id,
      userId: g.userId,
      examGroup: g.examGroup,
      targetPostIds: g.targetPostIds,
      preparationLevel: g.preparationLevel,
      targetExamDate: g.targetExamDate,
      durationMonths: g.durationMonths,
      dailyHours: g.dailyHours,
      goalFilter: g.goalFilter,
      selectedPlanOptionKey: g.selectedPlanOptionKey,
      preferredLanguage: g.preferredLanguage,
      workSituation: g.workSituation,
      isConfirmedOfficialDate: Boolean(g.isConfirmedOfficialDate),
      isActive: Boolean(g.isActive),
    }),
  } as CollectionSyncAdapter<UserGoal>,
  {
    collectionKey: "studyPlans",
    model: StudyPlanModel,
    getFilter: (p: StudyPlan) => ({ planId: p.id }),
    toDocument: (p: StudyPlan) => ({
      planId: p.id,
      userId: p.userId,
      goalId: p.goalId,
      version: p.version,
      planOptionKey: p.planOptionKey,
      planTitle: p.planTitle,
      goalFilter: p.goalFilter,
      startDate: p.startDate,
      endDate: p.endDate,
      totalDays: p.totalDays,
      dailyTargetMinutes: p.dailyTargetMinutes,
      weeklyHours: p.weeklyHours,
      feasibilityStatus: p.feasibilityReport?.status,
      totalRequiredHours: p.feasibilityReport?.totalRequiredHours,
      totalAvailableHours: p.feasibilityReport?.totalAvailableHours,
      status: p.status,
    }),
  } as CollectionSyncAdapter<StudyPlan>,
  {
    collectionKey: "studySessions",
    model: StudySessionModel,
    getFilter: (s: StudySession) => ({ sessionId: s.id }),
    toDocument: (s: StudySession) => ({
      sessionId: s.id,
      planId: s.planId,
      userId: s.userId,
      date: s.date,
      topicId: s.topicId,
      subjectId: s.subjectId,
      chapterLabel: s.chapterLabel,
      title: s.title,
      sessionType: s.sessionType,
      scheduledMinutes: s.scheduledMinutes,
      actualMinutes: s.actualMinutes ?? 0,
      plannedTimeSlot: s.plannedTimeSlot ?? s.scheduledWindow,
      priorityScore: s.priorityScore,
      priorityReason: s.priorityReason,
      status: s.status,
      completedAt: asDate(s.completedAt),
    }),
  } as CollectionSyncAdapter<StudySession>,
  {
    collectionKey: "topicProgress",
    model: TopicProgressModel,
    getFilter: (t: TopicProgress) => ({ userId: t.userId, topicId: t.topicId }),
    toDocument: (t: TopicProgress) => ({
      userId: t.userId,
      topicId: t.topicId,
      chapterId: t.chapterId,
      subjectId: t.subjectId,
      status: t.status,
      timeSpentMinutes: t.timeSpentMinutes ?? 0,
      practiceAttemptsCount: t.practiceAttemptsCount ?? 0,
      practiceAccuracyPct: t.practiceAccuracyPct,
      lastActivityAt: asDate(t.lastActivityAt),
      completedAt: asDate(t.completedAt),
    }),
  } as CollectionSyncAdapter<TopicProgress>,
  {
    collectionKey: "revisionSchedules",
    model: RevisionScheduleModel,
    getFilter: (r: RevisionSchedule) => ({ scheduleId: r.id }),
    toDocument: (r: RevisionSchedule) => ({
      scheduleId: r.id,
      userId: r.userId,
      topicId: r.topicId,
      stageIndex: r.stageIndex,
      intervalDays: r.intervalDays,
      nextDueDate: r.nextDueDate,
      lastAccuracy: r.lastAccuracy,
      lastRecallRating: r.lastRecallRating,
      paused: Boolean(r.paused),
      status: r.status,
    }),
  } as CollectionSyncAdapter<RevisionSchedule>,
  {
    collectionKey: "preparationAssessments",
    model: PreparationAssessmentModel,
    getFilter: (a: PreparationAssessment) => ({ assessmentId: a.id }),
    toDocument: (a: PreparationAssessment) => ({
      assessmentId: a.id,
      userId: a.userId,
      examGroup: a.examGroup,
      totalQuestions: a.totalQuestions,
      correctAnswers: a.correctAnswers,
      accuracyPct: a.accuracyPct,
      timeSpentSeconds: a.timeSpentSeconds,
      weakTopicIds: a.weakTopicIds,
    }),
  } as CollectionSyncAdapter<PreparationAssessment>,
  {
    collectionKey: "planAdjustmentLogs",
    model: PlanAdjustmentLogModel,
    getFilter: (l: PlanAdjustmentLog) => ({ logId: l.id }),
    toDocument: (l: PlanAdjustmentLog) => ({
      logId: l.id,
      userId: l.userId,
      planId: l.planId,
      planVersion: l.planVersion,
      triggerReason: l.triggerReason,
      summary: l.summary,
    }),
  } as CollectionSyncAdapter<PlanAdjustmentLog>,
  {
    collectionKey: "planProposals",
    model: PlanProposalModel,
    getFilter: (p: PlanProposal) => ({ proposalId: p.id }),
    toDocument: (p: PlanProposal) => ({
      proposalId: p.id,
      userId: p.userId,
      planId: p.planId,
      planVersion: p.planVersion,
      recoverySignature: p.recoverySignature,
      kind: p.kind,
      title: p.title,
      reason: p.reason,
      summary: p.summary,
      movedCount: p.movedCount,
      protectedCount: p.protectedCount,
      deferredCount: p.deferredCount,
      isMinimumViable: Boolean(p.isMinimumViable),
      tradeOffs: p.tradeOffs,
      status: p.status,
      createdAt: asDate(p.createdAt) ?? new Date(),
      resolvedAt: asDate(p.resolvedAt),
    }),
  } as CollectionSyncAdapter<PlanProposal>,
  {
    collectionKey: "studentNotes",
    model: StudentNoteModel,
    getFilter: (n: StudentNote) => ({ noteId: n.id }),
    toDocument: (n: StudentNote) => ({
      noteId: n.id,
      userId: n.userId,
      title: n.title,
      content: n.content,
      topicId: n.topicId,
      subjectId: n.subjectId,
      language: n.language,
    }),
  } as CollectionSyncAdapter<StudentNote>,
  {
    collectionKey: "testAttempts",
    model: TestAttemptModel,
    getFilter: (t: TestAttempt) => ({ attemptId: t.id }),
    toDocument: (t: TestAttempt) => ({
      attemptId: t.id,
      userId: t.userId,
      testId: t.testId,
      status: t.status,
      scorePct: t.accuracy,
      correctCount: t.correctCount,
      wrongCount: t.incorrectCount,
      unansweredCount: t.unansweredCount,
      startedAt: t.startedAt,
      submittedAt: t.submittedAt,
    }),
  } as CollectionSyncAdapter<TestAttempt>,
  {
    collectionKey: "mistakeLogs",
    model: MistakeLogModel,
    getFilter: (m: MistakeLog) => ({ mistakeId: m.id }),
    toDocument: (m: MistakeLog) => ({
      mistakeId: m.id,
      userId: m.userId,
      topicId: m.topicId,
      subjectId: m.subjectId,
      questionId: m.questionId,
      reason: m.reason,
      resolved: Boolean(m.resolved),
    }),
  } as CollectionSyncAdapter<MistakeLog>,
  {
    collectionKey: "notifications",
    model: NotificationModel,
    getFilter: (n: NotificationItem) => ({ notificationId: n.id }),
    toDocument: (n: NotificationItem) => ({
      notificationId: n.id,
      userId: n.userId,
      title: n.title,
      message: n.message,
      type: n.type,
      read: Boolean(n.read),
    }),
  } as CollectionSyncAdapter<NotificationItem>,
  {
    collectionKey: "aiMemory",
    model: AiMemoryModel,
    getFilter: (m: AiMemoryItem) => ({ memoryId: m.id }),
    toDocument: (m: AiMemoryItem) => ({
      memoryId: m.id,
      userId: m.userId,
      category: m.category,
      label: m.label,
      value: m.value,
      optIn: Boolean(m.optIn),
      updatedAt: asDate(m.updatedAt) ?? new Date(),
      expiresAt: asDate(m.expiresAt),
    }),
  } as CollectionSyncAdapter<AiMemoryItem>,
  {
    collectionKey: "supportTickets",
    model: SupportTicketModel,
    getFilter: (t: SupportTicket) => ({ ticketId: t.id }),
    toDocument: (t: SupportTicket) => ({
      ticketId: t.id,
      userId: t.userId,
      userEmail: t.userEmail,
      category: t.category,
      subject: t.subject,
      description: t.description,
      relatedEntityType: t.relatedEntityType,
      relatedEntityId: t.relatedEntityId,
      status: t.status,
      priority: t.priority,
      responses: (t.responses || []).map((r) => ({
        authorEmail: r.authorEmail,
        authorRole: r.authorRole,
        message: r.message,
        createdAt: asDate(r.createdAt) ?? new Date(),
      })),
    }),
  } as CollectionSyncAdapter<SupportTicket>,
  {
    collectionKey: "auditLogs",
    model: AuditLogModel,
    getFilter: (a: AuditLog) => ({ auditId: a.id }),
    toDocument: (a: AuditLog) => ({
      auditId: a.id,
      actorId: a.actorId,
      actorEmail: a.actorEmail,
      actorRole: a.actorRole,
      action: a.action,
      entityType: a.entityType,
      entityId: a.entityId,
      details: a.details,
      createdAt: asDate(a.createdAt) ?? new Date(),
    }),
  } as CollectionSyncAdapter<AuditLog>,
  {
    collectionKey: "payments",
    model: PaymentModel,
    getFilter: (p: PaymentRecord) => ({ recordId: p.id }),
    toDocument: (p: PaymentRecord) => ({
      recordId: p.id,
      userId: p.userId,
      planCode: p.planCode,
      billingCycle: p.billingCycle,
      amountInr: p.amountInr,
      orderId: p.orderId,
      paymentId: p.paymentId,
      invoiceNumber: p.invoiceNumber,
      gateway: p.gateway ?? "RAZORPAY",
      paymentMethod: p.paymentMethod,
      paymentDetailsLabel: p.paymentDetailsLabel,
      failureReason: p.failureReason,
      paidAt: p.paidAt,
      signatureVerified: Boolean(p.signatureVerified),
      processedWebhookEvents: p.processedWebhookEvents ?? [],
      status: p.status,
    }),
  } as CollectionSyncAdapter<PaymentRecord>,
  {
    collectionKey: "dailyTimeEntries",
    model: DailyTimeEntryModel,
    getFilter: (e: DailyTimeEntry) => ({ entryId: e.id }),
    toDocument: (e: DailyTimeEntry) => ({
      entryId: e.id,
      userId: e.userId,
      date: e.date,
      taskTitle: e.taskTitle,
      category: e.category,
      customCategory: e.customCategory,
      sourceType: e.sourceType,
      sourceRefId: e.sourceRefId,
      plannedMinutes: e.plannedMinutes,
      startedAtIso: e.startedAtIso,
      pausedAtIso: e.pausedAtIso,
      accumulatedSeconds: e.accumulatedSeconds ?? 0,
      endedAtIso: e.endedAtIso,
      durationSeconds: e.durationSeconds,
      status: e.status,
      notes: e.notes,
    }),
  } as CollectionSyncAdapter<DailyTimeEntry>,
  {
    collectionKey: "customSubjects",
    model: CustomStudySubjectModel,
    getFilter: (s: CustomStudySubject) => ({ subjectId: s.id }),
    toDocument: (s: CustomStudySubject) => ({
      subjectId: s.id,
      userId: s.userId,
      nameEn: s.nameEn,
      nameMr: s.nameMr,
      slug: s.slug,
      color: s.color || "#7a0d27",
    }),
  } as CollectionSyncAdapter<CustomStudySubject>,
  {
    collectionKey: "customChapters",
    model: CustomStudyChapterModel,
    getFilter: (c: CustomStudyChapter) => ({ chapterId: c.id }),
    toDocument: (c: CustomStudyChapter) => ({
      chapterId: c.id,
      userId: c.userId,
      subjectId: c.subjectId,
      subjectName: c.subjectName,
      titleEn: c.titleEn,
      titleMr: c.titleMr,
    }),
  } as CollectionSyncAdapter<CustomStudyChapter>,
  {
    collectionKey: "dailyStudyTasks",
    model: DailyStudyTaskModel,
    getFilter: (t: DailyStudyTask) => ({ taskId: t.id }),
    toDocument: (t: DailyStudyTask) => ({
      taskId: t.id,
      userId: t.userId,
      examType: t.examType,
      studyDate: t.studyDate,
      subjectId: t.subjectId,
      subjectName: t.subjectName,
      isCustomSubject: Boolean(t.isCustomSubject),
      chapterId: t.chapterId,
      chapterName: t.chapterName,
      isCustomChapter: Boolean(t.isCustomChapter),
      topicName: t.topicName,
      topicId: t.topicId,
      durationMinutes: t.durationMinutes,
      actualMinutes: t.actualMinutes ?? 0,
      sessionName: t.sessionName,
      sessionStartTime: t.sessionStartTime,
      sessionEndTime: t.sessionEndTime,
      priority: t.priority,
      status: t.status,
      source: t.source,
      notes: t.notes,
      idempotencyKey: t.idempotencyKey,
      completedAt: t.completedAt,
    }),
  } as CollectionSyncAdapter<DailyStudyTask>,
  {
    collectionKey: "ayushiExams",
    model: AyushiExamModel,
    getFilter: (e: AyushiExam) => ({ examId: e.id }),
    toDocument: (e: AyushiExam) => ({
      examId: e.id,
      code: e.code,
      name: e.name,
      shortDescription: e.shortDescription,
      hasVariants: Boolean(e.hasVariants),
      syllabusVersion: e.syllabusVersion,
      isActive: Boolean(e.isActive),
      sortOrder: e.sortOrder,
    }),
  } as CollectionSyncAdapter<AyushiExam>,
  {
    collectionKey: "ayushiExamVariants",
    model: AyushiExamVariantModel,
    getFilter: (v: AyushiExamVariant) => ({ variantId: v.id }),
    toDocument: (v: AyushiExamVariant) => ({
      variantId: v.id,
      examId: v.examId,
      code: v.code,
      name: v.name,
      description: v.description,
      isActive: Boolean(v.isActive),
      sortOrder: v.sortOrder,
    }),
  } as CollectionSyncAdapter<AyushiExamVariant>,
  {
    collectionKey: "ayushiSubjects",
    model: AyushiSubjectModel,
    getFilter: (s: AyushiSubject) => ({ subjectId: s.id }),
    toDocument: (s: AyushiSubject) => ({
      subjectId: s.id,
      examId: s.examId,
      variantId: s.variantId ?? null,
      userId: s.userId ?? null,
      name: s.name,
      code: s.code,
      description: s.description,
      isCustom: Boolean(s.isCustom),
      isActive: Boolean(s.isActive),
      sortOrder: s.sortOrder,
    }),
  } as CollectionSyncAdapter<AyushiSubject>,
  {
    collectionKey: "ayushiChapters",
    model: AyushiChapterModel,
    getFilter: (c: AyushiChapter) => ({ chapterId: c.id }),
    toDocument: (c: AyushiChapter) => ({
      chapterId: c.id,
      examId: c.examId,
      variantId: c.variantId ?? null,
      subjectId: c.subjectId,
      userId: c.userId ?? null,
      name: c.name,
      description: c.description,
      isCustom: Boolean(c.isCustom),
      isActive: Boolean(c.isActive),
      sortOrder: c.sortOrder,
    }),
  } as CollectionSyncAdapter<AyushiChapter>,
  {
    collectionKey: "ayushiTopics",
    model: AyushiTopicModel,
    getFilter: (t: AyushiTopic) => ({ topicId: t.id }),
    toDocument: (t: AyushiTopic) => ({
      topicId: t.id,
      examId: t.examId,
      variantId: t.variantId ?? null,
      subjectId: t.subjectId,
      chapterId: t.chapterId,
      userId: t.userId ?? null,
      name: t.name,
      description: t.description,
      difficulty: t.difficulty ?? "MEDIUM",
      isCustom: Boolean(t.isCustom),
      isActive: Boolean(t.isActive),
      sortOrder: t.sortOrder,
    }),
  } as CollectionSyncAdapter<AyushiTopic>,
  {
    collectionKey: "ayushiUserExams",
    model: AyushiUserExamModel,
    getFilter: (ue: AyushiUserExam) => ({ userExamId: ue.id }),
    toDocument: (ue: AyushiUserExam) => ({
      userExamId: ue.id,
      userId: ue.userId,
      examId: ue.examId,
      variantId: ue.variantId ?? null,
      isPrimary: Boolean(ue.isPrimary),
      isActive: Boolean(ue.isActive),
      targetExamDate: ue.targetExamDate,
      selectedAt: ue.selectedAt,
    }),
  } as CollectionSyncAdapter<AyushiUserExam>,
  {
    collectionKey: "ayushiTopicProgress",
    model: AyushiTopicProgressModel,
    getFilter: (tp: AyushiTopicProgress) => ({ progressId: tp.id }),
    toDocument: (tp: AyushiTopicProgress) => ({
      progressId: tp.id,
      userId: tp.userId,
      examId: tp.examId,
      variantId: tp.variantId ?? null,
      subjectId: tp.subjectId,
      chapterId: tp.chapterId,
      topicId: tp.topicId,
      topicName: tp.topicName,
      status: tp.status,
      totalActualSeconds: tp.totalActualSeconds,
      sessionsCount: tp.sessionsCount,
      lastStudiedAt: tp.lastStudiedAt,
      completedAt: tp.completedAt,
      notes: tp.notes,
    }),
  } as CollectionSyncAdapter<AyushiTopicProgress>,
  {
    collectionKey: "ayushiStudyRecords",
    model: AyushiStudyRecordModel,
    getFilter: (r: AyushiStudyRecord) => ({ recordId: r.id }),
    toDocument: (r: AyushiStudyRecord) => ({
      recordId: r.id,
      userId: r.userId,
      studyDate: r.studyDate,
      examId: r.examId,
      examName: r.examName,
      variantId: r.variantId ?? null,
      variantName: r.variantName ?? null,
      subjectId: r.subjectId,
      subjectName: r.subjectName,
      chapterId: r.chapterId,
      chapterName: r.chapterName,
      topicId: r.topicId ?? null,
      topicName: r.topicName,
      isCustomTopic: Boolean(r.isCustomTopic),
      plannedStartHm: r.plannedStartHm,
      plannedEndHm: r.plannedEndHm,
      plannedMinutes: r.plannedMinutes,
      actualSeconds: r.actualSeconds,
      actualMinutes: r.actualMinutes,
      studyMethod: r.studyMethod,
      timerStatus: r.timerStatus,
      activeSessionId: r.activeSessionId ?? null,
      completionStatus: r.completionStatus,
      notes: r.notes,
      clientRequestToken: r.clientRequestToken,
    }),
  } as CollectionSyncAdapter<AyushiStudyRecord>,
  {
    collectionKey: "ayushiStudySessionLogs",
    model: AyushiStudySessionLogModel,
    getFilter: (sl: AyushiStudySessionLog) => ({ sessionLogId: sl.id }),
    toDocument: (sl: AyushiStudySessionLog) => ({
      sessionLogId: sl.id,
      userId: sl.userId,
      recordId: sl.recordId,
      examId: sl.examId,
      variantId: sl.variantId ?? null,
      subjectId: sl.subjectId,
      chapterId: sl.chapterId,
      topicId: sl.topicId ?? null,
      topicName: sl.topicName,
      studyDate: sl.studyDate,
      studyMethod: sl.studyMethod,
      entryType: sl.entryType,
      status: sl.status,
      startedAt: sl.startedAt,
      lastResumedAt: sl.lastResumedAt ?? null,
      pausedAt: sl.pausedAt ?? null,
      endedAt: sl.endedAt ?? null,
      accumulatedSeconds: sl.accumulatedSeconds,
      durationSeconds: sl.durationSeconds,
      durationMinutes: sl.durationMinutes,
      notes: sl.notes,
      clientSessionToken: sl.clientSessionToken,
    }),
  } as CollectionSyncAdapter<AyushiStudySessionLog>,
];

function getItemRecordId(item: unknown): string {
  if (!item || typeof item !== "object") return String(item);
  const rec = item as Record<string, unknown>;
  if (typeof rec.id === "string" && rec.id) return rec.id;
  if (typeof rec.key === "string" && rec.key) return rec.key;
  if (typeof rec.userId === "string" && rec.userId) return rec.userId;
  return JSON.stringify(rec).slice(0, 64);
}

/**
 * Mirrors mutated, newly registered, and deleted operational records into their dedicated
 * Mongoose collections so Atlas collections (`users`, `otpverifications`, `usersessions`, etc.)
 * stay directly inspectable and queryable alongside `platformstorerecords`.
 */
export async function syncNormalizedCollectionsDiff(
  before: DbSnapshot,
  after: DbSnapshot,
  afterDb: DatabaseSchema,
  seedBaselineIds: Record<string, Set<string>>
): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  for (const adapter of ADAPTERS) {
    const key = String(adapter.collectionKey);
    const prevMap = before.arrays[key] ?? new Map<string, string>();
    const nextMap = after.arrays[key] ?? new Map<string, string>();
    const seedIds = seedBaselineIds[key] ?? new Set<string>();

    const currentItems = Array.isArray(afterDb[adapter.collectionKey])
      ? (afterDb[adapter.collectionKey] as unknown[])
      : [];
    const byId = new Map<string, unknown>();
    for (const item of currentItems) {
      byId.set(getItemRecordId(item), item);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ops: any[] = [];

    for (const [recordId, json] of nextMap.entries()) {
      if (prevMap.get(recordId) !== json) {
        const item = byId.get(recordId);
        if (!item) continue;
        ops.push({
          updateOne: {
            filter: adapter.getFilter(item),
            update: { $set: adapter.toDocument(item) },
            upsert: true,
          },
        });
      }
    }

    // Remove records explicitly deleted from non-seed operational data
    for (const [recordId, prevJson] of prevMap.entries()) {
      if (!nextMap.has(recordId) && !seedIds.has(recordId)) {
        try {
          const parsed = JSON.parse(prevJson);
          ops.push({
            deleteOne: { filter: adapter.getFilter(parsed) },
          });
        } catch {
          // Ignore malformed prev snapshot entry
        }
      }
    }

    if (ops.length > 0) {
      tasks.push(
        adapter.model.bulkWrite(ops, { ordered: false }).catch((err) => {
          console.warn(`[MongoSync:${key}] Non-fatal normalized mirror error:`, err?.message || err);
        })
      );
    }
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

declare global {
  var _mpscNormalizedBackfilled: boolean | undefined;
}

/**
 * Idempotent once-per-process backfill so any user records created before normalized mirroring
 * was added also populate `users`, `otpverifications`, `usersessions`, etc. cleanly.
 */
export async function backfillNormalizedCollectionsIfNeeded(
  db: DatabaseSchema,
  hydratedKeysByCollection: Map<string, Set<string>>
): Promise<void> {
  if (global._mpscNormalizedBackfilled || hydratedKeysByCollection.size === 0) {
    global._mpscNormalizedBackfilled = true;
    return;
  }

  try {
    const existingUsersCount = await UserModel.countDocuments({});
    const hydratedUserIds = hydratedKeysByCollection.get("users");
    const needsBackfill = Boolean(hydratedUserIds && hydratedUserIds.size > 0 && existingUsersCount === 0);

    if (!needsBackfill) {
      global._mpscNormalizedBackfilled = true;
      return;
    }

    const tasks: Promise<unknown>[] = [];
    for (const adapter of ADAPTERS) {
      const key = String(adapter.collectionKey);
      const recordIds = hydratedKeysByCollection.get(key);
      if (!recordIds || recordIds.size === 0) continue;

      const list = Array.isArray(db[adapter.collectionKey])
        ? (db[adapter.collectionKey] as unknown[])
        : [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ops: any[] = [];
      for (const item of list) {
        if (!recordIds.has(getItemRecordId(item))) continue;
        ops.push({
          updateOne: {
            filter: adapter.getFilter(item),
            update: { $set: adapter.toDocument(item) },
            upsert: true,
          },
        });
      }
      if (ops.length > 0) {
        tasks.push(
          adapter.model.bulkWrite(ops, { ordered: false }).catch((err) => {
            console.warn(`[MongoBackfill:${key}] error:`, err?.message || err);
          })
        );
      }
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
    global._mpscNormalizedBackfilled = true;
  } catch {
    // Non-fatal; next write will still populate collections
  }
}

/**
 * Permanently purges a deleted user's document and all user-owned normalized records
 * across MongoDB Atlas collections so the email and user ID are completely removed from DB.
 */
export async function hardDeleteUserFromMongo(
  userId: string,
  email?: string
): Promise<void> {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI.trim().length === 0) {
    return;
  }
  const conn = await connectMongo();
  if (!conn) return;

  const emailLower = email?.toLowerCase().trim();
  const userFilter = emailLower
    ? { $or: [{ userId }, { email: emailLower }] }
    : { userId };

  await Promise.all(
    [
      UserModel.deleteMany(userFilter),
      UserSessionModel.deleteMany({ userId }),
      emailLower ? OtpModel.deleteMany({ email: emailLower }) : Promise.resolve(),
      SubscriptionModel.deleteMany({ userId }),
      PaymentModel.deleteMany({ userId }),
      ExamEnrollmentModel.deleteMany({ userId }),
      StudyPlanModel.deleteMany({ userId }),
      StudyPlanTaskModel.deleteMany({ userId }),
      StudySessionModel.deleteMany({ userId }),
      StudentRoutineModel.deleteMany({ userId }),
      RoutineActivityModel.deleteMany({ userId }),
      DailyTimeEntryModel.deleteMany({ userId }),
      CustomStudySubjectModel.deleteMany({ userId }),
      CustomStudyChapterModel.deleteMany({ userId }),
      DailyStudyTaskModel.deleteMany({ userId }),
      AyushiUserExamModel.deleteMany({ userId }),
      AyushiStudyRecordModel.deleteMany({ userId }),
      AyushiStudySessionLogModel.deleteMany({ userId }),
      AyushiTopicProgressModel.deleteMany({ userId }),
      AyushiSubjectModel.deleteMany({ userId }),
      AyushiChapterModel.deleteMany({ userId }),
      AyushiTopicModel.deleteMany({ userId }),
      StudentAvailabilityModel.deleteMany({ userId }),
      StudentCommitmentsModel.deleteMany({ userId }),
      PreparationAssessmentModel.deleteMany({ userId }),
      PlanRecommendationModel.deleteMany({ userId }),
      RevisionScheduleModel.deleteMany({ userId }),
      PlanAdjustmentLogModel.deleteMany({ userId }),
      PlanProposalModel.deleteMany({ userId }),
      TopicProgressModel.deleteMany({ userId }),
      StudentNoteModel.deleteMany({ userId }),
      TestAttemptModel.deleteMany({ userId }),
      MistakeLogModel.deleteMany({ userId }),
      NotificationModel.deleteMany({ userId }),
      UserConsentModel.deleteMany({ userId }),
      SupportTicketModel.deleteMany({ userId }),
      AiMemoryModel.deleteMany({ userId }),
      PlatformStoreRecordModel.deleteMany({ collectionKey: "users", recordId: userId }),
    ].map((p) => Promise.resolve(p).catch(() => undefined))
  );
  await bumpMongoSyncRevision();
}
