import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireMpscAccess } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { getStudentCommandCentre } from "@/services/command-centre.service";
import { adaptPlanOnEarlyCompletion } from "@/services/planner.service";
import { scheduleInitialRevision } from "@/services/revision.service";
import {
  markLinkedTaskInProgress,
  reconcileActivePlanMetrics,
  stopRunningTimeEntriesForTask,
} from "@/services/study-sync.service";

export async function GET() {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  const db = await readDbAsync();
  const commandCentre = getStudentCommandCentre(db, auth.user.id);
  return NextResponse.json({ commandCentre });
}

export async function POST(req: Request) {
  const auth = await requireMpscAccess();
  if (auth.error) return auth.error;

  try {
    const {
      action,
      sessionId,
      topicId,
      addMinutes = 0,
      mcqsAttempted = 0,
      correctAnswers = 0,
      understandingRating,
    } = await req.json();

    if (
      ![
        "start-task",
        "complete-learning",
        "complete-practice",
        "mark-mastered",
      ].includes(action)
    ) {
      return NextResponse.json({ error: "Invalid today task action" }, { status: 400 });
    }

    const nowIso = new Date().toISOString();

    await mutateDbAsync((db) => {
      const ses = sessionId
        ? db.studySessions.find((s) => s.id === sessionId && s.userId === auth.user.id)
        : undefined;

      const resolvedTopicId = topicId || ses?.topicId;
      const topic = resolvedTopicId ? db.topics.find((t) => t.id === resolvedTopicId) : undefined;

      // Update session workflow state cleanly
      if (ses) {
        const safeAdd = Math.max(0, Number(addMinutes) || 0);
        if (safeAdd > 0) {
          ses.actualMinutes = (ses.actualMinutes || 0) + safeAdd;
        }
        const safeAttempted = Math.max(0, Number(mcqsAttempted) || 0);
        if (safeAttempted > 0) {
          ses.questionsAttempted = safeAttempted;
          ses.correctAnswers = Math.min(safeAttempted, Math.max(0, Number(correctAnswers || 0)));
          ses.incorrectAnswers = Math.max(0, safeAttempted - ses.correctAnswers);
        }
        if (typeof understandingRating === "number") {
          ses.understandingRating = understandingRating;
        }
        if (action === "start-task") {
          ses.taskStatus = "IN_PROGRESS";
          markLinkedTaskInProgress(db, auth.user.id, ses.id);
        } else if (action === "complete-learning") {
          ses.taskStatus = "LEARNING_COMPLETED";
          ses.actualMinutes = Math.max(ses.actualMinutes || 0, Math.round(ses.scheduledMinutes * 0.6));
        } else if (action === "complete-practice") {
          ses.taskStatus = "PRACTICE_COMPLETED";
          ses.status = "COMPLETED";
          ses.completionOutcome = "YES";
          ses.actualMinutes = Math.max(ses.actualMinutes || 0, ses.scheduledMinutes);
          ses.completedAt = nowIso;
          stopRunningTimeEntriesForTask(db, auth.user.id, {
            sessionId: ses.id,
            skipHistoryInsert: true,
          });
        } else if (action === "mark-mastered") {
          ses.taskStatus = "MASTERED";
          ses.status = "COMPLETED";
          ses.completionOutcome = "YES";
          ses.actualMinutes = Math.max(ses.actualMinutes || 0, ses.scheduledMinutes);
          ses.completedAt = nowIso;
          stopRunningTimeEntriesForTask(db, auth.user.id, {
            sessionId: ses.id,
            skipHistoryInsert: true,
          });
        }
      }

      // Synchronize TopicProgress (one shared source of truth with /syllabus & /my-plan)
      if (topic) {
        let prog = db.topicProgress.find(
          (tp) => tp.userId === auth.user.id && tp.topicId === topic.id
        );
        const accPct =
          mcqsAttempted > 0 ? Math.round((Number(correctAnswers || 0) / mcqsAttempted) * 100) : undefined;
        const targetStatus =
          action === "start-task"
            ? "IN_PROGRESS"
            : action === "complete-learning"
            ? "LEARNING_COMPLETED"
            : action === "complete-practice"
            ? "PRACTICE_COMPLETED"
            : "MASTERED";

        if (!prog) {
          prog = {
            id: generateId("tp"),
            userId: auth.user.id,
            topicId: topic.id,
            chapterId: topic.chapterId,
            subjectId: topic.subjectId,
            status: targetStatus,
            timeSpentMinutes: Number(addMinutes) || 15,
            practiceAttemptsCount: mcqsAttempted > 0 ? mcqsAttempted : undefined,
            practiceAccuracyPct: accPct,
            lastActivityAt: nowIso,
            completedAt: targetStatus === "MASTERED" || targetStatus === "PRACTICE_COMPLETED" ? nowIso : undefined,
          };
          db.topicProgress.push(prog);
        } else {
          prog.status = targetStatus;
          prog.timeSpentMinutes += Number(addMinutes) || 0;
          if (mcqsAttempted > 0) {
            prog.practiceAttemptsCount = (prog.practiceAttemptsCount ?? 0) + mcqsAttempted;
            prog.practiceAccuracyPct = accPct;
          }
          prog.lastActivityAt = nowIso;
          if (targetStatus === "MASTERED" || targetStatus === "PRACTICE_COMPLETED") {
            prog.completedAt = nowIso;
          }
        }

        if (targetStatus === "PRACTICE_COMPLETED" || targetStatus === "MASTERED") {
          scheduleInitialRevision(db, auth.user.id, topic.id);
          adaptPlanOnEarlyCompletion(db, auth.user.id, topic.id);
        }
      }
      reconcileActivePlanMetrics(db, auth.user.id);
    });

    const updatedDb = await readDbAsync();
    const commandCentre = getStudentCommandCentre(updatedDb, auth.user.id);
    return NextResponse.json({ ok: true, commandCentre });
  } catch {
    return NextResponse.json({ error: "Could not update task progress" }, { status: 500 });
  }
}
