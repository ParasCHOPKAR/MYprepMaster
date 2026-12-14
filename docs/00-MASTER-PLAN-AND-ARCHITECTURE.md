# MPSC MASTER — Complete Project Planning & Technical Architecture (Zero to Last)

**Document Version:** 1.0  
**Product:** MPSC MASTER (Public SaaS Web Application + PWA)  
**Target Audience:** MPSC Group B (Non-Gazetted: STI, PSI, ASO) & Group C Aspirants + Platform Administrators  
**Languages:** English & Marathi (`en` / `mr` with Noto Sans Devanagari + Inter)  
**Stack:** Next.js App Router (TypeScript), Tailwind CSS, Zustand, React Hook Form + Zod, Mongoose / MongoDB Atlas (+ built-in zero-config persistent local store fallback for instant local execution), PWA

---

## 1. Executive Summary & Product Vision

MPSC MASTER solves ten systemic preparation gaps faced by Maharashtra Public Service Commission aspirants:
1. Fragmented understanding of Group B / Group C Prelims & Mains syllabi across official notifications.
2. Unorganised study material across PDFs, books, and videos.
3. Lack of personalised timetables calibrated to available months and daily study hours.
4. Inconsistent daily study tracking.
5. Absence of systematic spaced-repetition revision.
6. Poor visibility into weak subjects and chapters.
7. Limited post-test analytics and mistake classification.
8. Scattered Previous Year Question (PYQ) archives.
9. Difficulty grasping complex concepts in bilingual (Marathi + English) contexts.
10. Lack of unified Prelims + Mains answer-writing preparation.

### Five Core Platform Pillars
1. **Examination & Versioned Syllabus Management** — Dynamic Group B/C exams, posts, stages, and non-destructive syllabus versioning with multi-stage topic mapping.
2. **Personalised Study Planning & Daily Execution** — Capacity-based planner generating daily/weekly/monthly targets with missed-session rescheduling and live study timers.
3. **Learning, Practice & Examination Engine** — Bilingual LMS, Question Bank, Practice Quizzes, Server-timed/Server-scored Mock Tests, and PYQ Archive.
4. **Performance Analytics & Adaptive Spaced Repetition** — 1/3/7/15/30/60-day adaptive revision intervals, weak-topic detection, and readiness indicators (explicitly labelled as estimates, never guarantees).
5. **AI Learning Assistant & Current Affairs** — Grounded bilingual AI Tutor, Notes Summariser, Quiz & Flashcard Generator, Revision Coach, and Mains Answer Evaluator backed by an Admin AI Review Queue.

---

## 2. Business Model & Entitlement Tiers

| Plan | Monthly / Annual | Core Entitlements |
|---|---|---|
| **Free** | ₹0 | Account registration, basic syllabus explorer, basic progress tracker, limited daily practice questions (10/day), basic study planner |
| **Starter** | Configurable via Admin | Full syllabus tracker, personalised study planner + rescheduling, chapter-wise quizzes, spaced-repetition revision system, basic analytics |
| **Premium** | Configurable via Admin | Everything in Starter + full-length mock test engine, complete PYQ library, study materials/PDFs, subject-wise practice, advanced performance analytics |
| **AI Premium** | Configurable via Admin | Everything in Premium + AI Tutor, AI Notes Summariser, AI Quiz & Flashcard Generator, AI Revision Coach, AI Mains Answer Evaluation |

> **Compliance Rule:** MPSC MASTER never guarantees examination selection or official marks. AI evaluations and readiness scores are explicitly labelled as preparation estimates.

---

## 3. User Roles & RBAC Matrix

| Capability | Student | Content Editor | AI Content Reviewer | Super Admin |
|---|:---:|:---:|:---:|:---:|
| Register, Verify OTP, Onboarding, Goals | ✅ | ❌ | ❌ | ✅ (manage) |
| View Published Syllabus & Study Materials | ✅ (tier-gated) | ✅ | ✅ | ✅ |
| Study Planner, Timer, Progress, Revision | ✅ | ❌ | ❌ | ❌ |
| Practice, Mock Tests, PYQs, Notes, Bookmarks | ✅ (tier-gated) | ❌ | ❌ | ❌ |
| AI Tutor, AI Generator, Mains Evaluation | ✅ (AI tier) | ❌ | ❌ | ✅ |
| Create/Edit Subjects, Chapters, Topics, Resources | ❌ | ✅ (Draft/Review) | ❌ | ✅ (Full) |
| Create/Import Questions & Configure Tests | ❌ | ✅ (Draft/Review) | ❌ | ✅ (Full) |
| Review / Approve / Reject AI Content | ❌ | ❌ | ✅ | ✅ |
| Publish Official Syllabus Versions & Exams | ❌ | ❌ | ❌ | ✅ |
| Manage Users, Roles, Subscriptions, Payments | ❌ | ❌ | ❌ | ✅ |
| View Audit Logs & Platform Settings | ❌ | ❌ | ❌ | ✅ |

---

## 4. End-to-End Student Journey (Zero to Mastery)

```text
[Landing Page] -> [Register] -> [Email OTP Verify] -> [Onboarding (Exam/Post/Level/Months/Hours/Lang/Work/Date)]
      │
      ▼
[Planner Engine Computes Capacity & Generates Daily/Weekly/Monthly Targets]
      │
      ▼
[Student Dashboard] ──► [Daily Study Timer] ──► [Bilingual Topic LMS + PDFs + Notes + Bookmarks]
      │                                                   │
      ├──► [Spaced Repetition Queue (1d/3d/7d/15d/30d/60d)]◄┘
      ├──► [Practice Quizzes & PYQ Archive]
      ├──► [Server-Scored Mock Test Engine + Mistake Classification]
      ├──► [Mains Answer Writing + AI Evaluation]
      ├──► [Current Affairs (Daily/Weekly/Monthly + Quiz)]
      └──► [Performance Analytics & Readiness Indicator]
```

---

## 5. Complete 16-Phase Development Roadmap (Dependency Order)

| Phase | Name | Key Deliverables | Dependencies |
|---|---|---|---|
| **Phase 1** | Project Foundation | Next.js App Router, TS, Tailwind, Design Tokens (`Navy/Blue/Light Grey`, Inter + Noto Sans Devanagari), DB layer + Models, Utils, Layout Shell | None |
| **Phase 2** | Authentication & RBAC | Registration, Secure OTP generation/expiry/rate-limit, Login/Logout, Password Reset, Session management, Role Middleware | Phase 1 |
| **Phase 3** | Public SaaS Website | Landing page, Features, Group B/C Exam Info, Pricing, FAQ, Contact, CTAs | Phase 1 |
| **Phase 4** | Student Onboarding | Multi-step wizard (Exam group, dynamic Posts, Level, Months, Hours, Language, Work situation, Target date) | Phase 2 |
| **Phase 5** | Admin Foundation | Admin Layout, Sidebar, Overview KPIs, Student Management, RBAC, Audit Logs | Phase 2 |
| **Phase 6** | Examination & Syllabus | Exams, Posts, Stages, Syllabus Versioning (never overwrite published), Subjects/Chapters/Topics, Multi-stage Topic Mapping, Student Syllabus Explorer | Phase 5 |
| **Phase 7** | Learning Content & LMS | Resource uploads/metadata, Bilingual Topic Learning Page, Videos, PDFs, Bookmarks, Private Student Notes | Phase 6 |
| **Phase 8** | Personalised Study Planner | Capacity math, Priority allocation, Daily/Weekly/Monthly generation, Daily Study Timer, Missed-session rescheduler | Phase 4, 6 |
| **Phase 9** | Progress & Spaced Revision | Topic/Chapter/Subject/Overall progress (deduplicated across mappings), 1/3/7/15/30/60d Adaptive Revision Engine, Weak-topic detection | Phase 7, 8 |
| **Phase 10** | Question Bank & Mock Engine | Question CRUD + CSV/Excel import, Practice modes, Test Builder, Server-timed & Server-scored Mock Engine, Mistake Classification | Phase 6 |
| **Phase 11** | PYQ & Performance Analytics | PYQ Archive (Group B/C Prelims & Mains), Accuracy/Score/Time analytics, Readiness indicator | Phase 9, 10 |
| **Phase 12** | AI Learning Assistant | Grounded AI Tutor, Notes Summariser, Quiz & Flashcard Generator, Revision Coach, Mains Answer Evaluator, Admin AI Review Queue | Phase 7, 10 |
| **Phase 13** | Current Affairs | Daily/Weekly/Monthly bilingual articles, Categories, Source/Date verification, Daily CA Quizzes | Phase 6 |
| **Phase 14** | Subscriptions & Payments | Configurable Plans, Razorpay Order/Signature/Webhook verification, Invoices, Entitlement enforcement | Phase 2, 5 |
| **Phase 15** | PWA & Notifications | `manifest.json`, Icons, Service Worker, Offline saved resources, Notification preferences, In-app/Email/Push | Phase 1–14 |
| **Phase 16** | QA, Security & Launch | Unit/Integration/E2E tests, Security audit, Production env, Vercel + MongoDB Atlas deployment, Monitoring | All |

---

## 6. Security, Privacy & Non-Functional Architecture

1. **Authentication Security:** Password hashing with cryptographic salt (`scrypt` + `timingSafeEqual`), 6-digit OTP hashed at rest with 10-minute TTL, max 5 verification attempts, resend cooldown (60s), signed HTTP-only `SameSite=Lax` session cookies, strict role checks on all `/api/admin/*` routes.
2. **Test Integrity:** Answer keys are stripped from test-attempt payloads until submission. Scoring, negative marking, and timer expiration are enforced server-side. Duplicate submission is prevented via idempotent status checks.
3. **Payment Integrity:** Never trust client redirects alone; verify HMAC-SHA256 payment signature and idempotent webhook status before activating subscriptions.
4. **AI Safety & Grounding:** Prompt-injection guards, strict grounding on published syllabus/topic context, explicit `AI-generated` and `Estimate` labels, Admin Review workflow (`Generated -> Under Review -> Approved -> Published / Rejected`) before AI material enters verified content.
5. **Bilingual Typography & Accessibility:** Inter (`--font-inter`) for English, Noto Sans Devanagari (`--font-devanagari`) for Marathi, WCAG AA contrast on Navy (`#0F172A` / `#1E3A8A`) & Slate surfaces, keyboard navigable dialogs and test palettes.
