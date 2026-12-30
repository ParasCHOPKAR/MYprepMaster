import { connectMongo } from "@/lib/db/mongoose";
import {
  PaymentModel,
  PlatformSettingsStateModel,
  PlatformStoreRecordModel,
  SubscriptionModel,
  SupportTicketModel,
  UserModel,
  UserSessionModel,
} from "@/models";
import type {
  DatabaseSchema,
  PaymentRecord,
  SessionRecord,
  Subscription,
  SupportTicket,
  User,
} from "@/types/domain";
import {
  backfillNormalizedCollectionsIfNeeded,
  syncNormalizedCollectionsDiff,
} from "./mongo-collections-sync";

export interface NormalizedUserSnapshot {
  userId?: string;
  fullName?: string;
  email?: string;
  passwordHash?: string;
  role?: User["role"];
  emailVerified?: boolean;
  onboardingCompleted?: boolean;
  status?: User["status"];
  preferredLanguage?: User["preferredLanguage"];
  timezone?: string;
  mfaEnabled?: boolean;
  planCode?: User["planCode"];
  moduleAccess?: User["moduleAccess"];
  lastLoginAt?: Date | string;
  failedLoginAttempts?: number;
  lockedUntil?: Date | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

/**
 * Reconciles direct edits or additions inside MongoDB's normalized `users` collection
 * (e.g. elevating `role: "super_admin"` or creating users in Atlas) into `baseDb.users`.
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
    if (!existing) {
      if (!emailLower || !doc.passwordHash) continue;
      const nowIso = new Date().toISOString();
      const inserted: User = {
        id: doc.userId || `usr_${Buffer.from(emailLower).toString("hex").slice(0, 12)}`,
        fullName: doc.fullName || emailLower.split("@")[0],
        email: emailLower,
        passwordHash: doc.passwordHash,
        role: doc.role || "student",
        emailVerified: doc.emailVerified ?? true,
        onboardingCompleted: doc.onboardingCompleted ?? false,
        status: doc.status || "active",
        preferredLanguage: doc.preferredLanguage || "BOTH",
        timezone: doc.timezone || "Asia/Kolkata",
        mfaEnabled: Boolean(doc.mfaEnabled),
        planCode: doc.planCode || "FREE",
        moduleAccess:
          doc.moduleAccess ||
          (doc.role && doc.role !== "student" ? "BOTH" : "MPSC_ONLY"),
        lastLoginAt: doc.lastLoginAt ? new Date(doc.lastLoginAt).toISOString() : undefined,
        failedLoginAttempts: doc.failedLoginAttempts ?? 0,
        lockedUntil: doc.lockedUntil ? new Date(doc.lockedUntil).toISOString() : undefined,
        createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : nowIso,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : nowIso,
      };
      baseDb.users.push(inserted);
      modified.push(inserted);
      continue;
    }

    const docUpdatedMs = doc.updatedAt ? new Date(doc.updatedAt).getTime() : 0;
    const psUpdatedMs = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
    const isNewerDoc =
      !Number.isNaN(docUpdatedMs) && docUpdatedMs > psUpdatedMs + 1500;
    const hasRoleDiff = Boolean(doc.role && doc.role !== existing.role);
    const hasStatusDiff = Boolean(doc.status && doc.status !== existing.status);
    const hasModuleDiff = Boolean(doc.moduleAccess && doc.moduleAccess !== existing.moduleAccess);

    if (!isNewerDoc && !hasRoleDiff && !hasStatusDiff && !hasModuleDiff) continue;

    let changed = false;
    if (doc.role && doc.role !== existing.role) {
      existing.role = doc.role;
      changed = true;
    }
    if (doc.status && doc.status !== existing.status) {
      existing.status = doc.status;
      changed = true;
    }
    if (doc.moduleAccess && doc.moduleAccess !== existing.moduleAccess) {
      existing.moduleAccess = doc.moduleAccess;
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

export interface NormalizedOperationalCollections {
  payments?: Array<{
    recordId: string;
    userId: string;
    planCode: PaymentRecord["planCode"];
    billingCycle?: PaymentRecord["billingCycle"];
    amountInr: number;
    orderId: string;
    paymentId?: string;
    invoiceNumber?: string;
    gateway?: PaymentRecord["gateway"];
    paymentMethod?: PaymentRecord["paymentMethod"];
    paymentDetailsLabel?: string;
    failureReason?: string;
    paidAt?: string;
    signatureVerified?: boolean;
    processedWebhookEvents?: string[];
    status: PaymentRecord["status"];
    createdAt?: Date | string;
    updatedAt?: Date | string;
  }>;
  subscriptions?: Array<{
    subscriptionId?: string;
    userId: string;
    planCode: Subscription["planCode"];
    billingCycle?: Subscription["billingCycle"];
    status: Subscription["status"];
    startedAt?: string;
    expiresAt?: string;
    autoRenew?: boolean;
  }>;
  sessions?: Array<{
    sessionId?: string;
    userId: string;
    tokenHash: string;
    userAgent?: string;
    ipAddress?: string;
    lastActiveAt?: Date | string;
    expiresAt: Date | string;
    revokedAt?: Date | string;
    createdAt?: Date | string;
  }>;
  supportTickets?: Array<{
    ticketId?: string;
    userId: string;
    userEmail?: string;
    category?: SupportTicket["category"];
    subject?: string;
    description?: string;
    relatedEntityType?: string;
    relatedEntityId?: string;
    status?: SupportTicket["status"];
    priority?: SupportTicket["priority"];
    createdAt?: Date | string;
    updatedAt?: Date | string;
  }>;
}

/**
 * Reconciles direct edits in MongoDB normalized billing, session, and support collections
 * back into `baseDb` so Admin Dashboard and Atlas Data Explorer stay synchronized.
 */
export function mergeNormalizedOperationalIntoDb(
  baseDb: DatabaseSchema,
  norm: NormalizedOperationalCollections
): number {
  let updates = 0;

  if (Array.isArray(norm.payments)) {
    for (const np of norm.payments) {
      const existing = baseDb.payments.find(
        (p) => p.id === np.recordId || p.orderId === np.orderId
      );
      if (!existing) {
        baseDb.payments.unshift({
          id: np.recordId,
          userId: np.userId,
          planCode: np.planCode,
          billingCycle: np.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY",
          amountInr: np.amountInr,
          orderId: np.orderId,
          paymentId: np.paymentId,
          invoiceNumber: np.invoiceNumber,
          gateway: np.gateway || "RAZORPAY",
          paymentMethod: np.paymentMethod,
          paymentDetailsLabel: np.paymentDetailsLabel,
          failureReason: np.failureReason,
          paidAt: np.paidAt,
          signatureVerified: Boolean(np.signatureVerified),
          processedWebhookEvents: np.processedWebhookEvents ?? [],
          status: np.status,
          createdAt: np.createdAt ? new Date(np.createdAt).toISOString() : new Date().toISOString(),
        });
        updates += 1;
      } else {
        const docMs = np.updatedAt ? new Date(np.updatedAt).getTime() : 0;
        const psMs = existing.createdAt ? new Date(existing.createdAt).getTime() : 0;
        if (docMs >= psMs && (existing.status !== np.status || (np.paymentId && existing.paymentId !== np.paymentId))) {
          existing.status = np.status;
          if (np.paymentId) existing.paymentId = np.paymentId;
          if (np.paidAt) existing.paidAt = np.paidAt;
          if (np.failureReason) existing.failureReason = np.failureReason;
          existing.signatureVerified = Boolean(np.signatureVerified);
          updates += 1;
        }
      }
    }
  }

  if (Array.isArray(norm.subscriptions)) {
    for (const ns of norm.subscriptions) {
      if (!ns.subscriptionId) continue;
      const existing = baseDb.subscriptions.find((s) => s.id === ns.subscriptionId);
      if (!existing) {
        baseDb.subscriptions.push({
          id: ns.subscriptionId,
          userId: ns.userId,
          planCode: ns.planCode,
          billingCycle: ns.billingCycle === "ANNUAL" ? "ANNUAL" : "MONTHLY",
          status: ns.status,
          startedAt: ns.startedAt || new Date().toISOString().slice(0, 10),
          expiresAt: ns.expiresAt || new Date().toISOString().slice(0, 10),
          autoRenew: Boolean(ns.autoRenew),
        });
        updates += 1;
      } else if (existing.status !== ns.status || existing.planCode !== ns.planCode) {
        existing.status = ns.status;
        existing.planCode = ns.planCode;
        if (ns.expiresAt) existing.expiresAt = ns.expiresAt;
        if (typeof ns.autoRenew === "boolean") existing.autoRenew = ns.autoRenew;
        updates += 1;
      }
    }
  }

  if (Array.isArray(norm.sessions)) {
    for (const nses of norm.sessions) {
      if (!nses.sessionId) continue;
      const existing = baseDb.sessions.find((s) => s.id === nses.sessionId);
      if (!existing) {
        baseDb.sessions.push({
          id: nses.sessionId,
          userId: nses.userId,
          tokenHash: nses.tokenHash,
          userAgent: nses.userAgent,
          ipAddress: nses.ipAddress,
          lastActiveAt: nses.lastActiveAt ? new Date(nses.lastActiveAt).toISOString() : undefined,
          expiresAt: new Date(nses.expiresAt).toISOString(),
          revokedAt: nses.revokedAt ? new Date(nses.revokedAt).toISOString() : undefined,
          createdAt: nses.createdAt ? new Date(nses.createdAt).toISOString() : new Date().toISOString(),
        } as SessionRecord);
        updates += 1;
      } else if (nses.revokedAt && !existing.revokedAt) {
        existing.revokedAt = new Date(nses.revokedAt).toISOString();
        updates += 1;
      }
    }
  }

  if (Array.isArray(norm.supportTickets)) {
    for (const nt of norm.supportTickets) {
      if (!nt.ticketId) continue;
      const existing = baseDb.supportTickets.find((t) => t.id === nt.ticketId);
      if (!existing && nt.subject) {
        baseDb.supportTickets.push({
          id: nt.ticketId,
          userId: nt.userId,
          userEmail: nt.userEmail || "",
          category: nt.category || "TECHNICAL",
          subject: nt.subject,
          description: nt.description || "",
          relatedEntityType: nt.relatedEntityType,
          relatedEntityId: nt.relatedEntityId,
          status: nt.status || "OPEN",
          priority: nt.priority || "MEDIUM",
          responses: [],
          createdAt: nt.createdAt ? new Date(nt.createdAt).toISOString() : new Date().toISOString(),
          updatedAt: nt.updatedAt ? new Date(nt.updatedAt).toISOString() : new Date().toISOString(),
        });
        updates += 1;
      } else if (existing && nt.status && existing.status !== nt.status) {
        existing.status = nt.status;
        if (nt.priority) existing.priority = nt.priority;
        updates += 1;
      }
    }
  }

  return updates;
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
  "dailyTimeEntries",
  "customSubjects",
  "customChapters",
  "dailyStudyTasks",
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
  "ayushiExams",
  "ayushiExamVariants",
  "ayushiSubjects",
  "ayushiChapters",
  "ayushiTopics",
  "ayushiUserExams",
  "ayushiStudyRecords",
  "ayushiStudySessionLogs",
  "ayushiTopicProgress",
] as const satisfies readonly (keyof DatabaseSchema)[];

export type SyncedCollectionKey = (typeof SYNCED_COLLECTION_KEYS)[number];

export function isMongoDbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

/**
 * Lightweight (~200 byte) fingerprint check across PlatformSettingsState and indexed
 * normalized collections so unchanged reads skip downloading full store snapshots.
 */
export async function computeMongoWatermark(): Promise<string | null> {
  if (!isMongoDbConfigured()) return null;
  const conn = await connectMongo();
  if (!conn) return null;

  const [settingsDoc, latestUser, userCount, activeSubs, activeSessions, latestPayment] =
    await Promise.all([
      PlatformSettingsStateModel.findOne({ singletonKey: "primary" })
        .select({ syncRevision: 1, updatedAt: 1 })
        .lean<{ syncRevision?: number; updatedAt?: Date } | null>(),
      UserModel.findOne({})
        .sort({ updatedAt: -1 })
        .select({ updatedAt: 1 })
        .lean<{ updatedAt?: Date } | null>(),
      UserModel.countDocuments({}),
      SubscriptionModel.countDocuments({ status: "ACTIVE" }),
      UserSessionModel.countDocuments({ revokedAt: { $exists: false } }),
      PaymentModel.findOne({})
        .sort({ updatedAt: -1 })
        .select({ updatedAt: 1 })
        .lean<{ updatedAt?: Date } | null>(),
    ]);

  const rev = settingsDoc?.syncRevision ?? 0;
  const sAt = settingsDoc?.updatedAt ? new Date(settingsDoc.updatedAt).getTime() : 0;
  const uAt = latestUser?.updatedAt ? new Date(latestUser.updatedAt).getTime() : 0;
  const pAt = latestPayment?.updatedAt ? new Date(latestPayment.updatedAt).getTime() : 0;
  return `${rev}:${sAt}:${userCount}:${uAt}:${activeSubs}:${activeSessions}:${pAt}`;
}

export async function bumpMongoSyncRevision(platformSettingsJson?: string): Promise<void> {
  if (!isMongoDbConfigured()) return;
  const conn = await connectMongo();
  if (!conn) return;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: Record<string, any> = {
    $inc: { syncRevision: 1 },
  };
  if (platformSettingsJson) {
    update.$set = {
      singletonKey: "primary",
      schemaVersion: 6,
      payloadJson: platformSettingsJson,
    };
  } else {
    update.$setOnInsert = {
      singletonKey: "primary",
      schemaVersion: 6,
      payloadJson: "{}",
    };
  }

  await PlatformSettingsStateModel.findOneAndUpdate(
    { singletonKey: "primary" },
    update,
    { upsert: true }
  ).catch(() => {});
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

  const [records, settingsDoc, mongoUsers, mongoPayments, mongoSubscriptions, mongoSessions, mongoTickets] =
    await Promise.all([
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
          passwordHash: 1,
          role: 1,
          emailVerified: 1,
          onboardingCompleted: 1,
          status: 1,
          preferredLanguage: 1,
          timezone: 1,
          mfaEnabled: 1,
          planCode: 1,
          moduleAccess: 1,
          lastLoginAt: 1,
          failedLoginAttempts: 1,
          lockedUntil: 1,
          createdAt: 1,
          updatedAt: 1,
        })
        .lean<NormalizedUserSnapshot[]>(),
      PaymentModel.find({}).lean<NormalizedOperationalCollections["payments"]>(),
      SubscriptionModel.find({}).lean<NormalizedOperationalCollections["subscriptions"]>(),
      UserSessionModel.find({}).lean<NormalizedOperationalCollections["sessions"]>(),
      SupportTicketModel.find({}).lean<NormalizedOperationalCollections["supportTickets"]>(),
    ]);

  if (settingsDoc?.payloadJson) {
    try {
      baseDb.platformSettings = JSON.parse(settingsDoc.payloadJson);
    } catch {
      // Preserve defaults if malformed
    }
  } else if (baseDb.platformSettings) {
    await PlatformSettingsStateModel.findOneAndUpdate(
      { singletonKey: "primary" },
      {
        $set: {
          singletonKey: "primary",
          schemaVersion: 6,
          payloadJson: JSON.stringify(baseDb.platformSettings),
        },
      },
      { upsert: true }
    ).catch(() => {});
  }

  if (!records || records.length === 0) {
    if (mongoUsers && mongoUsers.length > 0) {
      mergeNormalizedUsersIntoDb(baseDb, mongoUsers);
    }
    mergeNormalizedOperationalIntoDb(baseDb, {
      payments: mongoPayments,
      subscriptions: mongoSubscriptions,
      sessions: mongoSessions,
      supportTickets: mongoTickets,
    });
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

  mergeNormalizedOperationalIntoDb(baseDb, {
    payments: mongoPayments,
    subscriptions: mongoSubscriptions,
    sessions: mongoSessions,
    supportTickets: mongoTickets,
  });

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

  const settingsChanged = before.platformSettingsJson !== after.platformSettingsJson;
  if (bulkOps.length > 0 || settingsChanged) {
    await bumpMongoSyncRevision(settingsChanged ? after.platformSettingsJson : undefined);
  }
}
