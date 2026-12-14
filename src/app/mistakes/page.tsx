"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, PlusCircle, Trash2 } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { Subject } from "@/types/domain";

interface MistakeRow {
  id: string;
  subjectId: string;
  subjectName: string;
  topicName?: string;
  questionText: string;
  wrongAnswer: string;
  correctAnswer: string;
  reason: string;
  resolved: boolean;
  createdAt: string;
}

export default function MistakeNotebookPage() {
  const [mistakes, setMistakes] = useState<MistakeRow[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("sub_pol");
  const [questionText, setQuestionText] = useState("");
  const [wrongAnswer, setWrongAnswer] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [reason, setReason] = useState("");
  const [filter, setFilter] = useState<"ALL" | "UNRESOLVED" | "RESOLVED">("ALL");

  async function loadMistakes() {
    const res = await fetch("/api/mistakes");
    if (res.ok) {
      const d = await res.json();
      setMistakes(d.mistakes || []);
      setSubjects(d.subjects || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/mistakes")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) {
          setMistakes(d.mistakes || []);
          setSubjects(d.subjects || []);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function addMistake(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/mistakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subjectId,
        questionText,
        wrongAnswer,
        correctAnswer,
        reason,
      }),
    });
    if (res.ok) {
      setQuestionText("");
      setWrongAnswer("");
      setCorrectAnswer("");
      setReason("");
      loadMistakes();
    }
  }

  async function toggleResolved(item: MistakeRow) {
    await fetch("/api/mistakes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, resolved: !item.resolved }),
    });
    loadMistakes();
  }

  async function removeMistake(id: string) {
    await fetch(`/api/mistakes?id=${id}`, { method: "DELETE" });
    loadMistakes();
  }

  const visible = mistakes.filter((m) =>
    filter === "UNRESOLVED" ? !m.resolved : filter === "RESOLVED" ? m.resolved : true
  );

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-[#5a081c] via-[#7a0d27] to-[#490616] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase tracking-wider mb-1">
              Personal Mistake Notebook
            </div>
            <h1 className="text-2xl font-extrabold">Error Log &amp; Concept Remediation</h1>
            <p className="text-xs text-[#f6dce2] mt-1">
              Incorrect practice questions are logged automatically so repeated mistakes never go unnoticed.
            </p>
          </div>
          <div className="text-xs bg-white/10 px-4 py-2 rounded-xl border border-white/15">
            Unresolved: <b>{mistakes.filter((m) => !m.resolved).length}</b> • Resolved:{" "}
            <b>{mistakes.filter((m) => m.resolved).length}</b>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <form
            onSubmit={addMistake}
            className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3 h-fit"
          >
            <h2 className="text-sm font-extrabold text-[#1f1216] flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4 text-[#7a0d27]" /> Log a Manual Mistake
            </h2>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameEn}
                </option>
              ))}
            </select>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              required
              rows={2}
              placeholder="Question / concept you got wrong..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              value={wrongAnswer}
              onChange={(e) => setWrongAnswer(e.target.value)}
              placeholder="What you marked / assumed"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              placeholder="Correct answer / rule"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              rows={2}
              placeholder="Why the mistake happened (e.g. Article confusion, silly calculation error)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Save to Mistake Notebook
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex gap-2">
              {(["ALL", "UNRESOLVED", "RESOLVED"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                    filter === f
                      ? "bg-[#7a0d27] text-white"
                      : "bg-white border border-[#eadcdf] text-[#5e3942]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {visible.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6e5a60]">
                No mistake entries in this view yet. Answer MCQs in Practice or log a tricky question manually.
              </div>
            ) : (
              visible.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge tone={m.resolved ? "green" : "amber"}>
                          {m.resolved ? "Resolved" : "Needs Review"}
                        </Badge>
                        <span className="text-xs font-bold text-[#7a0d27]">{m.subjectName}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#1f1216] mt-1">{m.questionText}</h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleResolved(m)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
                      >
                        {m.resolved ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Reopen
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Mark Resolved
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeMistake(m.id)}
                        aria-label="Delete mistake"
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs pt-1">
                    {m.wrongAnswer && (
                      <div className="p-2 rounded-lg bg-rose-50 text-rose-900">
                        <b>Your Answer:</b> {m.wrongAnswer}
                      </div>
                    )}
                    {m.correctAnswer && (
                      <div className="p-2 rounded-lg bg-emerald-50 text-emerald-900">
                        <b>Correct Answer:</b> {m.correctAnswer}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-[#4b383d] bg-[#faf6f2] p-2.5 rounded-lg border border-[#eadcdf]">
                    <b>Reason &amp; Takeaway:</b> {m.reason}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
