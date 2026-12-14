# MPSC MASTER

**Bilingual (English & Marathi) MPSC Group B & Group C Examination Preparation Platform (Next.js App Router + TypeScript + Tailwind CSS + Mongoose/MongoDB + PWA)**

## Documentation (Zero to Last)
- [00. Master Plan & Technical Architecture](./docs/00-MASTER-PLAN-AND-ARCHITECTURE.md)
- [01. Modules Specification (Part 1: Modules 1–12)](./docs/01-MODULES-SPECIFICATION-PART1.md)
- [02. Modules Specification (Part 2: Modules 13–25)](./docs/02-MODULES-SPECIFICATION-PART2.md)
- [03. Database Schema & REST API Contract](./docs/03-DATABASE-AND-API-CONTRACT.md)
- [04. QA, Deployment & Acceptance Checklist](./docs/04-QA-DEPLOYMENT-AND-CHECKLIST.md)

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### Pre-Seeded Demo Accounts
- **Student (AI Premium):** `student@mpscmaster.in` / `Student@123`
- **Super Admin:** `admin@mpscmaster.in` / `Admin@123`
- **Content Editor:** `editor@mpscmaster.in` / `Editor@123`
- **AI Reviewer:** `reviewer@mpscmaster.in` / `Reviewer@123`

Local development runs out-of-the-box with persistent file storage (`.data/mpsc-master.json`), dev OTP preview, grounded syllabus AI assistant, and Razorpay sandbox signature verification. Configure `.env.local` (see `.env.example`) for MongoDB Atlas, email provider, live Gemini/AI API, and Razorpay production keys.
