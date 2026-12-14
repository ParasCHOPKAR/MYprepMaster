# MPSC MASTER — Detailed Module Specifications (Part 1: Modules 1–12)

---

## Module 1: Authentication & Account Management
- **Purpose:** Verified account creation, secure authentication, password lifecycle, and RBAC enforcement.
- **Registration Fields:** `fullName`, `email`, `password`, `confirmPassword`, `acceptedTerms`.
- **OTP Workflow:**
  1. Generate 6-digit CSPRNG OTP (`100000`–`999999`), store salted hash + `expiresAt` (10 min) + `attempts: 0` + `lastSentAt`.
  2. Cooldown: 60s between resends; Rate limit: max 5 attempts per OTP, max 5 resends/hour.
  3. On match: mark `emailVerified = true`, invalidate OTP (prevent replay), issue session cookie, route to `/onboarding`.
- **Account Management:** Profile update (`name`, `phone`, `preferredLanguage`), Password reset token flow, Session invalidation on logout, Account deactivation / deletion request.
- **Admin Auth Rules:** Strict role verification (`super_admin`, `content_editor`, `ai_reviewer`), optional MFA flag, every mutating admin action writes an immutable `AuditLog`.

---

## Module 2: Student Onboarding
- **Purpose:** Capture aspirant preparation parameters to drive personalised planning.
- **Collected Parameters:**
  - `examGroup`: `'GROUP_B' | 'GROUP_C' | 'BOTH'`
  - `targetPostIds`: Dynamic list from `posts` collection (e.g. `STI`, `PSI`, `ASO`, `CLERK_TYPIST`, `TAX_ASST`, `EXCISE_SI`)
  - `preparationLevel`: `'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'`
  - `durationMonths`: `3 | 6 | 9 | 12 | 15 | number`
  - `dailyHours`: `2 | 3 | 4 | 5 | 6 | 7 | 8 | 10+`
  - `preferredLanguage`: `'EN' | 'MR' | 'BOTH'`
  - `workSituation`: `'FULL_TIME_STUDENT' | 'PART_TIME_JOB' | 'FULL_TIME_JOB' | 'FULL_TIME_PREP'`
  - `targetExamDate` + `isConfirmedOfficialDate`: Distinguishes official MPSC notification dates from aspirant estimates.
- **Business Rule:** Updating goals later regenerates only future pending study sessions while preserving all completed topic progress and past study logs.

---

## Module 3: Examination Management
- **Hierarchy:** Examination Group (`Group B`, `Group C`) → Posts → Examination Stages (`Prelims`, `Mains Paper 1`, `Mains Paper 2`, etc.) → Exam Pattern Configurations.
- **Post Fields:** `name`, `code`, `examGroup`, `description`, `eligibilityRef`, `notificationRef`, `status` (`ACTIVE | ARCHIVED`).
- **Exam Configuration Fields:** `name`, `examGroup`, `applicablePostIds`, `stage`, `notificationYear`, `syllabusVersionId`, `questionCount`, `durationMinutes`, `totalMarks`, `negativeMarkingRatio` (e.g. `0.25`), `languages`.

---

## Module 4: Syllabus & Version Management
- **Canonical Hierarchy:** `MPSC → Group → Post → Stage → Subject → Chapter → Topic → Resources & Questions`.
- **Initial Subject Catalogue (11 Subjects):** History, Geography, Indian Constitution & Polity, Economics, General Science, Environment, Mathematics, Reasoning, Marathi, English, Current Affairs.
- **Multi-Stage Mapping (`syllabusMappings`):** A single canonical Topic (e.g., *Fundamental Rights*) maps to Group B Prelims, Group B Mains, Group C Prelims, etc., eliminating content duplication and ensuring progress is never double-counted.
- **Versioning Rule:** Published syllabus versions are immutable snapshots. Updates create a new `SyllabusVersion` (`notificationYear`, `sourceDocument`, `sourceUrl`, `effectiveDate`, `verificationStatus`, `publicationStatus`), optionally archiving the prior version.

---

## Module 5: Subject, Chapter & Topic Management
- **Admin Capabilities:** Create/edit/archive subjects, chapters, topics; reorder chapters/topics; assign difficulty (`EASY | MEDIUM | HARD`) and `estimatedMinutes`; map to syllabus versions; manage lifecycle (`DRAFT → UNDER_REVIEW → APPROVED → PUBLISHED → ARCHIVED`).
- **Student Explorer:** Expandable subject/chapter tree showing `totalTopics`, `completedTopics`, `pendingTopics`, `revisionStatus`, `estimatedRemainingMinutes`, quick bookmark, and direct launch into Study or Practice.

---

## Module 6: Learning Management System (LMS)
- **Topic Learning Workspace (`/study/[topicId]`):**
  - Bilingual topic title & explanations (`English` & `Marathi` toggle / side-by-side).
  - Learning objectives, structured detailed notes, important facts, worked examples.
  - Embedded video resources & downloadable PDF worksheets.
  - Linked topic PYQs & instant topic practice mini-quiz.
  - Private student notes editor & bookmark toggle.
  - Status selector: `NOT_STARTED | IN_PROGRESS | COMPLETED | NEEDS_REVISION`.
- **Activity Tracking:** Logs `timeSpentMinutes`, `lastActivityAt`, and completion timestamp; completing a topic automatically schedules Revision #1 (next day) in the Spaced Repetition engine.

---

## Module 7: Study Material Management
- **Resource Types:** `PDF_NOTES`, `CHAPTER_SUMMARY`, `IMAGE`, `VIDEO_LINK`, `WORKSHEET`, `REFERENCE_DOC`.
- **Metadata:** `title`, `description`, `subjectId`, `chapterId`, `topicId`, `language`, `fileUrl` (object storage / signed URL — never raw large binaries in MongoDB), `accessLevel` (`FREE | STARTER | PREMIUM | AI_PREMIUM`), `uploadedBy`, `verificationStatus`, `publishedAt`.

---

## Module 8: Personalised Study Planner
- **Algorithm:**
  1. Compute `availableDays = max(30, min(durationMonths * 30, daysUntilExam))` excluding unavailable dates.
  2. Compute `dailyMinutes = dailyHours * 60`. Allocate ~60% New Learning, ~20% Spaced Revision, ~20% Practice/Mock Tests.
  3. Retrieve all unique mapped topics for the student's active Goal, ordered by weightage & difficulty adjusted by `preparationLevel` (`BEGINNER` = 1.25x duration, `INTERMEDIATE` = 1.0x, `ADVANCED` = 0.8x).
  4. Distribute across subjects evenly per day to avoid cognitive fatigue.
  5. Insert weekly mock tests on Sundays and revision slots automatically.
  6. Generate Daily, Weekly, and Monthly target summaries.
- **Adjustments & Rescheduling:**
  - Changing hours, dates, or marking unavailable days regenerates only `PENDING` future slots.
  - Missed sessions are flagged `MISSED` and can be rescheduled with priority weighting without overloading any single day (>120% capacity) and without deleting scheduled revisions.

---

## Module 9: Daily Study Management
- **Features:** Today's target card, live study timer (`Start / Pause / Stop`), manual study-log entry, session notes, completion toggle.
- **Data Integrity:** `actualMinutes` stored separately from `scheduledMinutes`; idempotency key (`clientSessionToken`) prevents duplicate timer submissions on double-click or network retries.

---

## Module 10: Study Progress Tracker
- **Calculation:** `progressPct = (uniqueCompletedMappedTopics / totalUniqueMappedTopics) * 100`. Shared topics mapped across multiple stages are deduplicated by `topicId`.
- **Metrics:** Total/Completed/In-Progress/Pending topics, daily & weekly study hours, consecutive study streak, test attempts, average accuracy, revision completion rate.

---

## Module 11: Revision Management System (Spaced Repetition)
- **Standard Intervals:** Day `+1`, `+3`, `+7`, `+15`, `+30`, `+60`.
- **Adaptive Adjustment:**
  - Quiz accuracy ≥ 80% (`STRONG`): advance to next interval (`interval * 1.25`).
  - Accuracy 50–79% (`MODERATE`): keep standard interval step.
  - Accuracy < 50% (`WEAK`): reset/shorten interval (`max(1, floor(interval * 0.5))`) and flag topic as weak.
- **Views:** Due Today, Overdue, Upcoming, Completed, Weak Topics, Revision Accuracy.

---

## Module 12: Question Bank
- **Supported Types:** `SINGLE_CHOICE`, `MULTIPLE_CHOICE`, `TRUE_FALSE`, `MATCH_FOLLOWING`, `STATEMENT_BASED`, `PASSAGE_BASED`, `NUMERICAL`.
- **Metadata & Provenance:** Bilingual text + options + explanations (`en` & `mr`), `difficulty`, `subjectId`, `chapterId`, `topicId`, `examMappings`, `sourceType` (`OFFICIAL_PYQ | ADMIN_CREATED | AI_GENERATED | THIRD_PARTY`), `year`, `verificationStatus`, `publicationStatus`.
- **Bulk Import:** CSV/JSON importer in Admin dashboard with row-level Zod validation and preview before commit.
