import type { DayKey } from "@/types/domain";

export const IST_TIMEZONE = "Asia/Kolkata";

export interface IstClockParts {
  dateIso: string;
  dayKey: DayKey;
  weekdayLabel: string;
  dateDisplay: string;
  time12h: string;
  time24h: string;
  hours24: number;
  hours12: number;
  minutes: number;
  seconds: number;
  period: "AM" | "PM";
  fullTimestampLabel: string;
}

const WEEKDAY_MAP: Record<string, DayKey> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

const WEEKDAY_FULL_MAP: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/**
 * Computes exact date/time components anchored strictly to Indian Standard Time (Asia/Kolkata).
 */
export function getIstClockParts(input: Date | number = Date.now()): IstClockParts {
  const dt = typeof input === "number" ? new Date(input) : input;

  const partsFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const map: Record<string, string> = {};
  for (const part of partsFmt.formatToParts(dt)) {
    map[part.type] = part.value;
  }

  const rawHour = Number(map.hour ?? "0");
  const hours24 = rawHour === 24 ? 0 : rawHour;
  const minutes = Number(map.minute ?? "0");
  const seconds = Number(map.second ?? "0");
  const period: "AM" | "PM" = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  const dateIso = `${map.year}-${map.month}-${map.day}`;
  const dayKey: DayKey = WEEKDAY_MAP[map.weekday || "Mon"] || "mon";
  const weekdayLabel = WEEKDAY_FULL_MAP[dayKey];

  const dateDisplay = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);

  const time24h = `${String(hours24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const time12h = `${String(hours12).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} ${period}`;

  return {
    dateIso,
    dayKey,
    weekdayLabel,
    dateDisplay,
    time12h,
    time24h,
    hours24,
    hours12,
    minutes,
    seconds,
    period,
    fullTimestampLabel: `${time12h} IST`,
  };
}

export function getIstDateKey(input: Date | number = Date.now()): string {
  return getIstClockParts(input).dateIso;
}

export function getIstDayKeyFromDateIso(dateIso: string): DayKey {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? dateIso : getIstDateKey();
  const dt = new Date(`${safe}T06:00:00.000Z`); // noon IST safely inside same calendar day
  return getIstClockParts(dt).dayKey;
}

export function formatIstTimeFromIso(iso?: string, withSeconds = false): string {
  if (!iso) return "Running";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "—";
  const p = getIstClockParts(ms);
  const hhmm = `${p.hours12}:${String(p.minutes).padStart(2, "0")}`;
  return withSeconds
    ? `${hhmm}:${String(p.seconds).padStart(2, "0")} ${p.period}`
    : `${hhmm} ${p.period}`;
}

export function formatElapsedHms(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatTrackedDurationHuman(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec === 0) return "0 min";
  const totalMins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (totalMins === 0) return `${remSec}s`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return remSec > 0 && mins < 5 ? `${mins}m ${remSec}s` : `${mins} min`;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs} hr${hrs > 1 ? "s" : ""}`;
}
