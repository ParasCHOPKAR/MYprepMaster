"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type { LanguagePref } from "@/types/domain";
import { toAuthGateHref } from "@/lib/auth/redirect-gate";
import { useAppStore } from "@/stores/app-store";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  providerLabel?: string;
  links?: Array<{ label: string; href: string }>;
  disclaimer?: string;
}

const HOME_PROMPTS = [
  "What is Article 21?",
  "Who is Father of Indian Constitution?",
  "Explain Photosynthesis",
  "MPSC Group B vs Group C pattern",
  "25% of 480",
  "Compare Free, Starter, AI Coach & Pro plans",
];

const DASHBOARD_PROMPTS = [
  "What should I study today?",
  "What is Article 32 & 5 Writs?",
  "73rd Amendment & Panchayat Raj",
  "Explain RBI Repo Rate & CRR",
  "Capital of Maharashtra & Rivers",
  "25% of 480",
];

function FormattedReply({ text }: { text: string }) {
  return (
    <div className="space-y-1.5 text-xs leading-relaxed break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h3 className="text-[13px] font-extrabold text-[#7a0d27] pt-1">{children}</h3>
          ),
          h2: ({ children }) => (
            <h3 className="text-[13px] font-extrabold text-[#7a0d27] pt-1">{children}</h3>
          ),
          h3: ({ children }) => (
            <h4 className="text-[12.5px] font-extrabold text-[#7a0d27] pt-0.5">{children}</h4>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-4 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-4 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          hr: () => <hr className="border-[#eadcdf] my-2" />,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#7a0d27] pl-2.5 text-[#5a464c] italic">
              {children}
            </blockquote>
          ),
          pre: ({ children }) => (
            <pre className="p-2.5 rounded-xl bg-[#1f1216] text-[#faf6f2] text-[11px] overflow-x-auto font-mono my-1.5">
              {children}
            </pre>
          ),
          code: ({ className, children }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return <code className="font-mono text-[11px]">{children}</code>;
            }
            return (
              <code className="px-1 py-0.5 rounded bg-[#f5e9ec] text-[#7a0d27] font-mono text-[11px]">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-1.5">
              <table className="w-full text-[11px] border border-[#eadcdf] border-collapse">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-[#eadcdf] bg-[#faf6f2] px-2 py-1 text-left font-bold text-[#7a0d27]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-[#eadcdf] px-2 py-1">{children}</td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="text-[#7a0d27] underline font-semibold"
            >
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy answer"
      className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#6e5a60] hover:text-[#7a0d27]"
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-emerald-600" /> Copied
        </>
      ) : (
        <>
          <Copy className="w-3 h-3" /> Copy
        </>
      )}
    </button>
  );
}

function buildWelcomeMessage(surface: "home" | "dashboard", userName?: string): ChatMessage {
  return {
    id: "welcome",
    role: "assistant",
    providerLabel: "Smart MPSC + Knowledge AI",
    content:
      surface === "dashboard"
        ? `Hello${userName ? ` **${userName}**` : ""}! Ask me **anything** — MPSC topics, Constitutional Articles (e.g. *Article 21*), Science, World GK, Math calculations, or **"What should I study today?"** — completely free.`
        : `Welcome to **MyPrepMaster**${userName ? `, **${userName}**` : ""}! Ask me **any question** — Polity Articles, History, Geography, Science, General Knowledge, Maths calculations, or our MPSC plans!`,
    links:
      surface === "dashboard"
        ? [
            { label: "Syllabus", href: "/syllabus" },
            { label: "Practice", href: "/practice" },
          ]
        : [
            { label: "Exams Guide", href: "/exams" },
            { label: "Start Free", href: "/auth?plan=FREE" },
          ],
  };
}

function useFreeChatbot(
  surface: "home" | "dashboard",
  initialLang: LanguagePref = "BOTH",
  userName?: string
) {
  const [lang, setLang] = useState<LanguagePref>(initialLang);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(surface, userName),
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  async function sendMessage(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== "welcome")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          language: lang,
          history: nextHistory,
        }),
      });
      const data = await res.json();
      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: res.ok
          ? data.reply
          : data.error || "Unable to answer right now. Please try again.",
        providerLabel: res.ok ? data.providerLabel : undefined,
        links: res.ok ? data.links : undefined,
        disclaimer: res.ok ? data.disclaimer : undefined,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: "Network issue while contacting the assistant. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function resetChat() {
    setMessages([buildWelcomeMessage(surface, userName)]);
  }

  return {
    lang,
    setLang,
    messages,
    input,
    setInput,
    sending,
    sendMessage,
    resetChat,
  };
}

export function FreeChatbotWidget({
  surface = "home",
  initialLang = "BOTH",
  userName,
}: {
  surface?: "home" | "dashboard";
  initialLang?: LanguagePref;
  userName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const storeUser = useAppStore((s) => s.user);
  const isChatbotAuthed = Boolean(userName || storeUser);
  const {
    lang,
    setLang,
    messages,
    input,
    setInput,
    sending,
    sendMessage,
    resetChat,
  } = useFreeChatbot(surface, initialLang, userName);

  const quickPrompts = surface === "dashboard" ? DASHBOARD_PROMPTS : HOME_PROMPTS;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  return (
    <div
      className={`fixed right-4 lg:right-5 z-50 flex flex-col items-end ${
        surface === "dashboard" ? "bottom-20 lg:bottom-5" : "bottom-5"
      }`}
    >
      {open && (
        <div
          className={`mb-3 bg-white rounded-2xl border border-[#e2c9cf] shadow-2xl flex flex-col overflow-hidden transition-all ${
            expanded
              ? "w-[calc(100vw-2rem)] sm:w-[560px] h-[640px]"
              : "w-[calc(100vw-2rem)] sm:w-[410px] h-[540px]"
          } ${
            surface === "dashboard"
              ? "max-h-[calc(100dvh-7.5rem)] lg:max-h-[84vh]"
              : "max-h-[calc(100dvh-6rem)]"
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#7a0d27] to-[#56081b] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white border-2 border-[#e5b339] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                <Image
                  src="/images/chatbot-mascot.webp"
                  alt="MyPrepMaster AI Mascot"
                  width={36}
                  height={36}
                  className="w-9 h-9 object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">MyPrepMaster AI Chat</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#e5b339] text-[#2b1016] text-[9px] font-extrabold uppercase">
                    FREE
                  </span>
                </div>
                <div className="text-[10px] text-[#f5dce2] truncate">
                  Smart ChatGPT-style assistant for every question
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div className="flex items-center bg-black/20 rounded-lg p-0.5 text-[10px] font-bold" data-no-translate="true">
                {(["EN", "HI", "MR", "BOTH"] as LanguagePref[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`px-1.5 py-0.5 rounded ${
                      lang === l ? "bg-[#e5b339] text-[#2b1016]" : "text-white/80 hover:text-white"
                    }`}
                  >
                    {l === "MR" ? "मर" : l === "HI" ? "हिं" : l === "BOTH" ? "ALL" : "EN"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? "Compact size" : "Expand chat"}
                aria-label="Toggle chat size"
                className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
              >
                {expanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={resetChat}
                title="New chat"
                aria-label="New chat"
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chatbot"
                aria-label="Close chatbot"
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#faf6f2]"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                    m.role === "user"
                      ? "bg-[#7a0d27] text-white rounded-br-xs"
                      : "bg-white border border-[#eadcdf] text-[#1f1216] rounded-bl-xs"
                  }`}
                >
                  {m.role === "assistant" && m.providerLabel && (
                    <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#f5ebee]">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7a0d27]">
                        <Image
                          src="/images/chatbot-mascot.webp"
                          alt=""
                          width={18}
                          height={18}
                          className="w-4.5 h-4.5 object-contain shrink-0"
                        />
                        {m.providerLabel}
                      </span>
                      <CopyButton text={m.content} />
                    </div>
                  )}

                  {m.role === "user" ? (
                    <div className="text-xs leading-relaxed break-words">{m.content}</div>
                  ) : (
                    <FormattedReply text={m.content} />
                  )}

                  {m.links && m.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-[#f0e4e7]">
                      {m.links.map((lk) => (
                        <Link
                          key={lk.href + lk.label}
                          href={toAuthGateHref(lk.href, isChatbotAuthed)}
                          onClick={() => setOpen(false)}
                          className="text-[10px] font-bold px-2 py-1 rounded-md bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] hover:bg-[#7a0d27] hover:text-white transition-colors"
                        >
                          {lk.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                {m.disclaimer && (
                  <div className="text-[9px] text-[#7a646b] mt-1 px-1 max-w-[90%]">
                    {m.disclaimer}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-start">
                <div className="bg-white border border-[#eadcdf] rounded-2xl px-3.5 py-2 text-xs text-[#6e5a60]">
                  Searching &amp; thinking...
                </div>
              </div>
            )}

            {/* Quick Starter Chips */}
            {messages.length <= 2 && (
              <div className="pt-1 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#6e5a60]">
                  Try asking:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.slice(0, 4).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendMessage(p)}
                      className="text-[11px] text-left px-2.5 py-1 rounded-lg bg-white border border-[#e3cdd2] text-[#5c1627] hover:border-[#7a0d27] hover:bg-[#fdf2f4] transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-[#eadcdf] flex items-center gap-2 shrink-0"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything (e.g. Article 21, Photosynthesis, 25% of 480)..."
              className="flex-1 px-3 py-2 rounded-xl border border-[#dec7cc] text-xs focus:outline-none focus:border-[#7a0d27]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send question"
              className="w-9 h-9 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Mascot Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Free AI Chatbot" : "Open Free AI Chatbot"}
        title={open ? "Close AI Assistant" : "Ask MyPrepMaster AI"}
        className="group relative flex items-center justify-center w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-full bg-white/95 border-2 border-[#e5b339] shadow-[0_12px_28px_rgba(122,13,39,0.35)] hover:shadow-[0_18px_36px_rgba(122,13,39,0.5)] -translate-y-0.5 hover:-translate-y-2 hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer"
      >
        <Image
          src="/images/chatbot-mascot.webp"
          alt="MyPrepMaster AI Mascot"
          width={76}
          height={76}
          className="w-12 h-12 sm:w-16 sm:h-16 object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-105"
        />
        {open ? (
          <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#7a0d27] border-2 border-white text-white flex items-center justify-center shadow-md">
            <X className="w-3.5 h-3.5" />
          </span>
        ) : (
          <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#e5b339] opacity-80" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#e5b339] border-2 border-[#7a0d27]" />
          </span>
        )}
      </button>
    </div>
  );
}

export function DashboardFreeChatbotCard({
  userName,
  initialLang = "BOTH",
}: {
  userName?: string;
  initialLang?: LanguagePref;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const storeUser = useAppStore((s) => s.user);
  const isChatbotAuthed = Boolean(userName || storeUser);
  const {
    lang,
    setLang,
    messages,
    input,
    setInput,
    sending,
    sendMessage,
    resetChat,
  } = useFreeChatbot("dashboard", initialLang, userName);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  return (
    <div className="bg-white rounded-2xl border border-[#eadcdf] shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-[#7a0d27] to-[#56081b] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white border-2 border-[#e5b339] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
            <Image
              src="/images/chatbot-mascot.webp"
              alt="MyPrepMaster AI Mascot"
              width={40}
              height={40}
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold">Free AI Study &amp; Knowledge Chatbot</h2>
              <span className="px-2 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase">
                FREE FOR ALL PLANS
              </span>
            </div>
            <p className="text-[11px] text-[#f5dce2]">
              Ask any question on MPSC topics, Constitutional Articles, Science, General Knowledge, Maths, or your schedule.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-black/20 rounded-lg p-0.5 text-[11px] font-bold" data-no-translate="true">
            {(["EN", "HI", "MR", "BOTH"] as LanguagePref[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2 py-0.5 rounded ${
                  lang === l ? "bg-[#e5b339] text-[#2b1016]" : "text-white/80 hover:text-white"
                }`}
              >
                {l === "MR" ? "मराठी" : l === "HI" ? "हिंदी" : l === "BOTH" ? "ALL" : "EN"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={resetChat}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold"
          >
            New Chat
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {DASHBOARD_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[#faf6f2] border border-[#e5ced3] text-[#5c1627] hover:border-[#7a0d27] hover:bg-[#fdf2f4] transition-colors font-medium"
            >
              {p}
            </button>
          ))}
        </div>

        <div
          ref={scrollRef}
          className="h-80 overflow-y-auto rounded-xl bg-[#faf6f2] border border-[#f0e4e7] p-3.5 space-y-3"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                  m.role === "user"
                    ? "bg-[#7a0d27] text-white rounded-br-xs"
                    : "bg-white border border-[#eadcdf] text-[#1f1216] rounded-bl-xs"
                }`}
              >
                {m.role === "assistant" && m.providerLabel && (
                  <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#f5ebee]">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7a0d27]">
                      <Image
                        src="/images/chatbot-mascot.webp"
                        alt=""
                        width={18}
                        height={18}
                        className="w-4.5 h-4.5 object-contain shrink-0"
                      />
                      {m.providerLabel}
                    </span>
                    <CopyButton text={m.content} />
                  </div>
                )}

                {m.role === "user" ? (
                  <div className="text-xs leading-relaxed break-words">{m.content}</div>
                ) : (
                  <FormattedReply text={m.content} />
                )}

                {m.links && m.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-[#f0e4e7]">
                    {m.links.map((lk) => (
                      <Link
                        key={lk.href + lk.label}
                        href={toAuthGateHref(lk.href, isChatbotAuthed)}
                        className="text-[10px] font-bold px-2 py-1 rounded-md bg-[#fdf2f4] border border-[#e7c5ce] text-[#7a0d27] hover:bg-[#7a0d27] hover:text-white transition-colors"
                      >
                        {lk.label} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="text-xs text-[#6e5a60] px-2">Searching &amp; generating answer...</div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything — Article 21, Father of Constitution, Photosynthesis, 25% of 480..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#dec7cc] text-xs focus:outline-none focus:border-[#7a0d27]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] disabled:opacity-50 text-white text-xs font-bold shrink-0 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            Ask Free
          </button>
        </form>
      </div>
    </div>
  );
}
