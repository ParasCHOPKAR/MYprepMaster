"use client";

import { useEffect, useState } from "react";
import { Globe2 } from "lucide-react";
import { getIstClockParts, type IstClockParts } from "@/lib/utils/ist-time";

export function LiveIndianClock() {
  const [clock, setClock] = useState<IstClockParts | null>(null);

  useEffect(() => {
    const update = () => setClock(getIstClockParts(Date.now()));
    const rafId = window.requestAnimationFrame(update);
    const id = window.setInterval(update, 1000);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(id);
    };
  }, []);

  // Deterministic analog dial angles calculated strictly in IST (Asia/Kolkata)
  const secDeg = clock ? clock.seconds * 6 : 0;
  const minDeg = clock ? clock.minutes * 6 + clock.seconds * 0.1 : 0;
  const hourDeg = clock ? ((clock.hours24 % 12) + clock.minutes / 60) * 30 : 0;

  return (
    <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-3 sm:px-4 sm:py-3 flex items-center gap-2.5 sm:gap-4 text-white w-full sm:w-auto max-w-full min-w-0">
      {/* Analog Indian Standard Time Dial */}
      <svg
        viewBox="0 0 80 80"
        className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 select-none"
        role="img"
        aria-label={clock ? `Indian Standard Time analog clock: ${clock.fullTimestampLabel}` : "Live Indian Standard Time clock"}
      >
        <circle cx="40" cy="40" r="37" fill="#fffdf9" stroke="#e5b339" strokeWidth="3" />
        {[0, 90, 180, 270].map((deg) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const x1 = 40 + 30 * Math.cos(rad);
          const y1 = 40 + 30 * Math.sin(rad);
          const x2 = 40 + 34 * Math.cos(rad);
          const y2 = 40 + 34 * Math.sin(rad);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#7a0d27"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          );
        })}
        {/* Hour hand */}
        <line
          x1="40"
          y1="40"
          x2="40"
          y2="21"
          stroke="#1f1216"
          strokeWidth="3"
          strokeLinecap="round"
          transform={`rotate(${hourDeg.toFixed(1)} 40 40)`}
        />
        {/* Minute hand */}
        <line
          x1="40"
          y1="40"
          x2="40"
          y2="14"
          stroke="#7a0d27"
          strokeWidth="2.2"
          strokeLinecap="round"
          transform={`rotate(${minDeg.toFixed(1)} 40 40)`}
        />
        {/* Sweeping second hand */}
        <line
          x1="40"
          y1="45"
          x2="40"
          y2="11"
          stroke="#d97706"
          strokeWidth="1.2"
          strokeLinecap="round"
          transform={`rotate(${secDeg.toFixed(1)} 40 40)`}
        />
        <circle cx="40" cy="40" r="2.8" fill="#7a0d27" />
      </svg>

      {/* Live Digital IST Readout */}
      <div className="min-w-0">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#f8d77d]">
          <Globe2 className="w-3 h-3" />
          Indian Standard Time (IST • UTC+05:30)
        </div>
        <div className="text-lg sm:text-2xl font-extrabold font-mono tracking-tight text-white tabular-nums mt-0.5">
          {clock ? clock.time12h : "--:--:-- --"}
        </div>
        <div className="text-[11px] text-[#f6dce2] flex flex-wrap items-center gap-2 mt-0.5">
          <span>{clock ? clock.dateDisplay : "Syncing IST..."}</span>
          {clock && (
            <span className="px-1.5 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold">
              24h: {clock.time24h}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
