import { generateId } from "@/lib/auth/crypto";
import { connectMongo } from "@/lib/db/mongoose";
import { mutateDbAsync, readDbAsync } from "@/lib/db/store";
import {
  RoutineActivityModel,
  RoutineTemplateModel,
  StudentRoutineModel,
} from "@/models";
import {
  ALL_DAY_KEYS,
  computeFreeStudyWindowsFrom24h,
  getOrBuildStudentAvailability,
} from "@/services/availability.service";
import { adaptPlanOnAvailabilityChange } from "@/services/planner.service";
import { ROUTINE_TEMPLATES } from "@/services/routine-templates";
import type {
  AvailabilitySlot,
  DayKey,
  LanguagePref,
  RoutineActivityCategory,
  RoutineTemplateId,
  StudentAvailability,
  StudentCommitment,
} from "@/types/domain";

export type RoutineStorageBackend = "mongodb" | "local-json";

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

/** Converts domain routine config into a Mongoose-compatible StudentRoutine payload. */
export function buildStudentRoutineDocPayload(
  availability: StudentAvailability
): Record<string, unknown> {
  return {
    userId: availability.userId,
    routineMode: availability.routineMode ?? "DETAILED_24H",
    selectedTemplateId: availability.selectedTemplateId ?? null,
    unallocatedUsagePct: availability.unallocatedUsagePct ?? 70,
    weeklySlots: availability.weeklySlots,
    weeklyHolidays: availability.weeklyHolidays,
    unavailableDates: availability.unavailableDates,
    maxDailyHours: availability.maxDailyHours,
    preferredSessionMinutes: availability.preferredSessionMinutes,
    breakMinutes: availability.breakMinutes,
    preferredLanguage: availability.preferredLanguage ?? "BOTH",
  };
}

/** Converts a domain StudentCommitment into a Mongoose RoutineActivity document payload. */
export function buildRoutineActivityDocPayload(
  userId: string,
  commitment: StudentCommitment
): Record<string, unknown> {
  return {
    activityId: commitment.id || generateId("cmt"),
    userId,
    title: commitment.title.trim(),
    category: commitment.category,
    customCategory: commitment.customCategory,
    days: commitment.days,
    startHm: commitment.startHm,
    endHm: commitment.endHm,
    flexibility: commitment.flexibility ?? "FIXED",
    recurrence: commitment.recurrence ?? "CUSTOM",
    isRecurring: commitment.isRecurring ?? true,
    description: commitment.description,
  };
}

/** Maps a lean Mongoose RoutineActivity document back to StudentCommitment. */
export function mapActivityDocToCommitment(doc: Record<string, unknown>): StudentCommitment {
  const created = doc.createdAt instanceof Date
    ? doc.createdAt.toISOString()
    : typeof doc.createdAt === "string"
    ? doc.createdAt
    : new Date().toISOString();
  return {
    id: String(doc.activityId || doc._id || generateId("cmt")),
    userId: String(doc.userId || ""),
    title: String(doc.title || "Activity"),
    category: String(doc.category || "OTHER") as RoutineActivityCategory,
    customCategory: doc.customCategory ? String(doc.customCategory) : undefined,
    days: Array.isArray(doc.days) ? (doc.days.map(String) as DayKey[]) : [],
    startHm: String(doc.startHm || "08:00"),
    endHm: String(doc.endHm || "09:00"),
    flexibility: doc.flexibility === "FLEXIBLE" ? "FLEXIBLE" : "FIXED",
    recurrence:
      doc.recurrence === "DAILY" ||
      doc.recurrence === "WEEKDAYS" ||
      doc.recurrence === "WEEKENDS"
        ? doc.recurrence
        : "CUSTOM",
    description: doc.description ? String(doc.description) : undefined,
    isRecurring: typeof doc.isRecurring === "boolean" ? doc.isRecurring : true,
    createdAt: created,
  };
}

async function ensureMongoTemplatesSeeded(): Promise<void> {
  const ops = ROUTINE_TEMPLATES.map((tpl) => ({
    updateOne: {
      filter: { templateKey: tpl.id },
      update: {
        $set: {
          templateKey: tpl.id,
          name: tpl.name,
          badge: tpl.badge,
          tagline: tpl.tagline,
          studyHoursPerDay: tpl.studyHoursPerDay,
          weeklyStudyHours: tpl.weeklyStudyHours,
          availableSlotsSummary: tpl.availableSlotsSummary,
          restDaysLabel: tpl.restDaysLabel,
          learningRevisionDistribution: tpl.learningRevisionDistribution,
          preferredSessionMinutes: tpl.preferredSessionMinutes,
          breakMinutes: tpl.breakMinutes,
          maxDailyHours: tpl.maxDailyHours,
          unallocatedUsagePct: tpl.unallocatedUsagePct,
        },
      },
      upsert: true,
    },
  }));
  await RoutineTemplateModel.bulkWrite(ops);
}

async function syncRoutineIntoLocalStore(
  userId: string,
  availability: StudentAvailability,
  commitments: StudentCommitment[],
  recalculatePlan: boolean
) {
  return mutateDbAsync((db) => {
    if (!Array.isArray(db.studentAvailabilities)) db.studentAvailabilities = [];
    if (!Array.isArray(db.studentCommitments)) db.studentCommitments = [];

    db.studentCommitments = db.studentCommitments.filter((c) => c.userId !== userId);
    db.studentCommitments.push(...commitments);

    const idx = db.studentAvailabilities.findIndex((a) => a.userId === userId);
    if (idx >= 0) db.studentAvailabilities[idx] = availability;
    else db.studentAvailabilities.push(availability);

    const goal = db.userGoals.find((g) => g.userId === userId && g.isActive);
    if (goal) {
      goal.routineMode = availability.routineMode;
      goal.unavailableDates = availability.unavailableDates;
      goal.preferredSessionMinutes = availability.preferredSessionMinutes;
      goal.weeklyAvailability = {
        mon: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "mon",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
        tue: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "tue",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
        wed: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "wed",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
        thu: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "thu",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
        fri: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "fri",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
        sat: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "sat",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
        sun: Number(
          (
            computeFreeStudyWindowsFrom24h(
              "sun",
              commitments,
              availability.maxDailyHours,
              availability.unallocatedUsagePct ?? 70
            ).cappedStudyMinutes / 60
          ).toFixed(1)
        ),
      };
      goal.updatedAt = availability.updatedAt;
    }

    return recalculatePlan ? adaptPlanOnAvailabilityChange(db, userId) : null;
  });
}

export async function loadStudentRoutineForUser(userId: string): Promise<{
  storage: RoutineStorageBackend;
  hasSavedRoutine: boolean;
  availability: StudentAvailability;
  commitments: StudentCommitment[];
}> {
  if (isMongoConfigured()) {
    const conn = await connectMongo();
    if (!conn) {
      throw new Error("MongoDB connection could not be established.");
    }
    await ensureMongoTemplatesSeeded();

    const routineDoc = (await StudentRoutineModel.findOne({ userId }).lean()) as Record<
      string,
      unknown
    > | null;
    const activityDocs = (await RoutineActivityModel.find({ userId })
      .sort({ createdAt: 1 })
      .lean()) as Array<Record<string, unknown>>;

    if (routineDoc) {
      const commitments = activityDocs.map(mapActivityDocToCommitment);
      const maxDailyHours =
        typeof routineDoc.maxDailyHours === "number" ? routineDoc.maxDailyHours : 8;
      const unallocatedUsagePct =
        typeof routineDoc.unallocatedUsagePct === "number" ? routineDoc.unallocatedUsagePct : 70;
      const weeklyHolidays = Array.isArray(routineDoc.weeklyHolidays)
        ? (routineDoc.weeklyHolidays.map(String) as DayKey[])
        : [];
      const derivedSlots = {} as Record<DayKey, AvailabilitySlot[]>;
      const storedSlots = routineDoc.weeklySlots as Record<DayKey, AvailabilitySlot[]> | undefined;
      for (const day of ALL_DAY_KEYS) {
        if (weeklyHolidays.includes(day)) {
          derivedSlots[day] = [];
        } else if (storedSlots && Array.isArray(storedSlots[day])) {
          derivedSlots[day] = storedSlots[day];
        } else {
          derivedSlots[day] = computeFreeStudyWindowsFrom24h(
            day,
            commitments,
            maxDailyHours,
            unallocatedUsagePct
          ).freeSlots;
        }
      }

      const availability: StudentAvailability = {
        id: String(routineDoc._id || generateId("avail")),
        userId,
        routineMode:
          routineDoc.routineMode === "QUICK_CURATED" ? "QUICK_CURATED" : "DETAILED_24H",
        selectedTemplateId: routineDoc.selectedTemplateId
          ? (String(routineDoc.selectedTemplateId) as RoutineTemplateId)
          : undefined,
        unallocatedUsagePct,
        weeklySlots: derivedSlots,
        weeklyHolidays,
        unavailableDates: Array.isArray(routineDoc.unavailableDates)
          ? routineDoc.unavailableDates.map(String)
          : [],
        preferredSessionMinutes:
          typeof routineDoc.preferredSessionMinutes === "number"
            ? routineDoc.preferredSessionMinutes
            : 45,
        breakMinutes:
          typeof routineDoc.breakMinutes === "number" ? routineDoc.breakMinutes : 10,
        maxDailyHours,
        preferredLanguage: (routineDoc.preferredLanguage as LanguagePref) || "BOTH",
        updatedAt:
          routineDoc.updatedAt instanceof Date
            ? routineDoc.updatedAt.toISOString()
            : new Date().toISOString(),
      };

      await syncRoutineIntoLocalStore(userId, availability, commitments, false);
      return {
        storage: "mongodb",
        hasSavedRoutine: true,
        availability,
        commitments,
      };
    }

    const db = await readDbAsync();
    const fallback = getOrBuildStudentAvailability(db, userId);
    return {
      storage: "mongodb",
      hasSavedRoutine: false,
      availability: fallback.availability,
      commitments: fallback.commitments,
    };
  }

  const db = await readDbAsync();
  const hasSavedRoutine = Boolean(
    db.studentAvailabilities?.some((a) => a.userId === userId) ||
      db.studentCommitments?.some((c) => c.userId === userId)
  );
  const { availability, commitments } = getOrBuildStudentAvailability(db, userId);
  return {
    storage: "local-json",
    hasSavedRoutine,
    availability,
    commitments,
  };
}

export async function saveStudentRoutineForUser(params: {
  userId: string;
  availability: StudentAvailability;
  commitments: StudentCommitment[];
  recalculatePlan?: boolean;
}): Promise<{
  storage: RoutineStorageBackend;
  availability: StudentAvailability;
  commitments: StudentCommitment[];
  recalculated: ReturnType<typeof adaptPlanOnAvailabilityChange> | null;
}> {
  const { userId, availability, commitments, recalculatePlan = false } = params;
  let storage: RoutineStorageBackend = "local-json";

  if (isMongoConfigured()) {
    const conn = await connectMongo();
    if (!conn) {
      throw new Error("MongoDB connection could not be established.");
    }
    await ensureMongoTemplatesSeeded();

    await StudentRoutineModel.findOneAndUpdate(
      { userId },
      { $set: buildStudentRoutineDocPayload(availability) },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await RoutineActivityModel.deleteMany({ userId });
    if (commitments.length > 0) {
      await RoutineActivityModel.insertMany(
        commitments.map((c) => buildRoutineActivityDocPayload(userId, c))
      );
    }
    storage = "mongodb";
  }

  const recalculated = await syncRoutineIntoLocalStore(
    userId,
    availability,
    commitments,
    Boolean(recalculatePlan)
  );

  return {
    storage,
    availability,
    commitments,
    recalculated,
  };
}
