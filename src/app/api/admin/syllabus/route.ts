import { NextResponse } from "next/server";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import { requireRole } from "@/lib/auth/session";
import { generateId } from "@/lib/auth/crypto";
import { recordAuditLog } from "@/services/audit.service";

export async function GET() {
  const auth = await requireRole(["super_admin", "content_editor"]);
  if (auth.error) return auth.error;

  const db = await readDbAsync(true);
  return NextResponse.json({
    exams: db.exams,
    posts: db.posts,
    syllabusVersions: db.syllabusVersions,
    subjects: db.subjects,
    chapters: db.chapters,
    topics: db.topics,
    syllabusMappings: db.syllabusMappings,
    resources: db.resources,
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin", "content_editor"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const { entity, data } = body;

  const outcome = await mutateDbAsync((db) => {
    const nowIso = new Date().toISOString();

    if (entity === "POST") {
      if (auth.user.role !== "super_admin") {
        return { error: "Only Super Admin can manage posts", status: 403 };
      }
      const post = {
        id: generateId("post"),
        name: data.name,
        nameMr: data.nameMr || data.name,
        code: String(data.code).toUpperCase(),
        examGroup: data.examGroup || "GROUP_B",
        description: data.description || "",
        eligibilityRef: data.eligibilityRef || "Graduate",
        notificationRef: data.notificationRef || "MPSC Notification",
        status: "ACTIVE" as const,
      };
      db.posts.push(post);
      recordAuditLog(db, auth.user, "CREATE_POST", "Post", post.id, `Added post ${post.code}`);
      return { created: post };
    }

    if (entity === "EXAM") {
      if (auth.user.role !== "super_admin") {
        return { error: "Only Super Admin can configure exams", status: 403 };
      }
      const exam = {
        id: generateId("exam"),
        name: data.name,
        code: String(data.code).toUpperCase(),
        examGroup: data.examGroup || "GROUP_B",
        applicablePostIds: data.applicablePostIds || [],
        stage: data.stage || "PRELIMS",
        notificationYear: Number(data.notificationYear) || 2026,
        syllabusVersionId: data.syllabusVersionId || db.syllabusVersions[0]?.id || "",
        questionCount: Number(data.questionCount) || 100,
        durationMinutes: Number(data.durationMinutes) || 60,
        totalMarks: Number(data.totalMarks) || 100,
        negativeMarkingRatio: Number(data.negativeMarkingRatio) || 0.25,
        languages: ["EN", "MR"] as ("EN" | "MR")[],
        status: "ACTIVE" as const,
      };
      db.exams.push(exam);
      recordAuditLog(db, auth.user, "CREATE_EXAM", "Exam", exam.id, `Created exam ${exam.code}`);
      return { created: exam };
    }

    if (entity === "SYLLABUS_VERSION") {
      if (auth.user.role !== "super_admin") {
        return { error: "Only Super Admin can manage syllabus versions", status: 403 };
      }
      const sv = {
        id: generateId("syl"),
        name: data.name,
        examGroup: data.examGroup || "GROUP_B",
        postIds: data.postIds || [],
        stage: data.stage || "PRELIMS",
        notificationYear: Number(data.notificationYear) || 2026,
        sourceDocument: data.sourceDocument || "MPSC_Official_Notification.pdf",
        sourceUrl: data.sourceUrl || "https://mpsc.gov.in",
        effectiveDate: data.effectiveDate || nowIso.slice(0, 10),
        verificationStatus: "VERIFIED" as const,
        publicationStatus: data.publicationStatus || "PUBLISHED",
        createdAt: nowIso,
      };
      db.syllabusVersions.unshift(sv);
      recordAuditLog(db, auth.user, "CREATE_SYLLABUS_VERSION", "SyllabusVersion", sv.id, sv.name);
      return { created: sv };
    }

    if (entity === "SUBJECT") {
      const sub = {
        id: generateId("sub"),
        nameEn: data.nameEn,
        nameMr: data.nameMr || data.nameEn,
        slug: String(data.nameEn).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: data.description || "",
        color: data.color || "#1d4ed8",
        order: db.subjects.length + 1,
        status: "PUBLISHED" as const,
      };
      db.subjects.push(sub);
      recordAuditLog(db, auth.user, "CREATE_SUBJECT", "Subject", sub.id, sub.nameEn);
      return { created: sub };
    }

    if (entity === "CHAPTER") {
      const ch = {
        id: generateId("ch"),
        subjectId: data.subjectId,
        titleEn: data.titleEn,
        titleMr: data.titleMr || data.titleEn,
        order: db.chapters.filter((c) => c.subjectId === data.subjectId).length + 1,
        estimatedMinutes: Number(data.estimatedMinutes) || 60,
        status: "PUBLISHED" as const,
      };
      db.chapters.push(ch);
      recordAuditLog(db, auth.user, "CREATE_CHAPTER", "Chapter", ch.id, ch.titleEn);
      return { created: ch };
    }

    if (entity === "TOPIC") {
      const chapter = db.chapters.find((c) => c.id === data.chapterId);
      const topic = {
        id: generateId("top"),
        chapterId: data.chapterId,
        subjectId: data.subjectId || chapter?.subjectId || "sub_polity",
        titleEn: data.titleEn,
        titleMr: data.titleMr || data.titleEn,
        summaryEn: data.summaryEn || "",
        summaryMr: data.summaryMr || "",
        objectivesEn: data.objectivesEn || ["Master core MPSC concepts"],
        notesEn: data.notesEn || "",
        notesMr: data.notesMr || "",
        importantFactsEn: data.importantFactsEn || [],
        importantFactsMr: data.importantFactsMr || [],
        examplesEn: data.examplesEn || [],
        difficulty: data.difficulty || "MEDIUM",
        estimatedMinutes: Number(data.estimatedMinutes) || 45,
        order: db.topics.filter((t) => t.chapterId === data.chapterId).length + 1,
        status: auth.user.role === "super_admin" ? ("PUBLISHED" as const) : ("UNDER_REVIEW" as const),
      };
      db.topics.push(topic);
      if (data.syllabusVersionId) {
        db.syllabusMappings.push({
          id: generateId("map"),
          syllabusVersionId: data.syllabusVersionId,
          topicId: topic.id,
          weightage: 1,
          isRequired: true,
        });
      }
      recordAuditLog(db, auth.user, "CREATE_TOPIC", "Topic", topic.id, topic.titleEn);
      return { created: topic };
    }

    if (entity === "RESOURCE") {
      const res = {
        id: generateId("res"),
        title: data.title,
        description: data.description || "",
        subjectId: data.subjectId,
        chapterId: data.chapterId,
        topicId: data.topicId,
        language: data.language || "BOTH",
        resourceType: data.resourceType || "PDF_NOTES",
        fileUrl: data.fileUrl || "#",
        accessLevel: data.accessLevel || "FREE",
        uploadedBy: auth.user.id,
        verificationStatus: "VERIFIED" as const,
        publicationStatus: auth.user.role === "super_admin" ? ("PUBLISHED" as const) : ("UNDER_REVIEW" as const),
        publishedAt: auth.user.role === "super_admin" ? nowIso : undefined,
      };
      db.resources.unshift(res);
      recordAuditLog(db, auth.user, "CREATE_RESOURCE", "Resource", res.id, res.title);
      return { created: res };
    }

    if (entity === "BULK_TOPICS" && Array.isArray(body.items)) {
      const rowErrors: Array<{ row: number; error: string }> = [];
      let importedCount = 0;

      body.items.forEach((item: Record<string, unknown>, idx: number) => {
        const titleEn = String(item.titleEn || "").trim();
        const chapterId = String(item.chapterId || "").trim();
        if (!titleEn || !chapterId) {
          rowErrors.push({
            row: idx + 1,
            error: "titleEn and chapterId are required",
          });
          return;
        }
        const chapter = db.chapters.find((c) => c.id === chapterId);
        if (!chapter) {
          rowErrors.push({ row: idx + 1, error: `Unknown chapterId: ${chapterId}` });
          return;
        }
        const duplicate = db.topics.find(
          (t) => t.chapterId === chapterId && t.titleEn.toLowerCase() === titleEn.toLowerCase()
        );
        if (duplicate) {
          rowErrors.push({ row: idx + 1, error: `Duplicate topic "${titleEn}" in chapter` });
          return;
        }
        const topic = {
          id: generateId("top"),
          chapterId,
          subjectId: String(item.subjectId || chapter.subjectId),
          titleEn,
          titleMr: String(item.titleMr || titleEn),
          summaryEn: String(item.summaryEn || ""),
          summaryMr: String(item.summaryMr || ""),
          objectivesEn: ["Master core MPSC concepts"],
          notesEn: String(item.notesEn || ""),
          notesMr: String(item.notesMr || ""),
          importantFactsEn: [],
          importantFactsMr: [],
          examplesEn: [],
          difficulty: (["EASY", "MEDIUM", "HARD"].includes(String(item.difficulty))
            ? item.difficulty
            : "MEDIUM") as "EASY" | "MEDIUM" | "HARD",
          estimatedMinutes: Number(item.estimatedMinutes) || 45,
          order: db.topics.filter((t) => t.chapterId === chapterId).length + 1,
          authorName: auth.user.fullName,
          version: 1,
          status: "UNDER_REVIEW" as const,
        };
        db.topics.push(topic);
        if (item.syllabusVersionId) {
          db.syllabusMappings.push({
            id: generateId("map"),
            syllabusVersionId: String(item.syllabusVersionId),
            topicId: topic.id,
            weightage: 1,
            isRequired: true,
          });
        }
        importedCount++;
      });

      if (importedCount === 0) {
        return {
          error: "No valid topics imported",
          rowErrors,
          status: 400,
        };
      }
      recordAuditLog(
        db,
        auth.user,
        "BULK_IMPORT_TOPICS",
        "Topic",
        "bulk",
        `Imported ${importedCount} topics into UNDER_REVIEW (${rowErrors.length} errors)`
      );
      return { importedCount, rowErrors, lifecycleStatus: "UNDER_REVIEW" };
    }

    return { error: "Unsupported syllabus entity", status: 400 };
  });

  if ("error" in outcome) {
    return NextResponse.json(
      { error: outcome.error, rowErrors: (outcome as { rowErrors?: unknown }).rowErrors },
      { status: typeof outcome.status === "number" ? outcome.status : 400 }
    );
  }
  return NextResponse.json(outcome, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["super_admin", "ai_reviewer", "content_editor"]);
  if (auth.error) return auth.error;

  const { entity, id, publicationStatus, reviewNotes, retirementReason } = await req.json();
  const validStates = [
    "DRAFT",
    "UNDER_REVIEW",
    "CHANGES_REQUESTED",
    "APPROVED",
    "PUBLISHED",
    "RETIRED",
    "ARCHIVED",
  ];
  if (!validStates.includes(publicationStatus)) {
    return NextResponse.json({ error: "Invalid lifecycle status" }, { status: 400 });
  }
  if (publicationStatus === "PUBLISHED" && auth.user.role === "content_editor") {
    return NextResponse.json(
      { error: "Content editors must submit for Reviewer/Super Admin approval before publishing." },
      { status: 403 }
    );
  }

  const updated = await mutateDbAsync((db) => {
    const nowDate = new Date().toISOString().slice(0, 10);
    if (entity === "TOPIC") {
      const t = db.topics.find((x) => x.id === id);
      if (!t) return null;
      t.status = publicationStatus;
      if (reviewNotes) t.reviewNotes = String(reviewNotes);
      if (retirementReason) t.retirementReason = String(retirementReason);
      if (publicationStatus === "APPROVED" || publicationStatus === "PUBLISHED") {
        t.reviewerName = auth.user.fullName;
        t.lastReviewedAt = nowDate;
      }
      if (!Array.isArray(t.correctionHistory)) t.correctionHistory = [];
      t.correctionHistory.unshift({
        date: new Date().toISOString(),
        editorEmail: auth.user.email,
        summary: `Lifecycle -> ${publicationStatus}${reviewNotes ? `: ${reviewNotes}` : ""}`,
      });
      recordAuditLog(db, auth.user, "UPDATE_TOPIC_STATUS", "Topic", id, `Status -> ${publicationStatus}`);
      return t;
    }
    if (entity === "SYLLABUS_VERSION") {
      const sv = db.syllabusVersions.find((x) => x.id === id);
      if (!sv) return null;
      sv.publicationStatus = publicationStatus;
      if (publicationStatus === "APPROVED" || publicationStatus === "PUBLISHED") {
        sv.reviewerName = auth.user.fullName;
        sv.lastReviewedAt = nowDate;
      }
      recordAuditLog(db, auth.user, "UPDATE_SYLLABUS_STATUS", "SyllabusVersion", id, `Status -> ${publicationStatus}`);
      return sv;
    }
    if (entity === "RESOURCE") {
      const r = db.resources.find((x) => x.id === id);
      if (!r) return null;
      r.publicationStatus = publicationStatus;
      if (publicationStatus === "APPROVED" || publicationStatus === "PUBLISHED") {
        r.reviewerName = auth.user.fullName;
        r.lastReviewedAt = nowDate;
      }
      recordAuditLog(db, auth.user, "UPDATE_RESOURCE_STATUS", "Resource", id, `Status -> ${publicationStatus}`);
      return r;
    }
    return null;
  });

  if (!updated) return NextResponse.json({ error: "Record not found" }, { status: 404 });
  return NextResponse.json({ updated });
}
