"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRightLeft, Check, Copy, Languages, Loader2, X } from "lucide-react";
import { APP_LANG_STORAGE_KEY, useAppStore } from "@/stores/app-store";
import {
  getExactTranslation,
  LANGUAGE_OPTIONS,
  translateLocalFallback,
  type TargetLang,
} from "@/lib/i18n/translations";
import { cn } from "@/lib/utils/format";
import type { LanguagePref } from "@/types/domain";

const CLIENT_CACHE_KEY = "mpsc_tr_cache_v2";
const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "CODE",
  "PRE",
  "SVG",
  "PATH",
  "INPUT",
  "TEXTAREA",
  "SELECT",
  "OPTION",
]);

function loadClientCache(): Map<string, string> {
  const map = new Map<string, string>();
  try {
    const raw = window.sessionStorage.getItem(CLIENT_CACHE_KEY);
    if (!raw) return map;
    const entries = JSON.parse(raw) as Array<[string, string]>;
    if (Array.isArray(entries)) {
      for (const [k, v] of entries.slice(-1000)) {
        map.set(k, v);
      }
    }
  } catch {
    // Ignore storage failures
  }
  return map;
}

function saveClientCache(map: Map<string, string>) {
  try {
    const entries = Array.from(map.entries()).slice(-1000);
    window.sessionStorage.setItem(CLIENT_CACHE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage failures
  }
}

function shouldSkipElement(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (curr.getAttribute("data-no-translate") === "true") return true;
    if (curr.classList?.contains("font-mono")) return true;
    curr = curr.parentElement;
  }
  return false;
}

function isTranslatableText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return false;
  // Pure digits, symbols, timecodes, or URLs need no translation
  if (/^[\d\s.,:%+\-*/•|()\[\]\/—–°₹$#@!?&]+$/.test(trimmed)) return false;
  if (/^(https?:\/\/|\/[a-z0-9\-/]+)/i.test(trimmed)) return false;
  return true;
}

/**
 * Software-wide automatic DOM text translator + interactive tri-lingual modal.
 * Translates UI strings & dynamic content seamlessly across English, Hindi & Marathi.
 */
export function SoftwareTranslator() {
  const { lang, setLang, translatorOpen, setTranslatorOpen } = useAppStore();
  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const writtenByUsMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const clientCacheRef = useRef<Map<string, string> | null>(null);
  const pendingNodesRef = useRef<Set<Text>>(new Set());
  const debounceTimerRef = useRef<number | null>(null);
  const flushingRef = useRef(false);
  const isWritingRef = useRef(false);

  // Hydrate stored language once on mount
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const stored = window.localStorage.getItem(APP_LANG_STORAGE_KEY);
        if (stored === "EN" || stored === "HI" || stored === "MR" || stored === "BOTH") {
          setLang(stored, { persistUser: false });
        }
      } catch {
        // Ignore
      }
      clientCacheRef.current = loadClientCache();
    });
  }, [setLang]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const origMap = originalTextMapRef.current;
    const writtenMap = writtenByUsMapRef.current;
    if (!clientCacheRef.current) clientCacheRef.current = loadClientCache();
    const clientCache = clientCacheRef.current;

    const targetLang: TargetLang | null = lang === "HI" ? "HI" : lang === "MR" ? "MR" : null;

    function restoreAll() {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;
      isWritingRef.current = true;
      try {
        while (node) {
          const orig = origMap.get(node);
          if (orig !== undefined && node.nodeValue === writtenMap.get(node)) {
            node.nodeValue = orig;
            writtenMap.delete(node);
          }
          node = walker.nextNode() as Text | null;
        }
      } finally {
        isWritingRef.current = false;
      }
    }

    if (!targetLang) {
      restoreAll();
      return;
    }

    const activeTarget: TargetLang = targetLang;
    let disposed = false;

    async function flushPendingBatch() {
      if (disposed) return;
      if (flushingRef.current) {
        scheduleFlush();
        return;
      }
      const nodes = Array.from(pendingNodesRef.current);
      pendingNodesRef.current.clear();
      if (nodes.length === 0) return;

      flushingRef.current = true;
      try {
        const uniqueSources: string[] = [];
        const uniqueSet = new Set<string>();
        const nodeSourceMap = new Map<Text, string>();

        for (const node of nodes) {
          if (!node.isConnected) continue;
          const orig = origMap.get(node);
          if (!orig) continue;
          const key = `${activeTarget}:${orig.trim()}`;
          const cached = clientCache.get(key);
          if (cached && cached.trim().toLowerCase() !== orig.trim().toLowerCase()) {
            const lead = orig.match(/^\s*/)?.[0] ?? "";
            const trail = orig.match(/\s*$/)?.[0] ?? "";
            const finalTxt = `${lead}${cached}${trail}`;
            isWritingRef.current = true;
            node.nodeValue = finalTxt;
            writtenMap.set(node, finalTxt);
            isWritingRef.current = false;
            continue;
          }
          nodeSourceMap.set(node, orig);
          const trimmed = orig.trim();
          if (!uniqueSet.has(trimmed)) {
            uniqueSet.add(trimmed);
            uniqueSources.push(trimmed);
          }
        }

        if (uniqueSources.length === 0) return;

        // Process in chunks of 36 phrases max per API request
        for (let start = 0; start < uniqueSources.length; start += 36) {
          if (disposed) return;
          const chunk = uniqueSources.slice(start, start + 36);
          try {
            const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ texts: chunk, from: "auto", to: activeTarget }),
            });
            if (!res.ok) continue;
            const data = await res.json();
            const translatedChunk: string[] = data.translations || [];
            chunk.forEach((src, i) => {
              const candidate = translatedChunk[i] || translateLocalFallback(src, activeTarget);
              if (candidate && candidate.trim().toLowerCase() !== src.trim().toLowerCase()) {
                clientCache.set(`${activeTarget}:${src}`, candidate);
              }
            });
            saveClientCache(clientCache);

            if (disposed) return;
            isWritingRef.current = true;
            try {
              nodeSourceMap.forEach((orig, node) => {
                if (!node.isConnected) return;
                const tr =
                  clientCache.get(`${activeTarget}:${orig.trim()}`) ||
                  translateLocalFallback(orig, activeTarget);
                if (tr && tr.trim().toLowerCase() !== orig.trim().toLowerCase()) {
                  const lead = orig.match(/^\s*/)?.[0] ?? "";
                  const trail = orig.match(/\s*$/)?.[0] ?? "";
                  const finalTxt = `${lead}${tr.trim()}${trail}`;
                  node.nodeValue = finalTxt;
                  writtenMap.set(node, finalTxt);
                }
              });
            } finally {
              isWritingRef.current = false;
            }
          } catch {
            isWritingRef.current = true;
            try {
              nodeSourceMap.forEach((orig, node) => {
                if (!node.isConnected) return;
                const local = translateLocalFallback(orig, activeTarget);
                if (local !== orig) {
                  node.nodeValue = local;
                  writtenMap.set(node, local);
                }
              });
            } finally {
              isWritingRef.current = false;
            }
          }
        }
      } finally {
        flushingRef.current = false;
        if (!disposed && pendingNodesRef.current.size > 0) {
          scheduleFlush();
        }
      }
    }

    function enqueueSubtree(root: Node) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;
      while (node) {
        processTextNode(node);
        node = walker.nextNode() as Text | null;
      }
    }

    function processTextNode(node: Text) {
      if (shouldSkipElement(node.parentElement)) return;
      const currentVal = node.nodeValue ?? "";
      if (!isTranslatableText(currentVal)) return;

      const lastWritten = writtenMap.get(node);
      if (lastWritten !== undefined && currentVal === lastWritten) {
        // Already translated to current value; check if cached target matches activeTarget
        const orig = origMap.get(node);
        if (orig) {
          const exact = getExactTranslation(orig, activeTarget);
          const cached = exact ?? clientCache.get(`${activeTarget}:${orig.trim()}`);
          if (cached) {
            const lead = orig.match(/^\s*/)?.[0] ?? "";
            const trail = orig.match(/\s*$/)?.[0] ?? "";
            const desired = exact ?? `${lead}${cached}${trail}`;
            if (desired !== currentVal) {
              isWritingRef.current = true;
              node.nodeValue = desired;
              writtenMap.set(node, desired);
              isWritingRef.current = false;
            }
            return;
          }
          pendingNodesRef.current.add(node);
          return;
        }
      }

      // First visit or React updated the text node cleanly
      origMap.set(node, currentVal);

      // Instant O(1) curated UI/MPSC dictionary translation
      const exact = getExactTranslation(currentVal, activeTarget);
      if (exact) {
        isWritingRef.current = true;
        node.nodeValue = exact;
        writtenMap.set(node, exact);
        isWritingRef.current = false;
        return;
      }

      const cached = clientCache.get(`${activeTarget}:${currentVal.trim()}`);
      if (cached) {
        const lead = currentVal.match(/^\s*/)?.[0] ?? "";
        const trail = currentVal.match(/\s*$/)?.[0] ?? "";
        const finalTxt = `${lead}${cached}${trail}`;
        isWritingRef.current = true;
        node.nodeValue = finalTxt;
        writtenMap.set(node, finalTxt);
        isWritingRef.current = false;
        return;
      }

      // Queue for debounced neural/glossary translation
      pendingNodesRef.current.add(node);
    }

    function scheduleFlush() {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        flushPendingBatch();
      }, 110);
    }

    enqueueSubtree(document.body);
    scheduleFlush();

    // Extra settle rescans ensure async-fetched React dashboard/analytics cards never miss translation
    const settleTimer1 = window.setTimeout(() => {
      if (!disposed) {
        enqueueSubtree(document.body);
        scheduleFlush();
      }
    }, 450);
    const settleTimer2 = window.setTimeout(() => {
      if (!disposed) {
        enqueueSubtree(document.body);
        scheduleFlush();
      }
    }, 1300);

    const observer = new MutationObserver((mutations) => {
      if (isWritingRef.current || disposed) return;
      let sawWork = false;
      for (const m of mutations) {
        if (m.type === "characterData" && m.target.nodeType === Node.TEXT_NODE) {
          processTextNode(m.target as Text);
          sawWork = true;
        } else if (m.type === "childList") {
          m.addedNodes.forEach((n) => {
            if (n.nodeType === Node.TEXT_NODE) {
              processTextNode(n as Text);
              sawWork = true;
            } else if (n.nodeType === Node.ELEMENT_NODE) {
              enqueueSubtree(n);
              sawWork = true;
            }
          });
        }
      }
      if (sawWork) scheduleFlush();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      disposed = true;
      observer.disconnect();
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [lang]);

  return (
    <QuickTranslatorModal open={translatorOpen} onClose={() => setTranslatorOpen(false)} />
  );
}

/**
 * Compact header bar language selector (`EN | हिंदी | मराठी | ALL`) or clean navbar dropdown + Translator trigger.
 */
export function LanguageSwitcher({
  compact = false,
  showTranslatorButton = true,
  variant = "pills",
}: {
  compact?: boolean;
  showTranslatorButton?: boolean;
  variant?: "pills" | "dropdown";
}) {
  const { lang, setLang, setTranslatorOpen } = useAppStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen]);

  const currentOpt =
    LANGUAGE_OPTIONS.find((o) => o.code === lang) ?? LANGUAGE_OPTIONS[0];

  if (variant === "dropdown") {
    return (
      <div className="relative shrink-0" ref={dropRef} data-no-translate="true">
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          aria-expanded={dropdownOpen}
          aria-label="Select Interface Language"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#eadcdf] bg-[#faf6f2] hover:bg-[#fdf2f4] hover:border-[#d6aeb8] text-[#7a0d27] text-xs font-bold transition whitespace-nowrap"
        >
          <Languages className="w-3.5 h-3.5 shrink-0" />
          <span>{currentOpt.short}</span>
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1rem)] rounded-2xl bg-white border border-[#eadcdf] shadow-xl p-1.5 z-50">
            <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6e5a60]">
              Interface Language
            </div>
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setLang(opt.code as LanguagePref);
                  setDropdownOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition",
                  lang === opt.code
                    ? "bg-[#7a0d27] text-white"
                    : "text-[#2b171c] hover:bg-[#fdf2f4] hover:text-[#7a0d27]"
                )}
              >
                <span>{opt.label}</span>
                {lang === opt.code && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            ))}
            {showTranslatorButton && (
              <div className="border-t border-[#f0e4e7] mt-1.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setTranslatorOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-[#7a0d27] hover:bg-[#fdf2f4]"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  Open Text Translator
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 shrink-0" data-no-translate="true">
      <div
        className={cn(
          "flex items-center gap-0.5 bg-[#faf6f2] rounded-xl border border-[#eadcdf]",
          compact ? "p-0.5" : "p-1"
        )}
        role="group"
        aria-label="Language Switcher"
      >
        <Languages className="hidden sm:inline w-3.5 h-3.5 text-[#7a0d27] ml-1 mr-0.5 shrink-0" />
        {LANGUAGE_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            title={opt.label}
            onClick={() => setLang(opt.code as LanguagePref)}
            className={cn(
              "rounded-lg font-bold transition-colors whitespace-nowrap",
              compact ? "px-1.5 sm:px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs",
              lang === opt.code
                ? "bg-[#7a0d27] text-white shadow-2xs"
                : "text-[#5e3942] hover:text-[#7a0d27]"
            )}
          >
            {opt.short}
          </button>
        ))}
      </div>
      {showTranslatorButton && (
        <button
          type="button"
          onClick={() => setTranslatorOpen(true)}
          title="Open Hindi / English / Marathi Text Translator"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-[#eadcdf] bg-white hover:bg-[#fdf2f4] text-[#7a0d27] text-xs font-bold transition shrink-0"
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Translate</span>
        </button>
      )}
    </div>
  );
}

/**
 * Interactive Tri-Lingual MPSC Translator Modal (English <-> Hindi <-> Marathi)
 */
export function QuickTranslatorModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [sourceText, setSourceText] = useState("");
  const [sourceLang, setSourceLang] = useState<"auto" | TargetLang>("auto");
  const [targetMode, setTargetMode] = useState<TargetLang | "TRIPLE">("TRIPLE");
  const [singleResult, setSingleResult] = useState("");
  const [tripleResult, setTripleResult] = useState<{ en: string; hi: string; mr: string } | null>(
    null
  );
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string>("");

  if (!open) return null;

  async function runTranslate(e: React.FormEvent) {
    e.preventDefault();
    if (!sourceText.trim()) return;
    setBusy(true);
    setSingleResult("");
    setTripleResult(null);

    try {
      if (targetMode === "TRIPLE") {
        const [rEn, rHi, rMr] = await Promise.all(
          (["EN", "HI", "MR"] as const).map((to) =>
            fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: sourceText, from: sourceLang, to }),
            }).then((r) => r.json())
          )
        );
        setTripleResult({
          en: rEn.translatedText || sourceText,
          hi: rHi.translatedText || sourceText,
          mr: rMr.translatedText || sourceText,
        });
        setProvider(rHi.provider || rMr.provider || "MPSC Translator");
      } else {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: sourceText, from: sourceLang, to: targetMode }),
        });
        const data = await res.json();
        setSingleResult(data.translatedText || "");
        setProvider(data.provider || "MPSC Translator");
      }
    } finally {
      setBusy(false);
    }
  }

  function copyValue(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1600);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      data-no-translate="true"
    >
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#eadcdf] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
        <div className="bg-gradient-to-r from-[#7a0d27] to-[#4c0717] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Languages className="w-5 h-5 text-[#e5b339] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold truncate">
                MPSC Trilingual Translator (English • हिंदी • मराठी)
              </h2>
              <p className="text-[11px] text-[#f4d7de] truncate">
                Translate notes, articles, questions, or syllabus passages across all 3 languages.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close translator"
            className="p-1.5 rounded-lg hover:bg-white/15 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={runTranslate} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">From Language</span>
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value as "auto" | TargetLang)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="auto">Auto-Detect</option>
                <option value="EN">English</option>
                <option value="HI">हिंदी (Hindi)</option>
                <option value="MR">मराठी (Marathi)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Translate To</span>
              <select
                value={targetMode}
                onChange={(e) => setTargetMode(e.target.value as TargetLang | "TRIPLE")}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="TRIPLE">All 3 Side-by-Side (English + हिंदी + मराठी)</option>
                <option value="HI">हिंदी (Hindi)</option>
                <option value="MR">मराठी (Marathi)</option>
                <option value="EN">English</option>
              </select>
            </label>
          </div>

          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            rows={3}
            required
            placeholder="Type or paste any MPSC topic, constitutional article, MCQ, or sentence..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#7a0d27]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                "Article 21 protects right to life and personal liberty.",
                "भारतीय राज्यघटनेतील मूलभूत हक्क",
                "महाराष्ट्राचा भूगोल आणि नद्या",
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setSourceText(sample)}
                  className="text-[10px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                >
                  {sample.slice(0, 34)}...
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold flex items-center gap-1.5"
            >
              {busy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Translating...
                </>
              ) : (
                <>
                  <ArrowRightLeft className="w-3.5 h-3.5" /> Translate Now
                </>
              )}
            </button>
          </div>

          {singleResult && (
            <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Translated Output • {provider}</span>
                <button
                  type="button"
                  onClick={() => copyValue("single", singleResult)}
                  className="inline-flex items-center gap-1 text-[#7a0d27] font-semibold"
                >
                  {copiedKey === "single" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedKey === "single" ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="text-sm font-medium text-slate-900 leading-relaxed">
                {singleResult}
              </div>
            </div>
          )}

          {tripleResult && (
            <div className="grid sm:grid-cols-3 gap-2.5">
              {(
                [
                  { key: "en", label: "English", text: tripleResult.en },
                  { key: "hi", label: "हिंदी (Hindi)", text: tripleResult.hi },
                  { key: "mr", label: "मराठी (Marathi)", text: tripleResult.mr },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-[#7a0d27]">{item.label}</span>
                    <button
                      type="button"
                      onClick={() => copyValue(item.key, item.text)}
                      className="text-slate-500 hover:text-[#7a0d27]"
                      title="Copy"
                    >
                      {copiedKey === item.key ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="text-xs text-slate-900 leading-relaxed">{item.text}</div>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

/**
 * Lightweight client trigger button to open the live Trilingual Software Translator modal
 * from server-rendered surfaces such as the homepage feature strip.
 */
export function OpenTranslatorButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const { setTranslatorOpen } = useAppStore();
  return (
    <button
      type="button"
      onClick={() => setTranslatorOpen(true)}
      className={className}
    >
      {children}
    </button>
  );
}
