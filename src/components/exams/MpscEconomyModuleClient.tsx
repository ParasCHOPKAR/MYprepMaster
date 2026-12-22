"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  ExternalLink,
  IndianRupee,
  Landmark,
  Receipt,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  ECONOMY_FORMULAS_AND_TERMS,
  ECONOMY_TIMELINE_EVENTS,
  ECONOMY_WEEKLY_TIMETABLE,
  KEY_ECONOMIC_INSTITUTIONS,
  MAINS_ECONOMY_UNITS,
  OFFICIAL_ECONOMY_SCOPE,
  PRELIMS_ECONOMY_UNITS,
  PRELIMS_VS_MAINS_ECONOMY,
  type EconomyUnit,
} from "@/lib/content/mpsc-economy-syllabus";

type EconomyTab = "prelims" | "mains" | "lab" | "formulas" | "strategy";

function filterEconomyUnits(units: EconomyUnit[], q: string): EconomyUnit[] {
  if (!q) return units;
  return units
    .map((u) => ({
      ...u,
      chapters: u.chapters.filter(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          ch.topics.some((t) => t.toLowerCase().includes(q)) ||
          u.title.toLowerCase().includes(q)
      ),
    }))
    .filter((u) => u.chapters.length > 0);
}

export function MpscEconomyModuleClient({
  isLoggedIn = false,
}: {
  isLoggedIn?: boolean;
}) {
  const [tab, setTab] = useState<EconomyTab>("prelims");
  const [query, setQuery] = useState("");

  // Interactive Lab 1: RBI Monetary Policy & Banking Simulator
  const [repoRate, setRepoRate] = useState(6.5);
  const [crr, setCrr] = useState(4.5);
  const [slr, setSlr] = useState(18);
  const [depositBase] = useState(1000); // Rs Crore illustration

  // Interactive Lab 2: GST & Input Tax Credit (ITC) Simulator
  const [supplyMode, setSupplyMode] = useState<"intra" | "inter">("intra");
  const [taxableValue, setTaxableValue] = useState(10000);
  const [gstSlab, setGstSlab] = useState<5 | 12 | 18 | 28>(18);
  const [inputItc, setInputItc] = useState(900);

  // Interactive Lab 3: Government Budget Deficit Explorer (Rs Lakh Cr)
  const [revExp, setRevExp] = useState(37);
  const [capExp, setCapExp] = useState(11);
  const [revRec, setRevRec] = useState(31);
  const [nonDebtCapRec, setNonDebtCapRec] = useState(1);
  const [interestPay, setInterestPay] = useState(11);

  const q = query.trim().toLowerCase();
  const filteredPrelims = filterEconomyUnits(PRELIMS_ECONOMY_UNITS, q);
  const filteredMains = filterEconomyUnits(MAINS_ECONOMY_UNITS, q);
  const filteredFormulas = ECONOMY_FORMULAS_AND_TERMS.filter(
    (f) =>
      !q ||
      f.term.toLowerCase().includes(q) ||
      f.definition.toLowerCase().includes(q)
  );
  const filteredInstitutions = KEY_ECONOMIC_INSTITUTIONS.filter(
    (i) =>
      !q ||
      i.institution.toLowerCase().includes(q) ||
      i.role.toLowerCase().includes(q)
  );

  // Derived Monetary Simulator values
  const reserveBlockedPct = Math.min(90, crr + slr);
  const lendableShare = Math.max(0, 100 - reserveBlockedPct);
  const lendableRs = Math.round((depositBase * lendableShare) / 100);
  const policyStance =
    repoRate >= 6.5 || crr >= 4.5
      ? "Tight / Hawkish (Curbs inflation, makes loans costlier & slows liquidity)"
      : "Accommodative / Dovish (Boosts liquidity, lowers EMI/loan rates & supports growth)";

  // Derived GST values
  const grossGst = Math.round((taxableValue * gstSlab) / 100);
  const cgstAmt = supplyMode === "intra" ? Math.round(grossGst / 2) : 0;
  const sgstAmt = supplyMode === "intra" ? Math.round(grossGst / 2) : 0;
  const igstAmt = supplyMode === "inter" ? grossGst : 0;
  const netCashGst = Math.max(0, grossGst - Math.max(0, inputItc));

  // Derived Deficit values
  const totalExp = revExp + capExp;
  const revenueDeficit = revExp - revRec;
  const fiscalDeficit = totalExp - (revRec + nonDebtCapRec);
  const primaryDeficit = fiscalDeficit - interestPay;

  return (
    <div className="space-y-6">
      {/* 1. Official Economy Scope Overview */}
      <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7a0d27]">
              Official MPSC Group B, Group C &amp; STI Syllabus Scope
            </span>
            <h2 className="text-xl font-extrabold text-[#1f1216] mt-0.5">
              Indian Economy &amp; Maharashtra Economy (44 Prelims + 40 Mains/STI Chapters)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={isLoggedIn ? "/study/top_eco_rbi" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#7a0d27] hover:bg-[#5e091e] text-white text-xs font-bold"
            >
              Study RBI &amp; Monetary Policy →
            </Link>
            <Link
              href={isLoggedIn ? "/study/top_eco_gst" : "/syllabus"}
              className="px-3.5 py-2 rounded-xl bg-[#e5b339] hover:bg-[#d49a24] text-[#2b1016] text-xs font-bold"
            >
              Study Fiscal Policy &amp; GST →
            </Link>
            <Link
              href="/practice"
              className="px-3.5 py-2 rounded-xl border border-[#d8b8c0] text-[#7a0d27] hover:bg-[#fdf2f4] text-xs font-bold"
            >
              Practise Economy MCQs
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-[#eadcdf] rounded-xl overflow-hidden">
            <thead className="bg-[#faf6f2] text-[#7a0d27]">
              <tr>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Exam Stage</th>
                <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Official Economy Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1e5e8]">
              {OFFICIAL_ECONOMY_SCOPE.stages.map((st) => (
                <tr key={st.examStage}>
                  <td className="p-3 font-bold text-[#1f1216]">{st.examStage}</td>
                  <td className="p-3 text-[#4b383d]">{st.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#faf6f2] border border-[#eadcdf] space-y-2">
            <div className="text-xs font-bold text-[#7a0d27]">
              12 Organised Economy Sections
            </div>
            <div className="flex flex-wrap gap-1.5">
              {OFFICIAL_ECONOMY_SCOPE.majorSections.map((sec) => (
                <span
                  key={sec}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#e3cfd4] text-[11px] font-semibold text-[#3f2a30]"
                >
                  {sec}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#fff8e6] border border-[#f2d68b] space-y-2">
            <div className="text-xs font-bold text-[#6e4c06] flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Curriculum Note &amp; Official Economic Portals
            </div>
            <p className="text-xs text-[#5d420c] leading-relaxed">
              {OFFICIAL_ECONOMY_SCOPE.curriculumNote}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {OFFICIAL_ECONOMY_SCOPE.officialReferences.map((ref) => (
                <a
                  key={ref.url}
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7a0d27] hover:underline"
                >
                  {ref.label} <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Tabs + Live Search Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "prelims", label: "Prelims: 11 Units (44 Ch)", icon: BookOpen },
              { id: "mains", label: "Mains (36 Ch) + STI GST (4 Ch)", icon: Receipt },
              { id: "lab", label: "Interactive Lab (RBI, GST & Budget)", icon: SlidersHorizontal },
              { id: "formulas", label: "13 Formulas & 10 Institutions", icon: Calculator },
              { id: "strategy", label: "Prelims vs Mains & 10-Week Plan", icon: Clock },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  tab === item.id
                    ? "bg-[#7a0d27] text-white shadow-sm"
                    : "bg-white border border-[#e3cfd4] text-[#5e2937] hover:bg-[#fdf2f4]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {(tab === "prelims" || tab === "mains" || tab === "formulas") && (
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#8a6a73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter GST, Repo, NABARD, GSDP..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#e3cfd4] text-xs focus:outline-none focus:ring-2 focus:ring-[#7a0d27]/25"
            />
          </div>
        )}
      </div>

      {/* TAB 1: PRELIMS 11 UNITS (44 CHAPTERS) */}
      {tab === "prelims" && (
        <div className="space-y-4">
          <div className="bg-[#fdf4f6] border border-[#ebd2d8] rounded-xl px-4 py-3 text-xs text-[#4b232d] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>MPSC Group B + Group C Prelims Economy:</strong> Degree Level &bull; Objective
              MCQ &bull; Official focus: {OFFICIAL_ECONOMY_SCOPE.prelimsOfficialTopics.join(" | ")}
            </span>
            <span className="font-bold text-[#7a0d27]">
              Showing {filteredPrelims.reduce((acc, u) => acc + u.chapters.length, 0)} of 44 Chapters
            </span>
          </div>

          {filteredPrelims.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6d4f58]">
              No Prelims Economy chapters match &ldquo;{query}&rdquo;. Clear the filter to view all 44 chapters.
            </div>
          ) : (
            filteredPrelims.map((unit) => (
              <div
                key={unit.unitNo}
                className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#7a0d27]">{unit.title}</h3>
                  <span className="text-[11px] font-bold text-[#6e4e57]">
                    {unit.chapters.length} Chapters
                  </span>
                </div>
                <div className="divide-y divide-[#f3e8eb]">
                  {unit.chapters.map((ch) => (
                    <div key={ch.chapterNo} className="p-4 sm:px-5 space-y-2">
                      <div className="text-sm font-bold text-[#1f1216]">{ch.title}</div>
                      <ul className="grid sm:grid-cols-2 gap-1.5">
                        {ch.topics.map((t) => (
                          <li
                            key={t}
                            className="text-xs text-[#4a373c] flex items-start gap-1.5 leading-relaxed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: MAINS (36 CH) + STI POST-SPECIFIC MODULE (4 CH) */}
      {tab === "mains" && (
        <div className="space-y-4">
          <div className="bg-[#fdf4f6] border border-[#ebd2d8] rounded-xl px-4 py-3 text-xs text-[#4b232d] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Group B &amp; Group C Mains Paper 2 + STI Taxation:</strong> 9 Core Mains Units
              (Ch 1–36) + <strong>Unit 10 STI Post-Specific GST &amp; Tax Module (Ch 37–40)</strong>.
            </span>
            <span className="font-bold text-[#7a0d27]">
              Showing {filteredMains.reduce((acc, u) => acc + u.chapters.length, 0)} of 40 Chapters
            </span>
          </div>

          {filteredMains.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-8 text-center text-xs text-[#6d4f58]">
              No Mains or STI chapters match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredMains.map((unit) => (
              <div
                key={unit.unitNo}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm ${
                  unit.isStiSpecial ? "border-[#e5b339] ring-1 ring-[#e5b339]/40" : "border-[#eadcdf]"
                }`}
              >
                <div
                  className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                    unit.isStiSpecial
                      ? "bg-[#fff8e6] border-[#f2d68b]"
                      : "bg-[#faf6f2] border-[#eadcdf]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-[#7a0d27]">{unit.title}</h3>
                    {unit.isStiSpecial && (
                      <span className="px-2 py-0.5 rounded-full bg-[#e5b339] text-[#2b1016] text-[10px] font-extrabold uppercase">
                        STI Notification-Mapped
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-[#6e4e57]">
                    {unit.chapters.length} Chapters
                  </span>
                </div>
                <div className="divide-y divide-[#f3e8eb]">
                  {unit.chapters.map((ch) => (
                    <div key={ch.chapterNo} className="p-4 sm:px-5 space-y-2">
                      <div className="text-sm font-bold text-[#1f1216]">{ch.title}</div>
                      <ul className="grid sm:grid-cols-2 gap-1.5">
                        {ch.topics.map((t) => (
                          <li
                            key={t}
                            className="text-xs text-[#4a373c] flex items-start gap-1.5 leading-relaxed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#7a0d27] shrink-0 mt-0.5" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: INTERACTIVE ECONOMY LAB (RBI MONETARY + GST CALCULATOR + BUDGET DEFICIT + TIMELINE) */}
      {tab === "lab" && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-5">
            {/* 3A. RBI Monetary Policy & Reserve Ratio Simulator */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-[#7a0d27]">
                <Landmark className="w-4 h-4" />
                <h3 className="text-sm font-extrabold">
                  1. RBI Monetary Policy &amp; Banking Liquidity Simulator
                </h3>
              </div>
              <p className="text-xs text-[#5d4249]">
                Adjust Repo Rate, CRR &amp; SLR to see how commercial banks&apos; lendable pool per{" "}
                <strong>Rs {depositBase} Cr</strong> deposit responds (illustration).
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>Repo Rate (Policy Rate)</span>
                    <span className="text-[#7a0d27]">{repoRate.toFixed(2)}%</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={9}
                    step={0.25}
                    value={repoRate}
                    onChange={(e) => setRepoRate(Number(e.target.value))}
                    className="w-full accent-[#7a0d27]"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>CRR (Cash with RBI — 0% interest)</span>
                    <span className="text-[#7a0d27]">{crr.toFixed(2)}%</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={10}
                    step={0.25}
                    value={crr}
                    onChange={(e) => setCrr(Number(e.target.value))}
                    className="w-full accent-[#7a0d27]"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>SLR (Liquid G-Secs/Gold held by Bank)</span>
                    <span className="text-[#7a0d27]">{slr.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={25}
                    step={0.5}
                    value={slr}
                    onChange={(e) => setSlr(Number(e.target.value))}
                    className="w-full accent-[#7a0d27]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="text-[11px] font-semibold text-[#6e4e57]">
                    Blocked Reserves (CRR+SLR)
                  </div>
                  <div className="text-base font-extrabold text-[#7a0d27]">
                    {reserveBlockedPct.toFixed(2)}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8]">
                  <div className="text-[11px] font-semibold text-[#6e4e57]">
                    Lendable Credit Pool
                  </div>
                  <div className="text-base font-extrabold text-[#1f1216]">
                    Rs {lendableRs} Cr ({lendableShare.toFixed(1)}%)
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#fff8e6] border border-[#f2d68b] text-xs text-[#5d420c]">
                <strong>MPC Transmission:</strong> {policyStance}
              </div>
            </div>

            {/* 3B. GST Learning & Input Tax Credit (ITC) Calculator */}
            <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-[#7a0d27]">
                <Receipt className="w-4 h-4" />
                <h3 className="text-sm font-extrabold">
                  2. STI GST Learning Tool (CGST / SGST / IGST &amp; ITC)
                </h3>
              </div>
              <p className="text-xs text-[#5d4249]">
                Compare <strong>Intra-State</strong> (e.g., Pune → Nagpur: 50% CGST + 50% SGST) vs{" "}
                <strong>Inter-State</strong> (e.g., Mumbai → Delhi: 100% IGST) supply &amp; Input Tax
                Credit.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSupplyMode("intra")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    supplyMode === "intra"
                      ? "bg-[#7a0d27] text-white"
                      : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
                  }`}
                >
                  Intra-State (CGST + SGST)
                </button>
                <button
                  type="button"
                  onClick={() => setSupplyMode("inter")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    supplyMode === "inter"
                      ? "bg-[#7a0d27] text-white"
                      : "bg-[#faf6f2] border border-[#e3cfd4] text-[#5e2937]"
                  }`}
                >
                  Inter-State (IGST)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Taxable Value (Rs)</span>
                  <input
                    type="number"
                    min={0}
                    value={taxableValue}
                    onChange={(e) => setTaxableValue(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">GST Slab (%)</span>
                  <select
                    value={gstSlab}
                    onChange={(e) => setGstSlab(Number(e.target.value) as 5 | 12 | 18 | 28)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4] bg-white"
                  >
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18%</option>
                    <option value={28}>28%</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-[#4b383d]">Input ITC (Rs)</span>
                  <input
                    type="number"
                    min={0}
                    value={inputItc}
                    onChange={(e) => setInputItc(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="text-[10px] text-[#6e4e57]">CGST</div>
                  <div className="font-extrabold text-[#1f1216]">Rs {cgstAmt}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="text-[10px] text-[#6e4e57]">SGST</div>
                  <div className="font-extrabold text-[#1f1216]">Rs {sgstAmt}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                  <div className="text-[10px] text-[#6e4e57]">IGST</div>
                  <div className="font-extrabold text-[#1f1216]">Rs {igstAmt}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8]">
                  <div className="text-[10px] text-[#7a0d27] font-bold">Net Cash Tax</div>
                  <div className="font-extrabold text-[#7a0d27]">Rs {netCashGst}</div>
                </div>
              </div>
              <div className="text-[11px] text-[#5d4249]">
                Output Tax: <strong>Rs {grossGst}</strong> &minus; Input Tax Credit (Rs {inputItc}) ={" "}
                <strong>Rs {netCashGst}</strong> net payable in Cash Ledger.
              </div>
            </div>
          </div>

          {/* 3C. Budget Deficit Formula Explorer */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-[#7a0d27]">
              <IndianRupee className="w-4 h-4" />
              <h3 className="text-sm font-extrabold">
                3. Union / State Budget Deficit Explorer (Illustrative Figures in Rs Lakh Crore)
              </h3>
            </div>

            <div className="grid sm:grid-cols-5 gap-3 text-xs">
              {[
                { label: "Revenue Exp.", val: revExp, set: setRevExp },
                { label: "Capital Exp.", val: capExp, set: setCapExp },
                { label: "Revenue Receipts", val: revRec, set: setRevRec },
                { label: "Non-debt Cap. Rec.", val: nonDebtCapRec, set: setNonDebtCapRec },
                { label: "Interest Payments", val: interestPay, set: setInterestPay },
              ].map((fld) => (
                <label key={fld.label} className="space-y-1">
                  <span className="font-bold text-[#4b383d]">{fld.label}</span>
                  <input
                    type="number"
                    min={0}
                    value={fld.val}
                    onChange={(e) => fld.set(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3cfd4]"
                  />
                </label>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#faf6f2] border border-[#eadcdf]">
                <div className="font-bold text-[#7a0d27]">Revenue Deficit</div>
                <div className="text-lg font-extrabold text-[#1f1216] mt-0.5">
                  Rs {revenueDeficit} L Cr
                </div>
                <div className="text-[11px] text-[#5d4249] mt-1">
                  = Revenue Exp ({revExp}) &minus; Revenue Receipts ({revRec})
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#fdf4f6] border border-[#ebd2d8]">
                <div className="font-bold text-[#7a0d27]">Fiscal Deficit (Total Borrowing)</div>
                <div className="text-lg font-extrabold text-[#1f1216] mt-0.5">
                  Rs {fiscalDeficit} L Cr
                </div>
                <div className="text-[11px] text-[#5d4249] mt-1">
                  = Total Exp ({totalExp}) &minus; (Rev Rec + Non-debt Cap Rec = {revRec + nonDebtCapRec})
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#fff8e6] border border-[#f2d68b]">
                <div className="font-bold text-[#6e4c06]">Primary Deficit</div>
                <div className="text-lg font-extrabold text-[#1f1216] mt-0.5">
                  Rs {primaryDeficit} L Cr
                </div>
                <div className="text-[11px] text-[#5d420c] mt-1">
                  = Fiscal Deficit ({fiscalDeficit}) &minus; Interest Payments ({interestPay})
                </div>
              </div>
            </div>
          </div>

          {/* 3D. Milestone Timeline 1935–2017 */}
          <div className="bg-white rounded-2xl border border-[#eadcdf] p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-[#7a0d27]">
              Key Indian Economic &amp; Institutional Milestones (1935–2017)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ECONOMY_TIMELINE_EVENTS.map((ev) => (
                <div
                  key={`${ev.year}-${ev.event.slice(0, 12)}`}
                  className="p-3 rounded-xl bg-[#faf6f2] border border-[#eadcdf] flex items-start gap-2.5 text-xs"
                >
                  <span className="px-2 py-0.5 rounded-md bg-[#7a0d27] text-white font-extrabold shrink-0">
                    {ev.year}
                  </span>
                  <span className="text-[#3f2a30] leading-relaxed">{ev.event}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 13 FORMULAS & 10 KEY ECONOMIC INSTITUTIONS */}
      {tab === "formulas" && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                13 Essential Economic Formulas &amp; Concepts
              </h3>
            </div>
            <div className="divide-y divide-[#f3e8eb]">
              {filteredFormulas.map((item) => (
                <div key={item.term} className="p-3.5 text-xs">
                  <div className="font-extrabold text-[#1f1216]">{item.term}</div>
                  <div className="text-[#4a373c] mt-0.5">{item.definition}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#7a0d27]" />
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                10 Key Economic &amp; Financial Institutions
              </h3>
            </div>
            <div className="divide-y divide-[#f3e8eb]">
              {filteredInstitutions.map((item) => (
                <div key={item.institution} className="p-3.5 text-xs">
                  <div className="font-extrabold text-[#1f1216]">{item.institution}</div>
                  <div className="text-[#4a373c] mt-0.5">{item.role}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PRELIMS VS MAINS COMPARISON & 10-WEEK PLAN */}
      {tab === "strategy" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                Prelims vs Mains Comparison across 12 Core Economy Topics
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Topic</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Prelims Focus</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Mains Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {PRELIMS_VS_MAINS_ECONOMY.map((row) => (
                    <tr key={row.topic}>
                      <td className="p-3 font-bold text-[#1f1216]">{row.topic}</td>
                      <td className="p-3 text-[#4a373c]">{row.prelims}</td>
                      <td className="p-3 text-[#4a373c]">{row.mains}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#eadcdf] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-[#faf6f2] border-b border-[#eadcdf]">
              <h3 className="text-sm font-extrabold text-[#7a0d27]">
                10-Week MPSC Economy Study Plan (Prelims + STI + Mains)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#fdf8f9] text-[#7a0d27]">
                  <tr>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Week</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Chapters</th>
                    <th className="p-3 text-left font-bold border-b border-[#eadcdf]">Study Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3e8eb]">
                  {ECONOMY_WEEKLY_TIMETABLE.map((row) => (
                    <tr key={row.week}>
                      <td className="p-3 font-extrabold text-[#7a0d27]">{row.week}</td>
                      <td className="p-3 font-bold text-[#1f1216]">{row.chapters}</td>
                      <td className="p-3 text-[#4a373c]">{row.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
