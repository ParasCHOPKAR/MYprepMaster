"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FileText,
  Sparkles,
  Video,
} from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/stores/app-store";
import { hasPlanFeature } from "@/lib/permissions/entitlements";
import type {
  Chapter,
  Question,
  Resource,
  StudentNote,
  Subject,
  Topic,
  TopicProgress,
} from "@/types/domain";

export default function TopicStudyPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = use(params);
  const { user, lang } = useAppStore();
  const canAiCoach = user ? hasPlanFeature(user, "AI_COACH") : false;
  const canRevision = user ? hasPlanFeature(user, "SPACED_REVISION") : false;

  const [topic, setTopic] = useState<Topic | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [progress, setProgress] = useState<TopicProgress | null>(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [aiSummary, setAiSummary] = useState<string[]>([]);
  const [relatedTopics, setRelatedTopics] = useState<
    Array<{ id: string; titleEn: string; titleMr: string }>
  >([]);
  const [feedback, setFeedback] = useState("");

  async function loadTopic() {
    const res = await fetch(`/api/topics/${topicId}`);
    if (res.ok) {
      const d = await res.json();
      setTopic(d.topic);
      setChapter(d.chapter);
      setSubject(d.subject);
      setResources(d.resources || []);
      setQuestions(d.questions || []);
      setRelatedTopics(d.relatedTopics || []);
      setProgress(d.progress);
      setBookmarked(Boolean(d.isBookmarked));
      setNotes(d.notes || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/topics/${topicId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setTopic(d.topic);
        setChapter(d.chapter);
        setSubject(d.subject);
        setResources(d.resources || []);
        setQuestions(d.questions || []);
        setRelatedTopics(d.relatedTopics || []);
        setProgress(d.progress);
        setBookmarked(Boolean(d.isBookmarked));
        setNotes(d.notes || []);
      });
    return () => {
      active = false;
    };
  }, [topicId]);

  async function updateStatus(status: TopicProgress["status"]) {
    const res = await fetch("/api/progress", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId, status, addMinutes: 20 }),
    });
    if (res.ok) {
      const d = await res.json();
      setProgress(d.progress);
      setFeedback(
        status === "COMPLETED"
          ? "Topic marked Completed! Revision #1 automatically scheduled for tomorrow."
          : `Topic status updated to ${status}.`
      );
    }
  }

  async function toggleBookmark() {
    if (!topic) return;
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemType: "TOPIC",
        itemId: topic.id,
        title: topic.titleEn,
        subtitle: subject?.nameEn,
        href: `/study/${topic.id}`,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setBookmarked(Boolean(d.bookmarked));
    }
  }

  async function savePersonalNote(e: React.FormEvent) {
    e.preventDefault();
    if (!topic) return;
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: noteTitle || `${topic.titleEn} — Notes`,
        content: noteContent,
        topicId: topic.id,
        subjectId: topic.subjectId,
        language: lang,
      }),
    });
    if (res.ok) {
      setNoteTitle("");
      setNoteContent("");
      loadTopic();
    }
  }

  async function generateSummary() {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SUMMARISE", topicId, language: lang }),
    });
    if (res.ok) {
      const d = await res.json();
      setAiSummary(d.bullets || []);
    }
  }

  if (!topic) {
    return (
      <StudentShell>
        <div className="p-8 text-center text-sm text-slate-600">Loading topic workspace...</div>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/syllabus"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Syllabus
            </Link>
            <div className="text-xs text-slate-500">
              {subject?.nameEn} → {chapter?.titleEn}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{topic.titleEn}</h1>
            <div className="text-sm text-slate-600 font-medium">{topic.titleMr}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleBookmark}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                bookmarked
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "bg-white border-slate-200 text-slate-700"
              }`}
            >
              <Bookmark className="w-4 h-4" />
              {bookmarked ? "Bookmarked" : "Bookmark"}
            </button>
            {canRevision && (
              <button
                onClick={() => updateStatus("NEEDS_REVISION")}
                className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
              >
                Flag for Revision
              </button>
            )}
            <button
              onClick={() => updateStatus("COMPLETED")}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {progress?.status === "COMPLETED" ? "Completed" : "Mark Completed"}
            </button>
          </div>
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {feedback}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Core Bilingual Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge tone="blue">{topic.difficulty}</Badge>
                  <Badge tone="slate">{topic.estimatedMinutes} min est.</Badge>
                  <Badge tone={progress?.status === "COMPLETED" ? "green" : "amber"}>
                    {progress?.status || "NOT_STARTED"}
                  </Badge>
                </div>
                {canAiCoach && (
                  <button
                    onClick={generateSummary}
                    className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> AI Short Revision Notes
                  </button>
                )}
              </div>

              {aiSummary.length > 0 && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1.5">
                  <div className="text-xs font-bold text-blue-900">
                    AI-Generated Short Revision Notes
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-blue-950">
                    {aiSummary.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Learning Objectives
                </h2>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  {topic.objectivesEn.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>

              {(lang === "EN" || lang === "BOTH") && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">Detailed Notes (English)</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{topic.notesEn}</p>
                  <div className="pt-2">
                    <div className="text-xs font-bold text-slate-800 mb-1">Important Facts:</div>
                    <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                      {topic.importantFactsEn.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {(lang === "MR" || lang === "BOTH") && (
                <div className="p-4 rounded-xl bg-blue-50/40 border border-blue-200 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">सविस्तर टिपण (मराठी)</h3>
                  <p className="text-sm text-slate-800 leading-relaxed">{topic.notesMr}</p>
                  <div className="pt-2">
                    <div className="text-xs font-bold text-slate-800 mb-1">महत्त्वाची तथ्ये:</div>
                    <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                      {topic.importantFactsMr.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Topic Practice & PYQs */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="font-bold text-slate-900">
                Linked PYQs &amp; Topic Practice ({questions.length})
              </h2>
              {questions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No direct questions mapped yet. Visit Practice Module for mixed questions.
                </p>
              ) : (
                <div className="space-y-4">
                  {questions.map((q, idx) => {
                    const chosen = selectedAnswers[q.id];
                    const correct = q.correctOptionIds[0];
                    return (
                      <div key={q.id} className="p-4 rounded-xl border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Question #{idx + 1}</span>
                          <Badge tone={q.sourceType === "OFFICIAL_PYQ" ? "navy" : "slate"}>
                            {q.sourceType === "OFFICIAL_PYQ"
                              ? `PYQ ${q.year || ""}`
                              : q.sourceType}
                          </Badge>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                          {lang === "MR" ? q.textMr : q.textEn}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const isPicked = chosen === opt.id;
                            const isRight = chosen && opt.id === correct;
                            const isWrong = isPicked && opt.id !== correct;
                            return (
                              <button
                                key={opt.id}
                                onClick={() =>
                                  setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                                }
                                className={`p-2.5 rounded-lg border text-left text-xs ${
                                  isRight
                                    ? "bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold"
                                    : isWrong
                                    ? "bg-rose-50 border-rose-400 text-rose-900"
                                    : "bg-white border-slate-200 hover:bg-slate-50"
                                }`}
                              >
                                <span className="font-bold uppercase mr-1.5">{opt.id}.</span>
                                {lang === "MR" ? opt.textMr : opt.textEn}
                              </button>
                            );
                          })}
                        </div>
                        {chosen && (
                          <div className="p-3 rounded-lg bg-slate-50 text-xs text-slate-700">
                            <strong>Explanation:</strong>{" "}
                            {lang === "MR" ? q.explanationMr : q.explanationEn}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Rail: Provenance + Resources + Related + Private Notes */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm">Content Provenance</h2>
                <Badge tone="green">Verified v{topic.version || 1}</Badge>
              </div>
              <div className="text-slate-600 space-y-1">
                <div>Author: <span className="font-semibold text-slate-900">{topic.authorName || "Editorial Team"}</span></div>
                <div>Reviewer: <span className="font-semibold text-slate-900">{topic.reviewerName || "Subject Reviewer"}</span></div>
                <div>Last Reviewed: <span className="font-semibold text-slate-900">{topic.lastReviewedAt || "2025-11-15"}</span></div>
                <div>
                  Source:{" "}
                  <a
                    href={topic.sourceUrl || "https://mpsc.gov.in"}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-700 underline font-semibold"
                  >
                    {topic.sourceName || "MPSC Official Syllabus"}
                  </a>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <Link
                  href={`/support?category=CONTENT_ERROR&entityType=Topic&entityId=${topic.id}`}
                  className="text-rose-700 font-semibold hover:underline"
                >
                  Report Content / Translation Error →
                </Link>
              </div>
            </div>

            {relatedTopics.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                <h2 className="font-bold text-slate-900 text-sm">Related Topics</h2>
                <div className="space-y-1.5">
                  {relatedTopics.map((rt) => (
                    <Link
                      key={rt.id}
                      href={`/study/${rt.id}`}
                      className="block p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                    >
                      {lang === "MR" ? rt.titleMr : rt.titleEn}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-slate-900 text-sm">Learning Resources</h2>
              {resources.length === 0 ? (
                <p className="text-xs text-slate-500">No external PDFs/videos attached yet.</p>
              ) : (
                <div className="space-y-2">
                  {resources.map((r) => (
                    <a
                      key={r.id}
                      href={r.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50"
                    >
                      {r.resourceType === "VIDEO_LINK" ? (
                        <Video className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      ) : (
                        <FileText className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-900">{r.title}</div>
                        <div className="text-[11px] text-slate-500">{r.resourceType}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-slate-900 text-sm">Private Personal Notes</h2>
              <form onSubmit={savePersonalNote} className="space-y-2.5">
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note heading..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={3}
                  required
                  placeholder="Write private English or Marathi revision points..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2 rounded-lg"
                >
                  Save Private Note
                </button>
              </form>
              <div className="space-y-2 pt-2">
                {notes.map((n) => (
                  <div key={n.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                    <p className="text-[11px] text-slate-600 mt-1 whitespace-pre-wrap">
                      {n.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
