"use client";

import React, { useState } from "react";
import { CheckCircle2, Info, Save, ShieldCheck, Star } from "lucide-react";
import type { AyushiExam, AyushiExamVariant, AyushiUserExam } from "@/types/domain";
import { cn } from "@/lib/utils/format";

interface ExamSelectionDraft {
  examId: string;
  variantId: string | null;
  isPrimary: boolean;
  targetExamDate: string;
}

export function AyushiExamOnboardingPanel({
  exams,
  variants,
  initialSelected,
  recordsByExam,
  onSaved,
  compactMode = false,
}: {
  exams: AyushiExam[];
  variants: AyushiExamVariant[];
  initialSelected: AyushiUserExam[];
  recordsByExam?: Record<string, number>;
  onSaved: () => Promise<void> | void;
  compactMode?: boolean;
}) {
  const [drafts, setDrafts] = useState<Record<string, ExamSelectionDraft>>(() => {
    const init: Record<string, ExamSelectionDraft> = {};
    for (const ue of initialSelected) {
      init[ue.examId] = {
        examId: ue.examId,
        variantId: ue.variantId ?? null,
        isPrimary: ue.isPrimary,
        targetExamDate: ue.targetExamDate || "",
      };
    }
    return init;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  function toggleExam(exam: AyushiExam) {
    setError("");
    setSuccessMsg("");
    setDrafts((prev) => {
      const next = { ...prev };
      if (next[exam.id]) {
        delete next[exam.id];
        const remainingKeys = Object.keys(next);
        if (remainingKeys.length > 0 && !remainingKeys.some((k) => next[k].isPrimary)) {
          next[remainingKeys[0]] = { ...next[remainingKeys[0]], isPrimary: true };
        }
      } else {
        const examVariants = variants.filter((v) => v.examId === exam.id);
        next[exam.id] = {
          examId: exam.id,
          variantId: exam.hasVariants && examVariants.length > 0 ? examVariants[0].id : null,
          isPrimary: Object.keys(next).length === 0,
          targetExamDate: "",
        };
      }
      return next;
    });
  }

  function updateDraft(examId: string, patch: Partial<ExamSelectionDraft>) {
    setDrafts((prev) => {
      const next = { ...prev };
      if (!next[examId]) return prev;
      if (patch.isPrimary) {
        for (const key of Object.keys(next)) {
          next[key] = { ...next[key], isPrimary: key === examId };
        }
      } else {
        next[examId] = { ...next[examId], ...patch };
      }
      return next;
    });
  }

  async function handleSave() {
    const selections = Object.values(drafts);
    if (selections.length === 0) {
      setError("Please select at least one examination group.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/ayushi-aim/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selections: selections.map((s) => ({
            examId: s.examId,
            variantId: s.variantId || null,
            isPrimary: s.isPrimary,
            targetExamDate: s.targetExamDate || undefined,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save exam selections");
        return;
      }
      setSuccessMsg("Your examinations & recruitment variants are saved.");
      await onSaved();
    } catch {
      setError("Network error while saving examination preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-[#eadcdf] shadow-xs",
        compactMode ? "p-4 sm:p-5 space-y-4" : "p-5 sm:p-7 space-y-6"
      )}
    >
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fdf2f4] border border-[#ebd0d6] text-[11px] font-bold text-[#7a0d27]">
          <ShieldCheck className="w-3.5 h-3.5" />
          Step 1 • Select Target Examinations
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-[#1f1216]">
          Choose Your Ayushi Aim Exams (Single or Multiple)
        </h2>
        <p className="text-xs sm:text-sm text-[#634f55]">
          You maintain complete control over what you study daily. Pick one or more exams and select the relevant recruitment post for RRB, CRPF, or ESIC.
        </p>
      </div>

      <div className="rounded-xl bg-[#faf6f2] border border-[#e7d9dc] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#543d43]">
        <Info className="w-4 h-4 text-[#7a0d27] shrink-0 mt-0.5" />
        <span>
          Switching or updating your selected exams preserves every existing Daily Timesheet record, timer log, and syllabus progress per exam independently.
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {exams.map((exam) => {
          const sel = drafts[exam.id];
          const examVariants = variants.filter((v) => v.examId === exam.id);
          const historicalCount = recordsByExam?.[exam.id] ?? 0;

          return (
            <div
              key={exam.id}
              className={cn(
                "rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3",
                sel
                  ? "border-[#7a0d27] bg-[#fdf7f8] shadow-xs ring-1 ring-[#7a0d27]/15"
                  : "border-[#eadcdf] bg-white hover:border-[#cdaab2]"
              )}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExam(exam)}
                    className="text-left flex-1 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-[#e5b339] text-[11px] font-extrabold tracking-wide">
                        {exam.code}
                      </span>
                      {sel?.isPrimary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          <Star className="w-2.5 h-2.5 fill-amber-600" /> Primary
                        </span>
                      )}
                    </div>
                    <div className="font-extrabold text-sm text-[#1f1216]">{exam.name}</div>
                    {exam.shortDescription && (
                      <p className="text-[11px] text-[#6e5a60] leading-snug">
                        {exam.shortDescription}
                      </p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleExam(exam)}
                    aria-label={`Select ${exam.name}`}
                    className={cn(
                      "w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                      sel
                        ? "bg-[#7a0d27] border-[#7a0d27] text-white"
                        : "border-[#ceb5bb] bg-white text-transparent"
                    )}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>

                {historicalCount > 0 && (
                  <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1">
                    {historicalCount} saved study record{historicalCount > 1 ? "s" : ""} preserved
                  </div>
                )}
              </div>

              {sel && (
                <div className="pt-2.5 border-t border-[#ebd8dd] space-y-2.5">
                  {exam.hasVariants && examVariants.length > 0 && (
                    <label className="block space-y-1">
                      <span className="text-[11px] font-bold text-[#523d43]">
                        Recruitment Post / Variant
                      </span>
                      <select
                        value={sel.variantId || ""}
                        onChange={(e) =>
                          updateDraft(exam.id, { variantId: e.target.value || null })
                        }
                        className="w-full rounded-xl border border-[#dec6cb] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1f1216]"
                      >
                        {examVariants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <label className="flex-1 space-y-0.5">
                      <span className="text-[10px] font-bold text-[#6e5a60]">Target Date (Optional)</span>
                      <input
                        type="date"
                        value={sel.targetExamDate}
                        onChange={(e) =>
                          updateDraft(exam.id, { targetExamDate: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#dec6cb] bg-white px-2 py-1 text-[11px]"
                      />
                    </label>
                    {!sel.isPrimary && (
                      <button
                        type="button"
                        onClick={() => updateDraft(exam.id, { isPrimary: true })}
                        className="mt-4 px-2.5 py-1 rounded-lg border border-[#7a0d27]/40 text-[#7a0d27] text-[11px] font-bold hover:bg-[#fdf2f4]"
                      >
                        Set Primary
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {successMsg}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-60 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-sm transition-colors"
        >
          <Save className="w-4 h-4 text-[#e5b339]" />
          {saving ? "Saving Exam Selection..." : "Save & Open Ayushi Aim Dashboard"}
        </button>
      </div>
    </div>
  );
}
