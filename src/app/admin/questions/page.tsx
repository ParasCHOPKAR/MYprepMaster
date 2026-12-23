"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Badge } from "@/components/ui/Badge";
import type { Question, Subject, Test } from "@/types/domain";

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [textEn, setTextEn] = useState("");
  const [textMr, setTextMr] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correct, setCorrect] = useState("a");
  const [explanationEn, setExplanationEn] = useState("");
  const [subjectId, setSubjectId] = useState("sub_polity");
  const [sourceType, setSourceType] = useState("ADMIN_CREATED");
  const [testTitle, setTestTitle] = useState("");
  const [testDuration, setTestDuration] = useState(15);
  const [bulkJson, setBulkJson] = useState("");
  const [rowErrors, setRowErrors] = useState<Array<{ row: number; error: string }>>([]);
  const [msg, setMsg] = useState("");

  async function loadData() {
    const res = await fetch("/api/admin/questions");
    if (res.ok) {
      const d = await res.json();
      setQuestions(d.questions || []);
      setTests(d.tests || []);
      setSubjects(d.subjects || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/questions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setQuestions(d.questions || []);
        setTests(d.tests || []);
        setSubjects(d.subjects || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        textEn,
        textMr: textMr || textEn,
        options: [
          { id: "a", textEn: optA, textMr: optA },
          { id: "b", textEn: optB, textMr: optB },
          { id: "c", textEn: optC, textMr: optC },
          { id: "d", textEn: optD, textMr: optD },
        ],
        correctOptionIds: [correct],
        explanationEn,
        explanationMr: explanationEn,
        subjectId,
        sourceType,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg("Question added to bank.");
      setTextEn("");
      setTextMr("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setExplanationEn("");
      loadData();
    } else {
      setMsg(d.error || "Failed to add question");
    }
  }

  async function createTest(e: React.FormEvent) {
    e.preventDefault();
    const qIds = questions.slice(0, 6).map((q) => q.id);
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "TEST",
        data: {
          title: testTitle,
          durationMinutes: Number(testDuration),
          questionIds: qIds,
          accessLevel: "FREE",
        },
      }),
    });
    if (res.ok) {
      setTestTitle("");
      setMsg("New Mock Test created and configured.");
      loadData();
    }
  }

  async function bulkImport() {
    setRowErrors([]);
    try {
      const items = JSON.parse(bulkJson);
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity: "BULK_QUESTIONS", items }),
      });
      const d = await res.json();
      setRowErrors(d.rowErrors || []);
      setMsg(
        res.ok
          ? `Imported ${d.importedCount} question(s) into UNDER_REVIEW queue (never auto-published).`
          : d.error
      );
      if (res.ok) {
        setBulkJson("");
        loadData();
      }
    } catch {
      setMsg("Invalid JSON array for bulk import.");
    }
  }

  async function updateQuestionStatus(id: string, publicationStatus: string) {
    const res = await fetch("/api/admin/questions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, publicationStatus }),
    });
    const d = await res.json();
    if (!res.ok) {
      setMsg(d.error || "Could not update question status");
      return;
    }
    loadData();
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Question Bank, Bulk Import &amp; Mock Test Builder
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Maintain separation between Official PYQs, Admin-created questions, and AI-generated items.
          </p>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <form
            onSubmit={addQuestion}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 min-w-0"
          >
            <h2 className="font-bold text-sm text-slate-900">Add Question to Bank</h2>
            <textarea
              value={textEn}
              onChange={(e) => setTextEn(e.target.value)}
              required
              rows={2}
              placeholder="Question text (English)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <textarea
              value={textMr}
              onChange={(e) => setTextMr(e.target.value)}
              rows={2}
              placeholder="प्रश्न (मराठी)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              <input value={optA} onChange={(e) => setOptA(e.target.value)} required placeholder="Option A" className="w-full min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input value={optB} onChange={(e) => setOptB(e.target.value)} required placeholder="Option B" className="w-full min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input value={optC} onChange={(e) => setOptC(e.target.value)} required placeholder="Option C" className="w-full min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input value={optD} onChange={(e) => setOptD(e.target.value)} required placeholder="Option D" className="w-full min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select value={correct} onChange={(e) => setCorrect(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="a">Correct: A</option>
                <option value="b">Correct: B</option>
                <option value="c">Correct: C</option>
                <option value="d">Correct: D</option>
              </select>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.nameEn}</option>
                ))}
              </select>
              <select value={sourceType} onChange={(e) => setSourceType(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="ADMIN_CREATED">ADMIN_CREATED</option>
                <option value="OFFICIAL_PYQ">OFFICIAL_PYQ</option>
                <option value="AI_GENERATED">AI_GENERATED</option>
              </select>
            </div>
            <input
              value={explanationEn}
              onChange={(e) => setExplanationEn(e.target.value)}
              required
              placeholder="Explanation..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
              Save Question
            </button>
          </form>

          <div className="space-y-4 sm:space-y-6 min-w-0">
            <form
              onSubmit={createTest}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3"
            >
              <h2 className="font-bold text-sm text-slate-900">Configure New Mock Test</h2>
              <input
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                required
                placeholder="Test Title (e.g. Weekly Group B Prelims Test #2)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="number"
                value={testDuration}
                onChange={(e) => setTestDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <button className="w-full py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                Create Test from Bank ({Math.min(6, questions.length)} Qs)
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-sm text-slate-900">Bulk JSON Question Importer</h2>
              <textarea
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                rows={4}
                placeholder='[{"textEn":"...","textMr":"...","options":[{"id":"a","textEn":"...","textMr":"..."},{"id":"b","textEn":"...","textMr":"..."}],"correctOptionIds":["a"],"explanationEn":"...","explanationMr":"...","subjectId":"sub_polity"}]'
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <button
                onClick={bulkImport}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Validate &amp; Import to Review Queue
              </button>
              {rowErrors.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1 break-words">
                  <div className="font-bold">Row-level validation errors:</div>
                  {rowErrors.map((re) => (
                    <div key={re.row}>
                      Row {re.row}: {re.error}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-2 min-w-0">
          <h2 className="font-bold text-sm text-slate-900">
            Configured Tests ({tests.length}) &amp; Questions ({questions.length})
          </h2>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {questions.slice(0, 20).map((q) => (
              <div key={q.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="min-w-0 flex-1 break-words sm:truncate font-medium text-slate-800">
                  {q.textEn}
                </span>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Badge tone={q.sourceType === "OFFICIAL_PYQ" ? "navy" : "blue"}>
                    {q.sourceType}
                  </Badge>
                  <select
                    value={q.publicationStatus}
                    onChange={(e) => updateQuestionStatus(q.id, e.target.value)}
                    className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                    <option value="CHANGES_REQUESTED">CHANGES_REQUESTED</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="RETIRED">RETIRED</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
