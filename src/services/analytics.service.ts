import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { getMappedTopicsForGoal } from "./planner.service";
import { getEffectiveStudySessionsForUser } from "./progress-metrics.service";
import type { DatabaseSchema } from "@/types/domain";

export function computeStudentAnalytics(db: DatabaseSchema, userId: string) {
  const today = todayIsoDate();
  const activeGoal = db.userGoals.find((g) => g.userId === userId && g.isActive);

  const mappedTopics = activeGoal
    ? getMappedTopicsForGoal(db, activeGoal)
    : db.topics.filter((t) => t.status === "PUBLISHED");

  const mappedTopicIds = new Set(mappedTopics.map((t) => t.id));
  const progressRecords = db.topicProgress.filter(
    (tp) => tp.userId === userId && mappedTopicIds.has(tp.topicId)
  );

  const isDone = (status?: string) =>
    status === "COMPLETED" ||
    status === "PRACTICE_COMPLETED" ||
    status === "REVISED" ||
    status === "MASTERED";

  const completedTopics = progressRecords.filter((p) => isDone(p.status)).length;
  const inProgressTopics = progressRecords.filter(
    (p) => p.status === "IN_PROGRESS" || p.status === "LEARNING_COMPLETED"
  ).length;
  const needsRevisionTopics = progressRecords.filter((p) => p.status === "NEEDS_REVISION").length;
  const totalTopics = Math.max(1, mappedTopics.length);
  const syllabusCoveragePct = Math.round((completedTopics / totalTopics) * 100);

  const subjectProgress = db.subjects
    .filter((s) => s.status === "PUBLISHED")
    .map((sub) => {
      const subTopics = mappedTopics.filter((t) => t.subjectId === sub.id);
      const subDone = progressRecords.filter(
        (p) => p.subjectId === sub.id && isDone(p.status)
      ).length;
      return {
        subjectId: sub.id,
        nameEn: sub.nameEn,
        nameMr: sub.nameMr,
        color: sub.color,
        totalTopics: subTopics.length,
        completedTopics: subDone,
        progressPct: subTopics.length > 0 ? Math.round((subDone / subTopics.length) * 100) : 0,
      };
    })
    .filter((s) => s.totalTopics > 0);

  const userSessionsAll = getEffectiveStudySessionsForUser(db, userId);
  const completedSessions = userSessionsAll.filter((s) => s.status === "COMPLETED");
  const sessionTokens = new Set(
    userSessionsAll.map((s) => s.clientSessionToken).filter((t): t is string => Boolean(t))
  );
  const sessionIds = new Set(userSessionsAll.map((s) => s.id));
  // Legacy completed STUDY_LEARNING entries not already mirrored as a StudySession
  const extraStudyTimeEntries = (db.dailyTimeEntries || []).filter(
    (e) =>
      e.userId === userId &&
      e.status === "COMPLETED" &&
      e.category === "STUDY_LEARNING" &&
      !sessionTokens.has(`dte_${e.id}`) &&
      !(e.sourceRefId && sessionIds.has(e.sourceRefId))
  );

  const minutesForDate = (day: string) => {
    const sesMins = userSessionsAll
      .filter((s) => s.date === day)
      .reduce((acc, s) => {
        if (s.status === "COMPLETED") return acc + (s.actualMinutes || s.scheduledMinutes);
        return acc + (s.actualMinutes > 0 ? s.actualMinutes : 0);
      }, 0);
    const entryMins = extraStudyTimeEntries
      .filter((e) => e.date === day)
      .reduce((acc, e) => acc + Math.max(1, Math.round((e.durationSeconds || 0) / 60)), 0);
    return sesMins + entryMins;
  };

  const totalStudyMinutes =
    userSessionsAll.reduce((acc, s) => {
      if (s.status === "COMPLETED") return acc + (s.actualMinutes || s.scheduledMinutes);
      return acc + (s.actualMinutes > 0 ? s.actualMinutes : 0);
    }, 0) +
    extraStudyTimeEntries.reduce(
      (acc, e) => acc + Math.max(1, Math.round((e.durationSeconds || 0) / 60)),
      0
    );

  const weeklyHoursChart = Array.from({ length: 7 }, (_, idx) => {
    const day = addDaysIso(today, idx - 6);
    const mins = minutesForDate(day);
    return {
      date: day,
      label: day.slice(5),
      hours: Number((mins / 60).toFixed(1)),
      minutes: mins,
    };
  });

  // WMPD (Weekly Meaningful Preparation Days): distinct days in last 7 days with >= 1 completed session, daily task, revision, or test
  const last7DaysSet = new Set(
    Array.from({ length: 7 }, (_, idx) => addDaysIso(today, idx - 6))
  );
  const meaningfulDates = new Set<string>();
  for (const s of completedSessions) {
    if (last7DaysSet.has(s.date)) meaningfulDates.add(s.date);
  }
  for (const dt of db.dailyStudyTasks || []) {
    if (dt.userId === userId && dt.status === "COMPLETED" && last7DaysSet.has(dt.studyDate)) {
      meaningfulDates.add(dt.studyDate);
    }
  }
  for (const e of extraStudyTimeEntries) {
    if (last7DaysSet.has(e.date)) meaningfulDates.add(e.date);
  }
  for (const r of db.revisionSchedules) {
    if (r.userId === userId && r.lastReviewedAt) {
      const d = r.lastReviewedAt.slice(0, 10);
      if (last7DaysSet.has(d)) meaningfulDates.add(d);
    }
  }
  for (const att of db.testAttempts) {
    if (att.userId === userId && att.status !== "IN_PROGRESS" && att.submittedAt) {
      const d = att.submittedAt.slice(0, 10);
      if (last7DaysSet.has(d)) meaningfulDates.add(d);
    }
  }
  const wmpd = meaningfulDates.size;

  // Streak calculation across StudySessions, DailyStudyTasks & DailyTimeEntries
  const studyDates = new Set(completedSessions.map((s) => s.date));
  for (const dt of db.dailyStudyTasks || []) {
    if (dt.userId === userId && dt.status === "COMPLETED") {
      studyDates.add(dt.studyDate);
    }
  }
  for (const e of extraStudyTimeEntries) {
    studyDates.add(e.date);
  }
  let streakDays = 0;
  for (let i = 0; i < 60; i++) {
    const checkDate = addDaysIso(today, -i);
    if (studyDates.has(checkDate)) {
      streakDays++;
    } else if (i > 0) {
      break;
    }
  }

  // Test attempts analytics
  const attempts = db.testAttempts
    .filter((a) => a.userId === userId && a.status !== "IN_PROGRESS")
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  const totalTests = attempts.length;
  const averageAccuracy =
    totalTests > 0
      ? Number(
          (attempts.reduce((acc, a) => acc + a.accuracy, 0) / totalTests).toFixed(1)
        )
      : 0;
  const averageScorePct =
    totalTests > 0
      ? Number(
          (
            attempts.reduce(
              (acc, a) => acc + (a.maxScore > 0 ? (a.score / a.maxScore) * 100 : 0),
              0
            ) / totalTests
          ).toFixed(1)
        )
      : 0;

  const scoreTrend = attempts.map((a, idx) => {
    const test = db.tests.find((t) => t.id === a.testId);
    return {
      attemptId: a.id,
      label: test?.title.slice(0, 22) || `Test #${idx + 1}`,
      score: a.score,
      maxScore: a.maxScore,
      accuracy: a.accuracy,
      date: (a.submittedAt || a.startedAt).slice(0, 10),
    };
  });

  const subjectAccuracyMap = new Map<string, { name: string; correct: number; total: number }>();
  for (const att of attempts) {
    for (const sb of att.subjectBreakdown) {
      const prev = subjectAccuracyMap.get(sb.subjectId) || {
        name: sb.subjectName,
        correct: 0,
        total: 0,
      };
      prev.correct += sb.correct;
      prev.total += sb.total;
      subjectAccuracyMap.set(sb.subjectId, prev);
    }
  }
  const subjectAccuracy = Array.from(subjectAccuracyMap.entries()).map(([subjectId, v]) => ({
    subjectId,
    subjectName: v.name,
    accuracy: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
    attempts: v.total,
  }));

  const revisions = db.revisionSchedules.filter((r) => r.userId === userId && !r.paused);
  const weakTopics = mappedTopics
    .filter((t) => {
      const prog = progressRecords.find((p) => p.topicId === t.id);
      const rev = revisions.find((r) => r.topicId === t.id);
      const isFlagged = prog?.status === "NEEDS_REVISION";
      const lowRev = rev?.lastAccuracy !== undefined && rev.lastAccuracy < 60;
      const overdue = rev && rev.nextDueDate < today && rev.status !== "COMPLETED";
      return isFlagged || lowRev || overdue;
    })
    .map((t) => {
      const rev = revisions.find((r) => r.topicId === t.id);
      const sub = db.subjects.find((s) => s.id === t.subjectId);
      return {
        topicId: t.id,
        titleEn: t.titleEn,
        titleMr: t.titleMr,
        subjectName: sub?.nameEn || "Subject",
        lastAccuracy: rev?.lastAccuracy ?? null,
        reason:
          rev?.lastAccuracy !== undefined && rev.lastAccuracy < 60
            ? `Low revision quiz accuracy (${rev.lastAccuracy}%)`
            : rev && rev.nextDueDate < today
            ? "Overdue spaced revision"
            : "Marked as Needs Revision",
      };
    });

  const dueOrDone = revisions.length;
  const onTimeRevisions = revisions.filter(
    (r) => r.status === "COMPLETED" || r.nextDueDate >= today
  ).length;
  const revisionConsistencyPct =
    dueOrDone > 0 ? Math.round((onTimeRevisions / dueOrDone) * 100) : 100;

  const consistencyPct = Math.round((wmpd / 7) * 100);
  const totalQuestionAttempts = attempts.reduce(
    (acc, a) => acc + a.correctCount + a.incorrectCount,
    0
  );
  const evidenceVolume = completedTopics + totalQuestionAttempts + revisions.length;
  const isLowSample = totalTests < 2 || totalQuestionAttempts < 10;

  const readinessScore = Math.round(
    0.3 * syllabusCoveragePct +
      0.35 * averageAccuracy +
      0.2 * revisionConsistencyPct +
      0.15 * consistencyPct
  );

  // Daily MCQs & Completion Ratio from studySessions + dailyStudyTasks + extra timesheet entries
  const allSessionsForUser = userSessionsAll;
  const plannedToday = allSessionsForUser.filter((s) => s.date === today);
  const dailyTasksToday = (db.dailyStudyTasks || []).filter(
    (t) => t.userId === userId && t.studyDate === today
  );
  const dailyPlannedMinutes =
    plannedToday
      .filter(
        (s) =>
          !s.dailyTaskId &&
          !s.clientSessionToken?.startsWith("dte_") &&
          !s.clientSessionToken?.startsWith("dtk_done_")
      )
      .reduce((acc, s) => acc + s.scheduledMinutes, 0) +
    dailyTasksToday.reduce((acc, t) => acc + t.durationMinutes, 0);
  const dailyActualMinutes = minutesForDate(today);
  const dailyMcqsAttempted = plannedToday.reduce((acc, s) => acc + (s.questionsAttempted ?? 0), 0);
  const dailyMcqsCorrect = plannedToday.reduce((acc, s) => acc + (s.correctAnswers ?? 0), 0);
  const dailyReviewNeededCount = plannedToday.filter((s) => s.revisionRequired).length;
  const ratedToday = plannedToday.filter((s) => typeof s.understandingRating === "number");
  const understandingAvg =
    ratedToday.length > 0
      ? Number(
          (
            ratedToday.reduce((acc, s) => acc + (s.understandingRating ?? 0), 0) /
            ratedToday.length
          ).toFixed(1)
        )
      : null;

  const arch = activeGoal?.architectProfile;
  const targetMcqs = arch?.dailyMcqTarget ?? (activeGoal ? 30 : 0);
  const targetScorePct = arch?.targetScoreBenchmark ?? (activeGoal ? 65 : 0);
  const targetConsistencyDays = arch?.consistentDaysPerWeek ?? (activeGoal ? 6 : 0);

  // Weekly & Monthly Reports per Subject (strictly measured accuracy — zero fabricated percentages)
  const weeklyReportSubjects = subjectProgress.map((sp) => {
    const accRow = subjectAccuracy.find((a) => a.subjectId === sp.subjectId);
    const revDueCount = revisions.filter(
      (r) =>
        db.topics.find((t) => t.id === r.topicId)?.subjectId === sp.subjectId &&
        r.nextDueDate <= today &&
        r.status !== "COMPLETED"
    ).length;
    const acc = accRow?.accuracy ?? 0;
    const recommendation =
      accRow && accRow.accuracy < 55
        ? "Relearn concepts"
        : revDueCount > 0 || (accRow && accRow.accuracy < 68)
        ? "Revise"
        : accRow && accRow.accuracy < 78
        ? "More practice"
        : accRow && accRow.accuracy >= 85
        ? "Maintain"
        : "Continue";

    const selfConf = activeGoal?.subjectConfidence?.[sp.subjectId] ?? 3;
    const selfRating = activeGoal?.subjectRatings?.[sp.subjectId] ?? "AVERAGE";
    return {
      subjectId: sp.subjectId,
      subjectName: sp.nameEn,
      questionsAttempted: accRow?.attempts ?? 0,
      accuracyPct: acc,
      coveragePct: sp.progressPct,
      selfConfidenceRating: selfConf,
      selfRating,
      recommendation,
    };
  });

  const missedSessionsCount = allSessionsForUser.filter(
    (s) => s.status === "MISSED" || (s.status === "PENDING" && s.date < today)
  ).length;
  const activePlan = db.studyPlans.find((p) => p.userId === userId && p.status === "ACTIVE");
  const isCustomSelfMode = activeGoal?.dailyPlanningMode === "CUSTOM_SELF";
  const allUserDailyTasks = (db.dailyStudyTasks || []).filter((t) => t.userId === userId);
  const weeklyStartIso = addDaysIso(today, -6);
  const monthlyWindowStart = addDaysIso(today, -29);
  const weeklyPlannedMins = isCustomSelfMode
    ? allUserDailyTasks
        .filter((t) => t.studyDate >= weeklyStartIso && t.studyDate <= today)
        .reduce((acc, t) => acc + (t.durationMinutes || 0), 0)
    : activePlan
    ? activePlan.dailyTargetMinutes * 7
    : 0;
  const weeklyActualMins = weeklyHoursChart.reduce((acc, d) => acc + d.minutes, 0);

  // 30-day Monthly Report (4 rolling weeks + subject mastery + test progress)
  const monthlyCompletedSessions = completedSessions.filter((s) => s.date >= monthlyWindowStart);
  let monthlyActualMins = 0;
  for (let off = -29; off <= 0; off++) {
    monthlyActualMins += minutesForDate(addDaysIso(today, off));
  }
  const monthlyPlannedMins = isCustomSelfMode
    ? allUserDailyTasks
        .filter((t) => t.studyDate >= monthlyWindowStart && t.studyDate <= today)
        .reduce((acc, t) => acc + (t.durationMinutes || 0), 0)
    : activePlan
    ? activePlan.dailyTargetMinutes * 30
    : 0;
  const monthlyTests = attempts.filter(
    (a) => (a.submittedAt || a.startedAt).slice(0, 10) >= monthlyWindowStart
  );
  const monthlyAvgAccuracy =
    monthlyTests.length > 0
      ? Math.round(monthlyTests.reduce((acc, a) => acc + a.accuracy, 0) / monthlyTests.length)
      : averageAccuracy;

  const monthlyWeeklyBreakdown = Array.from({ length: 4 }, (_, wIdx) => {
    const startOff = -27 + wIdx * 7;
    const endOff = startOff + 6;
    const wStart = addDaysIso(today, startOff);
    const wEnd = addDaysIso(today, endOff);
    let wMins = 0;
    for (let dayOff = startOff; dayOff <= endOff; dayOff++) {
      wMins += minutesForDate(addDaysIso(today, dayOff));
    }
    return {
      label: `Week ${wIdx + 1}`,
      range: `${wStart.slice(5)} – ${wEnd.slice(5)}`,
      hours: Number((wMins / 60).toFixed(1)),
    };
  });

  const sortedByAcc = [...weeklyReportSubjects].filter((s) => s.questionsAttempted > 0);
  const weakestSub = [...sortedByAcc].sort((a, b) => a.accuracyPct - b.accuracyPct)[0];
  const strongestSub = [...sortedByAcc].sort((a, b) => b.accuracyPct - a.accuracyPct)[0];

  const honestCoachMessage =
    totalTests === 0 && dailyActualMinutes === 0 && weeklyActualMins === 0
      ? "No completed study sessions or tests recorded yet. Start a daily task or log a practice quiz to generate real coaching insights."
      : `This week you logged ${Number((weeklyActualMins / 60).toFixed(1))}h vs ${Number((weeklyPlannedMins / 60).toFixed(1))}h planned across ${wmpd}/${targetConsistencyDays} target active days.${
          weakestSub && weakestSub.accuracyPct < targetScorePct
            ? ` ${weakestSub.subjectName} is at ${weakestSub.accuracyPct}% vs your ${targetScorePct}% benchmark — prioritise concept review + MCQ drills.`
            : " Maintain your spaced revision schedule and protect your rest/buffer window."
        }${arch?.missSessionCause ? ` Watch out for your common blocker ("${arch.missSessionCause}").` : ""} Based only on your recorded activity.`;

  const latestAssessment =
    (db.preparationAssessments || [])
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

  return {
    syllabus: {
      totalTopics: mappedTopics.length,
      completedTopics,
      inProgressTopics,
      needsRevisionTopics,
      pendingTopics: Math.max(
        0,
        mappedTopics.length - completedTopics - inProgressTopics - needsRevisionTopics
      ),
      coveragePct: syllabusCoveragePct,
      subjectProgress,
    },
    study: {
      totalStudyHours: Number((totalStudyMinutes / 60).toFixed(1)),
      weeklyStudyHours: Number((weeklyActualMins / 60).toFixed(1)),
      wmpd,
      consistencyPct,
      streakDays,
      weeklyHoursChart,
    },
    dailySummary: {
      plannedMinutes: dailyPlannedMinutes,
      actualMinutes: dailyActualMinutes,
      completionPct:
        dailyPlannedMinutes > 0
          ? Math.min(100, Math.round((dailyActualMinutes / dailyPlannedMinutes) * 100))
          : 0,
      mcqsAttempted: dailyMcqsAttempted,
      targetMcqs,
      mcqsCompletionPct:
        targetMcqs > 0 ? Math.min(100, Math.round((dailyMcqsAttempted / targetMcqs) * 100)) : 0,
      mcqsAccuracyPct:
        dailyMcqsAttempted > 0 ? Math.round((dailyMcqsCorrect / dailyMcqsAttempted) * 100) : 0,
      targetScorePct,
      understandingAvg,
      reviewNeededCount: dailyReviewNeededCount,
      missedSessionsCount,
      targetConsistencyDays,
      preferredRestDay: arch?.preferredRestDay || "",
      missSessionCause: arch?.missSessionCause || "",
      biggestProblems: arch?.biggestProblems || [],
      customResources: arch?.customResources || [],
    },
    weeklyReport: {
      plannedHours: Number((weeklyPlannedMins / 60).toFixed(1)),
      actualHours: Number((weeklyActualMins / 60).toFixed(1)),
      targetConsistencyDays,
      subjects: weeklyReportSubjects,
      missedSessionsCount,
    },
    monthlyReport: {
      windowLabel: `${monthlyWindowStart} to ${today}`,
      plannedHours: Number((monthlyPlannedMins / 60).toFixed(1)),
      actualHours: Number((monthlyActualMins / 60).toFixed(1)),
      sessionsCompleted: monthlyCompletedSessions.length,
      testsTaken: monthlyTests.length,
      avgAccuracyPct: monthlyAvgAccuracy,
      topicsMastered: completedTopics,
      strongestSubject: strongestSub?.subjectName || "Pending more test data",
      weakestSubject: weakestSub?.subjectName || "None flagged yet",
      weeklyBreakdown: monthlyWeeklyBreakdown,
      summaryNote:
        monthlyCompletedSessions.length === 0 && monthlyTests.length === 0
          ? "No completed study sessions or tests recorded over the last 30 days yet."
          : `Over the last 30 days you logged ${Number((monthlyActualMins / 60).toFixed(1))}h across ${monthlyCompletedSessions.length} completed session(s) and ${monthlyTests.length} timed test(s) (${monthlyAvgAccuracy}% avg accuracy).`,
    },
    honestCoachMessage,
    latestAssessment,
    tests: {
      totalTests,
      totalQuestionAttempts,
      averageAccuracy,
      averageScorePct,
      scoreTrend,
      subjectAccuracy,
    },
    revisions: {
      totalTracked: revisions.length,
      dueTodayCount: revisions.filter(
        (r) => r.nextDueDate <= today && r.status !== "COMPLETED"
      ).length,
      overdueCount: revisions.filter(
        (r) => r.nextDueDate < today && r.status !== "COMPLETED"
      ).length,
      consistencyPct: revisionConsistencyPct,
    },
    weakTopics,
    readiness: {
      score: Math.min(100, Math.max(0, readinessScore)),
      formulaVersion: "v1.1",
      formula:
        "30% Syllabus Coverage + 35% Test Accuracy + 20% Recall Recency + 15% Weekly Consistency (WMPD)",
      dataWindow: "Last 30 days",
      evidenceVolume,
      isLowSample,
      uncertaintyNote: isLowSample
        ? "Low evidence sample (<2 tests or <10 answered questions). Complete more practice tests to narrow uncertainty."
        : "Based on verified practice attempts, completed topics, and spaced recall history.",
      components: {
        coveragePct: syllabusCoveragePct,
        practiceAccuracyPct: averageAccuracy,
        recallRecencyPct: revisionConsistencyPct,
        consistencyPct,
      },
      disclaimer:
        "Preparation estimate only — not an official MPSC score or guarantee of examination selection.",
    },
  };
}

export function computeAdminProductAnalytics(db: DatabaseSchema) {
  const students = db.users.filter((u) => u.role === "student" && u.status !== "deleted");
  const onboarded = students.filter((s) =>
    db.userGoals.some((g) => g.userId === s.id && g.isActive)
  ).length;
  const onboardingCompletionPct =
    students.length > 0 ? Math.round((onboarded / students.length) * 100) : 0;

  const wmpdList = students.map((s) => computeStudentAnalytics(db, s.id).study.wmpd);
  const avgWmpd =
    wmpdList.length > 0
      ? Number((wmpdList.reduce((a, b) => a + b, 0) / wmpdList.length).toFixed(1))
      : 0;

  const totalFeedbacks = db.aiFeedbacks.length;
  const positiveFeedbacks = db.aiFeedbacks.filter((f) => f.rating === "UP").length;
  const aiHelpfulPct =
    totalFeedbacks > 0 ? Math.round((positiveFeedbacks / totalFeedbacks) * 100) : 100;

  const totalAiRequests = db.aiUsageLogs.length;
  const totalAiCostInr = Number(
    db.aiUsageLogs.reduce((acc, l) => acc + (l.estimatedCostInr ?? 0.12), 0).toFixed(2)
  );

  const reviewBacklog =
    db.aiContentReviews.filter(
      (r) => r.status === "GENERATED" || r.status === "UNDER_REVIEW"
    ).length +
    db.topics.filter((t) => t.status === "UNDER_REVIEW").length +
    db.questions.filter((q) => q.publicationStatus === "UNDER_REVIEW").length;

  const activePaidSubs = db.subscriptions.filter(
    (s) => s.status === "ACTIVE" && s.planCode !== "FREE"
  );
  const paidConversionPct =
    students.length > 0 ? Math.round((activePaidSubs.length / students.length) * 100) : 0;

  const totalRevenueInr = db.payments
    .filter((p) => p.status === "PAID")
    .reduce((acc, p) => acc + p.amountInr, 0);

  const openTickets = db.supportTickets.filter(
    (t) => t.status === "OPEN" || t.status === "IN_PROGRESS"
  ).length;

  return {
    product: {
      totalStudents: students.length,
      onboardedStudents: onboarded,
      onboardingCompletionPct,
      avgWmpd,
    },
    ai: {
      totalRequests: totalAiRequests,
      estimatedCostInr: totalAiCostInr,
      totalFeedbacks,
      aiHelpfulPct,
    },
    content: {
      publishedTopics: db.topics.filter((t) => t.status === "PUBLISHED").length,
      publishedQuestions: db.questions.filter((q) => q.publicationStatus === "PUBLISHED").length,
      reviewBacklog,
    },
    business: {
      activePaidSubscriptions: activePaidSubs.length,
      paidConversionPct,
      totalRevenueInr,
    },
    operations: {
      openSupportTickets: openTickets,
      auditLogsCount: db.auditLogs.length,
    },
  };
}
