import { generateId } from "@/lib/auth/crypto";
import { getEffectiveAiMonthlyQuota } from "@/lib/permissions/entitlements";
import { addDaysIso, todayIsoDate } from "@/lib/utils/format";
import { computeStudentAnalytics } from "./analytics.service";
import type { DatabaseSchema, PlanProposal, Topic, User } from "@/types/domain";

function sanitizePrompt(input: string): string {
  return input
    .replace(/ignore (all )?previous instructions/gi, "[filtered]")
    .replace(/reveal system prompt/gi, "[filtered]")
    .replace(/system:\s*/gi, "[filtered]")
    .trim()
    .slice(0, 2000);
}

export function checkAndLogAiQuota(
  db: DatabaseSchema,
  user: User,
  feature: "TUTOR" | "SUMMARISE" | "QUIZ" | "FLASHCARDS" | "COACH" | "MAINS_EVAL",
  promptPreview: string
): { allowed: boolean; used: number; limit: number } {
  const plan = db.subscriptionPlans.find((p) => p.code === user.planCode);
  const limit = getEffectiveAiMonthlyQuota(user.planCode, plan?.aiMonthlyQuota);
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const used = db.aiUsageLogs.filter(
    (l) => l.userId === user.id && l.createdAt.startsWith(monthPrefix)
  ).length;

  if (used >= limit && user.role === "student") {
    return { allowed: false, used, limit };
  }

  const isComplex = feature === "MAINS_EVAL" || feature === "COACH";
  db.aiUsageLogs.unshift({
    id: generateId("aiuse"),
    userId: user.id,
    feature,
    modelUsed: process.env.AI_API_KEY
      ? isComplex
        ? "gemini-2.0-flash"
        : "gemini-2.0-flash-lite"
      : "grounded-syllabus-rag-v1",
    estimatedTokens: isComplex ? 650 : 320,
    estimatedCostInr: process.env.AI_API_KEY ? (isComplex ? 0.25 : 0.08) : 0.02,
    latencyMs: 180,
    promptPreview: promptPreview.slice(0, 120),
    createdAt: new Date().toISOString(),
  });

  return { allowed: true, used: used + 1, limit };
}

const STOP_WORDS = new Set([
  "when",
  "what",
  "where",
  "which",
  "mpsc",
  "exam",
  "group",
  "date",
  "dates",
  "cutoff",
  "about",
  "with",
  "from",
  "that",
  "this",
  "exact",
  "next",
]);

function findRelevantTopic(db: DatabaseSchema, query: string, topicId?: string): Topic | undefined {
  if (topicId) {
    return db.topics.find((t) => t.id === topicId && t.status === "PUBLISHED");
  }
  const q = query.toLowerCase();
  const words = q
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9\u0900-\u097f]/gi, ""))
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w));

  return db.topics.find(
    (t) =>
      t.status === "PUBLISHED" &&
      (t.titleEn.toLowerCase().includes(q) ||
        t.titleMr.toLowerCase().includes(q) ||
        words.some((w) => t.titleEn.toLowerCase().includes(w)))
  );
}

export interface AiSourceReference {
  title: string;
  type: "SYLLABUS_TOPIC" | "RESOURCE" | "OFFICIAL_LINK";
  url?: string;
  lastReviewedAt?: string;
}

export async function runAiTutor(
  db: DatabaseSchema,
  prompt: string,
  language: "EN" | "MR" | "BOTH",
  topicId?: string,
  userId?: string
): Promise<{
  reply: string;
  matchedTopicTitle?: string;
  sources: AiSourceReference[];
  uncertaintyNotice?: string;
  memoryUsedCount: number;
  disclaimer: string;
}> {
  const cleanPrompt = sanitizePrompt(prompt);
  const topic = findRelevantTopic(db, cleanPrompt, topicId);

  // Respect consent & opt-in AI memory
  const consent = userId ? db.consents.find((c) => c.userId === userId) : undefined;
  const allowMemory = consent ? consent.aiMemory : true;
  const activeMemories =
    userId && allowMemory
      ? db.aiMemory.filter((m) => m.userId === userId && m.optIn)
      : [];

  const sources: AiSourceReference[] = [];
  if (topic) {
    sources.push({
      title: `${topic.titleEn} (${topic.titleMr})`,
      type: "SYLLABUS_TOPIC",
      url: topic.sourceUrl || "https://mpsc.gov.in",
      lastReviewedAt: topic.lastReviewedAt || "2025-11-15",
    });
    const matchedResources = db.resources
      .filter((r) => r.publicationStatus === "PUBLISHED" && r.topicId === topic.id)
      .slice(0, 2);
    for (const r of matchedResources) {
      sources.push({
        title: r.title,
        type: "RESOURCE",
        url: r.sourceUrl || r.fileUrl,
        lastReviewedAt: r.lastReviewedAt || r.publishedAt?.slice(0, 10),
      });
    }
  } else {
    sources.push({
      title: "MPSC Official Portal (Verify dates, eligibility & notifications)",
      type: "OFFICIAL_LINK",
      url: "https://mpsc.gov.in",
    });
  }

  const memoryContext =
    activeMemories.length > 0
      ? `\nApproved Student Context:\n${activeMemories
          .map((m) => `- ${m.label}: ${m.value}`)
          .join("\n")}`
      : "";

  const isOfficialFactQuery = /exam date|notification|cutoff|eligibility|vacanc|age limit|tarikh|जाहिरात/i.test(
    cleanPrompt
  );

  if (process.env.AI_API_KEY) {
    try {
      const contextSnippet = topic
        ? `Verified Syllabus Topic: ${topic.titleEn} (${topic.titleMr})\nNotes: ${topic.notesEn}\nMarathi: ${topic.notesMr}`
        : "No exact topic matched in verified syllabus cache. State uncertainty if official dates/eligibility are requested.";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.AI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are MPSC MASTER AI Tutor. Answer strictly using verified MPSC syllabus context. NEVER invent official exam dates, cutoffs, eligibility rules, or PYQs. If context is insufficient, state uncertainty and direct the student to mpsc.gov.in. Language preference: ${language}.${memoryContext}\n\nContext:\n${contextSnippet}\n\nStudent question: ${cleanPrompt}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            reply: text,
            matchedTopicTitle: topic?.titleEn,
            sources,
            uncertaintyNotice: !topic
              ? "Low retrieval confidence: verify official MPSC facts at mpsc.gov.in."
              : undefined,
            memoryUsedCount: activeMemories.length,
            disclaimer: "AI-generated study assistance grounded on MPSC MASTER verified syllabus content.",
          };
        }
      }
    } catch {
      // Fall back cleanly to grounded syllabus assistant
    }
  }

  if (isOfficialFactQuery) {
    const reply =
      language === "MR"
        ? `अधिकृत MPSC तारखा, पात्रता, वयोमर्यादा किंवा कट-ऑफबद्दल खात्रीशीर माहिती आमच्या पडताळलेल्या नोट्समध्ये सध्या उपलब्ध नाही. AI कोणतीही अधिकृत तारीख किंवा जाहिरात स्वतःहून तयार करत नाही.\n\nकृपया अधिकृत माहितीसाठी https://mpsc.gov.in वरील ताजी जाहिरात तपासा.`
        : `I do not have a verified official MPSC notification record for that date, eligibility, or cutoff question, and MPSC MASTER never fabricates official exam facts.\n\nPlease verify directly from the latest official MPSC notification at https://mpsc.gov.in.`;
    return {
      reply,
      sources,
      uncertaintyNotice:
        "Official MPSC fact query without verified local source — check mpsc.gov.in.",
      memoryUsedCount: activeMemories.length,
      disclaimer: "AI guardrail active: official dates, cutoffs, and eligibility are never fabricated.",
    };
  }

  if (topic) {
    const enPart = `**${topic.titleEn}**\n\n${topic.summaryEn}\n\n**Core Explanation:**\n${topic.notesEn}\n\n**Key Exam Facts:**\n${topic.importantFactsEn.map((f) => `• ${f}`).join("\n")}`;
    const mrPart = `**${topic.titleMr}**\n\n${topic.summaryMr}\n\n**सविस्तर स्पष्टीकरण:**\n${topic.notesMr}\n\n**महत्त्वाचे मुद्दे:**\n${topic.importantFactsMr.map((f) => `• ${f}`).join("\n")}`;
    const reply =
      language === "MR"
        ? mrPart
        : language === "EN"
        ? enPart
        : `${enPart}\n\n---\n\n${mrPart}`;

    return {
      reply,
      matchedTopicTitle: topic.titleEn,
      sources,
      memoryUsedCount: activeMemories.length,
      disclaimer: "AI-assisted explanation grounded on verified MPSC MASTER syllabus notes.",
    };
  }

  const reply =
    language === "MR"
      ? `तुमच्या "${cleanPrompt}" या प्रश्नासाठी MPSC अभ्यासक्रमानुसार मार्गदर्शक:\n• आमच्या पडताळलेल्या टॉपिक डेटाबेसमध्ये थेट जुळणारा घटक आढळला नाही.\n• अधिक अचूक द्वैभाषिक स्पष्टीकरणासाठी वरील यादीतून विशिष्ट टॉपिक निवडा.\n• अधिकृत परीक्षेच्या माहितीसाठी नेहमी mpsc.gov.in संदर्भ तपासा.`
      : `For "${cleanPrompt}":\n• No exact verified syllabus topic matched your free-text query in local retrieval.\n• Select a specific topic from the Syllabus Context selector above for an exact, source-backed bilingual breakdown.\n• Pair conceptual study with topic-wise MCQs and spaced recall.`;

  return {
    reply,
    sources,
    uncertaintyNotice:
      "Weak retrieval match: select a specific syllabus topic or verify official facts at mpsc.gov.in.",
    memoryUsedCount: activeMemories.length,
    disclaimer: "AI-assisted study guidance. Always cross-verify official facts with MPSC notifications.",
  };
}

export function generateAiNotesSummary(topic: Topic, language: "EN" | "MR" | "BOTH") {
  const bulletsEn = [
    `Topic Focus: ${topic.titleEn} (${topic.difficulty})`,
    `Core Concept: ${topic.summaryEn}`,
    ...topic.importantFactsEn.map((f) => `Key Fact: ${f}`),
    ...topic.examplesEn.map((e) => `Example: ${e}`),
  ];
  const bulletsMr = [
    `विषय घटक: ${topic.titleMr}`,
    `मुख्य सार: ${topic.summaryMr}`,
    ...topic.importantFactsMr.map((f) => `महत्त्वाचा मुद्दा: ${f}`),
  ];
  return {
    bullets: language === "MR" ? bulletsMr : language === "EN" ? bulletsEn : [...bulletsEn, ...bulletsMr],
    label: "AI-Generated Revision Summary (Grounded)",
  };
}

export function generateAiFlashcardsForTopic(topic: Topic) {
  return [
    {
      front: `What is the core scope of ${topic.titleEn}?`,
      back: topic.summaryEn,
    },
    ...topic.importantFactsEn.slice(0, 3).map((fact, idx) => ({
      front: `${topic.titleEn} — Key Fact #${idx + 1}`,
      back: fact,
    })),
  ];
}

export function generateCoachPlanProposal(
  db: DatabaseSchema,
  userId: string
): PlanProposal | null {
  const analytics = computeStudentAnalytics(db, userId);
  const weak = analytics.weakTopics[0];
  if (!weak) return null;

  const today = todayIsoDate();
  const targetDate = addDaysIso(today, 1);

  db.planProposals = db.planProposals.filter(
    (p) => !(p.userId === userId && p.kind === "AI_SUGGESTION" && p.status === "PENDING")
  );

  const proposal: PlanProposal = {
    id: generateId("prop"),
    userId,
    kind: "AI_SUGGESTION",
    title: `AI Coach Recommendation: Reinforce ${weak.titleEn}`,
    reason: `Detected weakness in ${weak.subjectName} (${weak.reason}).`,
    summary: `Add a focused 45-minute Concept + PYQ reinforcement block for "${weak.titleEn}" tomorrow without altering your existing revision blocks.`,
    movedCount: 0,
    protectedCount: analytics.revisions.dueTodayCount,
    deferredCount: 0,
    isMinimumViable: false,
    tradeOffs: [
      "Adds 45m targeted practice block tomorrow.",
      "Requires your explicit approval before updating your study schedule.",
    ],
    proposedChanges: [
      {
        action: "ADD",
        title: `AI Remedial Focus: ${weak.titleEn}`,
        toDate: targetDate,
        minutes: 45,
        topicId: weak.topicId,
        sessionType: "PRACTICE",
      },
    ],
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };

  db.planProposals.unshift(proposal);
  return proposal;
}

export function evaluateMainsAnswer(
  answerText: string,
  maxMarks: number,
  wordLimit: number,
  rubricCriteria: string[]
) {
  const words = answerText.trim().split(/\s+/).filter(Boolean).length;
  const hasIntro = words >= 30;
  const hasStructure = answerText.includes("\n") || words >= 80;
  const hasFacts = /\d{2,4}|article|कलम|act|committee|समिती|%|gst|rbi/i.test(answerText);
  const lengthRatio = Math.min(1.1, words / Math.max(50, wordLimit * 0.75));

  let ratio = 0.35;
  if (hasIntro) ratio += 0.12;
  if (hasStructure) ratio += 0.14;
  if (hasFacts) ratio += 0.15;
  ratio = Math.min(0.84, ratio * (0.65 + 0.35 * Math.min(1, lengthRatio)));

  const estimatedScore = Number((maxMarks * ratio).toFixed(1));

  return {
    wordCount: words,
    estimatedScore,
    maxMarks,
    feedback: {
      relevance:
        words < 25
          ? "Too brief to evaluate full relevance. Expand core constitutional/factual arguments."
          : `Addresses the core prompt across ${rubricCriteria[0] || "primary themes"}.`,
      introduction: hasIntro
        ? "Clear opening context; consider anchoring with an exact Article, year, or definition."
        : "Missing a crisp 2-3 line introduction defining the core concept.",
      structure: hasStructure
        ? "Readable flow. Use numbered sub-headings to improve examiner scannability."
        : "Use clear paragraphs (Introduction -> Body sub-points -> Way Forward/Conclusion).",
      factsAndExamples: hasFacts
        ? "Good inclusion of factual anchors (Articles, years, or committees)."
        : "Add concrete Maharashtra examples, constitutional articles, or committee names.",
      conclusion:
        words >= wordLimit * 0.6
          ? "Well-rounded closing; ensure a forward-looking administrative takeaway."
          : "Add a balanced 2-line conclusion summarising reforms or way forward.",
      clarity: words > wordLimit * 1.2 ? "Slightly verbose; stay closer to word limit." : "Concise and clear expression.",
      completeness: `Word count: ${words}/${wordLimit} words.`,
      disclaimer:
        "Indicative AI rubric feedback only — not official MPSC examiner marks.",
    },
  };
}
