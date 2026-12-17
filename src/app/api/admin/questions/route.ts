import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireRole } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { questionCreateSchema } from "@/validators/schemas";
import { recordAuditLog } from "@/services/audit.service";

export async function GET() {
  const auth = await requireRole(["super_admin", "content_editor", "ai_reviewer"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  return NextResponse.json({
    questions: db.questions,
    tests: db.tests,
    subjects: db.subjects,
    topics: db.topics,
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin", "content_editor"]);
  if (auth.error) return auth.error;

  const body = await req.json();

  if (body.entity === "TEST") {
    const t = body.data;
    const test = await mutateDbAsync((db) => {
      const created = {
        id: generateId("test"),
        title: t.title,
        testType: t.testType || "PRELIMS_MOCK",
        examGroup: t.examGroup || "BOTH",
        postId: t.postId,
        stage: t.stage || "PRELIMS",
        durationMinutes: Number(t.durationMinutes) || 20,
        totalQuestions: (t.questionIds || []).length,
        totalMarks: (t.questionIds || []).length * (Number(t.positiveMark) || 2),
        positiveMark: Number(t.positiveMark) || 2,
        negativeMark: Number(t.negativeMark) || 0.5,
        scoringRuleVersion: "v1.0",
        questionIds: t.questionIds || [],
        languages: ["EN", "MR"] as ("EN" | "MR")[],
        accessLevel: t.accessLevel || "FREE",
        instructions: t.instructions || "Standard MPSC negative marking rules apply.",
        publicationStatus:
          auth.user.role === "super_admin" ? ("PUBLISHED" as const) : ("UNDER_REVIEW" as const),
      };
      db.tests.unshift(created);
      recordAuditLog(db, auth.user, "CREATE_TEST", "Test", created.id, created.title);
      return created;
    });
    return NextResponse.json({ test }, { status: 201 });
  }

  // Bulk import with row-level validation; never auto-published (Sec 8.4)
  if (body.entity === "BULK_QUESTIONS" && Array.isArray(body.items)) {
    const validItems: ReturnType<typeof questionCreateSchema.parse>[] = [];
    const rowErrors: Array<{ row: number; error: string }> = [];

    body.items.forEach((item: unknown, idx: number) => {
      const parsed = questionCreateSchema.safeParse(item);
      if (parsed.success) {
        validItems.push(parsed.data);
      } else {
        rowErrors.push({
          row: idx + 1,
          error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
        });
      }
    });

    if (validItems.length === 0) {
      return NextResponse.json(
        {
          error: "No valid questions found in import payload",
          rowErrors,
        },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const count = await mutateDbAsync((db) => {
      for (const q of validItems) {
        db.questions.unshift({
          id: generateId("q"),
          ...q,
          authorName: auth.user.fullName,
          answerKeyVersion: "v1.0",
          verificationStatus: q.sourceType === "AI_GENERATED" ? "PENDING" : "VERIFIED",
          // Imports always enter UNDER_REVIEW per Section 8.4 ("Never publish imports automatically")
          publicationStatus: "UNDER_REVIEW",
          correctionHistory: [
            {
              date: nowIso,
              editorEmail: auth.user.email,
              summary: "Bulk imported into UNDER_REVIEW queue",
            },
          ],
        });
      }
      recordAuditLog(
        db,
        auth.user,
        "BULK_IMPORT_QUESTIONS",
        "Question",
        "bulk",
        `Imported ${validItems.length} questions (${rowErrors.length} row errors)`
      );
      return validItems.length;
    });

    return NextResponse.json(
      { importedCount: count, rowErrors, status: "UNDER_REVIEW" },
      { status: 201 }
    );
  }

  const parsed = questionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid question fields" },
      { status: 400 }
    );
  }

  const question = await mutateDbAsync((db) => {
    const created = {
      id: generateId("q"),
      ...parsed.data,
      authorName: auth.user.fullName,
      answerKeyVersion: "v1.0",
      verificationStatus:
        parsed.data.sourceType === "AI_GENERATED" ? ("PENDING" as const) : ("VERIFIED" as const),
      publicationStatus:
        auth.user.role === "super_admin" ? ("PUBLISHED" as const) : ("UNDER_REVIEW" as const),
    };
    db.questions.unshift(created);
    recordAuditLog(db, auth.user, "CREATE_QUESTION", "Question", created.id, created.textEn.slice(0, 60));
    return created;
  });

  return NextResponse.json({ question }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["super_admin", "ai_reviewer", "content_editor"]);
  if (auth.error) return auth.error;

  const { id, publicationStatus, correctionSummary, correctOptionIds } = await req.json();
  if (!id) return NextResponse.json({ error: "Question id required" }, { status: 400 });

  const updated = await mutateDbAsync((db) => {
    const q = db.questions.find((x) => x.id === id);
    if (!q) return null;

    if (
      publicationStatus &&
      ["DRAFT", "UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED", "PUBLISHED", "RETIRED"].includes(
        publicationStatus
      )
    ) {
      if (publicationStatus === "PUBLISHED" && auth.user.role === "content_editor") {
        return { forbidden: true as const };
      }
      q.publicationStatus = publicationStatus;
      if (publicationStatus === "APPROVED" || publicationStatus === "PUBLISHED") {
        q.reviewerName = auth.user.fullName;
        q.lastReviewedAt = new Date().toISOString().slice(0, 10);
        q.verificationStatus = "VERIFIED";
      }
    }

    if (Array.isArray(correctOptionIds) && correctOptionIds.length > 0) {
      q.correctOptionIds = correctOptionIds;
      const verNum = Number((q.answerKeyVersion || "v1.0").replace("v", "")) || 1;
      q.answerKeyVersion = `v${(verNum + 0.1).toFixed(1)}`;
    }

    if (correctionSummary) {
      if (!Array.isArray(q.correctionHistory)) q.correctionHistory = [];
      q.correctionHistory.unshift({
        date: new Date().toISOString(),
        editorEmail: auth.user.email,
        summary: String(correctionSummary),
      });
    }

    recordAuditLog(
      db,
      auth.user,
      "UPDATE_QUESTION",
      "Question",
      q.id,
      `${q.publicationStatus}${correctionSummary ? ` — ${correctionSummary}` : ""}`
    );
    return { question: q };
  });

  if (!updated) return NextResponse.json({ error: "Question not found" }, { status: 404 });
  if ("forbidden" in updated) {
    return NextResponse.json(
      { error: "Content Editors cannot directly publish; submit for Reviewer/Super Admin approval." },
      { status: 403 }
    );
  }
  return NextResponse.json(updated);
}
