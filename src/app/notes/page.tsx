"use client";

import { useEffect, useState } from "react";
import { FileText, Search, Trash2, Plus } from "lucide-react";
import { StudentShell } from "@/components/layout/StudentShell";
import { Badge } from "@/components/ui/Badge";
import type { LanguagePref, StudentNote, Subject } from "@/types/domain";

export default function PersonalNotesPage() {
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("ALL");
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [newSubId, setNewSubId] = useState("sub_polity");
  const [language, setLanguage] = useState<LanguagePref>("BOTH");

  async function loadNotes() {
    const q = new URLSearchParams({
      subjectId,
      ...(search ? { q: search } : {}),
    });
    const res = await fetch(`/api/notes?${q.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setNotes(d.notes || []);
      setSubjects(d.subjects || []);
    }
  }

  useEffect(() => {
    let active = true;
    const q = new URLSearchParams({ subjectId });
    fetch(`/api/notes?${q.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setNotes(d.notes || []);
        setSubjects(d.subjects || []);
      });
    return () => {
      active = false;
    };
  }, [subjectId]);

  async function createNote(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        content,
        subjectId: newSubId,
        language,
      }),
    });
    if (res.ok) {
      setTitle("");
      setContent("");
      loadNotes();
    }
  }

  async function deleteNote(id: string) {
    await fetch(`/api/notes?id=${id}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Private Personal Notes</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Your bilingual personal notes are strictly private to your student account.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Create Note */}
          <form
            onSubmit={createNote}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit"
          >
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-blue-700" /> Add Private Note
            </h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Note title (English or मराठी)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={newSubId}
              onChange={(e) => setNewSubId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameEn}
                </option>
              ))}
            </select>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguagePref)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="BOTH">English + मराठी + हिंदी</option>
              <option value="EN">English</option>
              <option value="HI">हिंदी</option>
              <option value="MR">मराठी</option>
            </select>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              rows={5}
              placeholder="Write mnemonics, constitutional articles, or revision takeaways..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Save Private Note
            </button>
          </form>

          {/* Notes List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadNotes()}
                  placeholder="Search your notes..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="ALL">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn}
                  </option>
                ))}
              </select>
              <button
                onClick={loadNotes}
                className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold"
              >
                Search
              </button>
            </div>

            {notes.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                No personal notes found.
              </div>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-blue-700" />
                        {n.title}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge tone="slate">{n.language}</Badge>
                        <span className="text-[11px] text-slate-400">
                          Updated {n.updatedAt.slice(0, 10)}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteNote(n.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      aria-label="Delete note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed pt-1">
                    {n.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
