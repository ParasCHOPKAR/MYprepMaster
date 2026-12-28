"use client";

import { CheckCircle2, Clock, Edit3, Loader2, Sparkles } from "lucide-react";
import { ROUTINE_TEMPLATES } from "@/services/routine-templates";
import type { RoutineTemplate, RoutineTemplateId } from "@/types/domain";

const TEMPLATE_PERSONA_ICON: Record<RoutineTemplateId, string> = {
  EARLY_BIRD: "🌅",
  NIGHT_OWL: "🌙",
  WORKING_PRO: "💼",
  COLLEGE_STUDENT: "🎓",
  FULL_TIME_ASPIRANT: "🎯",
};

export function RoutineTemplatesPicker({
  selectedTemplateId,
  onSelectTemplate,
  onCustomizeTemplate,
  busy = false,
  busyTemplateId = null,
}: {
  selectedTemplateId?: RoutineTemplateId;
  onSelectTemplate: (tpl: RoutineTemplate) => void;
  onCustomizeTemplate: (tpl: RoutineTemplate) => void;
  busy?: boolean;
  busyTemplateId?: RoutineTemplateId | null;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="p-4 rounded-2xl bg-[#faf6f2] border border-[#eadcdf] space-y-1">
        <div className="font-extrabold text-[#7a0d27] flex items-center gap-1.5 text-sm">
          <Sparkles className="w-4 h-4" />
          5 Ready-Made Study Routines — Pick Your Match
        </div>
        <p className="text-[#4b383d]">
          Choose the lifestyle closest to yours. You can click <b>Use This Routine</b> right away, or click <b>Customize Hours</b> to tweak any sleep, meal, or work timing first.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {ROUTINE_TEMPLATES.map((tpl) => {
          const isSelected = selectedTemplateId === tpl.id;
          const cleanName = tpl.name.replace(/^Template \d+\s*[–-]\s*/i, "");
          return (
            <div
              key={tpl.id}
              className={`p-3.5 sm:p-5 rounded-2xl border-2 transition space-y-3.5 flex flex-col justify-between ${
                isSelected
                  ? "border-[#7a0d27] bg-[#fdf4f6] shadow-sm"
                  : "border-[#eadcdf] bg-white hover:border-[#cda3ae]"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isSelected ? "bg-[#7a0d27] text-white" : "bg-[#f3e6e9] text-[#7a0d27]"
                      }`}
                    >
                      {tpl.badge}
                    </span>
                    <h3 className="font-extrabold text-[#1f1216] text-base mt-1.5 flex items-center gap-1.5">
                      <span>{TEMPLATE_PERSONA_ICON[tpl.id] ?? "📅"}</span>
                      <span>{cleanName}</span>
                    </h3>
                  </div>
                  {isSelected && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                </div>

                <p className="text-xs text-[#4a373c] leading-relaxed">{tpl.tagline}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[#6e5a60]">Daily Study</div>
                    <div className="font-extrabold text-[#7a0d27] text-sm mt-0.5">{tpl.studyHoursPerDay} hrs</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[#6e5a60]">Weekly Total</div>
                    <div className="font-extrabold text-[#1f1216] text-sm mt-0.5">{tpl.weeklyStudyHours} hrs</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                    <div className="text-[#6e5a60]">Rest Window</div>
                    <div className="font-extrabold text-[#1f1216] text-xs mt-0.5 truncate">{tpl.restDaysLabel}</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#faf6f2]/80 border border-[#eadcdf] space-y-2">
                  <div className="text-[11px] font-bold text-[#5d4249] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#7a0d27]" /> Typical Study Windows
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tpl.availableSlotsSummary.map((slot) => (
                      <span
                        key={slot}
                        className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-semibold"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-[#5e2937] font-semibold pt-0.5">
                    {tpl.learningRevisionDistribution}
                  </div>
                  <div className="text-[11px] text-[#6e5a60]">{tpl.expectedWorkloadNote}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#efe2e5]">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onCustomizeTemplate(tpl)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-[#e3cfd4] bg-white hover:bg-[#faf6f2] disabled:opacity-60 text-[#7a0d27] font-bold flex items-center justify-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Customize Hours
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSelectTemplate(tpl)}
                  className={`flex-1 py-2.5 px-3 rounded-xl font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                    isSelected
                      ? "bg-emerald-700 text-white"
                      : "bg-[#7a0d27] hover:bg-[#5e091e] text-white"
                  }`}
                >
                  {busy && busyTemplateId === tpl.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isSelected ? "Active Template" : "Use This Routine"}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
