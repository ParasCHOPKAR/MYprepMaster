"use client";

import React, { useState } from "react";
import { Pause, Play, PlusCircle, Square } from "lucide-react";
import type { AyushiActiveTimerState } from "@/components/ayushi/AyushiAimShell";
import type { AyushiStudyRecord, AyushiTopicStatus } from "@/types/domain";
import { formatElapsedHms, formatTrackedDurationHuman } from "@/lib/utils/ist-time";

export function AyushiTimerControls({
  record,
  activeTimer,
  liveSeconds,
  onMutated,
  onError,
}: {
  record: AyushiStudyRecord;
  activeTimer: AyushiActiveTimerState | null;
  liveSeconds: number;
  onMutated: () => Promise<void> | void;
  onError?: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [showStopPrompt, setShowStopPrompt] = useState(false);
  const [stopStatus, setStopStatus] = useState<Exclude<AyushiTopicStatus, "NOT_STARTED">>(
    record.completionStatus === "PLANNED" ? "STUDIED" : record.completionStatus
  );
  const [showManual, setShowManual] = useState(false);
  const [manualMinutes, setManualMinutes] = useState("30");
  const [manualNotes, setManualNotes] = useState("");

  const isThisRecordActive = activeTimer?.record.id === record.id;
  const isRunning = isThisRecordActive && activeTimer?.log.status === "RUNNING";
  const isPaused = isThisRecordActive && activeTimer?.log.status === "PAUSED";
  const displayedTotalSeconds =
    record.actualSeconds + (isThisRecordActive ? liveSeconds : 0);

  async function postTimer(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/ayushi-aim/timer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onError?.(data.error || "Timer operation failed");
        return;
      }
      window.dispatchEvent(new Event("ayushi_timer_sync"));
      await onMutated();
    } catch {
      onError?.("Network error updating timer");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="text-xs font-semibold text-[#5a464c] bg-[#faf6f2] border border-[#e7d7da] px-2.5 py-1 rounded-lg">
          Actual:{" "}
          <span className="font-bold text-[#1f1216] font-mono">
            {isThisRecordActive
              ? formatElapsedHms(liveSeconds)
              : formatTrackedDurationHuman(displayedTotalSeconds)}
          </span>
        </div>

        {!isRunning && !isPaused && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              postTimer({
                action: "start",
                recordId: record.id,
                clientSessionToken: `start_${record.id}_${Date.now()}`,
              })
            }
            className="inline-flex items-center gap-1.5 bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-50 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Start Study
          </button>
        )}

        {isRunning && (
          <button
            type="button"
            disabled={busy}
            onClick={() => postTimer({ action: "pause", recordId: record.id })}
            className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause
          </button>
        )}

        {isPaused && (
          <button
            type="button"
            disabled={busy}
            onClick={() => postTimer({ action: "resume", recordId: record.id })}
            className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Resume
          </button>
        )}

        {(isRunning || isPaused) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setShowStopPrompt(true)}
            className="inline-flex items-center gap-1.5 bg-[#2b1016] hover:bg-black disabled:opacity-50 text-[#e5b339] text-xs font-bold px-3 py-1.5 rounded-xl transition-colors"
          >
            <Square className="w-3 h-3 fill-[#e5b339]" />
            Stop &amp; Save
          </button>
        )}

        {!isRunning && !isPaused && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setShowManual((v) => !v)}
            className="inline-flex items-center gap-1 border border-[#dcc3c8] hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-bold px-2.5 py-1.5 rounded-xl transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Log Manual Time
          </button>
        )}
      </div>

      {showStopPrompt && (
        <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#e0c6cc] space-y-2">
          <div className="text-xs font-bold text-[#1f1216]">
            Stop session &amp; choose topic study state (timer elapsed does not auto-complete):
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stopStatus}
              onChange={(e) =>
                setStopStatus(e.target.value as Exclude<AyushiTopicStatus, "NOT_STARTED">)
              }
              className="rounded-lg border border-[#dcc3c8] bg-white px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="IN_PROGRESS">Keep In Progress</option>
              <option value="STUDIED">Mark Studied</option>
              <option value="REVISED">Mark Revised</option>
              <option value="COMPLETED">Mark Topic Completed</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setShowStopPrompt(false);
                await postTimer({
                  action: "stop",
                  recordId: record.id,
                  completionStatus: stopStatus,
                });
              }}
              className="bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold px-3 py-1.5 rounded-lg"
            >
              Confirm Stop &amp; Save
            </button>
            <button
              type="button"
              onClick={() => setShowStopPrompt(false)}
              className="text-xs font-semibold text-[#6e5a60] px-2 py-1"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showManual && (
        <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#e0c6cc] flex flex-wrap items-end gap-2">
          <label className="space-y-1">
            <span className="block text-[10px] font-bold text-[#523d43]">Actual Minutes</span>
            <input
              type="number"
              min={1}
              max={1440}
              value={manualMinutes}
              onChange={(e) => setManualMinutes(e.target.value)}
              className="w-24 rounded-lg border border-[#dcc3c8] bg-white px-2.5 py-1.5 text-xs font-semibold"
            />
          </label>
          <label className="flex-1 min-w-[150px] space-y-1">
            <span className="block text-[10px] font-bold text-[#523d43]">Session Note (Optional)</span>
            <input
              type="text"
              placeholder="Studied offline / textbook..."
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              className="w-full rounded-lg border border-[#dcc3c8] bg-white px-2.5 py-1.5 text-xs"
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const mins = Number(manualMinutes);
              if (!Number.isFinite(mins) || mins < 1) {
                onError?.("Enter valid manual minutes (>= 1)");
                return;
              }
              setShowManual(false);
              await postTimer({
                action: "manual",
                recordId: record.id,
                actualMinutes: mins,
                notes: manualNotes.trim() || undefined,
                clientSessionToken: `manual_${record.id}_${Date.now()}`,
              });
            }}
            className="bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold px-3 py-1.5 rounded-lg"
          >
            Save Actual Time
          </button>
        </div>
      )}
    </div>
  );
}
