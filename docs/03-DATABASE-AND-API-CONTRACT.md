# MPSC MASTER — Database Schema & REST API Contract

## 1. MongoDB / Mongoose Collection Architecture

### 1.1 User & Authentication
- `users`: `_id, fullName, email (unique), passwordHash, role (student|content_editor|ai_reviewer|super_admin), emailVerified, status (active|suspended|deleted), preferredLanguage, phone, mfaEnabled, createdAt, updatedAt`
- `otpVerifications`: `_id, email, otpHash, purpose (verify_email|reset_password), expiresAt, attempts, lastSentAt, consumedAt` (TTL index on `expiresAt`)
- `sessions`: `_id, userId, tokenHash, userAgent, expiresAt, revokedAt`
- `passwordResetTokens`: `_id, userId, tokenHash, expiresAt, usedAt`

### 1.2 Examination & Syllabus
- `exams`: `_id, name, code, examGroup (GROUP_B|GROUP_C), stage (PRELIMS|MAINS_1|MAINS_2), notificationYear, syllabusVersionId, questionCount, durationMinutes, totalMarks, negativeMarkingRatio, languages, status`
- `posts`: `_id, name, code (unique), examGroup, description, eligibilityRef, notificationRef, status`
- `syllabusVersions`: `_id, name, examGroup, postIds, stage, notificationYear, sourceDocument, sourceUrl, effectiveDate, verificationStatus, publicationStatus (DRAFT|PUBLISHED|ARCHIVED)`
- `subjects`: `_id, nameEn, nameMr, slug (unique), icon, color, order, status`
- `chapters`: `_id, subjectId, titleEn, titleMr, order, estimatedMinutes, status`
- `topics`: `_id, chapterId, subjectId, titleEn, titleMr, summaryEn, summaryMr, objectivesEn, notesEn, notesMr, importantFactsEn, importantFactsMr, examplesEn, difficulty, estimatedMinutes, order, status`
- `syllabusMappings`: `_id, syllabusVersionId, topicId, weightage, isRequired` (unique compound index `{ syllabusVersionId, topicId }`)

### 1.3 Learning Content & Student Preparation
- `resources`: `_id, title, description, subjectId, chapterId, topicId, language, resourceType, fileUrl, accessLevel, uploadedBy, verificationStatus, publicationStatus, publishedAt`
- `userGoals`: `_id, userId, examGroup, targetPostIds, preparationLevel, durationMonths, dailyHours, preferredLanguage, workSituation, targetExamDate, isConfirmedOfficialDate, isActive`
- `studyPlans`: `_id, userId, goalId, version, startDate, endDate, totalDays, dailyTargetMinutes, status`
- `studySessions`: `_id, planId, userId, date, topicId, subjectId, sessionType (STUDY|REVISION|PRACTICE|MOCK), scheduledMinutes, actualMinutes, status (PENDING|COMPLETED|MISSED), notes, clientSessionToken`
- `chapterProgress`: `_id, userId, topicId, chapterId, subjectId, status (NOT_STARTED|IN_PROGRESS|COMPLETED|NEEDS_REVISION), timeSpentMinutes, lastActivityAt, completedAt` (unique compound index `{ userId, topicId }`)
- `revisionSchedules`: `_id, userId, topicId, stageIndex (0..5), intervalDays, nextDueDate, lastReviewedAt, lastAccuracy, status (DUE|UPCOMING|COMPLETED)`

### 1.4 Questions, Tests, PYQs & Mains
- `questions`: `_id, type, textEn, textMr, options ([{id, textEn, textMr}]), correctOptionIds, explanationEn, explanationMr, subjectId, chapterId, topicId, examGroup, stage, difficulty, sourceType (OFFICIAL_PYQ|ADMIN_CREATED|AI_GENERATED|THIRD_PARTY), year, paperName, verificationStatus, publicationStatus`
- `tests`: `_id, title, testType, examGroup, postId, stage, durationMinutes, totalQuestions, totalMarks, positiveMark, negativeMark, questionIds, languages, startAt, endAt, instructions, publicationStatus`
- `testAttempts`: `_id, testId, userId, startedAt, expiresAt, submittedAt, status (IN_PROGRESS|SUBMITTED|AUTO_SUBMITTED), answers ([{questionId, selectedOptionIds, markedForReview, timeSpentSec, mistakeType}]), score, maxScore, correctCount, incorrectCount, unansweredCount, accuracy, subjectBreakdown`
- `mainsQuestions`: `_id, examGroup, postId, subjectId, topicId, questionEn, questionMr, maxMarks, wordLimit, rubricCriteria, modelAnswerEn, modelAnswerMr, publicationStatus`
- `mainsSubmissions`: `_id, questionId, userId, answerText, imageUrl, wordCount, aiEvaluation, estimatedScore, maxMarks, flaggedForReview, createdAt`

### 1.5 Student Tools, AI, Current Affairs, Business & Ops
- `bookmarks`: `_id, userId, itemType, itemId, title, metadata, createdAt` (unique `{ userId, itemType, itemId }`)
- `studentNotes`: `_id, userId, topicId, subjectId, title, content, language, updatedAt`
- `flashcards`: `_id, userId, topicId, front, back, source (USER|AI), createdAt`
- `aiConversations` & `aiMessages` & `aiContentReviews` & `aiUsageLogs`
- `currentAffairs`: `_id, titleEn, titleMr, summaryEn, summaryMr, bodyEn, bodyMr, category, scope (MAHARASHTRA|NATIONAL|INTERNATIONAL), sourceName, sourceUrl, publishedDate, digestType (DAILY|WEEKLY|MONTHLY), linkedQuizQuestionIds, publicationStatus`
- `subscriptionPlans`: `_id, code (FREE|STARTER|PREMIUM|AI_PREMIUM), name, monthlyPriceInr, annualPriceInr, features, aiMonthlyQuota, dailyQuestionLimit, isActive`
- `subscriptions`, `payments`, `invoices`
- `notifications`, `notificationPreferences`
- `auditLogs`, `platformSettings`

---

## 2. REST API Route Contract

| Domain | Endpoints | Auth / Role |
|---|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/verify-otp`, `POST /api/auth/resend-otp`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Public / Session |
| **Users & Goals** | `GET/PATCH/DELETE /api/users/me`, `POST/GET/PATCH /api/goals` | Authenticated Student |
| **Exams & Syllabus** | `GET /api/exams`, `GET /api/posts`, `GET /api/syllabus`, `GET /api/topics/[id]` | Public / Auth |
| **Planner & Sessions** | `POST /api/plans/generate`, `GET/PATCH /api/plans/active`, `POST /api/plans/[id]/reschedule`, `GET/POST/PATCH /api/sessions` | Authenticated Student |
| **Progress & Revision** | `GET/PATCH /api/progress`, `GET /api/revisions/due`, `POST /api/revisions/[id]/complete` | Authenticated Student |
| **Practice, Tests & PYQ** | `GET/POST /api/questions`, `GET /api/tests`, `POST /api/tests/[id]/start`, `POST /api/attempts/[id]/answer`, `POST /api/attempts/[id]/submit`, `GET /api/attempts/[id]/result`, `GET /api/pyq` | Auth + Plan Check |
| **Mains, CA, Notes, Bookmarks** | `GET/POST /api/mains`, `GET /api/current-affairs`, `GET/POST/DELETE /api/bookmarks`, `GET/POST/PATCH/DELETE /api/notes` | Auth |
| **AI Assistant** | `POST /api/ai/tutor`, `POST /api/ai/summarise`, `POST /api/ai/generate-quiz`, `POST /api/ai/flashcards`, `POST /api/ai/evaluate-answer` | Auth + AI Plan Quota |
| **Payments & Notifications** | `GET /api/plans`, `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/webhook`, `GET/PATCH /api/notifications` | Auth / Signed Webhook |
| **Admin CMS & Ops** | `/api/admin/overview`, `/api/admin/users`, `/api/admin/exams`, `/api/admin/syllabus`, `/api/admin/topics`, `/api/admin/resources`, `/api/admin/questions`, `/api/admin/tests`, `/api/admin/current-affairs`, `/api/admin/ai-review`, `/api/admin/subscriptions`, `/api/admin/audit-logs`, `/api/admin/settings` | Role-gated Admin |
