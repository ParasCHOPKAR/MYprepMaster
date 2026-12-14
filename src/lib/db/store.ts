import fs from "fs";
import path from "path";
import { createSeedData } from "./seed";
import type { DatabaseSchema } from "@/types/domain";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "mpsc-master.json");
const CURRENT_SCHEMA_VERSION = 6;

declare global {
  var _mpscDbCache: DatabaseSchema | undefined;
  var _mpscDbVersion: number | undefined;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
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

  ensureDataDir();

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const { db, changed } = hydrateSchemaDefaults(JSON.parse(raw) as DatabaseSchema);
      global._mpscDbCache = db;
      global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
      if (changed) {
        writeDb(db);
      }
      return db;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }

  const seeded = createSeedData();
  global._mpscDbCache = seeded;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), "utf-8");
  return seeded;
}

export function writeDb(db: DatabaseSchema): void {
  ensureDataDir();
  global._mpscDbCache = db;
  global._mpscDbVersion = CURRENT_SCHEMA_VERSION;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function mutateDb<T>(fn: (db: DatabaseSchema) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}
