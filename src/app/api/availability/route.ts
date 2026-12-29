import { NextResponse } from "next/server";
import { generateId } from "@/lib/auth/crypto";
import { apiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import {
  ALL_DAY_KEYS,
  computeFreeStudyWindowsFrom24h,
  validateAvailabilityConflicts,
} from "@/services/availability.service";
import {
  loadStudentRoutineForUser,
  saveStudentRoutineForUser,
} from "@/services/routine-persistence.service";
import {
  instantiateTemplateRoutineForUser,
  ROUTINE_TEMPLATES,
} from "@/services/routine-templates";
import type {
  AvailabilitySlot,
  DayKey,
  RoutineTemplateId,
  StudentCommitment,
} from "@/types/domain";
import { availabilitySchema } from "@/validators/schemas";

function buildWeeklySummary(
  commitments: StudentCommitment[],
  maxDailyHours: number,
  unallocatedUsagePct = 70
) {
  const summary = {} as Record<
    DayKey,
    {
      blockedHours: number;
      fixedHours: number;
      flexibleHours: number;
      confirmedStudyHours: number;
      unallocatedHours: number;
      freeStudyHours: number;
      cappedStudyHours: number;
      coveragePct: number;
      freeSlots: AvailabilitySlot[];
    }
  >;
  for (const day of ALL_DAY_KEYS) {
    const calc = computeFreeStudyWindowsFrom24h(
      day,
      commitments,
      maxDailyHours,
      unallocatedUsagePct
    );
    summary[day] = {
      blockedHours: Number((calc.blockedMinutes / 60).toFixed(1)),
      fixedHours: Number((calc.fixedMinutes / 60).toFixed(1)),
      flexibleHours: Number((calc.flexibleMinutes / 60).toFixed(1)),
      confirmedStudyHours: Number((calc.confirmedStudyMinutes / 60).toFixed(1)),
      unallocatedHours: Number((calc.unallocatedMinutes / 60).toFixed(1)),
      freeStudyHours: Number((calc.freeStudyMinutes / 60).toFixed(1)),
      cappedStudyHours: Number((calc.cappedStudyMinutes / 60).toFixed(1)),
      coveragePct: calc.coveragePct,
      freeSlots: calc.freeSlots,
    };
  }
  return summary;
}

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { storage, hasSavedRoutine, availability, commitments } =
      await loadStudentRoutineForUser(auth.user.id);
    const realCommitments = hasSavedRoutine ? commitments : [];
    const realAvailability = hasSavedRoutine
      ? availability
      : {
          ...availability,
          selectedTemplateId: undefined,
          weeklySlots: {
            mon: [],
            tue: [],
            wed: [],
            thu: [],
            fri: [],
            sat: [],
            sun: [],
          },
        };
    const routineSummary = buildWeeklySummary(
      realCommitments,
      realAvailability.maxDailyHours,
      realAvailability.unallocatedUsagePct ?? 70
    );
    return NextResponse.json({
      storage,
      hasSavedRoutine,
      availability: realAvailability,
      commitments: realCommitments,
      routineSummary,
      templates: ROUTINE_TEMPLATES,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load saved routine";
    return apiError("ROUTINE_LOAD_ERROR", msg, 500);
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();

    if (body?.action === "apply-template" && body.templateId) {
      const { template, availability, commitments } = instantiateTemplateRoutineForUser(
        auth.user.id,
        body.templateId as RoutineTemplateId
      );
      if (body.preferredLanguage) {
        availability.preferredLanguage = body.preferredLanguage;
      }

      const saved = await saveStudentRoutineForUser({
        userId: auth.user.id,
        availability,
        commitments,
        recalculatePlan: body.recalculatePlan === true,
      });

      const routineSummary = buildWeeklySummary(
        saved.commitments,
        saved.availability.maxDailyHours,
        saved.availability.unallocatedUsagePct ?? 70
      );

      return NextResponse.json({
        storage: saved.storage,
        hasSavedRoutine: true,
        template,
        availability: saved.availability,
        commitments: saved.commitments,
        routineSummary,
        recalculated: saved.recalculated,
      });
    }

    if (
      body?.action === "take-holiday" &&
      /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || ""))
    ) {
      const holidayDate = String(body.date);
      const current = await loadStudentRoutineForUser(auth.user.id);
      const nextAvailability = {
        ...current.availability,
        unavailableDates: current.availability.unavailableDates.includes(holidayDate)
          ? current.availability.unavailableDates
          : [...current.availability.unavailableDates, holidayDate].sort(),
        updatedAt: new Date().toISOString(),
      };
      const saved = await saveStudentRoutineForUser({
        userId: auth.user.id,
        availability: nextAvailability,
        commitments: current.commitments,
        recalculatePlan: body.recalculatePlan === true,
      });
      return NextResponse.json({
        storage: saved.storage,
        availability: saved.availability,
        holidayDate,
        recalculated: saved.recalculated,
      });
    }

    const parsed = availabilitySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid availability format",
        400
      );
    }

    const nowIso = new Date().toISOString();
    const normalizedCommitments: StudentCommitment[] = parsed.data.commitments.map((c) => ({
      id: c.id || generateId("cmt"),
      userId: auth.user.id,
      title: c.title.trim(),
      category: c.category,
      customCategory: c.customCategory,
      days: c.days,
      startHm: c.startHm,
      endHm: c.endHm,
      flexibility: c.flexibility ?? "FIXED",
      recurrence: c.recurrence ?? "CUSTOM",
      description: c.description,
      isRecurring: c.isRecurring,
      createdAt: nowIso,
    }));

    const weeklySlots = {} as Record<DayKey, AvailabilitySlot[]>;
    const unallocPct = parsed.data.unallocatedUsagePct ?? 70;
    const holidaySet = new Set(parsed.data.weeklyHolidays);

    for (const day of ALL_DAY_KEYS) {
      if (holidaySet.has(day)) {
        weeklySlots[day] = [];
      } else if (parsed.data.autoDeriveSlotsFromRoutine || !parsed.data.weeklySlots) {
        weeklySlots[day] = computeFreeStudyWindowsFrom24h(
          day,
          normalizedCommitments,
          parsed.data.maxDailyHours,
          unallocPct
        ).freeSlots;
      } else {
        weeklySlots[day] = parsed.data.weeklySlots[day];
      }
    }

    const conflictErr = validateAvailabilityConflicts({
      commitments: normalizedCommitments,
      weeklySlots: parsed.data.autoDeriveSlotsFromRoutine ? undefined : weeklySlots,
    });
    if (conflictErr) {
      return apiError("AVAILABILITY_CONFLICT", conflictErr, 409);
    }

    const existing = await loadStudentRoutineForUser(auth.user.id);
    const savedAvailability = {
      id: existing.availability?.id || generateId("avail"),
      userId: auth.user.id,
      routineMode: parsed.data.routineMode,
      selectedTemplateId: parsed.data.selectedTemplateId,
      unallocatedUsagePct: unallocPct,
      weeklySlots,
      weeklyHolidays: parsed.data.weeklyHolidays,
      unavailableDates: parsed.data.unavailableDates,
      preferredSessionMinutes: parsed.data.preferredSessionMinutes,
      breakMinutes: parsed.data.breakMinutes,
      maxDailyHours: parsed.data.maxDailyHours,
      preferredLanguage: parsed.data.preferredLanguage ?? auth.user.preferredLanguage,
      updatedAt: nowIso,
    };

    const saved = await saveStudentRoutineForUser({
      userId: auth.user.id,
      availability: savedAvailability,
      commitments: normalizedCommitments,
      recalculatePlan: parsed.data.recalculatePlan === true,
    });

    const routineSummary = buildWeeklySummary(
      saved.commitments,
      saved.availability.maxDailyHours,
      unallocPct
    );

    return NextResponse.json({
      storage: saved.storage,
      hasSavedRoutine: true,
      availability: saved.availability,
      commitments: saved.commitments,
      routineSummary,
      recalculated: saved.recalculated,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save availability";
    return apiError("AVAILABILITY_SAVE_ERROR", msg, 500);
  }
}

export async function PUT(req: Request) {
  return POST(req);
}

export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const url = new URL(req.url);
    const activityId = url.searchParams.get("activityId");
    const dayKey = url.searchParams.get("day") as DayKey | null;

    const current = await loadStudentRoutineForUser(auth.user.id);
    let nextCommitments = current.commitments;

    if (activityId) {
      if (dayKey && ALL_DAY_KEYS.includes(dayKey)) {
        nextCommitments = current.commitments
          .map((c) => (c.id === activityId ? { ...c, days: c.days.filter((d) => d !== dayKey) } : c))
          .filter((c) => c.days.length > 0);
      } else {
        nextCommitments = current.commitments.filter((c) => c.id !== activityId);
      }
    } else if (url.searchParams.get("scope") === "routine") {
      nextCommitments = [];
    } else {
      return apiError("VALIDATION_ERROR", "Provide activityId or scope=routine to delete", 400);
    }

    const weeklySlots = {} as Record<DayKey, AvailabilitySlot[]>;
    const unallocPct = current.availability.unallocatedUsagePct ?? 70;
    const holidaySet = new Set(current.availability.weeklyHolidays);
    for (const day of ALL_DAY_KEYS) {
      weeklySlots[day] = holidaySet.has(day)
        ? []
        : computeFreeStudyWindowsFrom24h(
            day,
            nextCommitments,
            current.availability.maxDailyHours,
            unallocPct
          ).freeSlots;
    }

    const saved = await saveStudentRoutineForUser({
      userId: auth.user.id,
      availability: {
        ...current.availability,
        weeklySlots,
        updatedAt: new Date().toISOString(),
      },
      commitments: nextCommitments,
      recalculatePlan: false,
    });

    const routineSummary = buildWeeklySummary(
      saved.commitments,
      saved.availability.maxDailyHours,
      unallocPct
    );

    return NextResponse.json({
      storage: saved.storage,
      availability: saved.availability,
      commitments: saved.commitments,
      routineSummary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete routine activity";
    return apiError("ROUTINE_DELETE_ERROR", msg, 500);
  }
}
