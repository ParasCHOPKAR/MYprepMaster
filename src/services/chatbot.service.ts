import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import { derivative, evaluate, format as formatMathValue, simplify } from "mathjs";
import { computeStudentAnalytics } from "./analytics.service";
import { normalizePlanCode } from "@/lib/permissions/entitlements";
import {
  APPLICATION_DOCUMENTS,
  DAILY_TIMETABLE,
  ELIGIBILITY_PROFILES,
  GROUP_C_CADRES,
  RECOMMENDED_BOOKS,
  RECRUITMENT_2026_CYCLES,
  WEEKLY_TIMETABLE,
} from "@/lib/content/mpsc-guide";
import {
  HISTORY_TIMELINE_DATES,
  MAHARASHTRA_PERSONALITIES_REVISION,
  MAINS_HISTORY_UNITS,
  OFFICIAL_HISTORY_SCOPE,
  PRELIMS_HISTORY_UNITS,
} from "@/lib/content/mpsc-history-syllabus";
import {
  MAHARASHTRA_MAP_PRACTICE_TOPICS,
  MAINS_GEOGRAPHY_UNITS,
  OFFICIAL_GEOGRAPHY_SCOPE,
  PRELIMS_GEOGRAPHY_UNITS,
} from "@/lib/content/mpsc-geography-syllabus";
import {
  ECONOMY_FORMULAS_AND_TERMS,
  KEY_ECONOMIC_INSTITUTIONS,
  MAINS_ECONOMY_UNITS,
  OFFICIAL_ECONOMY_SCOPE,
  PRELIMS_ECONOMY_UNITS,
} from "@/lib/content/mpsc-economy-syllabus";
import {
  GENERAL_SCIENCE_PILLARS,
  OFFICIAL_SCIENCE_SCOPE,
  SCIENCE_BOOK_RESOURCES,
  SCIENCE_EIGHT_WEEK_TIMETABLE,
} from "@/lib/content/mpsc-science-syllabus";
import {
  ENVIRONMENT_ACTS_AND_CONVENTIONS,
  ENVIRONMENT_SECTIONS,
  MAHARASHTRA_PROTECTED_SITES,
  OFFICIAL_ENVIRONMENT_SCOPE,
} from "@/lib/content/mpsc-environment-syllabus";
import {
  CA_DAILY_NOTE_FIELDS,
  CA_STUDY_TIMETABLE,
  CURRENT_AFFAIRS_PILLARS,
  OFFICIAL_CA_SCOPE,
} from "@/lib/content/mpsc-current-affairs-framework";
import {
  ENGLISH_30_DAY_TIMETABLE,
  ENGLISH_BOOKS,
  ENGLISH_IDIOMS_EXAMPLES,
  ENGLISH_ONE_WORD_EXAMPLES,
  ENGLISH_PARTS,
  OFFICIAL_ENGLISH_SCOPE,
} from "@/lib/content/mpsc-english-syllabus";
import {
  MARATHI_30_DAY_TIMETABLE,
  MARATHI_BOOKS,
  MARATHI_IDIOMS_EXAMPLES,
  MARATHI_PARTS,
  MARATHI_PROVERBS_EXAMPLES,
  OFFICIAL_MARATHI_SCOPE,
} from "@/lib/content/mpsc-marathi-syllabus";
import {
  OFFICIAL_POLITY_SCOPE,
  POLITY_UNITS,
} from "@/lib/content/mpsc-polity-syllabus";
import {
  APTITUDE_FORMULAS_AND_SHORTCUTS,
  APTITUDE_PILLARS,
  OFFICIAL_APTITUDE_SCOPE,
} from "@/lib/content/mpsc-aptitude-syllabus";
import { MPSC_ALL_11_SUBJECTS } from "@/lib/content/mpsc-master-subjects";
import { todayIsoDate } from "@/lib/utils/format";
import { translateTexts } from "./translate.service";
import type { DatabaseSchema, LanguagePref, Topic, User } from "@/types/domain";

export interface ChatbotTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatbotLink {
  label: string;
  href: string;
}

export interface ChatbotResponse {
  reply: string;
  language: LanguagePref;
  mode: "CHATGPT_LIVE" | "GEMINI_LIVE" | "SMART_ASSISTANT" | "GROUNDED_ASSISTANT";
  providerLabel?: string;
  matchedTopicId?: string;
  links: ChatbotLink[];
  disclaimer: string;
}

const TYPO_MAP: Record<string, string> = {
  coplete: "complete",
  complte: "complete",
  compleate: "complete",
  ful: "full",
  sylabus: "syllabus",
  syllbus: "syllabus",
  syallabus: "syllabus",
  sylabbus: "syllabus",
  artical: "article",
  artcle: "article",
  constitusion: "constitution",
  constituton: "constitution",
  maharastra: "maharashtra",
  maharshtra: "maharashtra",
  poltiy: "polity",
  politiy: "polity",
  histroy: "history",
  geograhy: "geography",
  geografy: "geography",
  econimics: "economics",
  economcs: "economics",
  scince: "science",
  sceince: "science",
  revsion: "revision",
  questin: "question",
  qestion: "question",
  prepration: "preparation",
  exm: "exam",
  exms: "exams",
  marthi: "marathi",
  englis: "english",
  photosyntesis: "photosynthesis",
  ambedker: "ambedkar",
  translte: "translate",
  trnslate: "translate",
  programing: "programming",
  pythn: "python",
};

const STOP_WORDS = new Set([
  "a", "all", "an", "and", "are", "as", "at", "be", "but", "by", "can", "compare",
  "complete", "could", "define", "describe", "detail", "detailed", "details", "did",
  "difference", "do", "does", "entire", "exam", "exams", "explain", "for", "form",
  "from", "full", "give", "had", "has", "have", "he", "help", "how", "i", "in",
  "info", "information", "into", "is", "it", "its", "know", "list", "me", "mean",
  "meaning", "mpsc", "my", "need", "no", "not", "note", "notes", "of", "on", "or",
  "our", "overall", "please", "provide", "question", "questions", "answer", "she",
  "short", "should", "show", "summary", "tell", "that", "the", "their", "them",
  "they", "this", "to", "us", "want", "was", "we", "were", "what", "when", "where",
  "which", "who", "whom", "why", "will", "with", "work", "would", "you", "your",
  "about", "write",
  "काय", "कसे", "कोण", "माहिती", "सांगा", "स्पष्ट", "करा", "म्हणजे", "बद्दल", "आणि", "हे", "आहे", "द्या", "संपूर्ण",
]);

const ALLOW_2_CHAR = new Set(["gk", "ai", "ph", "si", "zp", "pm", "cm", "uk", "us", "un"]);

const knowledgeCache = new Map<
  string,
  { expiresAt: number; data: { title: string; extract: string; url?: string } }
>();

function cleanAndNormalizeInput(text: string): string {
  const cleaned = text
    .replace(/ignore (all )?previous instructions/gi, "")
    .replace(/reveal system prompt/gi, "")
    .trim()
    .slice(0, 1500);

  return cleaned
    .split(/\s+/)
    .map((word) => TYPO_MAP[word.toLowerCase()] ?? word)
    .join(" ");
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,?.!;:'"()/\-]+/)
    .map((t) => TYPO_MAP[t.trim()] ?? t.trim())
    .filter((t) => (t.length >= 3 || ALLOW_2_CHAR.has(t)) && !STOP_WORDS.has(t));
}

function hasWholeToken(haystackLower: string, token: string): boolean {
  if (/^[\x00-\x7F]+$/.test(token)) {
    return new RegExp(`\\b${escapeRegExp(token)}\\b`, "i").test(haystackLower);
  }
  return haystackLower.includes(token);
}

function scoreWholeTokenMatch(text: string, tokens: string[], cleanPhrase: string): number {
  if (tokens.length === 0) return 0;
  const lower = text.toLowerCase();
  let score = cleanPhrase.length >= 6 && lower.includes(cleanPhrase) ? 10 : 0;
  for (const tok of tokens) {
    if (hasWholeToken(lower, tok)) {
      score += tok.length >= 6 ? 4 : 3;
    }
  }
  return score;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/** Powered by `mathjs` + MPSC quantitative aptitude word-problem solver. */
function trySolveMathAndAptitude(prompt: string): string | null {
  const q = prompt.trim();

  // 1. Time & Work: "A in 10 days and B in 15 days"
  const workMatch = q.match(
    /(?:work|complete|finish|days).*?\b(\d+(?:\.\d+)?)\s*days?.*?\b(\d+(?:\.\d+)?)\s*days?/i
  );
  if (workMatch) {
    const a = Number(workMatch[1]);
    const b = Number(workMatch[2]);
    if (a > 0 && b > 0) {
      const together = Math.round(((a * b) / (a + b)) * 1000) / 1000;
      return `### Time & Work Solution\n• Person A takes **${a} days** (1-day work = \`1/${a}\`)\n• Person B takes **${b} days** (1-day work = \`1/${b}\`)\n• Combined 1-day work = \`1/${a} + 1/${b} = (${a + b}) / (${a * b})\`\n• **Together they finish in:** \`(${a} × ${b}) / (${a} + ${b})\` = **${together} days**`;
    }
  }

  // 2. Simple & Compound Interest: "P=10000 R=10 T=2" or "principal 10000 rate 10 time 2"
  const siMatch = q.match(
    /(?:interest|si|ci).*?(?:principal|p)\s*[=:]?\s*(\d+(?:\.\d+)?).*?(?:rate|r)\s*[=:]?\s*(\d+(?:\.\d+)?).*?(?:time|t|years?)\s*[=:]?\s*(\d+(?:\.\d+)?)/i
  );
  if (siMatch) {
    const p = Number(siMatch[1]);
    const r = Number(siMatch[2]);
    const t = Number(siMatch[3]);
    const si = Math.round(((p * r * t) / 100) * 100) / 100;
    const ciAmount = Math.round(p * Math.pow(1 + r / 100, t) * 100) / 100;
    const ci = Math.round((ciAmount - p) * 100) / 100;
    return `### Simple & Compound Interest\n• Principal (P) = **${p}**, Rate (R) = **${r}%**, Time (T) = **${t} yrs**\n• **Simple Interest (SI):** \`(P × R × T) / 100\` = **${si}** (Total: ${p + si})\n• **Compound Interest (CI):** \`P(1 + R/100)^T - P\` = **${ci}** (Total: ${ciAmount})`;
  }

  // 3. LCM & HCF
  const lcmHcfMatch = q.match(/\b(lcm|hcf|gcd)\b.*?\b(\d+)\b.*?\b(\d+)\b/i);
  if (lcmHcfMatch) {
    const a = Number(lcmHcfMatch[2]);
    const b = Number(lcmHcfMatch[3]);
    if (a > 0 && b > 0) {
      const h = gcd(a, b);
      const l = Math.round((a * b) / h);
      return `### HCF & LCM of ${a} and ${b}\n• **HCF / GCD:** **${h}**\n• **LCM:** \`(${a} × ${b}) / ${h}\` = **${l}**`;
    }
  }

  // 4. Percentage: "25% of 480"
  const pctMatch = q.match(
    /(\d+(?:\.\d+)?)\s*(?:%|percent|टक्के)\s*(?:of|च्या)?\s*(\d+(?:\.\d+)?)/i
  );
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    const val = Number(evaluate(`(${pct} / 100) * ${base}`));
    return `### Percentage Calculation\n• Formula: \`(${pct} / 100) × ${base}\`\n• **Answer:** **${Math.round(val * 10000) / 10000}**`;
  }

  // 5. Average: "average of 12, 18, 24"
  const avgMatch = q.match(/(?:average|avg|सरासरी)\s*(?:of|च्या)?\s*([0-9.,\s]+)$/i);
  if (avgMatch) {
    const nums = avgMatch[1]
      .split(/[,\s]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (nums.length >= 2) {
      const sum = nums.reduce((a, b) => a + b, 0);
      const avg = Math.round((sum / nums.length) * 10000) / 10000;
      return `### Average Calculation\n• Numbers: ${nums.join(", ")} (count = ${nums.length})\n• Sum = ${sum}\n• **Answer:** \`${sum} / ${nums.length}\` = **${avg}**`;
    }
  }

  // 6. Derivative / Simplify via mathjs
  const derivMatch = q.match(/^(?:derivative|differentiate|d\/dx)\s+(?:of\s+)?(.+)$/i);
  if (derivMatch?.[1]) {
    try {
      const expr = derivMatch[1].replace(/[?!]+$/g, "").trim();
      const res = derivative(expr, "x").toString();
      return `### Calculus Derivative (w.r.t. \`x\`)\n• Input: \`${expr}\`\n• **d/dx =** \`${res}\``;
    } catch {
      // Ignore parse errors
    }
  }

  const simpMatch = q.match(/^simplify\s+(.+)$/i);
  if (simpMatch?.[1]) {
    try {
      const expr = simpMatch[1].replace(/[?!]+$/g, "").trim();
      const res = simplify(expr).toString();
      return `### Simplified Expression\n• Input: \`${expr}\`\n• **Result:** \`${res}\``;
    } catch {
      // Ignore parse errors
    }
  }

  // 7. Direct mathjs evaluate (supports unit conversions "5 km to m", trig "sin(30 deg)", powers, factorials, arithmetic)
  const stripped = q
    .replace(/^(?:what is|calculate|solve|compute|evaluate|convert|=)\s*/i, "")
    .replace(/\bpercent of\b/gi, "% *")
    .replace(/%\s*of\b/gi, "% *")
    .replace(/\bin\b/gi, "to")
    .replace(/[?=]+$/g, "")
    .trim();

  const looksLikeYearRange = /^(1[5-9]\d{2}|20\d{2})\s*-\s*(1[5-9]\d{2}|20\d{2})$/.test(
    stripped
  );
  const looksLikeMathOrUnit =
    /\d/.test(stripped) &&
    (/[+\-*/^%()!]/.test(stripped) ||
      /\b(sqrt|sin|cos|tan|log|abs|to)\b/i.test(stripped));

  if (!looksLikeYearRange && looksLikeMathOrUnit && stripped.length <= 80) {
    try {
      const result = evaluate(stripped);
      if (result !== undefined && typeof result !== "function") {
        const formatted =
          typeof result === "number"
            ? String(Math.round(result * 100000) / 100000)
            : formatMathValue(result, { precision: 6 });
        if (formatted && !formatted.includes("undefined")) {
          return `### Calculation Result\n• Expression: \`${stripped}\`\n• **Answer:** **${formatted}**`;
        }
      }
    } catch {
      // Not a pure mathjs expression
    }
  }

  return null;
}

const CONSTITUTION_ARTICLES: Record<string, { title: string; descEn: string; descMr: string }> = {
  "1": { title: "Article 1 — Name & Territory of the Union", descEn: "India, that is Bharat, shall be a Union of States (1st Schedule lists States & UTs).", descMr: "कलम १ — 'इंडिया, अर्थात भारत' हा राज्यांचा संघ असेल." },
  "12": { title: "Article 12 — Definition of State", descEn: "Defines 'State' for Part III (Fundamental Rights): Government & Parliament of India, State Govts/Legislatures, and local/other authorities.", descMr: "कलम १२ — मूलभूत हक्कांच्या संदर्भात 'राज्य' संस्थेची व्याख्या." },
  "14": { title: "Article 14 — Equality Before Law", descEn: "Guarantees Equality before Law and Equal Protection of Laws to all persons (citizens + foreigners).", descMr: "कलम १४ — कायद्यापुढे समानता व कायद्याचे समान संरक्षण." },
  "15": { title: "Article 15 — Prohibition of Discrimination", descEn: "Prohibits discrimination by the State on grounds only of religion, race, caste, sex, or place of birth.", descMr: "कलम १५ — धर्म, वंश, जात, लिंग किंवा जन्मस्थान यावर भेदभावास बंदी." },
  "16": { title: "Article 16 — Equality of Opportunity in Public Employment", descEn: "Equal opportunity in State appointments; enables reservations for backward classes & EWS.", descMr: "कलम १६ — सार्वजनिक रोजगारात संधीची समानता." },
  "17": { title: "Article 17 — Abolition of Untouchability", descEn: "Abolishes untouchability in any form; punishable under Protection of Civil Rights Act, 1955.", descMr: "कलम १७ — अस्पृश्यता नष्ट करणे (दंडनीय गुन्हा)." },
  "19": { title: "Article 19 — Six Fundamental Freedoms", descEn: "Speech & expression (19(1)(a)), peaceful assembly (b), associations/cooperatives (c), free movement (d), residence (e), and profession/trade (g).", descMr: "कलम १९ — भाषण, शांततामय सभा, संघटना, संचार, वास्तव्य व व्यवसायाचे ६ स्वातंत्र्य हक्क." },
  "20": { title: "Article 20 — Protection in Respect of Conviction for Offences", descEn: "No ex-post-facto criminal law, no double jeopardy, no self-incrimination. Cannot be suspended during Emergency.", descMr: "कलम २० — गुन्ह्यांच्या दोषसिद्धीबाबत संरक्षण (आणीबाणीतही निलंबित होत नाही)." },
  "21": { title: "Article 21 — Protection of Life & Personal Liberty", descEn: "No person shall be deprived of life or personal liberty except according to procedure established by law (includes privacy, dignity, clean environment — Maneka Gandhi case, 1978).", descMr: "कलम २१ — जीवित व व्यक्तिगत स्वातंत्र्याचे संरक्षण (गोपनियता, स्वच्छ पर्यावरण व प्रतिष्ठेने जगण्याचा हक्क समाविष्ट)." },
  "21A": { title: "Article 21A — Right to Elementary Education", descEn: "Added by 86th Amendment (2002): free and compulsory education for children aged 6–14 years.", descMr: "कलम २१A — ८६ व्या घटनादुरुस्तीने (२००२) ६ ते १४ वयोगटातील मुलांना मोफत व सक्तीच्या शिक्षणाचा हक्क." },
  "23": { title: "Article 23 — Prohibition of Human Trafficking & Forced Labour", descEn: "Bans human trafficking, begar (forced labour without pay), and similar forms of forced labour.", descMr: "कलम २३ — मानवी व्यापार आणि वेठबिगारीस बंदी." },
  "24": { title: "Article 24 — Prohibition of Child Labour", descEn: "Prohibits employment of children below 14 years in factories, mines, or hazardous work.", descMr: "कलम २४ — १४ वर्षांखालील बालकांना धोकादायक कामावर ठेवण्यास बंदी." },
  "25": { title: "Article 25 — Freedom of Conscience & Religion", descEn: "All persons have freedom of conscience and right freely to profess, practice, and propagate religion.", descMr: "कलम २५ — सद्सद्विवेकबुद्धीचे व धर्म पाळण्याचे व प्रसार करण्याचे स्वातंत्र्य." },
  "32": { title: "Article 32 — Right to Constitutional Remedies", descEn: "Called 'Heart and Soul of the Constitution' by Dr. B. R. Ambedkar. Supreme Court issues 5 writs: Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto.", descMr: "कलम ३२ — संवैधानिक उपाययोजनांचा हक्क (डॉ. आंबेडकर यांनी संविधानाचा 'आत्मा व हृदय' म्हटले आहे)." },
  "40": { title: "Article 40 — Organisation of Village Panchayats", descEn: "DPSP Gandhian Principle: State shall organise village panchayats as units of self-government.", descMr: "कलम ४० — ग्रामपंचायतींचे संघटन (गांधीवादी मार्गदर्शक तत्व)." },
  "44": { title: "Article 44 — Uniform Civil Code (UCC)", descEn: "DPSP: State shall endeavour to secure a Uniform Civil Code throughout India.", descMr: "कलम ४४ — संपूर्ण भारतात समान नागरी कायदा लागू करण्याचा प्रयत्न." },
  "51A": { title: "Article 51A — Fundamental Duties (Part IV-A)", descEn: "Added by 42nd CAA (1976) on Swaran Singh Committee recommendation (11 duties total).", descMr: "कलम ५१A — मूलभूत कर्तव्ये (४२ वी घटनादुरुस्ती १९७६, एकूण ११ कर्तव्ये)." },
  "52": { title: "Article 52 — The President of India", descEn: "Establishes the office of the President of India (Head of State & First Citizen).", descMr: "कलम ५२ — भारताचे राष्ट्रपती पद." },
  "61": { title: "Article 61 — Procedure for Impeachment of the President", descEn: "Impeachment for 'violation of the Constitution' by either House of Parliament (2/3rd majority of total membership).", descMr: "कलम ६१ — राष्ट्रपतींवरील महाभियोग प्रक्रिया." },
  "72": { title: "Article 72 — Pardoning Power of the President", descEn: "President grants Pardon, Reprieve, Respite, Remission, or Commutation.", descMr: "कलम ७२ — राष्ट्रपतींचा क्षमादानाचा अधिकार." },
  "76": { title: "Article 76 — Attorney General of India", descEn: "Highest Law Officer of India appointed by the President.", descMr: "कलम ७६ — भारताचे महान्यायवादी." },
  "110": { title: "Article 110 — Definition of Money Bills", descEn: "Certified by Lok Sabha Speaker; introduced only in Lok Sabha with President's prior recommendation.", descMr: "कलम ११० — धनविधेयक व्याख्या; लोकसभेतच मांडले जाते." },
  "112": { title: "Article 112 — Annual Financial Statement (Union Budget)", descEn: "Union Budget presented before Parliament every financial year.", descMr: "कलम ११२ — वार्षिक वित्तीय विवरणपत्र (केंद्रीय अर्थसंकल्प)." },
  "123": { title: "Article 123 — Ordinance-Making Power of President", descEn: "President promulgates ordinances when Parliament is not in session; max 6 weeks validity after reassembly.", descMr: "कलम १२३ — राष्ट्रपतींचा वटहुकूम काढण्याचा अधिकार." },
  "148": { title: "Article 148 — Comptroller and Auditor General (CAG)", descEn: "Independent guardian of public purse appointed by President for 6 years or 65 years of age.", descMr: "कलम १४८ — भारताचे नियंत्रक व महालेखापरीक्षक (CAG)." },
  "226": { title: "Article 226 — Power of High Courts to Issue Writs", descEn: "High Courts issue writs for Fundamental Rights and legal rights (wider than Art. 32).", descMr: "कलम २२६ — उच्च न्यायालयांचा प्राधिलेख काढण्याचा अधिकार." },
  "243": { title: "Articles 243 to 243O — Panchayati Raj (Part IX)", descEn: "Added by 73rd Amendment (1992): Gram Sabha (243A), 3-tier Panchayats (243B), State Election Commission (243K).", descMr: "कलम २४३ ते २४३O — पंचायत राज व्यवस्था." },
  "279A": { title: "Article 279A — Goods and Services Tax (GST) Council", descEn: "Added by 101st CAA (2016): Joint Federal forum chaired by Union Finance Minister + State Finance Ministers.", descMr: "कलम २७९A — जीएसटी परिषद." },
  "280": { title: "Article 280 — Finance Commission", descEn: "Constituted every 5 years by the President for Centre-State tax devolution.", descMr: "कलम २८० — वित्त आयोग." },
  "315": { title: "Article 315 — Public Service Commissions (UPSC & MPSC)", descEn: "Provides for UPSC for the Union and State PSCs (like MPSC) for each State.", descMr: "कलम ३१५ — संघ व राज्य लोकसेवा आयोग (UPSC आणि MPSC)." },
  "324": { title: "Article 324 — Election Commission of India", descEn: "Vests superintendence and conduct of elections in the Election Commission of India.", descMr: "कलम ३२४ — भारताचा निवडणूक आयोग." },
  "352": { title: "Article 352 — National Emergency", descEn: "War, External Aggression, or Armed Rebellion (44th CAA 1978).", descMr: "कलम ३५२ — राष्ट्रीय आणीबाणी." },
  "356": { title: "Article 356 — President's Rule (State Emergency)", descEn: "Failure of constitutional machinery in a State (subject to judicial review).", descMr: "कलम ३५६ — राज्यातील राष्ट्रपती राजवट." },
  "360": { title: "Article 360 — Financial Emergency", descEn: "Threat to financial stability/credit of India (never imposed so far).", descMr: "कलम ३६० — आर्थिक आणीबाणी." },
  "368": { title: "Article 368 — Amendment of the Constitution", descEn: "Parliament's power & procedure to amend Constitution, subject to Basic Structure Doctrine.", descMr: "कलम ३६८ — संविधान दुरुस्ती प्रक्रिया." },
};

const QUICK_FACT_QA: Array<{ test: RegExp; replyEn: string; replyMr: string; links?: ChatbotLink[] }> = [
  {
    test: /\bfather of (the )?(indian )?constitution\b|\bसंविधानाचे शिल्पकार\b/i,
    replyEn: "**Dr. B. R. Ambedkar (Babasaheb Ambedkar)** is the **Father / Chief Architect of the Indian Constitution** and chaired the Drafting Committee of the Constituent Assembly (adopted 26 Nov 1949, enforced 26 Jan 1950).",
    replyMr: "**डॉ. बाबासाहेब आंबेडकर** हे **भारतीय संविधानाचे शिल्पकार** व मसुदा समितीचे अध्यक्ष होते (स्वीकृती: २६ नोव्हेंबर १९४९, अंमलबजावणी: २६ जानेवारी १९५०).",
    links: [{ label: "Indian Polity Syllabus", href: "/syllabus" }],
  },
  {
    test: /\bcapital of maharashtra\b|\bमहाराष्ट्राची राजधानी\b/i,
    replyEn: "**Mumbai** is the official & administrative capital of Maharashtra, while **Nagpur** is the **winter (second) capital** under the Nagpur Pact.",
    replyMr: "**मुंबई** ही महाराष्ट्राची मुख्य राजधानी आहे, तर **नागपूर** ही **उपराजधानी (हिवाळी राजधानी)** आहे.",
    links: [{ label: "Maharashtra Geography", href: "/syllabus" }],
  },
  {
    test: /\bcapital of india\b|\bभारताची राजधानी\b/i,
    replyEn: "**New Delhi** is the capital of India (shifted from Calcutta to Delhi in 1911 and inaugurated as New Delhi in 1931).",
    replyMr: "**नवी दिल्ली** ही भारताची राजधानी आहे.",
  },
  {
    test: /\bhighest peak in maharashtra\b|\bkalsubai\b|\bकळसूबाई\b/i,
    replyEn: "**Kalsubai** (1,646 m / 5,400 ft) in Sahyadri ranges (Ahilyanagar–Nashik border) is the highest peak in Maharashtra.",
    replyMr: "**कळसूबाई** (१,६४६ मी.) हे महाराष्ट्रातील सर्वोच्च शिखर आहे.",
  },
  {
    test: /\bfather of (the )?nation\b/i,
    replyEn: "**Mahatma Gandhi** is honoured as the **Father of the Nation**.",
    replyMr: "**महात्मा गांधी** यांना भारताचे **राष्ट्रपिता** मानले जाते.",
  },
];

const CODE_TEMPLATES: Array<{ test: RegExp; title: string; code: string; explanation: string }> = [
  {
    test: /\b(prime|prime number)\b.*\b(python|js|javascript|code|program)\b|\b(python|js|javascript|code|program)\b.*\b(prime|prime number)\b/i,
    title: "Check Prime Number (Python & JavaScript)",
    code: "```python\ndef is_prime(n: int) -> bool:\n    if n < 2:\n        return False\n    for i in range(2, int(n ** 0.5) + 1):\n        if n % i == 0:\n            return False\n    return True\n\nprint(is_prime(29))  # True\n```",
    explanation: "Only tests divisors up to √n (`O(√n)` time complexity), handling numbers `< 2` cleanly.",
  },
  {
    test: /\bfibonacci\b.*\b(python|js|javascript|code|program)\b|\b(python|js|javascript|code|program)\b.*\bfibonacci\b/i,
    title: "Fibonacci Sequence Generator (Python)",
    code: "```python\ndef fibonacci(terms: int) -> list[int]:\n    a, b = 0, 1\n    seq = []\n    for _ in range(terms):\n        seq.append(a)\n        a, b = b, a + b\n    return seq\n\nprint(fibonacci(8))  # [0, 1, 1, 2, 3, 5, 8, 13]\n```",
    explanation: "Iterative `O(n)` generator without recursion stack overhead.",
  },
  {
    test: /\bpalindrome\b.*\b(python|js|javascript|code|program)\b|\b(python|js|javascript|code|program)\b.*\bpalindrome\b/i,
    title: "Check Palindrome (Python)",
    code: "```python\ndef is_palindrome(text: str) -> bool:\n    cleaned = ''.join(ch.lower() for ch in text if ch.isalnum())\n    return cleaned == cleaned[::-1]\n\nprint(is_palindrome('Madam'))  # True\n```",
    explanation: "Normalizes case and alphanumeric characters, then compares with its reversed slice.",
  },
  {
    test: /\bhello world\b.*\b(python|js|javascript|java|c\+\+|html)\b/i,
    title: "Hello World Examples",
    code: "```python\n# Python\nprint('Hello, World!')\n```\n```javascript\n// JavaScript\nconsole.log('Hello, World!');\n```",
    explanation: "Standard output entry point in Python and JavaScript.",
  },
];

interface KnowledgeCard {
  id: string;
  keywords: string[];
  titleEn: string;
  titleMr: string;
  bodyEn: string;
  bodyMr: string;
  links?: ChatbotLink[];
}

const KNOWLEDGE_CARDS: KnowledgeCard[] = [
  {
    id: "writs_art32",
    keywords: ["writ", "writs", "habeas corpus", "mandamus", "certiorari", "prohibition", "quo warranto", "प्राधिलेख", "बंदिप्रत्यक्षीकरण"],
    titleEn: "5 Constitutional Writs (Articles 32 & 226)",
    titleMr: "भारतीय संविधानातील ५ प्राधिलेख (कलम ३२ व २२६)",
    bodyEn:
      "• **Habeas Corpus:** Protects against unlawful detention.\n• **Mandamus:** Directs a public official/body to perform an official duty.\n• **Prohibition:** Higher court stops a lower court/tribunal from exceeding jurisdiction.\n• **Certiorari:** Quashes an order already passed by a lower court/tribunal.\n• **Quo Warranto:** Challenges illegal occupation of a public office.\n• Supreme Court issues writs under **Article 32**; High Courts under **Article 226**.",
    bodyMr:
      "• **बंदिप्रत्यक्षीकरण (Habeas Corpus):** बेकायदेशीर अटकेपासून संरक्षण.\n• **महादेश (Mandamus):** कर्तव्य पार पाडण्याचा आदेश.\n• **प्रतिषेध (Prohibition):** अधिकारक्षेत्राबाहेरील कार्यवाही थांबवणे.\n• **उत्प्रेषण (Certiorari):** कनिष्ठ न्यायालयाचा निकाल रद्द करणे.\n• **अधिकारपृच्छा (Quo Warranto):** सार्वजनिक पदाचा कायदेशीर हक्क तपासणे.",
    links: [{ label: "Study Polity Topics", href: "/syllabus" }],
  },
  {
    id: "constitutional_amendments",
    keywords: ["constitutional amendment", "amendments", "42nd", "44th", "73rd", "74th", "86th", "101st", "घटनादुरुस्ती"],
    titleEn: "Key Constitutional Amendments for MPSC",
    titleMr: "MPSC साठी महत्त्वाच्या घटनादुरुस्त्या",
    bodyEn:
      "• **42nd CAA (1976):** Added 'Socialist, Secular, Integrity' to Preamble & Fundamental Duties.\n• **44th CAA (1978):** Right to Property moved to Legal Right (Art. 300A).\n• **73rd & 74th CAA (1992):** Panchayati Raj (11th Schedule) & Municipalities (12th Schedule).\n• **86th CAA (2002):** Added Art. 21A (Right to Education).\n• **101st CAA (2016):** Introduced GST & GST Council (Art. 279A).",
    bodyMr:
      "• **४२ वी (१९७६):** प्रस्तावनेत ३ शब्द व मूलभूत कर्तव्ये जोडली.\n• **४४ वी (१९७८):** मालमत्तेचा हक्क कलम ३००A अंतर्गत कायदेशीर हक्क.\n• **७३ वी व ७४ वी (१९९२):** पंचायत राज व नगरपालिका घटनात्मक दर्जा.",
    links: [{ label: "Open Syllabus", href: "/syllabus" }],
  },
  {
    id: "maharashtra_geography",
    keywords: ["maharashtra geography", "revenue division", "konkan", "sahyadri", "godavari", "marathwada", "vidarbha", "महाराष्ट्र भूगोल", "नद्या", "सह्याद्री"],
    titleEn: "Maharashtra Geography — Quick MPSC Facts",
    titleMr: "महाराष्ट्राचा भूगोल — महत्त्वाचे मुद्दे",
    bodyEn:
      "• **Administrative Structure:** 36 Districts, **6 Revenue Divisions** (Konkan, Pune, Nashik, Chhatrapati Sambhajinagar, Amravati, Nagpur).\n• **Highest Peak:** **Kalsubai** (1,646 m).\n• **East-Flowing Rivers:** Godavari (Trimbakeshwar), Bhima, Krishna (Mahabaleshwar).\n• **West-Flowing Rivers:** Tapi, Narmada, Ulhas, Savitri, Vashishthi.\n• **Soils:** Black Regur soil (cotton) & Laterite soil (Konkan).",
    bodyMr:
      "• **प्रशासकीय विभाग:** ३६ जिल्हे व **६ महसूल विभाग**.\n• **सर्वोच्च शिखर:** **कळसूबाई** (१,६४६ मी.).\n• **पूर्ववाहिनी नद्या:** गोदावरी, भीमा, कृष्णा.\n• **पश्चिमवाहिनी नद्या:** तापी, नर्मदा व कोकण नद्या.",
    links: [{ label: "Explore Geography", href: "/syllabus" }],
  },
  {
    id: "economy_basics",
    keywords: ["repo rate", "reverse repo", "crr", "slr", "cpi", "wpi", "fiscal deficit", "rbi monetary", "gst council", "रेपो दर"],
    titleEn: "Indian Economy Core Concepts (RBI, Inflation, Fiscal)",
    titleMr: "भारतीय अर्थव्यवस्था — मुख्य संकल्पना",
    bodyEn:
      "• **Repo Rate:** Rate at which RBI lends short-term funds to banks.\n• **CRR vs SLR:** CRR (cash with RBI, no interest) vs SLR (liquid assets held by bank itself).\n• **CPI vs WPI:** RBI MPC targets **CPI at 4% (±2%)**.\n• **Fiscal Deficit:** Total Expenditure minus Non-debt Receipts.",
    bodyMr:
      "• **रेपो दर:** RBI ज्या दराने बँकांना अल्पकालीन कर्ज देते.\n• **CRR व SLR:** CRR RBI कडे रोख, तर SLR बँक स्वतःकडे ठेवते.\n• **CPI लक्ष्य:** ४% (±२%).",
    links: [{ label: "Economics Practice", href: "/practice" }],
  },
  {
    id: "science_vitamins_units",
    keywords: ["vitamin", "vitamins", "scurvy", "beriberi", "rickets", "universal donor", "si unit", "si units", "जीवनसत्त्वे"],
    titleEn: "General Science High-Yield MPSC Cheat Sheet",
    titleMr: "सामान्य विज्ञान — परीक्षोपयोगी सारणी",
    bodyEn:
      "• **Vitamins:** A (Night blindness), B1 (Beriberi), C (Scurvy), D (Rickets), K (Blood clotting). Water-soluble: **B & C**; Fat-soluble: **A, D, E, K**.\n• **Blood Groups:** O⁻ Universal Donor, AB⁺ Universal Recipient.\n• **SI Units:** Force = Newton, Work/Energy = Joule, Power = Watt, Pressure = Pascal.",
    bodyMr:
      "• **जीवनसत्त्वे:** A (रातांधळेपणा), B1 (बेरीबेरी), C (स्कर्व्ही), D (मुडदूस), K (रक्त गोठणे). पाण्यात विद्राव्य: **B व C**.\n• **रक्तगट:** O⁻ सर्वदाता, AB⁺ सर्वग्राही.",
    links: [{ label: "Practice Science MCQs", href: "/practice" }],
  },
  {
    id: "aptitude_formulas",
    keywords: ["aptitude formula", "profit and loss formula", "simple interest", "compound interest", "speed distance time", "time and work formula", "अंकगणित सूत्रे"],
    titleEn: "Quantitative Aptitude & Reasoning Key Formulas",
    titleMr: "अंकगणित व बुद्धिमत्ता महत्त्वाची सूत्रे",
    bodyEn:
      "• **Percentage Change:** `((New - Old) / Old) × 100`\n• **Profit % / Loss %:** Computed on Cost Price: `(Profit or Loss / CP) × 100`\n• **Simple Interest:** `SI = (P × R × T) / 100`\n• **Speed, Distance, Time:** `Distance = Speed × Time` (`km/h × 5/18 = m/s`).",
    bodyMr:
      "• **शेकडेवारी बदल:** `((नवीन - जुने) / जुने) × १००`\n• **सरळव्याज:** `(मुद्दल × दर × मुदत) / १००`",
    links: [{ label: "Practice Maths & Reasoning", href: "/practice" }],
  },
  {
    id: "strategy_schedule",
    keywords: ["study strategy", "study timetable", "how to prepare for mpsc", "working aspirant", "spaced repetition", "अभ्यास वेळापत्रक", "नियोजन"],
    titleEn: "Smart MPSC Preparation & Revision Strategy",
    titleMr: "MPSC अभ्यास व उजळणी नियोजन",
    bodyEn:
      "• **3-Hour Working Routine:** 90m core subject + 30m spaced revision + 45m MCQs/PYQs + 15m Current Affairs.\n• **1/3/7/15/30/60 Revision Rule:** Prevents forgetting studied syllabus topics.\n• **Mock Error Tagging:** Classify mistakes into Conceptual, Memory Gap, Calculation, or Time Pressure.",
    bodyMr:
      "• **३ तासांचे नियोजन:** ९० मिनिटे मुख्य विषय + ३० मिनिटे उजळणी + ४५ मिनिटे सराव + १५ मिनिटे चालू घडामोडी.",
    links: [
      { label: "Build Study Plan", href: "/my-plan" },
      { label: "Start Mock Test", href: "/tests" },
    ],
  },
];

function buildCompleteSyllabusReply(db: DatabaseSchema, lang: LanguagePref): string {
  const subjects = db.subjects.filter((s) => s.status === "PUBLISHED");
  const chapters = db.chapters;
  const topics = db.topics.filter((t) => t.status === "PUBLISHED");
  const activeExams = db.exams.filter((e) => e.status === "ACTIVE");
  const activePosts = db.posts.filter((p) => p.status === "ACTIVE");

  const subjectLines = subjects
    .map((sub) => {
      const subTopics = topics.filter((t) => t.subjectId === sub.id);
      const subChaps = chapters.filter((c) => c.subjectId === sub.id);
      const topicNames = subTopics
        .map((t) => (lang === "MR" ? t.titleMr : t.titleEn))
        .join(", ");
      const chapNames = subChaps
        .map((c) => (lang === "MR" ? c.titleMr : c.titleEn))
        .join(", ");
      if (lang === "MR") {
        return `• **${sub.nameMr}** (${sub.nameEn}): ${topicNames || chapNames || "प्रकरणे व सराव प्रश्न"}`;
      }
      return `• **${sub.nameEn}** (${sub.nameMr}): ${topicNames || chapNames || "Core modules"}`;
    })
    .join("\n");

  const stageSummary = activeExams
    .slice(0, 4)
    .map(
      (e) =>
        `• **${e.name} (${e.stage}):** ${e.questionCount} Questions • ${e.totalMarks} Marks • ${e.durationMinutes} min`
    )
    .join("\n");

  const postNames = activePosts.map((p) => `${p.name} (${p.code})`).join(", ");

  if (lang === "MR") {
    return `### संपूर्ण MPSC संयुक्त (गट ब व गट क) अभ्यासक्रम\n\n**१. समाविष्ट पदे:** ${postNames}\n\n**२. परीक्षेचे टप्पे (पूर्व व मुख्य):**\n• **संयुक्त पूर्व परीक्षा (Prelims):** इतिहास, भूगोल, राज्यशास्त्र, अर्थशास्त्र, सामान्य विज्ञान, चालू घडामोडी, अंकगणित व बुद्धिमत्ता चाचणी.\n• **मुख्य परीक्षा पेपर १:** मराठी व इंग्रजी (व्याकरण, उतारे व भाषा कौशल्य).\n• **मुख्य परीक्षा पेपर २:** सामान्य अध्ययन + निवडलेल्या पदानुसार (STI / PSI / ASO / गट क) विशेष घटक.\n\n**३. विषयानुसार संपूर्ण अभ्यासक्रम:**\n${subjectLines}\n\n*(नवीन अधिकृत अधिसूचना व बदलांसाठी नेहमी **mpsc.gov.in** तपासा.)*`;
  }

  const enBlock = `### Complete MPSC Exam Syllabus (Combined Group B & Group C)\n\n**1. Posts Covered:** ${postNames}\n\n**2. Exam Stages & Paper Structure:**\n${stageSummary}\n• **Prelims Paper:** History (India & Maharashtra), Geography (India & Maharashtra), Indian Polity & Governance, Economics & Planning, General Science, Current Affairs, and Quantitative Aptitude / Reasoning.\n• **Mains Paper 1 (Language):** Marathi & English Grammar, Vocabulary, Comprehension.\n• **Mains Paper 2 (GS + Post-Specific):** Core GS shared subjects + post-specific modules (STI Economics/Taxation, PSI Criminal & Service Laws, ASO Polity/Administration, Group C Clerical/Accounting).\n\n**3. Subject-Wise Topic Breakdown (${subjects.length} Subjects • ${topics.length} Verified Topics):**\n${subjectLines}`;

  if (lang === "EN") return enBlock;

  return `${enBlock}\n\n---\n\n**मराठी सारांश:** MPSC गट ब (STI, PSI, ASO) व गट क साठी पूर्व परीक्षा (इतिहास, भूगोल, राज्यशास्त्र, अर्थशास्त्र, विज्ञान, चालू घडामोडी, अंकगणित-बुद्धिमत्ता) आणि मुख्य परीक्षा (पेपर १: मराठी व इंग्रजी; पेपर २: सामान्य अध्ययन व पदानुसार विषय) असा संपूर्ण अभ्यासक्रम समाविष्ट आहे.\n*(अधिकृत अभ्यासक्रम बदलांसाठी नेहमी **mpsc.gov.in** तपासा.)*`;
}

function formatTopicReply(topic: Topic, lang: LanguagePref): string {
  const en = `**${topic.titleEn}**\n\n${topic.summaryEn}\n\n**Detailed Explanation:**\n${topic.notesEn}\n\n**Key Exam Facts:**\n${topic.importantFactsEn.map((f) => `• ${f}`).join("\n")}`;
  const mr = `**${topic.titleMr}**\n\n${topic.summaryMr}\n\n**सविस्तर स्पष्टीकरण:**\n${topic.notesMr}\n\n**परीक्षेसाठी महत्त्वाचे मुद्दे:**\n${topic.importantFactsMr.map((f) => `• ${f}`).join("\n")}`;
  if (lang === "MR") return mr;
  if (lang === "EN") return en;
  return `${en}\n\n---\n\n${mr}`;
}

/** Official `openai` & `@google/genai` SDK calls when an API key is configured. */
async function callConfiguredLlm(
  message: string,
  history: ChatbotTurn[],
  language: LanguagePref,
  systemContext: string
): Promise<{ text: string; mode: "CHATGPT_LIVE" | "GEMINI_LIVE"; providerLabel: string } | null> {
  const openaiKey =
    process.env.OPENAI_API_KEY ||
    (process.env.AI_API_KEY?.startsWith("sk-") && !process.env.AI_API_KEY.startsWith("sk-or-")
      ? process.env.AI_API_KEY
      : undefined);
  const groqKey =
    process.env.GROQ_API_KEY ||
    (process.env.AI_API_KEY?.startsWith("gsk_") ? process.env.AI_API_KEY : undefined);
  const openRouterKey =
    process.env.OPENROUTER_API_KEY ||
    (process.env.AI_API_KEY?.startsWith("sk-or-") ? process.env.AI_API_KEY : undefined);
  const geminiKey =
    process.env.GEMINI_API_KEY ||
    (process.env.AI_API_KEY && !openaiKey && !groqKey && !openRouterKey
      ? process.env.AI_API_KEY
      : undefined);

  const systemPrompt = `You are the MyPrepMaster Free AI Assistant (like ChatGPT / Gemini), embedded on both the Home Page and Student Dashboard.
Answer EVERY user question accurately, clearly, and thoroughly — MPSC Group B/C/STI/PSI/ASO, Polity, History, Geography, Economics, Science, Math, coding, essays, or general knowledge.
- Format cleanly with Markdown headings, lists, tables, or code blocks where helpful.
- Official MPSC Guardrail: NEVER invent official MPSC exam dates, notification dates, cutoffs, or vacancies — tell users to verify at https://mpsc.gov.in.
- Language preference: ${language === "HI" ? "Hindi (Devanagari script)" : language === "MR" ? "Marathi (Devanagari script)" : language}.${systemContext ? `\n\nContext:\n${systemContext}` : ""}`;

  const compatibleCfg = openaiKey
    ? {
        apiKey: openaiKey,
        baseURL: undefined,
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        label: "ChatGPT (OpenAI)",
      }
    : groqKey
    ? {
        apiKey: groqKey,
        baseURL: "https://api.groq.com/openai/v1",
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        label: "Groq Llama 3.3 AI",
      }
    : openRouterKey
    ? {
        apiKey: openRouterKey,
        baseURL: "https://openrouter.ai/api/v1",
        model: process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
        label: "OpenRouter AI",
      }
    : null;

  if (compatibleCfg) {
    try {
      const client = new OpenAI({
        apiKey: compatibleCfg.apiKey,
        ...(compatibleCfg.baseURL ? { baseURL: compatibleCfg.baseURL } : {}),
        timeout: 12000,
      });
      const completion = await client.chat.completions.create({
        model: compatibleCfg.model,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-8).map((h) => ({
            role: h.role as "user" | "assistant",
            content: h.content.slice(0, 800),
          })),
          { role: "user", content: message },
        ],
        temperature: 0.4,
        max_tokens: 900,
      });
      const text = completion.choices?.[0]?.message?.content?.trim();
      if (text) {
        return { text, mode: "CHATGPT_LIVE", providerLabel: compatibleCfg.label };
      }
    } catch {
      // Fall through cleanly
    }
  }

  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const historyBlock = history
        .slice(-6)
        .map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.content.slice(0, 500)}`)
        .join("\n");
      const fullPrompt = `${systemPrompt}\n${historyBlock ? `\nConversation:\n${historyBlock}\n` : ""}\nUser: ${message}`;
      const result = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
        contents: fullPrompt,
      });
      const text = result.text?.trim();
      if (text) {
        return { text, mode: "GEMINI_LIVE", providerLabel: "Google Gemini" };
      }
    } catch {
      // Fall through cleanly
    }
  }

  return null;
}

function extractSearchSubject(query: string): string {
  return query
    .replace(
      /^(?:please\s+)?(?:can you\s+|could you\s+)?(?:give me\s+|tell me\s+|show me\s+|provide\s+|explain\s+|what is\s+|what are\s+|who is\s+|who was\s+|where is\s+|when was\s+|why is\s+|how does\s+|how do\s+|how to\s+|define\s+|give me notes on\s+|short note on\s+|meaning of\s+|write about\s+|write an?\s+(?:short\s+)?essay on\s+|info about\s+)/i,
      ""
    )
    .replace(/^(?:the\s+|a\s+|an\s+|complete\s+|full\s+|entire\s+|detailed\s+)/i, "")
    .replace(/\b(?:work|works|working|in detail|in simple words|in marathi|in english|please)\b/gi, "")
    .replace(/[?!.]+$/g, "")
    .trim();
}

async function translateViaMyMemory(text: string, from: "en" | "mr" | "hi", to: "en" | "mr" | "hi"): Promise<string | null> {
  if (!text.trim() || from === to) return null;
  try {
    const snippet = text.slice(0, 480);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(snippet)}&langpair=${from}|${to}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = await res.json();
    const translated = data?.responseData?.translatedText?.trim();
    if (translated && translated.toLowerCase() !== snippet.toLowerCase()) {
      return translated;
    }
  } catch {
    // Ignore transient translation failure
  }
  return null;
}

/** Queries Wikipedia and selects the candidate whose title best matches the cleaned subject. */
async function queryWikipediaBestTitle(
  searchTerm: string,
  wikiLang: "en" | "mr" | "hi"
): Promise<{ title: string; extract: string; url?: string } | null> {
  const key = `${wikiLang}:${searchTerm.toLowerCase()}`;
  const cached = knowledgeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const wikiUrl =
    `https://${wikiLang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=` +
    `${encodeURIComponent(searchTerm)}&gsrlimit=4&prop=extracts|info&inprop=url&exintro=1&explaintext=1&exsentences=6&format=json&utf8=1`;
  const res = await fetch(wikiUrl, {
    headers: {
      "User-Agent": "MyPrepMasterBot/1.0 (https://myprepmaster.in; support@mpscmaster.in)",
    },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = Object.values(
    (data?.query?.pages || {}) as Record<
      string,
      { index?: number; title?: string; extract?: string; fullurl?: string }
    >
  ).filter((p) => p.extract && p.extract.trim().length > 40);

  if (pages.length === 0) return null;

  const targetLower = searchTerm.toLowerCase();
  const ranked = pages.sort((a, b) => {
    const aTitle = (a.title || "").toLowerCase();
    const bTitle = (b.title || "").toLowerCase();
    const aExact = aTitle === targetLower ? -100 : aTitle.startsWith(targetLower) ? -20 : 0;
    const bExact = bTitle === targetLower ? -100 : bTitle.startsWith(targetLower) ? -20 : 0;
    return aExact + (a.index ?? 0) - (bExact + (b.index ?? 0));
  });

  const best = ranked[0];
  if (best && best.title && best.extract) {
    const result = { title: best.title, extract: best.extract.trim(), url: best.fullurl };
    knowledgeCache.set(key, { expiresAt: Date.now() + 15 * 60 * 1000, data: result });
    return result;
  }
  return null;
}

async function lookupOpenKnowledge(
  rawQuery: string,
  language: LanguagePref,
  tokens: string[]
): Promise<{ title: string; extract: string; url?: string; sourceName: string } | null> {
  const subject = extractSearchSubject(rawQuery) || rawQuery;
  const hasDevanagari = /[\u0900-\u097f]/.test(rawQuery);
  const wikiLang: "en" | "mr" | "hi" = hasDevanagari ? (language === "HI" ? "hi" : "mr") : "en";

  // 1. Dictionary lookup if asking word meaning/definition
  const dictMatch = rawQuery.match(/^(?:define|meaning of|what does .+ mean)\s+([a-zA-Z-]+)\??$/i);
  if (dictMatch?.[1]) {
    try {
      const word = dictMatch[1].toLowerCase();
      const dRes = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (dRes.ok) {
        const entries = await dRes.json();
        const first = entries?.[0];
        const meaning = first?.meanings?.[0];
        const def = meaning?.definitions?.[0];
        if (def?.definition) {
          return {
            title: first.word,
            extract: `**${first.word}** *(${meaning.partOfSpeech || "word"})*${
              first.phonetic ? ` \`${first.phonetic}\`` : ""
            }\n\n• **Meaning:** ${def.definition}${
              def.example ? `\n• **Example:** *"${def.example}"*` : ""
            }`,
            sourceName: "Dictionary API",
          };
        }
      }
    } catch {
      // Continue
    }
  }

  // 2. Side-by-side comparison ("difference between X and Y" / "X vs Y")
  const diffMatch =
    rawQuery.match(/(?:difference between|compare)\s+(.+?)\s+(?:and|vs\.?|versus)\s+(.+?)[\s?!.]*$/i) ||
    rawQuery.match(/^(.+?)\s+vs\.?\s+(.+?)[\s?!.]*$/i);
  if (diffMatch?.[1] && diffMatch?.[2]) {
    try {
      const a = await queryWikipediaBestTitle(diffMatch[1].trim(), wikiLang);
      const b = await queryWikipediaBestTitle(diffMatch[2].trim(), wikiLang);
      if (a && b) {
        return {
          title: `${a.title} vs ${b.title}`,
          extract: `### ${a.title}\n${a.extract}\n\n---\n\n### ${b.title}\n${b.extract}`,
          sourceName: `${wikiLang}.wikipedia.org`,
        };
      }
    } catch {
      // Continue
    }
  }

  // 3. Wikipedia best-title query + auto Marathi translation if language === "MR"
  try {
    let primary = await queryWikipediaBestTitle(subject, wikiLang);
    if (!primary && tokens.length > 0 && tokens.join(" ") !== subject.toLowerCase()) {
      primary = await queryWikipediaBestTitle(tokens.slice(0, 5).join(" "), wikiLang);
    }
    if (primary) {
      if ((language === "MR" || language === "HI") && wikiLang === "en") {
        const targetCode = language === "HI" ? "hi" : "mr";
        const trBatch = await translateTexts({
          texts: [primary.extract],
          from: "EN",
          to: language,
        }).catch(() => null);
        const translatedText =
          trBatch?.translations?.[0] || (await translateViaMyMemory(primary.extract, "en", targetCode));
        if (translatedText) {
          return {
            title: primary.title,
            extract: `${translatedText}\n\n---\n\n${primary.extract}`,
            url: primary.url,
            sourceName:
              language === "HI"
                ? "en.wikipedia.org + Hindi Translation"
                : "en.wikipedia.org + Marathi Translation",
          };
        }
      }
      return { ...primary, sourceName: `${wikiLang}.wikipedia.org` };
    }
  } catch {
    // Continue to DDG
  }

  // 4. DuckDuckGo Instant Answer API fallback
  try {
    const ddgTerm = tokens.length > 0 ? tokens.slice(0, 5).join(" ") : subject;
    const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(ddgTerm)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(ddgUrl, {
      headers: { "User-Agent": "MyPrepMasterBot/1.0 (support@mpscmaster.in)" },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const d = await res.json();
      const text = (d.AbstractText || d.Definition || d.Answer || "").trim();
      if (text.length > 20) {
        return {
          title: d.Heading || ddgTerm,
          extract: text,
          url: d.AbstractURL || undefined,
          sourceName: d.AbstractSource || "DuckDuckGo Knowledge",
        };
      }
    }
  } catch {
    // Final handler below
  }

  return null;
}

export async function runFreeChatbot(
  db: DatabaseSchema,
  rawMessage: string,
  history: ChatbotTurn[] = [],
  language: LanguagePref = "BOTH",
  user: User | null = null
): Promise<ChatbotResponse> {
  let message = cleanAndNormalizeInput(rawMessage);
  const disclaimer =
    "Free MyPrepMaster Assistant — verify official MPSC exam dates, cutoffs & vacancies at mpsc.gov.in.";

  if (!message) {
    return {
      reply:
        language === "MR"
          ? "कृपया तुमचा प्रश्न विचारा — मी MPSC अभ्यासक्रम, विषय, सामान्य ज्ञान, विज्ञान, इतिहास, भूगोल, अर्थशास्त्र किंवा गणिताचे उत्तर देऊ शकतो!"
          : "Ask me anything — MPSC syllabus, Polity Articles, History, Science, World GK, Maths calculations, translations, or code!",
      language,
      mode: "SMART_ASSISTANT",
      links: [{ label: "Syllabus Explorer", href: "/syllabus" }],
      disclaimer,
    };
  }

  if (
    /^(tell me more|more details|explain more|elaborate|in marathi|marathi madhe|मराठीत सांगा|short summary)$/i.test(
      message
    ) &&
    history.length >= 1
  ) {
    const prevUserTurn = [...history].reverse().find((h) => h.role === "user");
    if (prevUserTurn) {
      message = `${prevUserTurn.content} (${message})`;
    }
  }

  const qLower = message.toLowerCase();
  const cleanSubject = extractSearchSubject(message).toLowerCase();
  const tokens = tokenize(cleanSubject || message);

  const publishedTopics = db.topics.filter((t) => t.status === "PUBLISHED");
  const scoredTopics = publishedTopics
    .map((t) => ({
      topic: t,
      score:
        scoreWholeTokenMatch(`${t.titleEn} ${t.titleMr}`, tokens, cleanSubject) * 3 +
        scoreWholeTokenMatch(`${t.summaryEn} ${t.summaryMr}`, tokens, cleanSubject),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const bestTopic = scoredTopics[0]?.score >= 12 ? scoredTopics[0].topic : undefined;

  // 1. Live OpenAI / Groq / OpenRouter / Gemini SDK when key is configured
  const contextParts: string[] = [];
  if (bestTopic) {
    contextParts.push(`Matched MPSC Topic (${bestTopic.titleEn} / ${bestTopic.titleMr}): ${bestTopic.notesEn}`);
  }
  if (user) {
    contextParts.push(`Student: ${user.fullName}, Plan: ${normalizePlanCode(user.planCode)}`);
  }
  const liveLlm = await callConfiguredLlm(message, history, language, contextParts.join("\n"));
  if (liveLlm) {
    return {
      reply: liveLlm.text,
      language,
      mode: liveLlm.mode,
      providerLabel: liveLlm.providerLabel,
      matchedTopicId: bestTopic?.id,
      links: bestTopic
        ? [{ label: `Study ${bestTopic.titleEn}`, href: `/study/${bestTopic.id}` }]
        : [
            { label: "Syllabus Explorer", href: "/syllabus" },
            { label: "Practice MCQs", href: "/practice" },
          ],
      disclaimer,
    };
  }

  // 2. Greetings & Help
  if (/^(hi+|hello+|hey+|namaskar|नमस्कार|नमस्ते|good morning|good evening|who are you|help|what can you do)\b/i.test(qLower)) {
    const greetingPrefix = user ? `Hello **${user.fullName}**! ` : "Hello! Welcome to **MyPrepMaster**! ";
    const reply =
      language === "MR"
        ? `${greetingPrefix}मी तुमचा **मोफत AI मदतनीस** आहे.\n\nतुम्ही कोणताही प्रश्न विचारू शकता:\n• **संपूर्ण MPSC अभ्यासक्रम:** *"Give me the complete MPSC exam syllabus"*\n• **संविधान कलमे:** *"Article 21"*, *"Article 32"*\n• **गणित व विज्ञान:** \`25% of 480\`, \`5 km to m\`, *"Photosynthesis"*\n• **भाषांतर:** *"Translate Good morning to Marathi"*`
        : language === "HI"
        ? `${greetingPrefix}मैं आपका **मुफ़्त AI सहायक** हूँ।\n\nआप कोई भी प्रश्न पूछ सकते हैं:\n• **संपूर्ण MPSC पाठ्यक्रम:** *"Give me the complete MPSC exam syllabus"*\n• **संविधान अनुच्छेद:** *"Article 21"*, *"Article 32"*\n• **गणित और विज्ञान:** \`25% of 480\`, \`5 km to m\`, *"Photosynthesis"*\n• **अनुवाद (Translate):** *"Translate Good morning to Hindi"* या *"to Marathi"*`
        : `${greetingPrefix}I am your **Free AI Assistant**.\n\nAsk me **anything** — for example:\n• **Complete Syllabus & Exams:** *"Give me the complete MPSC exam syllabus"*, *"Group B vs Group C"*\n• **Polity & GK:** *"Article 21"*, *"Father of Indian Constitution"*, *"Difference between Lok Sabha and Rajya Sabha"*\n• **Mathjs Calculations & Units:** \`25% of 480\`, \`5 km to m\`, \`derivative of x^3 + 2*x\`\n• **Translations & Code:** *"Translate education is power to Hindi"*, *"to Marathi"*, *"Python program for prime number"*`;

    return {
      reply,
      language,
      mode: "SMART_ASSISTANT",
      providerLabel: "Smart MPSC + Knowledge AI",
      links: user
        ? [
            { label: "Open Dashboard", href: "/dashboard" },
            { label: "Practice Quiz", href: "/practice" },
          ]
        : [
            { label: "Explore Exams", href: "/exams" },
            { label: "Start Free", href: "/register?plan=FREE" },
          ],
      disclaimer,
    };
  }

  // 3. Explicit Language Translation ("translate ... to marathi/hindi/english")
  const transMatch = message.match(
    /(?:translate|convert|how to say)\s+["']?(.+?)["']?\s+(?:to|into|in)\s+(marathi|hindi|english)\??$/i
  );
  if (transMatch?.[1] && transMatch?.[2]) {
    const srcText = transMatch[1].trim();
    const targetName = transMatch[2].toLowerCase();
    const targetLangUpper = targetName === "marathi" ? "MR" : targetName === "hindi" ? "HI" : "EN";
    const toCode = targetName === "marathi" ? "mr" : targetName === "hindi" ? "hi" : "en";
    const fromCode = /[\u0900-\u097f]/.test(srcText) ? "mr" : "en";
    const trBatch = await translateTexts({
      texts: [srcText],
      from: "auto",
      to: targetLangUpper,
    }).catch(() => null);
    const translated =
      trBatch?.translations?.[0] || (await translateViaMyMemory(srcText, fromCode, toCode));
    if (translated) {
      return {
        reply: `### Translation (${targetName.toUpperCase()})\n• **Original:** ${srcText}\n• **Translated:** **${translated}**\n\n*Provider: ${trBatch?.provider || "Live Translator"}*`,
        language,
        mode: "SMART_ASSISTANT",
        providerLabel: trBatch?.provider || "Live Translator",
        links: [{ label: "Multilingual Syllabus", href: "/syllabus" }],
        disclaimer,
      };
    }
  }

  // 4. Complete MPSC Syllabus Intent
  if (/\b(syllabus|curriculum|subjects list|subject list|exam syllabus|अभ्यासक्रम)\b/i.test(qLower)) {
    return {
      reply: buildCompleteSyllabusReply(db, language),
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Complete Verified MPSC Syllabus",
      links: [
        { label: "Explore Interactive Syllabus", href: "/syllabus" },
        { label: "Exams & Paper Structure", href: "/exams" },
        { label: "Practise Topics", href: "/practice" },
      ],
      disclaimer,
    };
  }

  // 4b. Subject Chapters & Topics Breakdown ("give me the history all chapters", "polity topics")
  if (/\b(chapter|chapters|topic|topics|units|modules|प्रकरणे|घटक)\b/i.test(qLower)) {
    const publishedSubs = db.subjects.filter((s) => s.status === "PUBLISHED");
    const matchedSub = publishedSubs.find((s) => {
      const subText = `${s.nameEn} ${s.nameMr}`.toLowerCase();
      return (
        tokens.some((tok) => hasWholeToken(subText, tok)) ||
        qLower.includes(s.nameEn.toLowerCase()) ||
        (s.nameEn.toLowerCase().includes("history") && /\bhistory|इतिहास\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("polity") && /\bpolity|constitution|राज्यशास्त्र\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("geography") && /\bgeography|भूगोल\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("economics") && /\beconomics|economy|अर्थशास्त्र\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("science") &&
          /\bscience|physics|chemistry|botany|zoology|hygiene|विज्ञान\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("environment") &&
          /\benvironment|ecology|biodiversity|पर्यावरण|परिसंस्था\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("current affairs") &&
          /\bcurrent affairs|चालू घडामोडी\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("english") &&
          /\benglish|grammar|vocabulary|इंग्रजी\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("marathi") &&
          /\bmarathi|व्याकरण|मराठी|म्हणी|वाक्प्रचार|समास|संधी\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("mathematics") &&
          /\bmath|maths|mathematics|arithmetic|percentage|अंकगणित\b/i.test(qLower)) ||
        (s.nameEn.toLowerCase().includes("reasoning") &&
          /\breasoning|intelligence|aptitude|logical|बुद्धिमत्ता\b/i.test(qLower))
      );
    });

    if (matchedSub) {
      if (matchedSub.id === "sub_history") {
        const prelimsList = PRELIMS_HISTORY_UNITS.map(
          (u) =>
            `**${u.title}:** ${u.chapters.map((c) => c.title.replace(/^Chapter\s*\d+\.\s*/, "")).join(" • ")}`
        ).join("\n");
        const mainsList = MAINS_HISTORY_UNITS.map(
          (u) =>
            `**${u.title}:** ${u.chapters.map((c) => c.title.replace(/^Chapter\s*\d+\.\s*/, "")).join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC History Syllabus (Modern India, Especially Maharashtra)\n\n**Official Heading:** Modern Indian History, especially Maharashtra (Mains Paper 2 covers social & economic awakening 1885–1947, personalities, reformers, newspapers, education & national movement). *Note: ${OFFICIAL_HISTORY_SCOPE.supplementaryNote}*\n\n**Prelims — 10 Units (26 Chapters):**\n${prelimsList}\n\n**Mains Paper 2 — 6 Units (29 Chapters):**\n${mainsList}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "History Module (26 Prelims + 29 Mains Ch)",
          matchedTopicId: "top_hist_reformers",
          links: [
            { label: "Open Full History Module", href: "/history" },
            { label: "Study Maharashtra Reformers", href: "/study/top_hist_reformers" },
            { label: "Practise History MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_geography") {
        const prelimsGeo = PRELIMS_GEOGRAPHY_UNITS.map(
          (u) =>
            `**${u.title}:** ${u.chapters.map((c) => c.title.replace(/^Chapter\s*\d+\.\s*/, "")).join(" • ")}`
        ).join("\n");
        const mainsGeo = MAINS_GEOGRAPHY_UNITS.map(
          (u) =>
            `**${u.title}:** ${u.chapters.map((c) => c.title.replace(/^Chapter\s*\d+\.\s*/, "")).join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC Geography Syllabus (World, India & Maharashtra)\n\n**Official Focus:** Prelims covers Earth, world divisions, climate, latitude-longitude, and Maharashtra's soil, rainfall, crops, cities, rivers & industries. Mains Paper 2 covers physical, human & social Geography of India and Maharashtra. *(${OFFICIAL_GEOGRAPHY_SCOPE.curriculumNote})*\n\n**Prelims — 9 Units (40 Chapters):**\n${prelimsGeo}\n\n**Mains Paper 2 — 8 Units (32 Chapters):**\n${mainsGeo}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Geography Module (40 Prelims + 32 Mains Ch)",
          matchedTopicId: "top_geo_rivers",
          links: [
            { label: "Open Full Geography Module", href: "/geography" },
            { label: "Study Maharashtra Rivers", href: "/study/top_geo_rivers" },
            { label: "Practise Geography MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_economics") {
        const prelimsEco = PRELIMS_ECONOMY_UNITS.map(
          (u) =>
            `**${u.title}:** ${u.chapters.map((c) => c.title.replace(/^Chapter\s*\d+\.\s*/, "")).join(" • ")}`
        ).join("\n");
        const mainsEco = MAINS_ECONOMY_UNITS.map(
          (u) =>
            `**${u.title}:** ${u.chapters.map((c) => c.title.replace(/^Chapter\s*\d+\.\s*/, "")).join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC Economy Syllabus (India, Maharashtra & STI Taxation)\n\n**Official Focus:** Group B & C Prelims covers Indian Economy & Government Finance (National income, agriculture, industry, banking, monetary/fiscal policy, budget, accounts & audit). Mains Paper 2 adds Development Economics, Cooperation & Maharashtra Economy, plus STI post-specific Taxation & GST. *(${OFFICIAL_ECONOMY_SCOPE.curriculumNote})*\n\n**Prelims — 11 Units (44 Chapters):**\n${prelimsEco}\n\n**Mains Paper 2 + STI Taxation — 10 Units (40 Chapters):**\n${mainsEco}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Economy Module (44 Prelims + 40 Mains/STI Ch)",
          matchedTopicId: "top_eco_rbi",
          links: [
            { label: "Open Full Economy Module", href: "/economy" },
            { label: "Study RBI & Monetary Policy", href: "/study/top_eco_rbi" },
            { label: "Study Fiscal Policy & GST", href: "/study/top_eco_gst" },
            { label: "Practise Economy MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_science") {
        const pillarLines = GENERAL_SCIENCE_PILLARS.map(
          (p) =>
            `**${p.title} (${p.marathiTitle} — ${p.chapterCount} Ch):** ${p.chapters
              .map((c) => c.title.replace(/^Chapter\s*\d+:\s*/, ""))
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC General Science Syllabus (Physics, Chemistry, Botany, Zoology, Hygiene & Tech)\n\n**Official Focus:** Prelims covers Physics, Chemistry, Botany, Zoology & Hygiene. Mains Paper 2 adds applied Science & Technology including ICT, Remote Sensing, Aerial/Drone Photography & GIS. *(${OFFICIAL_SCIENCE_SCOPE.curriculumNote})*\n\n**All 6 Subject Pillars — 56 Chapters Total (46 Prelims + 10 Mains Tech):**\n${pillarLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "General Science Module (56 Chapters)",
          matchedTopicId: "top_sci_bio",
          links: [
            { label: "Open Full Science Module", href: "/science" },
            { label: "Study Cell Biology & Hygiene", href: "/study/top_sci_bio" },
            { label: "Practise Science MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_environment") {
        const envLines = ENVIRONMENT_SECTIONS.map(
          (sec) =>
            `**${sec.title} (${sec.marathiTitle} — ${sec.chapterCount} Ch):** ${sec.chapters
              .map((c) => c.title.replace(/^Chapter\s*\d+:\s*/, ""))
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC Environment & Ecology Syllabus (8 Sections / 49 Chapters)\n\n**Official Scope Note:** ${OFFICIAL_ENVIRONMENT_SCOPE.curriculumNote}\n\n**Curriculum Sections (49 Chapters Total):**\n${envLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Environment & Ecology Module (49 Chapters)",
          matchedTopicId: "top_env_bio",
          links: [
            { label: "Open Full Environment Module", href: "/environment" },
            { label: "Study Biodiversity & Acts", href: "/study/top_env_bio" },
            { label: "Practise Environment MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_ca") {
        const caLines = CURRENT_AFFAIRS_PILLARS.map(
          (p) =>
            `**${p.title} (${p.marathiTitle} — ${p.chapterCount} Ch):** ${p.chapters
              .map((c) => c.title.replace(/^Chapter\s*\d+:\s*/, ""))
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### MPSC Group B & Group C Current Affairs Framework (6 Pillars / 36 Areas)\n\n**Preparation Window:** ${OFFICIAL_CA_SCOPE.recommendedWindow} — *${OFFICIAL_CA_SCOPE.curriculumNote}*\n\n**All 6 Coverage Pillars (36 Chapters Total):**\n${caLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Current Affairs Framework (36 Areas)",
          matchedTopicId: "top_ca_schemes",
          links: [
            { label: "Open Current Affairs & Framework", href: "/current-affairs" },
            { label: "Study MH & Union Schemes", href: "/study/top_ca_schemes" },
            { label: "Attempt Current Affairs Quiz", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_english") {
        const engLines = ENGLISH_PARTS.map(
          (p) =>
            `**${p.title} (${p.marathiTitle} — ${p.chapterCount} Ch):** ${p.chapters
              .map((c) => c.title.replace(/^Chapter\s*\d+:\s*/, ""))
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC 2027 English Grammar & Language Syllabus (26 Chapters)\n\n**Exam Pattern Note:** Not a separate Prelims subject; tested in **Group B & Group C Mains Paper 1 (50 Questions / 100 Marks, Degree Standard)** alongside Marathi. *(${OFFICIAL_ENGLISH_SCOPE.curriculumNote})*\n\n**All 3 Parts — 26 Bilingual Chapters Total:**\n${engLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "English Grammar Module (26 Chapters)",
          matchedTopicId: "top_eng_voice",
          links: [
            { label: "Open Full English Module", href: "/english" },
            { label: "Study Voice & Grammar", href: "/study/top_eng_voice" },
            { label: "Practise English MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_marathi") {
        const marLines = MARATHI_PARTS.map(
          (p) =>
            `**${p.titleMr} (${p.titleEn} — ${p.chapterCount} Ch):** ${p.chapters
              .map((c) => `${c.titleMr} (${c.titleEn})`)
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC 2027 Marathi Grammar & Language Syllabus (28 Chapters)\n\n**अधिकृत अभ्यासक्रम:** ${OFFICIAL_MARATHI_SCOPE.officialHeadingMr}\n**Mains Paper 1:** 50 Questions / 100 Marks (Class 12 Standard). *(${OFFICIAL_MARATHI_SCOPE.curriculumNote})*\n\n**All 4 Parts — 28 Chapters Total:**\n${marLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Marathi Grammar Module (28 Chapters)",
          matchedTopicId: "top_mar_samas",
          links: [
            { label: "Open Full Marathi Module", href: "/marathi" },
            { label: "Study समास व संधी", href: "/study/top_mar_samas" },
            { label: "Practise Marathi MCQs", href: "/practice" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_polity") {
        const polLines = POLITY_UNITS.map(
          (u) =>
            `**${u.title} (${u.marathiTitle}):** ${u.chapters
              .map((c) => c.titleEn.replace(/^Chapter\s*\d+:\s*/, ""))
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC Indian Polity, Constitution & Governance Syllabus (6 Units / 30 Chapters)\n\n**Official Scope:** ${OFFICIAL_POLITY_SCOPE.curriculumNote}\n\n**All 6 Units — 30 Chapters Total (Prelims + Mains Paper 2 incl. RTI 2005 & RTS 2015):**\n${polLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Polity & Governance Module (30 Chapters)",
          matchedTopicId: "top_pol_fr",
          links: [
            { label: "Open Full Polity Module", href: "/polity" },
            { label: "Study Fundamental Rights", href: "/study/top_pol_fr" },
            { label: "Study RTI 2005 & RTS 2015", href: "/study/top_pol_rti" },
          ],
          disclaimer,
        };
      }

      if (matchedSub.id === "sub_maths" || matchedSub.id === "sub_reasoning") {
        const aptLines = APTITUDE_PILLARS.map(
          (p) =>
            `**${p.title} (${p.marathiTitle} — ${p.chapterCount} Ch):** ${p.chapters
              .map((c) => c.titleEn.replace(/^Chapter\s*\d+:\s*/, ""))
              .join(" • ")}`
        ).join("\n");

        return {
          reply: `### Complete MPSC Mathematics & Logical Reasoning Syllabus (34 Chapters)\n\n**Official Scope:** ${OFFICIAL_APTITUDE_SCOPE.curriculumNote}\n\n${aptLines}`,
          language,
          mode: "GROUNDED_ASSISTANT",
          providerLabel: "Maths & Reasoning Module (34 Chapters)",
          matchedTopicId: matchedSub.id === "sub_maths" ? "top_math_pct" : "top_reas_code",
          links: [
            { label: "Open Full Maths & Reasoning Module", href: "/aptitude" },
            { label: "Study Percentage & Profit-Loss", href: "/study/top_math_pct" },
            { label: "Study Coding–Decoding", href: "/study/top_reas_code" },
          ],
          disclaimer,
        };
      }

      const subChapters = db.chapters.filter((c) => c.subjectId === matchedSub.id);
      const subTopics = publishedTopics.filter((t) => t.subjectId === matchedSub.id);
      const chapterBlocks = subChapters
        .map((ch, idx) => {
          const chTopics = subTopics.filter((t) => t.chapterId === ch.id);
          const topicBullets =
            chTopics.length > 0
              ? chTopics
                  .map(
                    (t) =>
                      `  - **${language === "MR" ? t.titleMr : t.titleEn}** (${t.estimatedMinutes} min — ${t.difficulty})`
                  )
                  .join("\n")
              : "  - *Topics mapped in syllabus explorer*";
          return `**${idx + 1}. ${language === "MR" ? ch.titleMr : ch.titleEn}** (${ch.titleMr})\n${topicBullets}`;
        })
        .join("\n\n");

      const firstTopic = subTopics[0];
      const header =
        language === "MR"
          ? `### ${matchedSub.nameMr} (${matchedSub.nameEn}) — सर्व प्रकरणे व घटक`
          : `### ${matchedSub.nameEn} (${matchedSub.nameMr}) — All Chapters & Topics`;

      return {
        reply: `${header}\n\n${chapterBlocks || "No chapters published yet."}\n\n*(Complete MPSC syllabus reference covered — check **Syllabus Explorer** to open notes & MCQs for each topic.)*`,
        language,
        mode: "GROUNDED_ASSISTANT",
        providerLabel: `${matchedSub.nameEn} Chapters`,
        matchedTopicId: firstTopic?.id,
        links: [
          ...(firstTopic ? [{ label: `Start: ${firstTopic.titleEn}`, href: `/study/${firstTopic.id}` }] : []),
          { label: "Full Syllabus Explorer", href: "/syllabus" },
          { label: `Practise ${matchedSub.nameEn}`, href: "/practice" },
        ],
        disclaimer,
      };
    }
  }

  // 4c. History Timeline, Personalities Revision, Ancient/Medieval Policy
  if (/\b(history timeline|history dates|acts and dates|1757|maharashtra personalities|reformers list|ancient history|medieval history)\b/i.test(qLower)) {
    if (/\b(ancient history|medieval history)\b/i.test(qLower)) {
      return {
        reply: `### Official History Syllabus Policy (Group B & Group C)\n${OFFICIAL_HISTORY_SCOPE.supplementaryNote}\n\n**Core Compulsory Periods:**\n${OFFICIAL_HISTORY_SCOPE.corePeriods.map((p) => `• ${p}`).join("\n")}`,
        language,
        mode: "GROUNDED_ASSISTANT",
        providerLabel: "Official History Scope",
        links: [{ label: "Open History Module", href: "/history" }],
        disclaimer,
      };
    }
    if (/\b(timeline|dates|acts and dates|1757)\b/i.test(qLower)) {
      const timeline = HISTORY_TIMELINE_DATES.map((d) => `• **${d.year}:** ${d.event}`).join("\n");
      return {
        reply: `### Important MPSC History Acts & Dates (1757–1947)\n${timeline}`,
        language,
        mode: "GROUNDED_ASSISTANT",
        providerLabel: "History Revision Timeline",
        links: [{ label: "Open History Module", href: "/history" }],
        disclaimer,
      };
    }
    const ppl = MAHARASHTRA_PERSONALITIES_REVISION.map(
      (p) => `• **${p.personality}:** ${p.association}`
    ).join("\n");
    return {
      reply: `### 19 Key Maharashtra Personalities for History Revision\n${ppl}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Maharashtra Personalities List",
      links: [{ label: "Open History Module", href: "/history" }],
      disclaimer,
    };
  }

  // 4d. Geography Map Practice & Mountain Passes
  if (/\b(map practice|maharashtra map|mountain pass|mountain passes|thal ghat|bhor ghat)\b/i.test(qLower)) {
    const mapLines = MAHARASHTRA_MAP_PRACTICE_TOPICS.map(
      (m) => `• **${m.title}:** ${m.summary}`
    ).join("\n");
    return {
      reply: `### Maharashtra Geography Map Practice (10 Essential Layers)\n${mapLines}\n\n**Key Passes Highlight:** Thal Ghat (Mumbai–Nashik), Bhor Ghat (Mumbai–Pune), Malshej Ghat (Kalyan–Ahilyanagar), Kumbharli (Chiplun–Karad), Amba (Kolhapur–Ratnagiri), Amboli (Kolhapur–Sawantwadi).`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Maharashtra Map Practice Guide",
      links: [{ label: "Open Interactive Map Drills", href: "/geography" }],
      disclaimer,
    };
  }

  // 4e. Economy Formulas, Institutions & STI Taxation
  if (
    /\b(economic formulas|economy formulas|fiscal deficit formula|primary deficit|revenue deficit|economic institutions|key economic institutions|sti taxation|sti gst)\b/i.test(
      qLower
    )
  ) {
    const formulaLines = ECONOMY_FORMULAS_AND_TERMS.map(
      (f) => `• **${f.term}:** ${f.definition}`
    ).join("\n");
    const instLines = KEY_ECONOMIC_INSTITUTIONS.map(
      (inst) => `• **${inst.institution}:** ${inst.role}`
    ).join("\n");
    const stiUnit = MAINS_ECONOMY_UNITS.find((u) => u.isStiSpecial);
    const stiLines = stiUnit
      ? stiUnit.chapters.map((ch) => `• **${ch.title}:** ${ch.topics.join(" | ")}`).join("\n")
      : "";

    return {
      reply: `### MPSC Economy — Core Formulas, Institutions & STI Taxation\n\n**13 Important Formulas & Terms:**\n${formulaLines}\n\n**10 Key Economic Institutions:**\n${instLines}\n\n**STI Notification-Mapped Taxation Module (Ch 37–40):**\n${stiLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Economy Reference & STI Module",
      matchedTopicId: "top_eco_gst",
      links: [
        { label: "Open Interactive Economy Lab", href: "/economy" },
        { label: "Study Fiscal Policy & GST", href: "/study/top_eco_gst" },
      ],
      disclaimer,
    };
  }

  // 4f. General Science 8-Week Plan, NCERT Books & Mains Tech (ICT/GIS/Drones/Remote Sensing)
  if (
    /\b(science timetable|science books|science tech|gis drone|remote sensing|aerial drone|drone photography)\b/i.test(
      qLower
    )
  ) {
    const weekLines = SCIENCE_EIGHT_WEEK_TIMETABLE.map(
      (w) => `• **${w.week}:** ${w.topics} → *${w.target}*`
    ).join("\n");
    const bookLines = SCIENCE_BOOK_RESOURCES.map(
      (b) => `• **${b.source}:** ${b.role}`
    ).join("\n");

    return {
      reply: `### MPSC General Science — 8-Week Study Plan & Recommended Books\n\n**8-Week Study Sequence (1.5–2 hrs/day):**\n${weekLines}\n\n**Recommended NCERT, State Board & Official Sources:**\n${bookLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "General Science Strategy & Mains Tech Guide",
      matchedTopicId: "top_sci_bio",
      links: [
        { label: "Open Science Module & Mini Test", href: "/science" },
        { label: "Study Cell Biology & Hygiene", href: "/study/top_sci_bio" },
      ],
      disclaimer,
    };
  }

  // 4g. Maharashtra Tiger Reserves, Ramsar Sites & Environmental Acts
  if (
    /\b(tiger reserve|tiger reserves|ramsar maharashtra|ramsar sites|national parks maharashtra|environmental acts|wildlife protection act|environment protection act)\b/i.test(
      qLower
    )
  ) {
    const siteLines = MAHARASHTRA_PROTECTED_SITES.map(
      (s) => `• **${s.name}** (${s.category}) — ${s.region}`
    ).join("\n");
    const actLines = ENVIRONMENT_ACTS_AND_CONVENTIONS.map(
      (a) => `• **${a.year} — ${a.name}:** ${a.scope}`
    ).join("\n");

    return {
      reply: `### Maharashtra Protected Areas & Environmental Acts (1971–2016)\n\n**Key Tiger Reserves, National Parks & Ramsar Wetlands:**\n${siteLines}\n\n**Key Indian Laws & International Conventions:**\n${actLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Maharashtra Environment & Acts Guide",
      matchedTopicId: "top_env_bio",
      links: [
        { label: "Open Environment Module", href: "/environment" },
        { label: "Study Biodiversity & Acts", href: "/study/top_env_bio" },
      ],
      disclaimer,
    };
  }

  // 4h. Current Affairs Lookback Strategy & Note Template
  if (
    /\b(how much current affairs|current affairs strategy|current affairs timetable|current affairs note template|12-18 months)\b/i.test(
      qLower
    )
  ) {
    const ttLines = CA_STUDY_TIMETABLE.map(
      (r) => `• **${r.frequency}:** ${r.task} (${r.time})`
    ).join("\n");
    const noteLines = CA_DAILY_NOTE_FIELDS.map(
      (f) => `• **${f.field}:** ${f.prompt}`
    ).join("\n");

    return {
      reply: `### MPSC 2027 Current Affairs Preparation Strategy\n\n**Recommended Window:** ${OFFICIAL_CA_SCOPE.recommendedWindow}\n\n**Study Timetable:**\n${ttLines}\n\n**10-Field Note Template (Verify via PIB / maharashtra.gov.in):**\n${noteLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Current Affairs Strategy & Note Builder",
      matchedTopicId: "top_ca_schemes",
      links: [
        { label: "Open Current Affairs & Note Builder", href: "/current-affairs" },
        { label: "Study MH & Union Schemes", href: "/study/top_ca_schemes" },
      ],
      disclaimer,
    };
  }

  // 4i. English Idioms, One-Word Substitutions, 30-Day Timetable & Books
  if (
    /\b(english timetable|30-day english|english books|idioms and phrases|one-word substitution|one word substitution|sp bakshi|wren & martin)\b/i.test(
      qLower
    )
  ) {
    const idiomLines = ENGLISH_IDIOMS_EXAMPLES.map(
      (i) => `• **${i.idiom}:** ${i.meaningEn} (*${i.meaningMr}*)`
    ).join("\n");
    const owsLines = ENGLISH_ONE_WORD_EXAMPLES.map(
      (o) => `• **${o.oneWord}** (${o.meaningMr}): ${o.description}`
    ).join("\n");
    const bookLines = ENGLISH_BOOKS.map((b) => `• **${b.book}:** ${b.purpose}`).join("\n");
    const planLines = ENGLISH_30_DAY_TIMETABLE.map(
      (r) => `• **${r.days}:** ${r.chapters} → *${r.dailyPractice}*`
    ).join("\n");

    return {
      reply: `### MPSC Mains Paper 1 English — Idioms, OWS, Books & 30-Day Plan\n\n**Idioms & Phrases:**\n${idiomLines}\n\n**One-Word Substitutions:**\n${owsLines}\n\n**Recommended Books:**\n${bookLines}\n\n**30-Day Study Plan (100 min/day):**\n${planLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "English Grammar Reference & Plan",
      matchedTopicId: "top_eng_voice",
      links: [
        { label: "Open Bilingual Flashcards & Test", href: "/english" },
        { label: "Study Voice & Grammar", href: "/study/top_eng_voice" },
      ],
      disclaimer,
    };
  }

  // 4j. Marathi Proverbs, Idioms, Books (Walimbe/Shinde) & 30-Day Timetable
  if (
    /\b(marathi mhani|marathi vakprachar|marathi proverbs|marathi books|walimbe|balasaheb shinde|marathi 30 day|marathi timetable|म्हणी|वाक्प्रचार|वाळिंबे)\b/i.test(
      qLower
    )
  ) {
    const proverbLines = MARATHI_PROVERBS_EXAMPLES.map(
      (p) => `• **${p.proverb}:** ${p.meaning}`
    ).join("\n");
    const idiomLines = MARATHI_IDIOMS_EXAMPLES.map(
      (i) => `• **${i.idiom}:** ${i.meaning}`
    ).join("\n");
    const bookLines = MARATHI_BOOKS.map((b) => `• **${b.book}:** ${b.purpose}`).join("\n");
    const planLines = MARATHI_30_DAY_TIMETABLE.map(
      (r) => `• **${r.days}:** ${r.topics} → *${r.dailyTarget}*`
    ).join("\n");

    return {
      reply: `### MPSC Mains Paper 1 Marathi — म्हणी, वाक्प्रचार, पुस्तके व 30 दिवसांचे वेळापत्रक\n\n**महत्त्वाच्या म्हणी:**\n${proverbLines}\n\n**महत्त्वाचे वाक्प्रचार:**\n${idiomLines}\n\n**Recommended Books:**\n${bookLines}\n\n**30-Day Study Plan (100 min/day):**\n${planLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Marathi Grammar Reference & Plan",
      matchedTopicId: "top_mar_samas",
      links: [
        { label: "Open Marathi Flashcards & Mini Test", href: "/marathi" },
        { label: "Study समास व संधी", href: "/study/top_mar_samas" },
      ],
      disclaimer,
    };
  }

  // 4k. Master All 11 Subjects Overview & Aptitude Formulas
  if (
    /\b(all 11 subjects|all 11 mpsc subjects|all mpsc subjects|all subjects|complete subjects|prelims and mains subjects|aptitude formulas|clock angle formula)\b/i.test(
      qLower
    )
  ) {
    const subLines = MPSC_ALL_11_SUBJECTS.map(
      (s, i) => `**${i + 1}. ${s.nameEn}** (${s.stageBadge}) — *${s.chapterSummary}* → ${s.href}`
    ).join("\n");
    const formulaLines = APTITUDE_FORMULAS_AND_SHORTCUTS.map(
      (f) => `• **${f.topic}:** \`${f.formula}\``
    ).join("\n");

    return {
      reply: `### Complete MPSC Group B & Group C Master Subjects Directory (Prelims + Mains)\n\n${subLines}\n\n**Key Maths & Reasoning Formulas:**\n${formulaLines}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Complete MPSC 11-Subject Blueprint",
      links: [
        { label: "Open Master Subjects Hub", href: "/exams" },
        { label: "Open Polity (30 Ch)", href: "/polity" },
        { label: "Open Maths & Reasoning (34 Ch)", href: "/aptitude" },
      ],
      disclaimer,
    };
  }

  // 5. Direct Constitutional Article Lookup
  const artMatch = message.match(/\b(?:article|art\.?|कलम|अनुच्छेद)\s*(\d+[a-z]?)\b/i);
  if (artMatch?.[1]) {
    const article = CONSTITUTION_ARTICLES[artMatch[1].toUpperCase()];
    if (article) {
      let reply: string;
      if (language === "HI") {
        const tr = await translateTexts({
          texts: [article.title, article.descEn],
          from: "EN",
          to: "HI",
        }).catch(() => null);
        const hiTitle = tr?.translations?.[0] || article.title;
        const hiDesc = tr?.translations?.[1] || article.descEn;
        reply = `**${hiTitle}**\n\n${hiDesc}`;
      } else {
        reply =
          language === "MR"
            ? `**${article.title}**\n\n${article.descMr}`
            : language === "EN"
            ? `**${article.title}**\n\n${article.descEn}`
            : `**${article.title}**\n\n${article.descEn}\n\n---\n\n${article.descMr}`;
      }
      return {
        reply,
        language,
        mode: "GROUNDED_ASSISTANT",
        providerLabel: "Verified Polity Reference",
        links: [{ label: "Indian Polity Syllabus", href: "/syllabus" }],
        disclaimer,
      };
    }
  }

  // 6. Direct Fact Q&A
  for (const qa of QUICK_FACT_QA) {
    if (qa.test.test(message)) {
      let reply: string;
      if (language === "HI") {
        const tr = await translateTexts({
          texts: [qa.replyEn],
          from: "EN",
          to: "HI",
        }).catch(() => null);
        reply = tr?.translations?.[0] || qa.replyEn;
      } else {
        reply =
          language === "MR"
            ? qa.replyMr
            : language === "EN"
            ? qa.replyEn
            : `${qa.replyEn}\n\n---\n\n${qa.replyMr}`;
      }
      return {
        reply,
        language,
        mode: "GROUNDED_ASSISTANT",
        providerLabel: "Verified GK Reference",
        links: qa.links ?? [{ label: "Explore Syllabus", href: "/syllabus" }],
        disclaimer,
      };
    }
  }

  // 7. Code Templates for common programming requests
  for (const tpl of CODE_TEMPLATES) {
    if (tpl.test.test(message)) {
      return {
        reply: `### ${tpl.title}\n${tpl.code}\n\n**Explanation:** ${tpl.explanation}`,
        language,
        mode: "SMART_ASSISTANT",
        providerLabel: "Code Assistant",
        links: [{ label: "Syllabus Explorer", href: "/syllabus" }],
        disclaimer,
      };
    }
  }

  // 8. Quantitative & Aptitude Math Engine (powered by `mathjs`)
  const mathAns = trySolveMathAndAptitude(message);
  if (mathAns) {
    return {
      reply: mathAns,
      language,
      mode: "SMART_ASSISTANT",
      providerLabel: "Mathjs Quantitative Engine",
      links: [{ label: "Practice Maths & Reasoning", href: "/practice" }],
      disclaimer,
    };
  }

  // 9. Official MPSC notification dates / cutoffs / 2026 cycles (guardrailed to mpsc.gov.in)
  if (/exam date|notification date|next exam|when is mpsc|cutoff|cut off|vacanc|age limit|form date|011\/2026|017\/2026|2026\s*(?:prelims|mains|recruitment|exam|status|cycle)|2027\s*prelims|जाहिरात|तारीख|वयोमर्यादा/i.test(qLower)) {
    const cycleLines = RECRUITMENT_2026_CYCLES.map(
      (c) =>
        `• **${c.group} (Advt. ${c.advertisement} — ${c.badge}):** Prelims: ${c.prelimsDate} | ${c.mainsStatus}`
    ).join("\n");
    const reply =
      language === "MR"
        ? `**अधिकृत MPSC सूचना व २०२६ चक्र स्थिती:**\nअधिकृत तारखा, पदे, वयोमर्यादा व कट-ऑफसाठी नेहमी **https://mpsc.gov.in** हीच अंतिम अधिकृत वेबसाइट मानावी.\n\n**नोंदवलेली २०२६ स्थिती (४ डिसेंबर २०२६ रोजी तपासलेली):**\n${cycleLines}`
        : `**Official MPSC Verification Policy & 2026 Recruitment Reference:**\nAlways verify active recruitment dates, vacancies, age limits & cutoffs directly at **https://mpsc.gov.in**.\n\n**Notification-Specific Status (checked 4 Dec 2026):**\n${cycleLines}`;
    return {
      reply,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Official MPSC Guardrail & 2026 Cycles",
      links: [
        { label: "Complete Exam Guide", href: "/exams#cycles" },
        { label: "Browse Syllabus", href: "/syllabus" },
      ],
      disclaimer,
    };
  }

  // 9b. Guide Books, Documents, Eligibility/Typing, Daily/Weekly Timetable, Cadres
  if (/\b(book|books|booklist|laxmikanth|spectrum|balasaheb|rs aggarwal|pustak|पुस्तके)\b/i.test(qLower)) {
    const bookLines = RECOMMENDED_BOOKS.map(
      (b) => `• **${b.title}** — *${b.author}* (${b.scope})`
    ).join("\n");
    return {
      reply: `### Recommended Books for MPSC Group B & Group C\n${bookLines}\n\n• **Essential Official Sources:** Maharashtra State Board Textbooks, Official MPSC PYQs, and Maharashtra Budget & Economic Survey.`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MPSC Recommended Books",
      links: [{ label: "View Books in Exam Guide", href: "/exams" }],
      disclaimer,
    };
  }

  if (/\b(document|documents|certificate|certificates|how to apply|application process|mpsconline)\b/i.test(qLower)) {
    const docLines = APPLICATION_DOCUMENTS.map(
      (d) => `• **${d.doc}** — ${d.purpose}`
    ).join("\n");
    return {
      reply: `### MPSC Online Application & Documents Checklist\nApply via **mpsconline.gov.in** (complete OTR profile, verify phone/email, choose post preferences & pay fee).\n\n**Common Documents Needed:**\n${docLines}\n*(Exact valid dates must match the active advertisement.)*`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MPSC Application & Documents",
      links: [{ label: "Interactive Eligibility Checker", href: "/exams#eligibility" }],
      disclaimer,
    };
  }

  if (/\b(typing|wpm|eligibility|eligible|qualification|physical test|amvi|staff nurse|27 cadres|cadres)\b/i.test(qLower)) {
    const profileLines = ELIGIBILITY_PROFILES.slice(0, 6)
      .map((p) => `• **${p.label}:** ${p.typicalEducation} (${p.additionalConditions})`)
      .join("\n");
    return {
      reply: `### MPSC Group B & Group C Eligibility & Skill Requirements\n${profileLines}\n\n• **Total Group C Cadres:** ${GROUP_C_CADRES.length}+ specialist & ministerial cadres (expanded to 27 cadres via Nov 2026 corrigendum).\n• **Typing (Clerk-Typist & Tax Asst):** Commonly **Marathi 30 WPM / English 40 WPM**.\n• **PSI:** Prescribed physical efficiency & height/chest standards.`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MPSC Eligibility Guide",
      links: [{ label: "Check Eligibility Now", href: "/exams#eligibility" }],
      disclaimer,
    };
  }

  if (/\b(daily timetable|weekly timetable|6\.5 hours|study timetable)\b/i.test(qLower)) {
    const daily = DAILY_TIMETABLE.map((d) => `• **${d.session}:** ${d.duration}`).join("\n");
    const weekly = WEEKLY_TIMETABLE.map((w) => `• **${w.day}:** ${w.focus}`).join("\n");
    return {
      reply: `### Suggested Daily (6.5 Hours) & Weekly Timetable\n**Daily Schedule:**\n${daily}\n\n**Weekly Focus:**\n${weekly}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MPSC Preparation Timetable",
      links: [{ label: "Build Personal Study Plan", href: "/my-plan" }],
      disclaimer,
    };
  }

  // 10. Logged-in Student Personal Snapshot
  if (
    user &&
    /\b(my plan|my progress|my study|study today|today'?s|my goal|weak topic|my score|how am i doing)\b/i.test(
      qLower
    )
  ) {
    const analytics = computeStudentAnalytics(db, user.id);
    const today = todayIsoDate();
    const todaySessions = db.studySessions.filter((s) => s.userId === user.id && s.date === today);
    const normPlan = normalizePlanCode(user.planCode).replace("_", " ");
    const weakList =
      analytics.weakTopics.length > 0
        ? analytics.weakTopics
            .slice(0, 3)
            .map((w) => `• **${w.titleEn}** — ${w.reason}`)
            .join("\n")
        : "• No weak topics flagged yet — keep practising!";
    const sessionLines =
      todaySessions.length > 0
        ? todaySessions
            .map((s) => `• ${s.title} (${s.scheduledMinutes} min — ${s.status})`)
            .join("\n")
        : "• No sessions scheduled specifically for today yet — visit **My Study Plan** to generate one.";

    return {
      reply: `**Your Study Snapshot (${user.fullName} — ${normPlan} Plan):**\n• Syllabus Coverage: **${analytics.syllabus.coveragePct}%** (${analytics.syllabus.completedTopics}/${analytics.syllabus.totalTopics} topics)\n• Weekly Meaningful Days (WMPD): **${analytics.study.wmpd}/7** • Streak: **${analytics.study.streakDays} day(s)**\n\n**Today's Schedule:**\n${sessionLines}\n\n**Focus Areas:**\n${weakList}`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Personal Plan Assistant",
      links: [
        { label: "My Study Plan", href: "/my-plan" },
        { label: "Practice Now", href: "/practice" },
      ],
      disclaimer,
    };
  }

  // 11. MyPrepMaster Plans & Pricing
  if (/\b(myprepmaster|plan|plans|pricing|free plan|starter|ai coach|pro plan|subscription|फी|किंमत|प्लॅन)\b/i.test(qLower)) {
    const activePlans = db.subscriptionPlans.filter((p) => p.isActive);
    const lines = activePlans
      .map(
        (p) =>
          `• **${p.name} (₹${p.monthlyPriceInr}/mo):** ${p.tagline} — *${p.features.slice(0, 3).join(", ")}*`
      )
      .join("\n");

    return {
      reply: `**MyPrepMaster Plans (Plan-Scoped Workspace):**\n${lines}\n\nYour selected plan unlocks that plan's exact dashboard modules, while this **Free Chatbot** remains available to everyone.`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MyPrepMaster Plans",
      links: user
        ? [{ label: "View Subscription", href: "/subscription" }]
        : [
            { label: "Start Free Plan", href: "/register?plan=FREE" },
            { label: "Compare Plans", href: "/#pricing" },
          ],
      disclaimer,
    };
  }

  // 12. Exam Pattern (Group B / C, STI, PSI, ASO)
  if (/\b(group b|group c|sti|psi|aso|exam pattern|negative marking|prelims and mains|संयुक्त|गट ब|गट क)\b/i.test(qLower) && !bestTopic) {
    const examsText = db.exams
      .filter((e) => e.status === "ACTIVE")
      .slice(0, 4)
      .map(
        (e) =>
          `• **${e.name} (${e.stage}):** ${e.questionCount} Qs, ${e.totalMarks} Marks, ${e.durationMinutes} min (Negative marking: ${e.negativeMarkingRatio})`
      )
      .join("\n");
    const postsText = db.posts
      .filter((p) => p.status === "ACTIVE")
      .slice(0, 6)
      .map((p) => `• **${p.name} (${p.code})** — ${p.examGroup.replace("_", " ")}: ${p.description}`)
      .join("\n");

    return {
      reply: `**MPSC Combined Group B & Group C Structure:**\n${examsText}\n\n**Posts Covered:**\n${postsText}\n\n*(Verify active recruitment notifications on mpsc.gov.in.)*`,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MPSC Exam Structure",
      links: [
        { label: "Exams Overview", href: "/exams" },
        { label: "Shared Syllabus Graph", href: "/syllabus" },
      ],
      disclaimer,
    };
  }

  // 13. Curated Knowledge Cards vs Published Syllabus Topics
  const scoredCards = KNOWLEDGE_CARDS.map((card) => ({
    card,
    score:
      card.keywords.reduce((acc, kw) => (qLower.includes(kw) ? acc + 8 : acc), 0) +
      scoreWholeTokenMatch(`${card.titleEn} ${card.titleMr}`, tokens, cleanSubject),
  }))
    .filter((x) => x.score >= 8)
    .sort((a, b) => b.score - a.score);

  if (bestTopic && (!scoredCards[0] || scoredTopics[0].score >= scoredCards[0].score)) {
    return {
      reply: formatTopicReply(bestTopic, language),
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Verified MPSC Syllabus",
      matchedTopicId: bestTopic.id,
      links: [
        { label: `Open Lesson: ${bestTopic.titleEn}`, href: `/study/${bestTopic.id}` },
        { label: "Practise MCQs", href: `/practice?topicId=${bestTopic.id}` },
      ],
      disclaimer,
    };
  }

  if (scoredCards[0]) {
    const c = scoredCards[0].card;
    const reply =
      language === "MR"
        ? `**${c.titleMr}**\n\n${c.bodyMr}`
        : language === "EN"
        ? `**${c.titleEn}**\n\n${c.bodyEn}`
        : `**${c.titleEn}**\n\n${c.bodyEn}\n\n---\n\n**${c.titleMr}**\n\n${c.bodyMr}`;

    return {
      reply,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Verified MPSC Reference",
      links: c.links ?? [{ label: "Explore Syllabus", href: "/syllabus" }],
      disclaimer,
    };
  }

  // 14. Published Question Bank Match
  const matchedQuestions = db.questions
    .filter((q) => q.publicationStatus === "PUBLISHED")
    .map((q) => ({
      q,
      score: scoreWholeTokenMatch(
        `${q.textEn} ${q.textMr} ${q.explanationEn}`,
        tokens,
        cleanSubject
      ),
    }))
    .filter((x) => x.score >= 10)
    .sort((a, b) => b.score - a.score);

  if (matchedQuestions[0]) {
    const q = matchedQuestions[0].q;
    const correctOpts = q.options
      .filter((o) => q.correctOptionIds.includes(o.id))
      .map((o) => (language === "MR" ? o.textMr : o.textEn))
      .join(", ");

    let reply: string;
    if (language === "HI") {
      const tr = await translateTexts({
        texts: [q.textEn, correctOpts, q.explanationEn],
        from: "EN",
        to: "HI",
      }).catch(() => null);
      const hiQ = tr?.translations?.[0] || q.textEn;
      const hiOpt = tr?.translations?.[1] || correctOpts;
      const hiExp = tr?.translations?.[2] || q.explanationEn;
      reply = `**संबंधित MPSC प्रश्न और स्पष्टीकरण:**\n\n**प्रश्न:** ${hiQ}\n**सही उत्तर:** ${hiOpt}\n**स्पष्टीकरण:** ${hiExp}`;
    } else {
      reply =
        language === "MR"
          ? `**संबधित MPSC प्रश्न व स्पष्टीकरण:**\n\n**प्रश्न:** ${q.textMr}\n**अचूक उत्तर:** ${correctOpts}\n**स्पष्टीकरण:** ${q.explanationMr}`
          : `**MPSC Question & Explanation:**\n\n**Q:** ${q.textEn}\n**Answer:** ${correctOpts}\n**Explanation:** ${q.explanationEn}${
              language === "BOTH" ? `\n\n**मराठी स्पष्टीकरण:** ${q.explanationMr}` : ""
            }`;
    }

    return {
      reply,
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "Verified Question Bank",
      matchedTopicId: q.topicId,
      links: [
        ...(q.topicId ? [{ label: "Study Topic Notes", href: `/study/${q.topicId}` }] : []),
        { label: "More Practice Questions", href: "/practice" },
      ],
      disclaimer,
    };
  }

  // 15. Open-World Live Knowledge (Best-Title Wikipedia + Marathi Auto-Translate + Dictionary + DDG + Comparison)
  const webKnowledge = await lookupOpenKnowledge(message, language, tokens);
  if (webKnowledge) {
    const cleanReply =
      webKnowledge.sourceName === "Dictionary API"
        ? webKnowledge.extract
        : `### ${webKnowledge.title}\n\n${webKnowledge.extract}\n\n*Source: ${webKnowledge.sourceName}*`;

    return {
      reply: cleanReply,
      language,
      mode: "SMART_ASSISTANT",
      providerLabel: `Live Knowledge (${webKnowledge.sourceName})`,
      links: [
        { label: "Syllabus Explorer", href: "/syllabus" },
        { label: "Practice MCQs", href: "/practice" },
      ],
      disclaimer,
    };
  }

  // 16. Essay / Structured Note Builder
  const essayMatch = message.match(
    /(?:write|draft|prepare)\s+(?:an?\s+)?(?:short\s+)?(?:essay|paragraph|note|notes|speech)\s+(?:on|about)\s+(.+)/i
  );
  if (essayMatch?.[1]) {
    const topicName = essayMatch[1].replace(/[?!.]+$/g, "").trim();
    const wikiEssay = await queryWikipediaBestTitle(
      topicName,
      /[\u0900-\u097f]/.test(topicName) ? "mr" : "en"
    );
    if (wikiEssay) {
      return {
        reply: `### Structured Essay / Note: ${wikiEssay.title}\n\n**Introduction & Core Context:**\n${wikiEssay.extract}\n\n**Exam Structure Tips:**\n• **Introduction:** Define **${wikiEssay.title}** clearly.\n• **Body:** Cover key facts, significance in India/Maharashtra, and balanced examples.\n• **Conclusion:** Summarize long-term impact.\n\n*Reference: Wikipedia*`,
        language,
        mode: "SMART_ASSISTANT",
        providerLabel: "Structured Writing Assistant",
        links: [
          { label: "Syllabus Explorer", href: "/syllabus" },
          { label: "Mains Practice", href: "/mains" },
        ],
        disclaimer,
      };
    }
  }

  // 17. Partial local syllabus match fallback
  const partialTopic = scoredTopics[0]?.topic;
  if (partialTopic) {
    return {
      reply: formatTopicReply(partialTopic, language),
      language,
      mode: "GROUNDED_ASSISTANT",
      providerLabel: "MPSC Syllabus Assistant",
      matchedTopicId: partialTopic.id,
      links: [
        { label: `Open Lesson: ${partialTopic.titleEn}`, href: `/study/${partialTopic.id}` },
        { label: "Browse Full Syllabus", href: "/syllabus" },
      ],
      disclaimer,
    };
  }

  return {
    reply:
      language === "MR"
        ? `तुमच्या **"${message}"** या प्रश्नासाठी कृपया थोडा अधिक संदर्भ द्या — उदा. विषय, व्यक्ती, संकल्पना, संविधानाचे कलम, भाषांतर किंवा गणिताचे उदाहरण विचारल्यास मी लगेच सविस्तर उत्तर देऊ शकतो.`
        : language === "HI"
        ? `कृपया अपने प्रश्न **"${message}"** के बारे में थोड़ा और संदर्भ दें — जैसे विषय, व्यक्ति, अवधारणा, संविधान अनुच्छेद, अनुवाद या गणित का उदाहरण पूछें ताकि मैं तुरंत सटीक उत्तर दे सकूं।`
        : `Could you share a bit more detail on **"${message}"** so I can give you an exact answer?\n\nYou can ask about any topic, person, concept, Constitutional Article, translation, MPSC syllabus, coding example, or math/unit conversion (e.g., \`5 km to m\`, \`25% of 480\`, \`derivative of x^3 + 2*x\`).`,
    language,
    mode: "SMART_ASSISTANT",
    providerLabel: "MyPrepMaster Assistant",
    links: [
      { label: "Browse Syllabus", href: "/syllabus" },
      { label: "Exams Overview", href: "/exams" },
      { label: "Practice MCQs", href: "/practice" },
    ],
    disclaimer,
  };
}
