"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2, ExternalLink } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { Bookmark as BookmarkType } from "@/types/domain";

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setBookmarks(d.bookmarks || []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function removeBookmark(id: string) {
    await fetch(`/api/bookmarks?id=${id}`, { method: "DELETE" });
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }

  const visible =
    filter === "ALL" ? bookmarks : bookmarks.filter((b) => b.itemType === filter);

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Saved Bookmarks</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Quickly revisit bookmarked topics, PYQs, practice questions, and current affairs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["ALL", "TOPIC", "PYQ", "QUESTION", "CURRENT_AFFAIRS"].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                filter === t
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              {t.replace("_", " ")}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No bookmarks saved in this category yet.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {visible.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <Badge tone="blue">{b.itemType}</Badge>
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5 pt-1">
                    <Bookmark className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{b.title}</span>
                  </div>
                  {b.subtitle && <div className="text-xs text-slate-500">{b.subtitle}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {b.href && (
                    <Link
                      href={b.href}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-700"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  <button
                    onClick={() => removeBookmark(b.id)}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
