import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import {
  getExactTranslation,
  translateLocalFallback,
  type TargetLang,
} from "@/lib/i18n/translations";

const MAX_CACHE_ENTRIES = 4000;
const serverCache = new Map<string, string>();

function cacheKey(from: string, to: TargetLang, text: string): string {
  return `${from}:${to}:${text}`;
}

function setCached(from: string, to: TargetLang, text: string, translated: string) {
  if (serverCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = serverCache.keys().next().value;
    if (firstKey) serverCache.delete(firstKey);
  }
  serverCache.set(cacheKey(from, to, text), translated);
}

function toIsoCode(lang: "auto" | "EN" | "HI" | "MR"): "auto" | "en" | "hi" | "mr" {
  if (lang === "auto") return "auto";
  if (lang === "HI") return "hi";
  if (lang === "MR") return "mr";
  return "en";
}

function detectSourceCode(text: string): "en" | "hi" | "mr" {
  if (/[\u0900-\u097f]/.test(text)) {
    // Common Marathi vs Hindi markers
    if (/(आहे|नाही|आणि|त्यांनी|च्या|मध्ये|साठी|पासून|मराठी|महाराष्ट्र|माझी|आमचे)/.test(text)) {
      return "mr";
    }
    return "hi";
  }
  return "en";
}

function preserveOuterSpaces(original: string, translated: string): string {
  const lead = original.match(/^\s*/)?.[0] ?? "";
  const trail = original.match(/\s*$/)?.[0] ?? "";
  return `${lead}${translated.trim()}${trail}`;
}

async function translateBatchViaAi(
  items: string[],
  to: TargetLang
): Promise<{ results: string[] | null; provider: string }> {
  const targetName = to === "HI" ? "Hindi (Devanagari script)" : to === "MR" ? "Marathi (Devanagari script)" : "English";

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Translate each JSON array string accurately into ${targetName} for an Indian competitive exam (MPSC) learning app. Keep numbers, symbols, brand names like "MyPrepMaster", "MPSC", "STI", "PSI", "ASO", "MCQ", "RTI", "RTS" crisp and natural. Return ONLY a valid JSON array of translated strings of identical length.\n${JSON.stringify(items)}`;
      const res = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        contents: prompt,
      });
      const raw = res.text?.trim() || "";
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length === items.length) {
          return { results: parsed.map((x) => String(x)), provider: "Gemini AI Translator" };
        }
      }
    } catch {
      // Fallback below
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.1,
        messages: [
          {
            role: "system",
            content: `Translate each JSON array string into ${targetName} for an MPSC exam prep platform. Keep acronyms (MPSC, STI, PSI, ASO, MCQ, AI) and brand name MyPrepMaster intact. Return ONLY a JSON array of strings matching input length.`,
          },
          { role: "user", content: JSON.stringify(items) },
        ],
      });
      const raw = completion.choices[0]?.message?.content?.trim() || "";
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length === items.length) {
          return { results: parsed.map((x) => String(x)), provider: "OpenAI Translator" };
        }
      }
    } catch {
      // Fallback below
    }
  }

  return { results: null, provider: "" };
}

async function translateSingleViaPublicApi(
  text: string,
  from: "auto" | "EN" | "HI" | "MR",
  to: TargetLang
): Promise<{ translated: string; provider: string } | null> {
  const tl = toIsoCode(to);
  const sl = from === "auto" ? "auto" : toIsoCode(from);

  // 1. Standard public Google Translate single endpoint (no scraper/bypass, plain JSON GET)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text.slice(0, 1400))}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const joined = data[0]
          .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
          .join("")
          .trim();
        if (joined) {
          return { translated: joined, provider: "Neural Web Translator" };
        }
      }
    }
  } catch {
    // Fallback to MyMemory
  }

  // 2. MyMemory public API fallback (requires explicit pair)
  try {
    const detected = from === "auto" ? detectSourceCode(text) : (toIsoCode(from) as "en" | "hi" | "mr");
    if (detected !== tl) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${detected}|${tl}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json();
        const candidate = data?.responseData?.translatedText?.trim();
        if (candidate && candidate.toLowerCase() !== text.trim().toLowerCase()) {
          return { translated: candidate, provider: "MyMemory Translator" };
        }
      }
    }
  } catch {
    // Final deterministic glossary fallback
  }

  return null;
}

export interface TranslateBatchResult {
  translations: string[];
  provider: string;
}

/**
 * Translates an array of UI strings or study paragraphs cleanly across English, Hindi, and Marathi.
 */
export async function translateTexts(params: {
  texts: string[];
  from?: "auto" | "EN" | "HI" | "MR";
  to: TargetLang;
}): Promise<TranslateBatchResult> {
  const from = params.from ?? "auto";
  const to = params.to;
  const output: string[] = new Array(params.texts.length);
  const pendingIndices: number[] = [];
  const pendingTexts: string[] = [];
  let provider = "Curated MPSC Dictionary";

  for (let i = 0; i < params.texts.length; i++) {
    const raw = params.texts[i] ?? "";
    const trimmed = raw.trim();
    if (!trimmed) {
      output[i] = raw;
      continue;
    }

    const exact = getExactTranslation(raw, to);
    if (exact) {
      output[i] = exact;
      continue;
    }

    // If source is explicitly target language, return untouched
    if (from === to) {
      output[i] = raw;
      continue;
    }
    // If auto-detected English -> target EN, skip network call
    if (from === "auto" && to === "EN" && !/[\u0900-\u097f]/.test(trimmed)) {
      output[i] = raw;
      continue;
    }

    const cached = serverCache.get(cacheKey(from, to, trimmed));
    if (cached) {
      output[i] = preserveOuterSpaces(raw, cached);
      continue;
    }

    pendingIndices.push(i);
    pendingTexts.push(trimmed);
  }

  if (pendingTexts.length > 0) {
    // Prefer AI batch translation when configured (handles all pending phrases in 1 round trip)
    const aiBatch = await translateBatchViaAi(pendingTexts, to);
    if (aiBatch.results) {
      provider = aiBatch.provider;
      pendingIndices.forEach((origIdx, pIdx) => {
        const translated = aiBatch.results![pIdx] || translateLocalFallback(pendingTexts[pIdx], to);
        setCached(from, to, pendingTexts[pIdx], translated);
        output[origIdx] = preserveOuterSpaces(params.texts[origIdx], translated);
      });
    } else {
      // Batch up to 18 unique strings in ONE delimiter-joined HTTP request to prevent rate-limiting
      const uniquePending = Array.from(new Set(pendingTexts));
      const uniqueMap = new Map<string, string>();
      const DELIM = "\n¶\n";

      for (let start = 0; start < uniquePending.length; start += 18) {
        const slice = uniquePending.slice(start, start + 18);
        const canBatchJoin = slice.every((s) => !s.includes("¶") && s.length <= 280);

        if (canBatchJoin && slice.length > 1) {
          const joined = slice.join(DELIM);
          if (joined.length <= 1400) {
            const batchRes = await translateSingleViaPublicApi(joined, from, to);
            if (batchRes) {
              const parts = batchRes.translated.split(/\s*¶\s*/);
              if (parts.length === slice.length) {
                provider = batchRes.provider;
                slice.forEach((src, idx) => {
                  const candidate = parts[idx]?.trim() || src;
                  uniqueMap.set(src, candidate);
                  if (candidate.toLowerCase() !== src.toLowerCase()) {
                    setCached(from, to, src, candidate);
                  }
                });
                continue;
              }
            }
          }
        }

        // Individual fallback in small slices of 4
        for (let subStart = 0; subStart < slice.length; subStart += 4) {
          const subSlice = slice.slice(subStart, subStart + 4);
          await Promise.all(
            subSlice.map(async (txt) => {
              const apiRes = await translateSingleViaPublicApi(txt, from, to);
              if (apiRes) {
                provider = apiRes.provider;
                uniqueMap.set(txt, apiRes.translated);
                if (apiRes.translated.toLowerCase() !== txt.toLowerCase()) {
                  setCached(from, to, txt, apiRes.translated);
                }
              } else {
                const local = translateLocalFallback(txt, to);
                uniqueMap.set(txt, local);
              }
            })
          );
        }
      }

      pendingIndices.forEach((origIdx, pIdx) => {
        const src = pendingTexts[pIdx];
        const translated = uniqueMap.get(src) || translateLocalFallback(src, to);
        output[origIdx] = preserveOuterSpaces(params.texts[origIdx], translated);
      });
    }
  }

  return { translations: output, provider };
}
