import fs from "fs";
import os from "os";
import path from "path";
import { createSeedData } from "./seed";
import {
  commitDbDiffToMongo,
  computeMongoWatermark,
  hydrateDbFromMongo,
  isMongoDbConfigured,
  takeDbSnapshot,
  SYNCED_COLLECTION_KEYS,
} from "./mongo-sync";
import type { DatabaseSchema } from "@/types/domain";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".data");
const TMP_DATA_DIR = path.join(os.tmpdir(), "mpsc-master-data");
const DB_FILENAME = "mpsc-master.json";
const CURRENT_SCHEMA_VERSION = 6;
const MONGO_CACHE_TTL_MS = 10_000;
const MONGO_FORCE_COALESCE_MS = 600;

declare global {
  var _mpscDbCache: DatabaseSchema | undefined;
  var _mpscDbVersion: number | undefined;
  var _mpscDbDemoMode: boolean | undefined;
  var _mpscResolvedDir: string | null | undefined;
  var _mpscMongoSyncedAt: number | undefined;
  var _mpscMongoWatermark: string | undefined;
  var _mpscMongoSyncPromise: Promise<DatabaseSchema> | undefined;
  var _mpscSeedBaselineIds: Record<string, Set<string>> | undefined;
  var _mpscSeedBaselineDemoMode: boolean | undefined;
  var _mpscBaseSeedTemplate: Record<string, DatabaseSchema | undefined> | undefined;
}

function getOrCloneSeedData(includeDemoData: boolean): DatabaseSchema {
  if (!global._mpscBaseSeedTemplate) {
    global._mpscBaseSeedTemplate = {};
  }
  const key = includeDemoData ? "demo" : "prod";
  let tpl = global._mpscBaseSeedTemplate[key];
  if (!tpl) {
    tpl = createSeedData({ includeDemoData });
    global._mpscBaseSeedTemplate[key] = tpl;
  }
  return structuredClone(tpl);
}

export function isProductionRealDbMode(): boolean {
  if (process.env.MPSC_ENABLE_DEMO_DATA === "true") return false;
  return Boolean(
    isMongoDbConfigured() ||
      process.env.NODE_ENV === "production" ||
      process.env.VERCEL === "1"
  );
}

export function isDemoModeEnabled(): boolean {
  return !isProductionRealDbMode();
}

function getSeedBaselineIds(): Record<string, Set<string>> {
  const includeDemoData = isDemoModeEnabled();
  if (global._mpscSeedBaselineIds && global._mpscSeedBaselineDemoMode === includeDemoData) {
    return global._mpscSeedBaselineIds;
  }
  const seed = createSeedData({ includeDemoData });
  const snap = takeDbSnapshot(seed);
  const map: Record<string, Set<string>> = {};
  for (const key of SYNCED_COLLECTION_KEYS) {
    map[key] = new Set(snap.arrays[key]?.keys() ?? []);
  }
  global._mpscSeedBaselineIds = map;
  global._mpscSeedBaselineDemoMode = includeDemoData;
  return map;
}

export function resolveWritableDataDir(): string | null {
  if (global._mpscResolvedDir !== undefined) {
    return global._mpscResolvedDir;
  }

  const isServerless = Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT ||
      process.env.NOW_REGION ||
      process.cwd() === "/var/task"
  );

  const candidates = (
    isServerless
      ? [process.env.DATA_DIR, TMP_DATA_DIR]
      : [process.env.DATA_DIR, LOCAL_DATA_DIR, TMP_DATA_DIR]
  ).filter((d): d is string => Boolean(d && d.trim()));

  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const probe = path.join(dir, `.write-probe-${process.pid}`);
      fs.writeFileSync(probe, "1", "utf-8");
      fs.unlinkSync(probe);
      global._mpscResolvedDir = dir;
      return dir;
    } catch {
      // Directory is read-only or unavailable (e.g. /var/task on Vercel); try next candidate
    }
  }

  global._mpscResolvedDir = null;
  return null;
}

function persistToDisk(db: DatabaseSchema): void {
  const dir = resolveWritableDataDir();
  if (!dir) return;
  const dbFile = path.join(dir, DB_FILENAME);
  const tmpFile = path.join(dir, `${DB_FILENAME}.${process.pid}.${Date.now()}.tmp`);
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(db), "utf-8");
    fs.renameSync(tmpFile, dbFile);
  } catch {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup failure; global._mpscDbCache keeps live state
    }
  }
}

const DEMO_LEGACY_IDS = new Set([
  "usr_student_demo",
  "usr_student_free",
  "usr_student_starter",
  "usr_student_coach",
  "usr_super_admin",
  "usr_content_editor",
  "usr_ai_reviewer",
  "goal_demo_1",
  "goal_demo_free",
  "goal_demo_starter",
  "goal_demo_coach",
  "plan_demo_1",
  "plan_demo_free",
  "plan_demo_starter",
  "plan_demo_coach",
  "sub_demo_1",
  "sub_demo_starter",
  "sub_demo_coach",
  "pay_demo_1",
  "tkt_demo_1",
  "prop_demo_1",
  "att_demo_1",
  "consent_demo_1",
  "aud_1",
  "aud_2",
  "airev_1",
  "airev_2",
]);

function pruneExpiredOtpRecords(db: DatabaseSchema): boolean {
  if (!Array.isArray(db.otpVerifications)) return false;
  const cutoffMs = Date.now() - 24 * 60 * 60 * 1000;
  const before = db.otpVerifications.length;
  db.otpVerifications = db.otpVerifications.filter((o) => {
    const expMs = new Date(o.expiresAt).getTime();
    return Number.isNaN(expMs) || expMs > cutoffMs;
  });
  return db.otpVerifications.length !== before;
}

/**
 * Hydrates schema defaults, catalog additions, and branding updates without
 * re-injecting demo operational accounts when running in production / MongoDB mode.
 */
function hydrateSchemaDefaults(
  db: DatabaseSchema,
  includeDemoData: boolean,
  precomputedDefaults?: DatabaseSchema
): { db: DatabaseSchema; changed: boolean } {
  const defaults = precomputedDefaults ?? getOrCloneSeedData(includeDemoData);
  let changed = false;

  if (!Array.isArray(db.consents)) {
    db.consents = includeDemoData ? defaults.consents : [];
    changed = true;
  }
  if (!Array.isArray(db.planProposals)) {
    db.planProposals = includeDemoData ? defaults.planProposals : [];
    changed = true;
  }
  if (!Array.isArray(db.eveningCheckins)) {
    db.eveningCheckins = [];
    changed = true;
  }
  if (!Array.isArray(db.preparationAssessments)) {
    db.preparationAssessments = [];
    changed = true;
  }
  if (!Array.isArray(db.planAdjustmentLogs)) {
    db.planAdjustmentLogs = [];
    changed = true;
  }
  if (!Array.isArray(db.studentAvailabilities)) {
    db.studentAvailabilities = [];
    changed = true;
  }
  if (!Array.isArray(db.studentCommitments)) {
    db.studentCommitments = [];
    changed = true;
  }
  if (!Array.isArray(db.dailyTimeEntries)) {
    db.dailyTimeEntries = [];
    changed = true;
  }
  if (!Array.isArray(db.customSubjects)) {
    db.customSubjects = [];
    changed = true;
  }
  if (!Array.isArray(db.customChapters)) {
    db.customChapters = [];
    changed = true;
  }
  if (!Array.isArray(db.dailyStudyTasks)) {
    db.dailyStudyTasks = [];
    changed = true;
  }
  if (!Array.isArray(db.mistakeLogs)) {
    db.mistakeLogs = [];
    changed = true;
  }
  if (!Array.isArray(db.aiMemory)) {
    db.aiMemory = includeDemoData ? defaults.aiMemory : [];
    changed = true;
  }
  if (!Array.isArray(db.aiFeedbacks)) {
    db.aiFeedbacks = includeDemoData ? defaults.aiFeedbacks : [];
    changed = true;
  }
  if (!Array.isArray(db.supportTickets)) {
    db.supportTickets = includeDemoData ? defaults.supportTickets : [];
    changed = true;
  }
  if (!Array.isArray(db.featureFlags) || db.featureFlags.length === 0) {
    db.featureFlags = defaults.featureFlags;
    changed = true;
  }

  // Ensure new subscription plans (FREE, STARTER ₹99, AI_COACH ₹199, PRO ₹299) exist
  const hasPro = db.subscriptionPlans?.some((p) => p.code === "PRO");
  if (!hasPro) {
    db.subscriptionPlans = defaults.subscriptionPlans;
    changed = true;
  }

  if (includeDemoData) {
    for (const du of defaults.users) {
      if (!db.users.some((u) => u.id === du.id || u.email.toLowerCase() === du.email.toLowerCase())) {
        db.users.push(du);
        changed = true;
      }
    }
    for (const dg of defaults.userGoals) {
      if (!db.userGoals.some((g) => g.id === dg.id)) {
        db.userGoals.push(dg);
        changed = true;
      }
    }
    for (const dp of defaults.studyPlans) {
      if (!db.studyPlans.some((p) => p.id === dp.id)) {
        db.studyPlans.push(dp);
        changed = true;
      }
    }
    for (const ds of defaults.subscriptions) {
      if (!db.subscriptions.some((s) => s.id === ds.id)) {
        db.subscriptions.push(ds);
        changed = true;
      }
    }
    for (const dses of defaults.studySessions) {
      if (
        (dses.userId === "usr_student_demo" ||
          dses.userId === "usr_student_free" ||
          dses.userId === "usr_student_starter" ||
          dses.userId === "usr_student_coach") &&
        !db.studySessions.some((s) => s.id === dses.id)
      ) {
        db.studySessions.push(dses);
        changed = true;
      }
    }
    for (const drev of defaults.revisionSchedules) {
      if (
        (drev.userId === "usr_student_demo" ||
          drev.userId === "usr_student_starter" ||
          drev.userId === "usr_student_coach") &&
        !db.revisionSchedules.some((r) => r.id === drev.id)
      ) {
        db.revisionSchedules.push(drev);
        changed = true;
      }
    }
  } else {
    // Strip any lingering demo accounts / seed fixtures in production real-DB mode
    const demoUserIds = new Set(
      db.users
        .filter(
          (u) =>
            u.email.toLowerCase().endsWith("@mpscmaster.in") || DEMO_LEGACY_IDS.has(u.id)
        )
        .map((u) => u.id)
    );
    if (demoUserIds.size > 0) {
      db.users = db.users.filter((u) => !demoUserIds.has(u.id));
      db.userGoals = db.userGoals.filter((g) => !demoUserIds.has(g.userId));
      db.studyPlans = db.studyPlans.filter((p) => !demoUserIds.has(p.userId));
      db.studySessions = db.studySessions.filter((s) => !demoUserIds.has(s.userId));
      db.subscriptions = db.subscriptions.filter((s) => !demoUserIds.has(s.userId));
      db.payments = db.payments.filter((p) => !demoUserIds.has(p.userId));
      db.topicProgress = db.topicProgress.filter((t) => !demoUserIds.has(t.userId));
      db.revisionSchedules = db.revisionSchedules.filter((r) => !demoUserIds.has(r.userId));
      db.testAttempts = db.testAttempts.filter((a) => !demoUserIds.has(a.userId));
      db.supportTickets = db.supportTickets.filter((t) => !demoUserIds.has(t.userId));
      db.notifications = db.notifications.filter((n) => !demoUserIds.has(n.userId));
      db.notificationPreferences = db.notificationPreferences.filter(
        (n) => !demoUserIds.has(n.userId)
      );
      db.consents = db.consents.filter((c) => !demoUserIds.has(c.userId));
      db.aiMemory = db.aiMemory.filter((m) => !demoUserIds.has(m.userId));
      db.aiFeedbacks = db.aiFeedbacks.filter((f) => !demoUserIds.has(f.userId));
      db.planProposals = db.planProposals.filter((p) => !demoUserIds.has(p.userId));
      db.customSubjects = (db.customSubjects || []).filter((s) => !demoUserIds.has(s.userId));
      db.customChapters = (db.customChapters || []).filter((c) => !demoUserIds.has(c.userId));
      db.dailyStudyTasks = (db.dailyStudyTasks || []).filter((t) => !demoUserIds.has(t.userId));
      changed = true;
    }

    const beforePayLen = db.payments.length;
    db.payments = db.payments.filter((p) => !DEMO_LEGACY_IDS.has(p.id));
    if (db.payments.length !== beforePayLen) changed = true;

    const beforeSubLen = db.subscriptions.length;
    db.subscriptions = db.subscriptions.filter((s) => !DEMO_LEGACY_IDS.has(s.id));
    if (db.subscriptions.length !== beforeSubLen) changed = true;

    const beforeTktLen = db.supportTickets.length;
    db.supportTickets = db.supportTickets.filter((t) => !DEMO_LEGACY_IDS.has(t.id));
    if (db.supportTickets.length !== beforeTktLen) changed = true;

    const beforeAudLen = db.auditLogs.length;
    db.auditLogs = db.auditLogs.filter(
      (a) =>
        !DEMO_LEGACY_IDS.has(a.id) &&
        !String(a.actorEmail || "").toLowerCase().endsWith("@mpscmaster.in")
    );
    if (db.auditLogs.length !== beforeAudLen) changed = true;

    const beforeRevLen = db.aiContentReviews.length;
    db.aiContentReviews = db.aiContentReviews.filter((r) => !DEMO_LEGACY_IDS.has(r.id));
    if (db.aiContentReviews.length !== beforeRevLen) changed = true;
  }

  for (const dex of defaults.exams) {
    if (!db.exams.some((e) => e.id === dex.id)) {
      db.exams.push(dex);
      changed = true;
    }
  }
  for (const dtop of defaults.topics) {
    if (!db.topics.some((t) => t.id === dtop.id)) {
      db.topics.push(dtop);
      changed = true;
    }
  }
  for (const dmap of defaults.syllabusMappings) {
    if (!db.syllabusMappings.some((m) => m.id === dmap.id)) {
      db.syllabusMappings.push(dmap);
      changed = true;
    }
  }

  if (db.platformSettings && db.platformSettings.brandName !== defaults.platformSettings.brandName) {
    db.platformSettings.brandName = defaults.platformSettings.brandName;
    db.platformSettings.tagline = defaults.platformSettings.tagline;
    db.platformSettings.supportEmail = defaults.platformSettings.supportEmail;
    db.platformSettings.disclaimerText = defaults.platformSettings.disclaimerText;
    changed = true;
  }

  return { db, changed };
}

export function readDb(): DatabaseSchema {
  const includeDemoData = isDemoModeEnabled();
  if (
    global._mpscDbCache &&
    global._mpscDbVersion === CURRENT_SCHEMA_VERSION &&
    global._mpscDbDemoMode === includeDemoData
  ) {
    return global._mpscDbCache;
  }

  const dir = resolveWritableDataDir();
  const dbFile = dir ? path.join(dir, DB_FILENAME) : null;

  if (dbFile && fs.existsSync(dbFile)) {
    try {
      const raw = fs.readFileSync(dbFile, "utf-8");
      const { db, changed } = hydrateSchemaDefaults(
        JSON.parse(raw) as DatabaseSchema,
        includeDemoData
      );
      global._mpscDbCache = db;
      global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
      global._mpscDbDemoMode = includeDemoData;
      if (changed) {
        persistToDisk(db);
      }
      return db;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }

  const seeded = createSeedData({ includeDemoData });
  global._mpscDbCache = seeded;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  global._mpscDbDemoMode = includeDemoData;
  persistToDisk(seeded);
  return seeded;
}

export function writeDb(db: DatabaseSchema): void {
  global._mpscDbCache = db;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  global._mpscDbDemoMode = isDemoModeEnabled();
  persistToDisk(db);
}

export function mutateDb<T>(fn: (db: DatabaseSchema) => T): T {
  const db = readDb();
  pruneExpiredOtpRecords(db);
  const result = fn(db);
  writeDb(db);
  return result;
}

/**
 * Ensures the in-memory DB reflects the latest MongoDB Atlas state when `MONGODB_URI` is configured.
 * Falls back cleanly to synchronous local/temp file storage when MongoDB is not configured.
 */
export async function readDbAsync(
  forceRefresh = false,
  opts?: { bypassCoalesce?: boolean }
): Promise<DatabaseSchema> {
  if (!isMongoDbConfigured()) {
    return readDb();
  }

  const now = Date.now();
  const includeDemoData = isDemoModeEnabled();
  const cacheValid = Boolean(
    global._mpscDbCache &&
      global._mpscDbVersion === CURRENT_SCHEMA_VERSION &&
      global._mpscDbDemoMode === includeDemoData
  );
  const ageMs = now - (global._mpscMongoSyncedAt ?? 0);

  if (
    !opts?.bypassCoalesce &&
    cacheValid &&
    ((!forceRefresh && ageMs < MONGO_CACHE_TTL_MS) || ageMs < MONGO_FORCE_COALESCE_MS)
  ) {
    return global._mpscDbCache!;
  }

  if (!opts?.bypassCoalesce && global._mpscMongoSyncPromise) {
    return global._mpscMongoSyncPromise;
  }

  const syncTask = (async () => {
    const remoteWatermark = await computeMongoWatermark().catch(() => null);
    if (
      cacheValid &&
      remoteWatermark &&
      remoteWatermark === global._mpscMongoWatermark &&
      global._mpscDbCache
    ) {
      global._mpscMongoSyncedAt = Date.now();
      return global._mpscDbCache;
    }

    const base = getOrCloneSeedData(includeDemoData);
    const hydrated = await hydrateDbFromMongo(base);
    const { db } = hydrateSchemaDefaults(hydrated, includeDemoData, base);
    global._mpscDbCache = db;
    global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
    global._mpscDbDemoMode = includeDemoData;
    global._mpscMongoSyncedAt = Date.now();
    global._mpscMongoWatermark = remoteWatermark ?? undefined;
    return db;
  })().finally(() => {
    global._mpscMongoSyncPromise = undefined;
  });

  global._mpscMongoSyncPromise = syncTask;
  return syncTask;
}

/**
 * Atomically mutates state and commits changed/added/deleted records to MongoDB Atlas
 * before resolving, preventing race overwrites across serverless invocations.
 */
export async function mutateDbAsync<T>(fn: (db: DatabaseSchema) => T): Promise<T> {
  if (!isMongoDbConfigured()) {
    return mutateDb(fn);
  }

  const db = await readDbAsync(true, { bypassCoalesce: true });
  const before = takeDbSnapshot(db);
  pruneExpiredOtpRecords(db);
  const result = fn(db);
  await commitDbDiffToMongo(before, db, getSeedBaselineIds());
  global._mpscDbCache = db;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  global._mpscDbDemoMode = isDemoModeEnabled();
  global._mpscMongoSyncedAt = Date.now();
  global._mpscMongoWatermark = await computeMongoWatermark().catch(() => undefined) ?? undefined;
  return result;
}
