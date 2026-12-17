import { connectMongo } from "@/lib/db/mongoose";
import { PlatformSettingsStateModel, PlatformStoreRecordModel, UserModel } from "@/models";
import type { DatabaseSchema, User } from "@/types/domain";
import {
  backfillNormalizedCollectionsIfNeeded,
  syncNormalizedCollectionsDiff,
} from "./mongo-collections-sync";

export interface NormalizedUserSnapshot {
  userId?: string;
  fullName?: string;
  email?: string;
  role?: User["role"];
  emailVerified?: boolean;
  onboardingCompleted?: boolean;
  status?: User["status"];
  preferredLanguage?: User["preferredLanguage"];
  planCode?: User["planCode"];
  updatedAt?: Date | string;
}

/**
 * Reconciles direct edits made inside MongoDB's normalized `users` collection (e.g. elevating
 * `role: "super_admin"` in MongoDB Atlas Data Explorer) back into `baseDb.users`.
 */
export function mergeNormalizedUsersIntoDb(
  baseDb: DatabaseSchema,
  mongoUsers: NormalizedUserSnapshot[]
): User[] {
  const modified: User[] = [];
  for (const doc of mongoUsers) {
    const emailLower = doc.email?.toLowerCase().trim();
    const existing = baseDb.users.find(
      (u) =>
        (doc.userId && u.id === doc.userId) ||
        (emailLower && u.email.toLowerCase() === emailLower)
    );
    if (!existing) continue;

    const docUpdatedMs = doc.updatedAt ? new Date(doc.updatedAt).getTime() : 0;
    const psUpdatedMs = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
    const isNewerDoc =
      !Number.isNaN(docUpdatedMs) && docUpdatedMs > psUpdatedMs + 1500;
    const hasRoleDiff = Boolean(doc.role && doc.role !== existing.role);
    const hasStatusDiff = Boolean(doc.status && doc.status !== existing.status);

    if (!isNewerDoc && !hasRoleDiff && !hasStatusDiff) continue;

    let changed = false;
    if (doc.role && doc.role !== existing.role) {
      existing.role = doc.role;
      changed = true;
    }
    if (doc.status && doc.status !== existing.status) {
      existing.status = doc.status;
      changed = true;
    }
    if (isNewerDoc) {
      if (doc.planCode && doc.planCode !== existing.planCode) {
        existing.planCode = doc.planCode;
        changed = true;
      }
      if (typeof doc.emailVerified === "boolean" && doc.emailVerified !== existing.emailVerified) {
        existing.emailVerified = doc.emailVerified;
        changed = true;
      }
      if (
        typeof doc.onboardingCompleted === "boolean" &&
        doc.onboardingCompleted !== existing.onboardingCompleted
      ) {
        existing.onboardingCompleted = doc.onboardingCompleted;
        changed = true;
      }
      if (doc.fullName && doc.fullName !== existing.fullName) {
        existing.fullName = doc.fullName;
        changed = true;
      }
      if (doc.preferredLanguage && doc.preferredLanguage !== existing.preferredLanguage) {
        existing.preferredLanguage = doc.preferredLanguage;
        changed = true;
      }
    }

    if (changed) {
      existing.updatedAt = new Date(
        Math.max(Number.isNaN(docUpdatedMs) ? 0 : docUpdatedMs, psUpdatedMs)
      ).toISOString();
      modified.push(existing);
    }
  }
  return modified;
}

export const SYNCED_COLLECTION_KEYS = [
  "users",
  "otpVerifications",
  "sessions",
  "consents",
  "posts",
  "exams",
  "syllabusVersions",
  "subjects",
  "chapters",
  "topics",
  "syllabusMappings",
  "resources",
  "userGoals",
  "studyPlans",
  "studySessions",
  "planProposals",
  "eveningCheckins",
  "preparationAssessments",
  "planAdjustmentLogs",
  "studentAvailabilities",
  "studentCommitments",
  "mistakeLogs",
  "topicProgress",
  "revisionSchedules",
  "questions",
  "tests",
  "testAttempts",
  "mainsQuestions",
  "mainsSubmissions",
  "bookmarks",
  "studentNotes",
  "flashcards",
  "aiContentReviews",
  "aiUsageLogs",
  "aiMemory",
  "aiFeedbacks",
  "currentAffairs",
  "subscriptionPlans",
  "subscriptions",
  "payments",
  "notifications",
  "notificationPreferences",
  "supportTickets",
  "featureFlags",
  "auditLogs",
] as const satisfies readonly (keyof DatabaseSchema)[];

export type SyncedCollectionKey = (typeof SYNCED_COLLECTION_KEYS)[number];

export function isMongoDbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

function getRecordId(item: unknown): string {
  if (!item || typeof item !== "object") return String(item);
  const rec = item as Record<string, unknown>;
  if (typeof rec.id === "string" && rec.id) return rec.id;
  if (typeof rec.key === "string" && rec.key) return rec.key;
  if (typeof rec.userId === "string" && rec.userId) return rec.userId;
  return JSON.stringify(rec).slice(0, 64);
}

export type DbSnapshot = {
  arrays: Record<string, Map<string, string>>;
  platformSettingsJson: string;
};

export function takeDbSnapshot(db: DatabaseSchema): DbSnapshot {
  const arrays: Record<string, Map<string, string>> = {};
  for (const key of SYNCED_COLLECTION_KEYS) {
    const map = new Map<string, string>();
    const list = db[key];
    if (Array.isArray(list)) {
      for (const item of list) {
        map.set(getRecordId(item), JSON.stringify(item));
      }
    }
    arrays[key] = map;
  }
  return {
    arrays,
    platformSettingsJson: JSON.stringify(db.platformSettings),
  };
}

/**
 * Merges persisted MongoDB operational & admin overrides onto the seeded base schema.
 */
export async function hydrateDbFromMongo(baseDb: DatabaseSchema): Promise<DatabaseSchema> {
  if (!isMongoDbConfigured()) return baseDb;

  const conn = await connectMongo();
  if (!conn) return baseDb;

  const [records, settingsDoc, mongoUsers] = await Promise.all([
    PlatformStoreRecordModel.find({}).sort({ createdAt: 1 }).lean<
      Array<{ collectionKey: string; recordId: string; payloadJson: string }>
    >(),
    PlatformSettingsStateModel.findOne({ singletonKey: "primary" }).lean<{
      payloadJson?: string;
    } | null>(),
    UserModel.find({})
      .select({
        userId: 1,
        fullName: 1,
        email: 1,
        role: 1,
        emailVerified: 1,
        onboardingCompleted: 1,
        status: 1,
        preferredLanguage: 1,
        planCode: 1,
        updatedAt: 1,
      })
      .lean<NormalizedUserSnapshot[]>(),
  ]);

  if (settingsDoc?.payloadJson) {
    try {
      baseDb.platformSettings = JSON.parse(settingsDoc.payloadJson);
    } catch {
      // Preserve defaults if malformed
    }
  }

  if (!records || records.length === 0) {
    if (mongoUsers && mongoUsers.length > 0) {
      mergeNormalizedUsersIntoDb(baseDb, mongoUsers);
    }
    return baseDb;
  }

  const byCollection = new Map<string, Array<{ recordId: string; payloadJson: string }>>();
  const hydratedKeysByCollection = new Map<string, Set<string>>();
  for (const row of records) {
    const arr = byCollection.get(row.collectionKey) ?? [];
    arr.push({ recordId: row.recordId, payloadJson: row.payloadJson });
    byCollection.set(row.collectionKey, arr);

    const idSet = hydratedKeysByCollection.get(row.collectionKey) ?? new Set<string>();
    idSet.add(row.recordId);
    hydratedKeysByCollection.set(row.collectionKey, idSet);
  }

  for (const key of SYNCED_COLLECTION_KEYS) {
    const mongoRows = byCollection.get(key);
    if (!mongoRows || mongoRows.length === 0) continue;

    const currentList = Array.isArray(baseDb[key]) ? ([...baseDb[key]!] as unknown[]) : [];
    const indexById = new Map<string, number>();
    currentList.forEach((item, idx) => {
      indexById.set(getRecordId(item), idx);
    });

    const deletedIds = new Set<string>();
    const newItems: unknown[] = [];

    for (const row of mongoRows) {
      try {
        const parsed = JSON.parse(row.payloadJson) as Record<string, unknown>;
        if (parsed && parsed.__deleted === true) {
          deletedIds.add(row.recordId);
          continue;
        }
        const existingIdx = indexById.get(row.recordId);
        if (existingIdx !== undefined) {
          currentList[existingIdx] = parsed;
        } else {
          newItems.push(parsed);
        }
      } catch {
        // Ignore unparseable record
      }
    }

    const filtered = currentList.filter((item) => !deletedIds.has(getRecordId(item)));
    (baseDb as unknown as Record<string, unknown[]>)[key] = [...filtered, ...newItems];
  }

  // Ensure OTP checks (`[...db.otpVerifications].reverse().find(...)`) always see the latest code last
  if (Array.isArray(baseDb.otpVerifications)) {
    baseDb.otpVerifications.sort((a, b) =>
      String(a.lastSentAt || "").localeCompare(String(b.lastSentAt || ""))
    );
  }

  if (mongoUsers && mongoUsers.length > 0) {
    const modifiedUsers = mergeNormalizedUsersIntoDb(baseDb, mongoUsers);
    if (modifiedUsers.length > 0) {
      await PlatformStoreRecordModel.bulkWrite(
        modifiedUsers.map((u) => ({
          updateOne: {
            filter: { collectionKey: "users", recordId: u.id },
            update: {
              $set: {
                collectionKey: "users",
                recordId: u.id,
                payloadJson: JSON.stringify(u),
              },
            },
            upsert: true,
          },
        })),
        { ordered: false }
      );
    }
  }

  await backfillNormalizedCollectionsIfNeeded(baseDb, hydratedKeysByCollection);

  return baseDb;
}

/**
 * Atomically persists only changed/added/deleted records into MongoDB Atlas so concurrent
 * serverless invocations never overwrite unrelated users' writes.
 */
export async function commitDbDiffToMongo(
  before: DbSnapshot,
  afterDb: DatabaseSchema,
  seedBaselineIds: Record<string, Set<string>>
): Promise<void> {
  if (!isMongoDbConfigured()) return;

  const conn = await connectMongo();
  if (!conn) return;

  const after = takeDbSnapshot(afterDb);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bulkOps: any[] = [];

  for (const key of SYNCED_COLLECTION_KEYS) {
    const prevMap = before.arrays[key] ?? new Map<string, string>();
    const nextMap = after.arrays[key] ?? new Map<string, string>();
    const seedIds = seedBaselineIds[key] ?? new Set<string>();

    // Added or modified records -> atomic upsert
    for (const [recordId, json] of nextMap.entries()) {
      if (prevMap.get(recordId) !== json) {
        bulkOps.push({
          updateOne: {
            filter: { collectionKey: key, recordId },
            update: { $set: { collectionKey: key, recordId, payloadJson: json } },
            upsert: true,
          },
        });
      }
    }

    // Deleted records -> tombstone if part of static seed, otherwise delete from MongoDB
    for (const recordId of prevMap.keys()) {
      if (!nextMap.has(recordId)) {
        if (seedIds.has(recordId)) {
          bulkOps.push({
            updateOne: {
              filter: { collectionKey: key, recordId },
              update: {
                $set: {
                  collectionKey: key,
                  recordId,
                  payloadJson: JSON.stringify({ __deleted: true }),
                },
              },
              upsert: true,
            },
          });
        } else {
          bulkOps.push({
            deleteOne: { filter: { collectionKey: key, recordId } },
          });
        }
      }
    }
  }

  if (bulkOps.length > 0) {
    await PlatformStoreRecordModel.bulkWrite(bulkOps, { ordered: false });
  }

  await syncNormalizedCollectionsDiff(before, after, afterDb, seedBaselineIds);

  if (before.platformSettingsJson !== after.platformSettingsJson) {
    await PlatformSettingsStateModel.findOneAndUpdate(
      { singletonKey: "primary" },
      {
        $set: {
          singletonKey: "primary",
          schemaVersion: 6,
          payloadJson: after.platformSettingsJson,
        },
      },
      { upsert: true }
    );
  }
}
