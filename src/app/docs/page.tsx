import fs from "fs";
import path from "path";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { SiteBreadcrumb } from "@/components/layout/SiteBreadcrumb";

const DOC_FILES = [
  { id: "00-MASTER-PLAN-AND-ARCHITECTURE.md", title: "00. Master Plan & Architecture" },
  { id: "01-MODULES-SPECIFICATION-PART1.md", title: "01. Modules Specification (Part 1: Modules 1–12)" },
  { id: "02-MODULES-SPECIFICATION-PART2.md", title: "02. Modules Specification (Part 2: Modules 13–25)" },
  { id: "03-DATABASE-AND-API-CONTRACT.md", title: "03. Database Schema & API Contract" },
  { id: "04-QA-DEPLOYMENT-AND-CHECKLIST.md", title: "04. QA, Deployment & Acceptance Checklist" },
];

export default async function DocsPage({
  searchParams,
}: {
  searchParams: Promise<{ file?: string }>;
}) {
  const sp = await searchParams;
  const activeFile =
    DOC_FILES.find((d) => d.id === sp.file)?.id || DOC_FILES[0].id;
  const fullPath = path.join(process.cwd(), "docs", activeFile);
  const content = fs.existsSync(fullPath)
    ? fs.readFileSync(fullPath, "utf-8")
    : "Documentation file not found.";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-slate-950 text-white min-h-16 h-auto py-2.5 px-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <span className="text-slate-600">|</span>
          <span className="font-bold text-sm">MPSC MASTER — Complete Project Documentation</span>
        </div>
        <Link
          href="/dashboard"
          className="text-xs bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg font-semibold"
        >
          Open App
        </Link>
      </header>

      <div className="max-w-7xl mx-auto px-6 pt-5">
        <SiteBreadcrumb pathname="/docs" />
      </div>

      <div className="max-w-7xl mx-auto p-3.5 sm:p-6 grid lg:grid-cols-4 gap-4 sm:gap-6">
        <aside className="bg-white rounded-2xl border border-slate-200 p-4 h-fit space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase px-2 pb-2">
            Zero-to-Last Blueprint Docs
          </div>
          {DOC_FILES.map((doc) => (
            <Link
              key={doc.id}
              href={`/docs?file=${doc.id}`}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
                activeFile === doc.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>{doc.title}</span>
            </Link>
          ))}
        </aside>

        <main className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 lg:p-8 shadow-sm">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
            {content}
          </pre>
        </main>
      </div>
    </div>
  );
}
