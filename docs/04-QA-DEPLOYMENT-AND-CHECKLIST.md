# MPSC MASTER — Testing, Deployment & Acceptance Checklist

## 1. Environment Setup & Configuration

```env
MONGODB_URI=                   # Optional in local dev (falls back to persistent .data/mpsc-master.json)
AUTH_SECRET=                   # Random 32+ byte secret for session signing
NEXT_PUBLIC_APP_URL=http://localhost:3000
EMAIL_API_KEY=                 # Resend / SMTP key (optional locally; OTP preview returned in dev mode)
EMAIL_FROM=noreply@mpscmaster.in
AI_API_KEY=                    # Gemini / OpenAI key (optional; grounded syllabus engine fallback built-in)
RAZORPAY_KEY_ID=               # Razorpay test/live key (optional; built-in sandbox payment flow)
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

---

## 2. Testing & Quality Assurance Strategy

### Unit & Service Verification
- Planner day/minute allocation, priority sorting, and missed-session non-overloading rescheduler.
- Spaced-repetition interval progression (`+1, +3, +7, +15, +30, +60` days) and adaptive accuracy scaling.
- Progress deduplication across multi-stage syllabus mappings.
- Server-side test scoring with positive/negative marking and accuracy calculation.
- OTP expiry, max-attempt lockout, and HMAC signature verification.

### End-to-End Critical Flows
1. Register → Email OTP Verify → Login → Onboarding → Plan Generation → Dashboard.
2. Syllabus Explorer → Topic LMS → Mark Complete → Auto-scheduled Revision #1.
3. Practice Quiz → Mistake Review → Bookmarks & Private Notes.
4. Mock Test Start (no answer keys exposed) → Save Answers → Submit → Server-scored Result + Mistake Classification.
5. Admin Login → Create/Publish Topic & Question → Review & Approve AI Content → Check Audit Log.
6. Subscription Upgrade → Order Creation → Verification → Instant Entitlement Unlock.

### Security Verification
- Reject unauthenticated `/api/admin/*` and non-admin role calls (`401` / `403`).
- Enforce student isolation on `/api/notes`, `/api/attempts/[id]`, `/api/plans`, `/api/goals`.
- Never expose `correctOptionIds` before `SUBMITTED` status on mock attempts.
- Validate all payloads with Zod schemas before persistence.

---

## 3. Production Deployment Runbook (Vercel + MongoDB Atlas)
1. Provision MongoDB Atlas M10+ cluster with TLS and IP allowlist/VPC peering.
2. Push repository to GitHub; connect to Vercel project.
3. Set all production environment variables (`AUTH_SECRET`, `MONGODB_URI`, `RAZORPAY_*`, `EMAIL_*`, `AI_API_KEY`).
4. Run `npm run build` and `npm run start` verification.
5. Configure DNS + HTTPS + security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
6. Enable Vercel Logs + Sentry DSN and MongoDB Atlas automated daily snapshots.
7. Run smoke tests in Razorpay Test Mode before switching to Live Keys.

---

## 4. Final Acceptance Checklist (All Modules)

- [x] **Foundation:** Next.js App Router, TypeScript, Tailwind CSS, Design System, Persistent Store + Mongoose Models
- [x] **Public Website:** Bilingual SaaS Landing Page, Exam Guide, Pricing, FAQ, Contact
- [x] **Auth & RBAC:** Registration, Email OTP + Cooldown, Login, Logout, Password Reset, Student/Editor/AI Reviewer/Super Admin roles
- [x] **Onboarding:** Group B/C/Both, Dynamic Posts (STI/PSI/ASO/Group C), Level, Duration, Hours, Language, Work Situation, Target Date
- [x] **Exam & Syllabus:** Dynamic Exams, Posts, Stages, Versioned Syllabus, 11 Subjects, Chapters, Bilingual Topics, Multi-Stage Mappings
- [x] **LMS & Materials:** Bilingual Topic Page, Objectives, Notes, Facts, Examples, Videos, PDFs, Bookmarks, Private Notes
- [x] **Study Planner & Daily Timer:** Personalised Daily/Weekly/Monthly Planner, Live Timer + Idempotent Logs, Missed-Session Rescheduler
- [x] **Progress & Spaced Revision:** Deduplicated Syllabus Progress, 1/3/7/15/30/60d Adaptive Revision Engine, Weak Topic Detection
- [x] **Question Bank, Practice & Mock Tests:** Multi-type Question Bank, Bulk Import, 8 Practice Modes, Server-Scored Mock Engine + Palette + Mistake Tagging
- [x] **PYQ & Performance Analytics:** Searchable PYQ Archive, Subject/Accuracy/Trend Analytics, Transparent Readiness Indicator
- [x] **AI Learning Assistant:** Grounded AI Tutor, Notes Summariser, Quiz Generator, Flashcards, Revision Coach, Mains Answer Evaluator, Admin AI Review Queue
- [x] **Current Affairs & Mains:** Bilingual Daily/Weekly/Monthly CA + Quizzes, Mains Writing Practice + Rubric Evaluation
- [x] **Payments, Notifications & PWA:** Configurable Plans, Razorpay Order/Signature/Webhook Flow, Notification Center & Preferences, Manifest + Service Worker
- [x] **Admin Portal:** Full CMS Lifecycle, Users, Exams, Posts, Syllabus, Questions, Tests, PYQs, CA, AI Review, Subscriptions, Payments, Audit Logs, Settings
