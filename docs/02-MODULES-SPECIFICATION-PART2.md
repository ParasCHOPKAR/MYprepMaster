# MPSC MASTER — Detailed Module Specifications (Part 2: Modules 13–26)

---

## Module 13: Practice & Quiz Module
- **Modes:** Daily Quiz, Topic-wise, Chapter-wise, Subject-wise, Mixed Practice, Weak-Topic Practice, Current Affairs Quiz, Revision Quiz.
- **Controls:** Question count (`5 | 10 | 20 | 30`), Difficulty filter, Language (`EN | MR | BOTH`).
- **Post-Answer Experience:** Instant/end-of-quiz answer verification, bilingual explanation, Bookmark toggle, Mistake retry queue, automatic updates to topic accuracy & weak-topic metrics.

---

## Module 14: Online Test & Mock Examination Engine
- **Test Types:** Topic Test, Chapter Test, Subject Test, Sectional Test, Prelims Mock, Mains Mock, Official PYQ Paper, Weekly Test, Full-Length Simulation.
- **Student Test Runner UI:**
  - Server-anchored countdown timer (`startedAt + durationMinutes`), auto-submit on expiry.
  - Interactive Question Palette (`Not Visited`, `Answered`, `Marked for Review`, `Answered & Marked`, `Unanswered`).
  - Clear Response, Mark for Review, Save & Next, Previous, Periodic auto-save.
- **Server-Side Security & Scoring:**
  - Questions served WITHOUT `correctOption` or `explanation` during active attempt.
  - Score, negative marking (`correct * marksPerQ - incorrect * negativeMark`), accuracy, and subject/topic breakdown computed strictly on the server on `/submit`.
  - Answer snapshot saved immutably; duplicate submit rejected.
- **Mistake Classification:** Students (or AI suggestion) tag wrong answers as `CONCEPTUAL | MEMORY | CALCULATION | MISREAD | TIME_MANAGEMENT`.

---

## Module 15: Previous Year Question (PYQ) Paper Module
- **Archive Filters:** Exam Group (`Group B | Group C`), Stage (`Prelims | Mains`), Target Post, Year, Subject, Topic, Language.
- **Features:** Official paper metadata, source attribution, clear labelling of unofficial explanations, online timed/untimed practice mode, downloadable PDF summary, topic-wise PYQ frequency analysis.

---

## Module 16: Performance Analytics & Readiness Indicator
- **Metrics:** Total tests, average score, overall accuracy, average seconds per question, subject/chapter accuracy breakdown, weekly/monthly score & study-hour trends.
- **Weak Topic Detection:** Automatically flags topics meeting any trigger: accuracy < 55%, ≥ 3 repeated errors, time/question > 1.5× benchmark, or ≥ 2 missed revisions.
- **Readiness Indicator:** Weighted composite score:
  `Readiness = 0.30 * SyllabusCoverage + 0.35 * RecentTestAccuracy + 0.20 * RevisionConsistency + 0.15 * TopicMastery`
  Displayed transparently with formula breakdown and explicit disclaimer: *"Preparation estimate only — not an official MPSC score or guarantee of selection."*

---

## Module 17: AI Learning Assistant
- **Sub-Modules:**
  1. **AI Tutor:** Bilingual (`en` / `mr`) conversational assistant grounded in MPSC MASTER syllabus topics & notes; supports *"Explain simply in Marathi"*, *"Compare concepts"*, *"Give MPSC-relevant examples"*.
  2. **AI Notes Summariser:** Condenses uploaded topic content into bulleted revision sheets, key facts, and definitions.
  3. **AI Quiz Generator:** Generates structured MCQs tagged `AI-Generated` with options, answer, explanation, and topic mapping.
  4. **AI Flashcard Generator:** Produces active-recall Q&A, dates, constitutional articles, and formulas.
  5. **AI Revision Coach:** Analyses user progress, overdue revisions, and weak topics to recommend next 3 concrete actions.
  6. **AI Mains Answer Evaluator:** Evaluates written answers across 8–10 rubric dimensions (Relevance, Introduction, Structure, Facts/Examples, Conclusion, Clarity, Completeness) and displays an **Estimated Score** disclaimer.
- **Governance & Review Workflow:** AI-generated content enters `aiContentReviews` (`GENERATED → UNDER_REVIEW → APPROVED / REJECTED → PUBLISHED`) before entering the verified question/notes bank. Strict prompt-injection guard & AI usage metering per plan.

---

## Module 18: Current Affairs Module
- **Student Features:** Daily feed, Weekly & Monthly digests, Category filters (`Maharashtra`, `National`, `International`, `Economy`, `Science & Tech`, `Environment`, `Schemes`, `Awards & Appointments`), bilingual English/Marathi toggle, Bookmark, Current Affairs Quiz.
- **Admin Features:** Bilingual article composer, mandatory `sourceName`, `sourceUrl`, `publishedDate`, category tagging, linked quiz generator, Draft/Published/Archived status.

---

## Module 19: Mains Answer Writing & Evaluation
- **Student Flow:** Pick Exam/Post → Subject → Mains Question → Write structured answer (word count & timer) or attach answer image reference → Submit for AI evaluation + compare with Model Reference Answer → Track rubric progression over time.
- **Admin Flow:** Manage Mains questions, rubric criteria, model answers, and review flagged AI feedback.

---

## Module 20: Bookmarks & Personal Notes
- **Bookmarks:** Unified polymorphic bookmarking across `TOPIC | QUESTION | RESOURCE | PYQ | CURRENT_AFFAIRS | FLASHCARD`.
- **Personal Notes:** Strictly private to owning `userId`; supports Marathi/English rich text, topic attachment, subject filtering, and full-text search.

---

## Module 21: Notification & Reminder System
- **Triggers:** Daily study reminder, Missed session alert, Revisions due today, Upcoming mock test, Test result ready, Subscription renewal, Newly published material, Daily current affairs digest.
- **Channels & Preferences:** In-app notification center (unread badge + mark read), Email dispatch, Web Push subscription hooks, granular per-channel user toggles + anti-spam deduplication.

---

## Module 22: Subscription & Payment Management
- **Plans:** Free, Starter, Premium, AI Premium (all prices, billing intervals, and feature quotas editable in Admin).
- **Razorpay Secure Flow:**
  1. Client selects plan + billing cycle (`MONTHLY | ANNUAL`).
  2. `POST /api/payments/create-order` validates plan server-side and creates Razorpay Order (or Sandbox Order in local/test mode).
  3. Checkout completes → `POST /api/payments/verify` checks HMAC-SHA256 signature (`order_id|payment_id`).
  4. `POST /api/payments/webhook` validates `x-razorpay-signature` idempotently.
  5. Subscription activated + Invoice record generated.

---

## Module 23: Student Dashboard
- **7 Core Sections:** Welcome & Target Banner, Preparation Overview KPIs, Today's Study Plan + Live Timer, Revision Queue Overview, Practice & Weak Topics, Performance Trend Charts, AI Recommendations.

---

## Module 24: Admin Dashboard & CMS
- **19 Admin Views:** Overview KPIs, Users & Roles, Exams, Posts, Syllabus Versions, Subjects, Chapters, Topics, Study Resources, Question Bank (+ Bulk Import), Tests, PYQs, Current Affairs, AI Content Review Queue, Subscriptions, Payments, Platform Analytics, Audit Logs, Platform Settings.
- **CMS Lifecycle:** `DRAFT → UNDER_REVIEW → APPROVED → PUBLISHED → ARCHIVED` with strict separation between `OFFICIAL_SOURCE`, `ADMIN_CREATED`, and `AI_GENERATED`.

---

## Module 25: PWA & Mobile Architecture
- `public/manifest.json` with Navy theme (`#0f172a`), standalone display, and app icons.
- Service Worker (`public/sw.js`) caching app shell and explicitly saved offline study topics/notes while strictly excluding private `/api/auth`, `/api/payments`, and active test answer keys from public cache.
- Offline status banner + safe local queue sync for study notes/bookmarks.
