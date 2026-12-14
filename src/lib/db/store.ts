import fs from "fs";
import os from "os";
import path from "path";
import { createSeedData } from "./seed";
import {
  commitDbDiffToMongo,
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
const MONGO_CACHE_TTL_MS = 2500;

declare global {
  var _mpscDbCache: DatabaseSchema | undefined;
  var _mpscDbVersion: number | undefined;
  var _mpscResolvedDir: string | null | undefined;
  var _mpscMongoSyncedAt: number | undefined;
  var _mpscMongoSyncPromise: Promise<DatabaseSchema> | undefined;
  var _mpscSeedBaselineIds: Record<string, Set<string>> | undefined;
}

function getSeedBaselineIds(): Record<string, Set<string>> {
  if (global._mpscSeedBaselineIds) return global._mpscSeedBaselineIds;
  const seed = createSeedData();
  const snap = takeDbSnapshot(seed);
  const map: Record<string, Set<string>> = {};
  for (const key of SYNCED_COLLECTION_KEYS) {
    map[key] = new Set(snap.arrays[key]?.keys() ?? []);
  }
  global._mpscSeedBaselineIds = map;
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
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf-8");
    fs.renameSync(tmpFile, dbFile);
  } catch {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup failure; global._mpscDbCache keeps live state
    }
  }
}

/**
 * Hydrates any newly introduced collections, demo plan accounts, or branding updates
 * into an existing persisted DB file and returns whether a disk write is needed.
 */
function hydrateSchemaDefaults(db: DatabaseSchema): { db: DatabaseSchema; changed: boolean } {
  const defaults = createSeedData();
  let changed = false;

  if (!Array.isArray(db.consents)) {
    db.consents = defaults.consents;
    changed = true;
  }
  if (!Array.isArray(db.planProposals)) {
    db.planProposals = defaults.planProposals;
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
  if (!Array.isArray(db.mistakeLogs)) {
    db.mistakeLogs = [];
    changed = true;
  }
  if (!Array.isArray(db.aiMemory)) {
    db.aiMemory = defaults.aiMemory;
    changed = true;
  }
  if (!Array.isArray(db.aiFeedbacks)) {
    db.aiFeedbacks = defaults.aiFeedbacks;
    changed = true;
  }
  if (!Array.isArray(db.supportTickets)) {
    db.supportTickets = defaults.supportTickets;
    changed = true;
  }
  if (!Array.isArray(db.featureFlags)) {
    db.featureFlags = defaults.featureFlags;
    changed = true;
  }

  // Ensure new subscription plans (FREE, STARTER ₹99, AI_COACH ₹199, PRO ₹299) exist
  const hasPro = db.subscriptionPlans?.some((p) => p.code === "PRO");
  if (!hasPro) {
    db.subscriptionPlans = defaults.subscriptionPlans;
    const demoStudent = db.users?.find((u) => u.id === "usr_student_demo");
    if (demoStudent && (demoStudent.planCode === "AI_PREMIUM" || demoStudent.planCode === "PREMIUM")) {
      demoStudent.planCode = "PRO";
    }
    changed = true;
  }

  // Normalize legacy demo subscription & Mains test tier to PRO
  const demoSub = db.subscriptions?.find((s) => s.id === "sub_demo_1");
  if (demoSub && (demoSub.planCode === "AI_PREMIUM" || demoSub.planCode === "PREMIUM")) {
    demoSub.planCode = "PRO";
    changed = true;
  }
  const mainsTest = db.tests?.find((t) => t.id === "test_mains_lang");
  if (mainsTest && mainsTest.accessLevel === "PREMIUM") {
    mainsTest.accessLevel = "PRO";
    changed = true;
  }

  // Ensure demo users, goals, plans, and subscriptions for all 4 tiers exist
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
      (dses.userId === "usr_student_free" ||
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
      (drev.userId === "usr_student_starter" || drev.userId === "usr_student_coach") &&
      !db.revisionSchedules.some((r) => r.id === drev.id)
    ) {
      db.revisionSchedules.push(drev);
      changed = true;
    }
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
  if (global._mpscDbCache && global._mpscDbVersion === CURRENT_SCHEMA_VERSION) {
    return global._mpscDbCache;
  }

  const dir = resolveWritableDataDir();
  const dbFile = dir ? path.join(dir, DB_FILENAME) : null;

  if (dbFile && fs.existsSync(dbFile)) {
    try {
      const raw = fs.readFileSync(dbFile, "utf-8");
      const { db, changed } = hydrateSchemaDefaults(JSON.parse(raw) as DatabaseSchema);
      global._mpscDbCache = db;
      global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
      if (changed) {
        persistToDisk(db);
      }
      return db;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }

  const seeded = createSeedData();
  global._mpscDbCache = seeded;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  persistToDisk(seeded);
  return seeded;
}

export function writeDb(db: DatabaseSchema): void {
  global._mpscDbCache = db;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  persistToDisk(db);
}

export function mutateDb<T>(fn: (db: DatabaseSchema) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}

/**
 * Ensures the in-memory DB reflects the latest MongoDB Atlas state when `MONGODB_URI` is configured.
 * Falls back cleanly to synchronous local/temp file storage when MongoDB is not configured.
 */
export async function readDbAsync(forceRefresh = false): Promise<DatabaseSchema> {
  if (!isMongoDbConfigured()) {
    return readDb();
  }

  const now = Date.now();
  if (
    !forceRefresh &&
    global._mpscDbCache &&
    global._mpscDbVersion === CURRENT_SCHEMA_VERSION &&
    now - (global._mpscMongoSyncedAt ?? 0) < MONGO_CACHE_TTL_MS
  ) {
    return global._mpscDbCache;
  }

  if (global._mpscMongoSyncPromise && !forceRefresh) {
    return global._mpscMongoSyncPromise;
  }

  const syncTask = (async () => {
    const base = createSeedData();
    const hydrated = await hydrateDbFromMongo(base);
    const { db } = hydrateSchemaDefaults(hydrated);
    global._mpscDbCache = db;
    global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
    global._mpscMongoSyncedAt = Date.now();
    persistToDisk(db);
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

  const db = await readDbAsync(true);
  const before = takeDbSnapshot(db);
  const result = fn(db);
  await commitDbDiffToMongo(before, db, getSeedBaselineIds());
  global._mpscDbCache = db;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  global._mpscMongoSyncedAt = Date.now();
  persistToDisk(db);
  return result;
}
