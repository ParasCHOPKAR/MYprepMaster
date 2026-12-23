"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { Chapter, Exam, Post, Resource, Subject, SyllabusVersion, Topic } from "@/types/domain";

export default function AdminSyllabusPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [versions, setVersions] = useState<SyllabusVersion[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [msg, setMsg] = useState("");

  // Form states
  const [postName, setPostName] = useState("");
  const [postCode, setPostCode] = useState("");
  const [svName, setSvName] = useState("");
  const [topicTitleEn, setTopicTitleEn] = useState("");
  const [topicTitleMr, setTopicTitleMr] = useState("");
  const [topicChapterId, setTopicChapterId] = useState("ch_pol_1");
  const [topicSummaryEn, setTopicSummaryEn] = useState("");
  const [resTitle, setResTitle] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resSubjectId, setResSubjectId] = useState("sub_polity");

  async function loadAll() {
    const res = await fetch("/api/admin/syllabus");
    if (res.ok) {
      const d = await res.json();
      setExams(d.exams || []);
      setPosts(d.posts || []);
      setVersions(d.syllabusVersions || []);
      setSubjects(d.subjects || []);
      setChapters(d.chapters || []);
      setTopics(d.topics || []);
      setResources(d.resources || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/syllabus")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setExams(d.exams || []);
        setPosts(d.posts || []);
        setVersions(d.syllabusVersions || []);
        setSubjects(d.subjects || []);
        setChapters(d.chapters || []);
        setTopics(d.topics || []);
        setResources(d.resources || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function createEntity(entity: string, data: Record<string, unknown>) {
    setMsg("");
    const res = await fetch("/api/admin/syllabus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, data }),
    });
    const d = await res.json();
    if (!res.ok) {
      setMsg(d.error || "Action failed");
      return;
    }
    setMsg(`${entity} saved successfully.`);
    loadAll();
  }

  async function updateLifecycle(entity: string, id: string, publicationStatus: string) {
    await fetch("/api/admin/syllabus", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, id, publicationStatus }),
    });
    loadAll();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Examinations, Versioned Syllabus &amp; CMS
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Create posts, non-destructive syllabus versions, bilingual topics, and study resources.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Add Post */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createEntity("POST", { name: postName, code: postCode, examGroup: "GROUP_B" });
              setPostName("");
              setPostCode("");
            }}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0"
          >
            <h2 className="font-bold text-sm text-slate-900">Add Examination Post</h2>
            <input
              value={postName}
              onChange={(e) => setPostName(e.target.value)}
              required
              placeholder="Post Name (e.g. Sub-Registrar)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              value={postCode}
              onChange={(e) => setPostCode(e.target.value)}
              required
              placeholder="Post Code (e.g. SUB_REG)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
              Add Post
            </button>
          </form>

          {/* Add Syllabus Version */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createEntity("SYLLABUS_VERSION", {
                name: svName,
                examGroup: "GROUP_B",
                postIds: posts.map((p) => p.id),
                stage: "PRELIMS",
                notificationYear: 2026,
              });
              setSvName("");
            }}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0"
          >
            <h2 className="font-bold text-sm text-slate-900">Create New Syllabus Version</h2>
            <input
              value={svName}
              onChange={(e) => setSvName(e.target.value)}
              required
              placeholder="e.g. Group B Prelims Revised 2026"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <p className="text-[11px] text-slate-500">
              Never overwrites previously published syllabi — creates a new versioned snapshot.
            </p>
            <button className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
              Publish New Version
            </button>
          </form>

          {/* Add Topic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createEntity("TOPIC", {
                chapterId: topicChapterId,
                titleEn: topicTitleEn,
                titleMr: topicTitleMr,
                summaryEn: topicSummaryEn,
                notesEn: topicSummaryEn,
                syllabusVersionId: versions[0]?.id,
              });
              setTopicTitleEn("");
              setTopicTitleMr("");
              setTopicSummaryEn("");
            }}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-2.5 min-w-0"
          >
            <h2 className="font-bold text-sm text-slate-900">Add Bilingual Topic</h2>
            <select
              value={topicChapterId}
              onChange={(e) => setTopicChapterId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titleEn}
                </option>
              ))}
            </select>
            <input
              value={topicTitleEn}
              onChange={(e) => setTopicTitleEn(e.target.value)}
              required
              placeholder="Topic Title (English)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              value={topicTitleMr}
              onChange={(e) => setTopicTitleMr(e.target.value)}
              placeholder="विषयाचे नाव (मराठी)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              value={topicSummaryEn}
              onChange={(e) => setTopicSummaryEn(e.target.value)}
              placeholder="Short summary..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button className="w-full py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
              Create Topic
            </button>
          </form>
        </div>

        {/* Study Material Upload / Metadata */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createEntity("RESOURCE", {
              title: resTitle,
              fileUrl: resUrl,
              subjectId: resSubjectId,
              topicId: topics[0]?.id,
              resourceType: "PDF_NOTES",
            });
            setResTitle("");
            setResUrl("");
          }}
          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-4 min-w-0">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Study Material Title
            </label>
            <input
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              required
              placeholder="e.g. Polity Constitutional Amendments PDF"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="md:col-span-4 min-w-0">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Object Storage URL / Signed Resource Link
            </label>
            <input
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              required
              placeholder="https://cdn.mpscmaster.in/notes/amendments.pdf"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <select
            value={resSubjectId}
            onChange={(e) => setResSubjectId(e.target.value)}
            className="md:col-span-2 w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameEn}
              </option>
            ))}
          </select>
          <button className="md:col-span-2 w-full px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Publish Resource
          </button>
        </form>

        {/* Active Syllabus Versions & Topics Lifecycle */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0">
            <h2 className="font-bold text-sm text-slate-900">
              Configured Exams ({exams.length}) &amp; Syllabus Versions ({versions.length})
            </h2>
            <div className="space-y-2">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 break-words">{v.name}</div>
                    <div className="text-slate-500">
                      {v.examGroup} • {v.stage} • {v.notificationYear}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Badge tone={v.publicationStatus === "PUBLISHED" ? "green" : "amber"}>
                      {v.publicationStatus}
                    </Badge>
                    {v.publicationStatus === "PUBLISHED" && (
                      <button
                        onClick={() => updateLifecycle("SYLLABUS_VERSION", v.id, "ARCHIVED")}
                        className="text-slate-500 hover:underline"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0">
            <h2 className="font-bold text-sm text-slate-900">
              Topics ({topics.length}) &amp; Resources ({resources.length}) — 6-State Editorial Lifecycle
            </h2>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {topics.map((t) => (
                <div key={t.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900 break-words sm:truncate">{t.titleEn}</div>
                    <div className="text-[11px] text-slate-500 break-words sm:truncate">{t.titleMr}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={t.status}
                      onChange={(e) => updateLifecycle("TOPIC", t.id, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                    >
                      <option value="DRAFT">DRAFT</option>
                      <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                      <option value="CHANGES_REQUESTED">CHANGES_REQUESTED</option>
                      <option value="APPROVED">APPROVED</option>
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="RETIRED">RETIRED</option>
                    </select>
                    <Badge tone={t.status === "PUBLISHED" ? "green" : "amber"}>
                      {t.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
