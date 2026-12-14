import { computeFreeStudyWindowsFrom24h, ALL_DAY_KEYS } from "./availability.service";
import type {
  AvailabilitySlot,
  DayKey,
  RoutineTemplate,
  RoutineTemplateId,
  StudentAvailability,
  StudentCommitment,
} from "@/types/domain";

let templateSeq = 0;
function makeRoutineId(prefix = "id"): string {
  templateSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${templateSeq.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

const ALL_DAYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const WEEKDAYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri"];
const WEEKENDS: DayKey[] = ["sat", "sun"];

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: "EARLY_BIRD",
    name: "Template 1 – Early Bird Student",
    tagline: "Morning-focused deep focus (05:30–08:30), daytime routine & evening revision",
    badge: "Morning Peak Focus",
    studyHoursPerDay: 5.5,
    weeklyStudyHours: 36.5,
    availableSlotsSummary: ["05:30–08:30 (Core Study)", "16:30–18:00 (Practice)", "19:30–20:30 (Revision)"],
    learningRevisionDistribution: "55% Concept Learn • 25% Spaced Revision • 20% MCQs & PYQs",
    restDaysLabel: "Sunday Evening Off",
    expectedWorkloadNote: "Best for aspirants retaining complex Polity/History concepts sharpest early morning.",
    maxDailyHours: 6.5,
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    unallocatedUsagePct: 75,
    weeklyHolidays: [],
    commitments: [
      { title: "Night Sleep", category: "SLEEP", days: ALL_DAYS, startHm: "22:00", endHm: "05:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Wake up, Fresh & Bath", category: "FRESH_BATH", days: ALL_DAYS, startHm: "05:00", endHm: "05:30", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Morning Deep Concept Study", category: "STUDY_LEARNING", days: ALL_DAYS, startHm: "05:30", endHm: "08:30", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Breakfast", category: "BREAKFAST", days: ALL_DAYS, startHm: "08:30", endHm: "09:15", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Daytime Classes / Personal Duties", category: "PERSONAL_TIME", days: WEEKDAYS, startHm: "09:30", endHm: "13:00", flexibility: "FLEXIBLE", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Lunch & Midday Rest", category: "LUNCH", days: ALL_DAYS, startHm: "13:00", endHm: "14:15", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Afternoon Practice & PYQs", category: "STUDY_LEARNING", days: WEEKDAYS, startHm: "16:30", endHm: "18:00", flexibility: "FLEXIBLE", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Walk / Exercise", category: "EXERCISE", days: ALL_DAYS, startHm: "18:00", endHm: "19:00", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Evening Revision Block", category: "STUDY_LEARNING", days: ["mon", "tue", "wed", "thu", "fri", "sat"], startHm: "19:30", endHm: "20:30", flexibility: "FLEXIBLE", recurrence: "CUSTOM", isRecurring: true },
      { title: "Dinner & Family Time", category: "DINNER", days: ALL_DAYS, startHm: "20:30", endHm: "21:45", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
    ],
  },
  {
    id: "NIGHT_OWL",
    name: "Template 2 – Night Owl Student",
    tagline: "Later study blocks (21:00–23:59), 08:00 wake-up, daytime commitments & protected 7.25h sleep",
    badge: "Late-Night Retention",
    studyHoursPerDay: 5.5,
    weeklyStudyHours: 36,
    availableSlotsSummary: ["14:30–17:00 (Day Study)", "21:00–23:59 (Night Quiet Deep Study)"],
    learningRevisionDistribution: "50% Concept Learn • 25% Revision • 25% Timed Practice",
    restDaysLabel: "Sunday Morning Rest",
    expectedWorkloadNote: "Ideal when households are quietest after 9 PM for uninterrupted concentration.",
    maxDailyHours: 6.5,
    preferredSessionMinutes: 60,
    breakMinutes: 10,
    unallocatedUsagePct: 70,
    weeklyHolidays: [],
    commitments: [
      { title: "Night Sleep", category: "SLEEP", days: ALL_DAYS, startHm: "00:45", endHm: "08:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Fresh, Bath & Breakfast", category: "FRESH_BATH", days: ALL_DAYS, startHm: "08:00", endHm: "09:15", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Morning Chores / Flexible Commitments", category: "HOUSEHOLD", days: WEEKDAYS, startHm: "09:30", endHm: "13:00", flexibility: "FLEXIBLE", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Lunch Break", category: "LUNCH", days: ALL_DAYS, startHm: "13:00", endHm: "14:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Afternoon Topic Practice", category: "STUDY_LEARNING", days: ALL_DAYS, startHm: "14:30", endHm: "17:00", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Gym / Sports / Relaxation", category: "SPORTS", days: ALL_DAYS, startHm: "17:30", endHm: "19:00", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Dinner & Family Time", category: "DINNER", days: ALL_DAYS, startHm: "19:45", endHm: "20:45", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Late Night Concept Mastery", category: "STUDY_LEARNING", days: ["mon", "tue", "wed", "thu", "fri", "sat"], startHm: "21:00", endHm: "23:59", flexibility: "FIXED", recurrence: "CUSTOM", isRecurring: true },
    ],
  },
  {
    id: "WORKING_PRO",
    name: "Template 3 – Working Professional",
    tagline: "Fixed 09:30–18:00 job + commute, focused morning/evening slots & weekend intensive",
    badge: "Job + Prep Balance",
    studyHoursPerDay: 3.5,
    weeklyStudyHours: 29,
    availableSlotsSummary: ["06:30–08:15 (Morning)", "19:45–21:15 (Evening)", "Sat & Sun 6h/day"],
    learningRevisionDistribution: "45% Core Topics • 25% Revision • 30% Mock & PYQs",
    restDaysLabel: "Sunday Evening Off",
    expectedWorkloadNote: "Built around 9-to-6 employment; pairs high-yield weekday slots with deep weekend sessions.",
    maxDailyHours: 7,
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    unallocatedUsagePct: 80,
    weeklyHolidays: [],
    commitments: [
      { title: "Night Sleep", category: "SLEEP", days: ALL_DAYS, startHm: "22:45", endHm: "05:45", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Fresh & Bath", category: "FRESH_BATH", days: ALL_DAYS, startHm: "05:45", endHm: "06:30", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Morning Core Study", category: "STUDY_LEARNING", days: ALL_DAYS, startHm: "06:30", endHm: "08:15", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Breakfast & Get Ready", category: "BREAKFAST", days: ALL_DAYS, startHm: "08:15", endHm: "09:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Office Commute", category: "COMMUTE", days: WEEKDAYS, startHm: "09:00", endHm: "09:30", flexibility: "FIXED", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Office Working Hours", category: "WORK", days: WEEKDAYS, startHm: "09:30", endHm: "18:00", flexibility: "FIXED", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Return Commute & Refresh", category: "COMMUTE", days: WEEKDAYS, startHm: "18:00", endHm: "18:45", flexibility: "FIXED", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Cooking / Dinner", category: "COOKING", days: ALL_DAYS, startHm: "18:45", endHm: "19:45", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Evening Revision & MCQs", category: "STUDY_LEARNING", days: WEEKDAYS, startHm: "19:45", endHm: "21:15", flexibility: "FLEXIBLE", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Weekend Deep Study & Mock", category: "STUDY_LEARNING", days: WEEKENDS, startHm: "10:00", endHm: "13:00", flexibility: "FLEXIBLE", recurrence: "WEEKENDS", isRecurring: true },
      { title: "Lunch", category: "LUNCH", days: WEEKENDS, startHm: "13:00", endHm: "14:00", flexibility: "FIXED", recurrence: "WEEKENDS", isRecurring: true },
      { title: "Weekend Afternoon Analysis", category: "STUDY_LEARNING", days: ["sat"], startHm: "15:00", endHm: "17:00", flexibility: "FLEXIBLE", recurrence: "CUSTOM", isRecurring: true },
      { title: "Personal / Family Wind Down", category: "FAMILY_TIME", days: ALL_DAYS, startHm: "21:30", endHm: "22:45", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
    ],
  },
  {
    id: "COLLEGE_STUDENT",
    name: "Template 4 – College Student",
    tagline: "09:00–14:30 college lectures & travel, afternoon recovery, evening study & weekend sprint",
    badge: "Campus + Competitive Prep",
    studyHoursPerDay: 4.5,
    weeklyStudyHours: 34,
    availableSlotsSummary: ["06:30–08:00 (Morning)", "16:30–19:30 (After College)", "Sat/Sun Extended"],
    learningRevisionDistribution: "50% Foundation • 25% Practice • 25% Revision",
    restDaysLabel: "Sunday Evening Free",
    expectedWorkloadNote: "Respects semester classes and commuting while protecting evening & weekend exam blocks.",
    maxDailyHours: 7,
    preferredSessionMinutes: 45,
    breakMinutes: 10,
    unallocatedUsagePct: 70,
    weeklyHolidays: [],
    commitments: [
      { title: "Night Sleep", category: "SLEEP", days: ALL_DAYS, startHm: "23:00", endHm: "06:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Fresh & Ready", category: "FRESH_BATH", days: ALL_DAYS, startHm: "06:00", endHm: "06:30", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Morning Concept Session", category: "STUDY_LEARNING", days: ALL_DAYS, startHm: "06:30", endHm: "08:00", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Breakfast & College Commute", category: "COMMUTE", days: WEEKDAYS, startHm: "08:00", endHm: "09:00", flexibility: "FIXED", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "College Lectures & Labs", category: "COLLEGE", days: WEEKDAYS, startHm: "09:00", endHm: "14:30", flexibility: "FIXED", recurrence: "WEEKDAYS", isRecurring: true },
      { title: "Lunch & Short Rest", category: "LUNCH", days: ALL_DAYS, startHm: "14:30", endHm: "16:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Evening Core Study & MCQs", category: "STUDY_LEARNING", days: ALL_DAYS, startHm: "16:30", endHm: "19:30", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Sports / Gym", category: "GYM", days: ALL_DAYS, startHm: "19:30", endHm: "20:30", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Dinner & Relaxation", category: "DINNER", days: ALL_DAYS, startHm: "20:30", endHm: "22:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Weekend Extra Practice", category: "STUDY_LEARNING", days: WEEKENDS, startHm: "10:00", endHm: "12:30", flexibility: "FLEXIBLE", recurrence: "WEEKENDS", isRecurring: true },
    ],
  },
  {
    id: "FULL_TIME_ASPIRANT",
    name: "Template 5 – Full-Time Aspirant",
    tagline: "Dedicated 7.5h structured study with concept blocks, MCQ drills, spaced revision & Sunday mocks",
    badge: "Full-Time Mastery",
    studyHoursPerDay: 7.5,
    weeklyStudyHours: 49,
    availableSlotsSummary: ["07:00–12:30 (Core)", "14:30–17:30 (Practice)", "20:00–21:30 (Revision)"],
    learningRevisionDistribution: "50% Deep Study • 25% Timed Practice/PYQs • 25% Revision & Mocks",
    restDaysLabel: "Sunday Afternoon Buffer",
    expectedWorkloadNote: "Comprehensive schedule balancing intense daily blocks with built-in meals, exercise & breaks.",
    maxDailyHours: 8.5,
    preferredSessionMinutes: 60,
    breakMinutes: 15,
    unallocatedUsagePct: 60,
    weeklyHolidays: [],
    commitments: [
      { title: "Night Sleep", category: "SLEEP", days: ALL_DAYS, startHm: "22:30", endHm: "06:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Fresh, Bath & Exercise", category: "FRESH_BATH", days: ALL_DAYS, startHm: "06:00", endHm: "07:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Slot 1 – Core GS Study", category: "STUDY_LEARNING", days: ALL_DAYS, startHm: "07:00", endHm: "09:30", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Breakfast & Tea", category: "BREAKFAST", days: ALL_DAYS, startHm: "09:30", endHm: "10:15", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Slot 2 – Second Subject / Polity-Economy", category: "STUDY_LEARNING", days: ["mon", "tue", "wed", "thu", "fri", "sat"], startHm: "10:15", endHm: "12:45", flexibility: "FIXED", recurrence: "CUSTOM", isRecurring: true },
      { title: "Lunch & Midday Nap", category: "LUNCH", days: ALL_DAYS, startHm: "13:00", endHm: "14:30", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Slot 3 – Practice Questions & PYQs", category: "STUDY_LEARNING", days: ["mon", "tue", "wed", "thu", "fri", "sat"], startHm: "14:30", endHm: "17:00", flexibility: "FLEXIBLE", recurrence: "CUSTOM", isRecurring: true },
      { title: "Gym / Evening Walk & Tea", category: "GYM", days: ALL_DAYS, startHm: "17:15", endHm: "18:30", flexibility: "FLEXIBLE", recurrence: "DAILY", isRecurring: true },
      { title: "Dinner & Family Time", category: "DINNER", days: ALL_DAYS, startHm: "19:00", endHm: "20:00", flexibility: "FIXED", recurrence: "DAILY", isRecurring: true },
      { title: "Slot 4 – Daily Spaced Revision", category: "STUDY_LEARNING", days: ["mon", "tue", "wed", "thu", "fri", "sat"], startHm: "20:00", endHm: "21:30", flexibility: "FIXED", recurrence: "CUSTOM", isRecurring: true },
      { title: "Sunday Full Mock Test", category: "STUDY_LEARNING", days: ["sun"], startHm: "10:15", endHm: "12:45", flexibility: "FIXED", recurrence: "CUSTOM", isRecurring: true },
    ],
  },
];

export function instantiateTemplateRoutineForUser(
  userId: string,
  templateId: RoutineTemplateId
): { template: RoutineTemplate; availability: StudentAvailability; commitments: StudentCommitment[] } {
  const tpl = ROUTINE_TEMPLATES.find((t) => t.id === templateId) ?? ROUTINE_TEMPLATES[0];
  const nowIso = new Date().toISOString();

  const commitments: StudentCommitment[] = tpl.commitments.map((c) => ({
    ...c,
    id: makeRoutineId("cmt"),
    userId,
    createdAt: nowIso,
  }));

  const weeklySlots = {} as Record<DayKey, AvailabilitySlot[]>;
  for (const day of ALL_DAY_KEYS) {
    weeklySlots[day] = computeFreeStudyWindowsFrom24h(
      day,
      commitments,
      tpl.maxDailyHours,
      tpl.unallocatedUsagePct
    ).freeSlots;
  }

  const availability: StudentAvailability = {
    id: makeRoutineId("avail"),
    userId,
    routineMode: "QUICK_CURATED",
    selectedTemplateId: tpl.id,
    unallocatedUsagePct: tpl.unallocatedUsagePct,
    weeklySlots,
    weeklyHolidays: [...tpl.weeklyHolidays],
    unavailableDates: [],
    preferredSessionMinutes: tpl.preferredSessionMinutes,
    breakMinutes: tpl.breakMinutes,
    maxDailyHours: tpl.maxDailyHours,
    preferredLanguage: "BOTH",
    updatedAt: nowIso,
  };

  return { template: tpl, availability, commitments };
}
