export type ExamTrackFilter = "COMBINED_BC" | "GROUP_B" | "GROUP_C";

export interface PrelimsWeightageRow {
  id: string;
  subjectEn: string;
  subjectMr: string;
  href: string;
  subjectIds: string[];
  y2023: number;
  y2024: number;
  y2025: number;
  totalQuestions: number;
  weightagePct: number;
  recommendedStudyPct: number;
  priorityRank: number;
  color: string;
  trendNote: string;
  highYieldChapters: string[];
}

export interface PrelimsCoreSubjectMeta {
  subjectEn: string;
  subjectMr: string;
  href: string;
  roleNote: string;
}

export interface MainsPaperBreakdown {
  paperCode: "PAPER_1" | "PAPER_2";
  paperLabel: string;
  subjectEn: string;
  subjectMr: string;
  questions: number;
  marks: number;
  sharePct: number;
  color: string;
  href: string;
  areas: string[];
  schemeNote: string;
}

export interface PatternChangeRow {
  period: string;
  groupB: string;
  groupC: string;
  impactNote: string;
}

export interface StudyPriorityRow {
  rank: number;
  subjectId: string;
  subjectEn: string;
  subjectMr: string;
  recommendedPct: number;
  prelimsSharePct: number;
  href: string;
  color: string;
  rationale: string;
}

export interface WeightageResourceLink {
  label: string;
  description: string;
  url: string;
  isInternal?: boolean;
}

export const WEIGHTAGE_DISCLAIMER =
  "MPSC does not prescribe a fixed subject-wise question count. All Prelims counts below come from verified subject-by-subject tagging of 296 questions across the 2023, 2024, and 2025 Group C / combined papers — not invented 10-year averages. Because exam patterns changed multiple times between 2016 and 2025, older years are shown in the Pattern Evolution timeline rather than blended into misleading single averages.";

export const PRELIMS_VERIFIED_TAGGED_TOTAL = {
  y2023: 98,
  y2024: 99,
  y2025: 99,
  total: 296,
  topFiveCombinedQuestions: 241,
  topFiveCombinedPct: 81.4,
};

export const PRELIMS_CORE_SUBJECTS: PrelimsCoreSubjectMeta[] = [
  {
    subjectEn: "Marathi",
    subjectMr: "मराठी",
    href: "/marathi",
    roleNote: "Core language foundation (100 marks in Group B/C Mains Paper 1)",
  },
  {
    subjectEn: "History",
    subjectMr: "इतिहास",
    href: "/history",
    roleNote: "Modern India & Maharashtra social reform movements",
  },
  {
    subjectEn: "Geography",
    subjectMr: "भूगोल",
    href: "/geography",
    roleNote: "Maharashtra physiography, rivers, monsoon & environment",
  },
  {
    subjectEn: "Indian Polity",
    subjectMr: "भारतीय राज्यव्यवस्था",
    href: "/polity",
    roleNote: "Constitution, Articles, Governance & Panchayati Raj",
  },
  {
    subjectEn: "Economics",
    subjectMr: "अर्थशास्त्र",
    href: "/economy",
    roleNote: "Planning, Monetary/Fiscal policy, poverty & MH economy",
  },
  {
    subjectEn: "General Science",
    subjectMr: "सामान्य विज्ञान",
    href: "/science",
    roleNote: "Physics, Chemistry, Biology, Health & Applied Tech",
  },
  {
    subjectEn: "Current Affairs",
    subjectMr: "चालू घडामोडी",
    href: "/current-affairs",
    roleNote: "Maharashtra, National & International key updates",
  },
  {
    subjectEn: "Mathematics",
    subjectMr: "गणित",
    href: "/aptitude",
    roleNote: "Arithmetic speed, Percentage, Ratio, Profit & Loss",
  },
  {
    subjectEn: "Reasoning",
    subjectMr: "बुद्धिमत्ता चाचणी",
    href: "/aptitude",
    roleNote: "Logical puzzles, series, coding, data interpretation",
  },
];

export const PRELIMS_WEIGHTAGE_2023_2025: PrelimsWeightageRow[] = [
  {
    id: "aptitude",
    subjectEn: "Intelligence & Arithmetic",
    subjectMr: "गणित व बुद्धिमत्ता चाचणी",
    href: "/aptitude",
    subjectIds: ["maths", "reasoning"],
    y2023: 20,
    y2024: 20,
    y2025: 20,
    totalQuestions: 60,
    weightagePct: 20.3,
    recommendedStudyPct: 20,
    priorityRank: 1,
    color: "#7a0d27",
    trendNote: "Rock-steady 20 Qs every single year (2023, 2024, 2025)",
    highYieldChapters: [
      "Percentage, Ratio & Average",
      "Time, Speed, Work & Pipes",
      "Number Series & Coding-Decoding",
      "Sitting Arrangement & Data Interpretation",
    ],
  },
  {
    id: "economy",
    subjectEn: "Economics",
    subjectMr: "अर्थशास्त्र",
    href: "/economy",
    subjectIds: ["economy"],
    y2023: 16,
    y2024: 15,
    y2025: 18,
    totalQuestions: 49,
    weightagePct: 16.6,
    recommendedStudyPct: 15,
    priorityRank: 2,
    color: "#c26a0a",
    trendNote: "High & rising share — jumped to 18 Qs in 2025",
    highYieldChapters: [
      "Five-Year Plans & NITI Aayog",
      "RBI, Monetary Policy & Banking Reforms",
      "Union & Maharashtra Budget, GST, Public Finance",
      "Poverty, Unemployment & Human Development Indices",
    ],
  },
  {
    id: "polity",
    subjectEn: "Indian Polity",
    subjectMr: "भारतीय राज्यव्यवस्था",
    href: "/polity",
    subjectIds: ["polity"],
    y2023: 14,
    y2024: 15,
    y2025: 17,
    totalQuestions: 46,
    weightagePct: 15.5,
    recommendedStudyPct: 15,
    priorityRank: 3,
    color: "#1d4ed8",
    trendNote: "Consistent upward trend (14 → 15 → 17 Qs)",
    highYieldChapters: [
      "Preamble, Fundamental Rights (Art. 12–35) & DPSP",
      "Parliament, President, Governor & State Legislature",
      "73rd & 74th Amendments (Panchayati Raj Maharashtra)",
      "Constitutional Bodies + RTI 2005 / MH RTS Act 2015",
    ],
  },
  {
    id: "science",
    subjectEn: "General Science",
    subjectMr: "सामान्य विज्ञान",
    href: "/science",
    subjectIds: ["science"],
    y2023: 14,
    y2024: 13,
    y2025: 16,
    totalQuestions: 43,
    weightagePct: 14.5,
    recommendedStudyPct: 13,
    priorityRank: 4,
    color: "#047857",
    trendNote: "Steady core anchor — rose to 16 Qs in 2025",
    highYieldChapters: [
      "Human Anatomy, Diseases & Nutrition",
      "Plant Kingdom, Genetics & Cell Classification",
      "Optics, Electricity, Laws of Motion (Physics)",
      "Acids/Bases, Metals, Periodic Trends (Chemistry)",
    ],
  },
  {
    id: "current_affairs",
    subjectEn: "Current Affairs",
    subjectMr: "चालू घडामोडी",
    href: "/current-affairs",
    subjectIds: ["current_affairs"],
    y2023: 16,
    y2024: 15,
    y2025: 12,
    totalQuestions: 43,
    weightagePct: 14.5,
    recommendedStudyPct: 13,
    priorityRank: 5,
    color: "#6d28d9",
    trendNote: "12–16 Qs per paper across MH, National & Sports/Awards",
    highYieldChapters: [
      "Maharashtra Government Schemes & State Awards",
      "National Appointments, Summits & Science Missions",
      "Economic Survey Indicators & GI Tags",
      "Major Sports Tournaments & Books/Authors",
    ],
  },
  {
    id: "history",
    subjectEn: "History",
    subjectMr: "इतिहास",
    href: "/history",
    subjectIds: ["history"],
    y2023: 11,
    y2024: 12,
    y2025: 10,
    totalQuestions: 33,
    weightagePct: 11.1,
    recommendedStudyPct: 12,
    priorityRank: 6,
    color: "#be123c",
    trendNote: "10–12 Qs reliably — key tiebreaker for Mains & Group B cutoffs",
    highYieldChapters: [
      "Social Reformers of Maharashtra (Phule, Shahu, Ambedkar, Agarkar)",
      "1857 Uprising & Revolutionary Movements in Maharashtra",
      "Gandhian Era & Indian National Congress Sessions",
      "Peasant, Workers & Samyukta Maharashtra Movement",
    ],
  },
  {
    id: "geography",
    subjectEn: "Geography & Environment",
    subjectMr: "भूगोल व पर्यावरण",
    href: "/geography",
    subjectIds: ["geography", "environment"],
    y2023: 7,
    y2024: 9,
    y2025: 6,
    totalQuestions: 22,
    weightagePct: 7.4,
    recommendedStudyPct: 12,
    priorityRank: 7,
    color: "#0f766e",
    trendNote: "6–9 Qs in Prelims; rises in Mains Paper 2 — must not be skipped",
    highYieldChapters: [
      "Physiographic Divisions & River Basins of Maharashtra",
      "Monsoon, Soils, Minerals & Agriculture in Maharashtra",
      "Biodiversity Hotspots, National Parks & Protected Areas",
      "Climate Agreements & Environmental Legislation",
    ],
  },
];

export const MAINS_PATTERN_400_MARKS: MainsPaperBreakdown[] = [
  {
    paperCode: "PAPER_1",
    paperLabel: "Paper 1 • Language (50% of Mains)",
    subjectEn: "Marathi",
    subjectMr: "मराठी (व्याकरण, शब्दसंग्रह व आकलन)",
    questions: 50,
    marks: 100,
    sharePct: 25,
    color: "#7a0d27",
    href: "/marathi",
    areas: [
      "Marathi Grammar (व्याकरण — संधी, समास, प्रयोग, अलंकार)",
      "Marathi Vocabulary (समानार्थी, विरुद्धार्थी शब्द)",
      "Marathi Idioms & Phrases (म्हणी व वाक्प्रचार)",
      "Marathi Passage Comprehension (उताऱ्यावरील आकलन)",
    ],
    schemeNote:
      "Marathi carries 100 fixed marks (50 Qs); individual sub-topic marks are not fixed in the official scheme.",
  },
  {
    paperCode: "PAPER_1",
    paperLabel: "Paper 1 • Language (50% of Mains)",
    subjectEn: "English",
    subjectMr: "इंग्रजी (Grammar & Comprehension)",
    questions: 50,
    marks: 100,
    sharePct: 25,
    color: "#d97706",
    href: "/english",
    areas: [
      "English Grammar (Tense, Voice, Narration, Clauses, Prepositions)",
      "English Vocabulary (Synonyms, Antonyms, One-Word Substitution)",
      "English Idioms & Phrases",
      "English Reading Comprehension",
    ],
    schemeNote:
      "English carries 100 fixed marks (50 Qs); individual sub-topic marks are not fixed in the official scheme.",
  },
  {
    paperCode: "PAPER_2",
    paperLabel: "Paper 2 • General Studies & Intelligence (50% of Mains)",
    subjectEn: "General Studies & Intelligence Test",
    subjectMr: "सामान्य अध्ययन व बुद्धिमत्ता चाचणी",
    questions: 100,
    marks: 200,
    sharePct: 50,
    color: "#1d4ed8",
    href: "/exam-guide",
    areas: [
      "History (Modern India, Maharashtra History, Social Reformers)",
      "Geography (India, Maharashtra, Environment, Natural Resources)",
      "Polity (Constitution, Governance, Panchayati Raj)",
      "Economics (Indian & Maharashtra Economy, Planning, Public Finance)",
      "General Science (Physics, Chemistry, Biology, Applied Technology)",
      "Current Affairs (Maharashtra, National & International)",
      "Mathematics (Arithmetic, Statistics) & Intelligence Reasoning",
      "Maharashtra Acts: RTI Act 2005 & Maharashtra Right to Public Services Act 2015",
    ],
    schemeNote:
      "100 Questions / 200 Marks total across these syllabus areas; area-wise sub-distribution is not claimed as fixed.",
  },
];

export const MAINS_PAPER_2_SYLLABUS_AREAS = [
  {
    subject: "History",
    topics: "Modern India, Maharashtra history, social reformers",
    href: "/history",
  },
  {
    subject: "Geography",
    topics: "India, Maharashtra, environment, natural resources",
    href: "/geography",
  },
  {
    subject: "Polity",
    topics: "Constitution, governance, Panchayati Raj",
    href: "/polity",
  },
  {
    subject: "Economics",
    topics: "Indian economy, Maharashtra economy, planning",
    href: "/economy",
  },
  {
    subject: "General Science",
    topics: "Physics, Chemistry, Biology, Technology",
    href: "/science",
  },
  {
    subject: "Current Affairs",
    topics: "Maharashtra, national and international",
    href: "/current-affairs",
  },
  {
    subject: "Mathematics",
    topics: "Arithmetic, statistics",
    href: "/aptitude",
  },
  {
    subject: "Reasoning",
    topics: "Intelligence, analytical ability, comprehension",
    href: "/aptitude",
  },
  {
    subject: "Maharashtra Acts",
    topics: "RTI Act 2005 & Maharashtra Right to Public Services Act 2015",
    href: "/polity",
  },
];

export const PATTERN_EVOLUTION_2016_2025: PatternChangeRow[] = [
  {
    period: "2016–2017",
    groupB: "Older post-specific pattern (PSI / STI / ASO separate structures)",
    groupC: "Older post-wise pattern",
    impactNote: "Not directly comparable to today's combined Prelims/Mains totals.",
  },
  {
    period: "2018–2019",
    groupB: "Changes introduced in Group B Mains paper structure",
    groupC: "Older Group C pattern continued",
    impactNote: "Mains mark splits shifted across posts during transition.",
  },
  {
    period: "2020–2022",
    groupB: "Common Language Paper 1 + post-specific Paper 2 (STI/PSI/ASO)",
    groupC: "Older separate Prelims and Mains structure",
    impactNote: "Post-specific Paper 2 weights differed before common mains.",
  },
  {
    period: "2023",
    groupB: "Combined Group B Prelims + First Common Mains pattern",
    groupC: "Combined Group C Prelims + Common Mains structure",
    impactNote: "Modern comparable question-tagging baseline begins here.",
  },
  {
    period: "2024–2025",
    groupB: "Revised common Prelims and 400-mark Common Mains pattern",
    groupC: "Revised common Prelims and 400-mark Common Mains pattern",
    impactNote: "Current Group B & C non-technical scheme heading into 2026–2027.",
  },
];

export const STUDY_TIME_PRIORITY_2027: StudyPriorityRow[] = PRELIMS_WEIGHTAGE_2023_2025.map((row) => ({
  rank: row.priorityRank,
  subjectId: row.id,
  subjectEn: row.subjectEn,
  subjectMr: row.subjectMr,
  recommendedPct: row.recommendedStudyPct,
  prelimsSharePct: row.weightagePct,
  href: row.href,
  color: row.color,
  rationale:
    row.priorityRank <= 3
      ? `Core Top-3 scoring pillar (${row.weightagePct}% of tagged Prelims Qs) — protects score floor consistently.`
      : row.priorityRank <= 5
      ? `Part of the Top-5 block contributing ~81.4% of Prelims questions — high daily ROI.`
      : `Balanced allocation so History/Geography Mains weight & tiebreaker Prelims Qs stay strong.`,
}));

export const EXAM_TRACK_SUMMARIES: Record<
  ExamTrackFilter,
  {
    title: string;
    subtitle: string;
    focusCallout: string;
    archiveNote: string;
  }
> = {
  COMBINED_BC: {
    title: "Group B & Group C Combined View",
    subtitle: "Covers STI, ASO, PSI (Group B) & Clerk-Typist, Tax Asst., Industry Inspector (Group C).",
    focusCallout:
      "Both groups share a common Prelims syllabus blueprint and the 400-mark (Paper 1: Marathi 100 + English 100, Paper 2: GS & Intelligence 200) common non-technical Mains scheme.",
    archiveNote:
      "Archive coverage: Group B Mains archive covers 2017–2025; Group C verified archive includes Prelims 2021–2025 & Mains 2023–2025.",
  },
  GROUP_B: {
    title: "Group B Focus (PSI • STI • ASO)",
    subtitle: "Higher Prelims cutoff discipline + deeper Economics (STI), Polity (ASO), and Acts/Law (PSI).",
    focusCallout:
      "For Group B posts, protecting 15+ accuracy in Polity/Economics AND keeping History + Geography strong is critical because Prelims cutoffs leave zero margin.",
    archiveNote:
      "Group B Prelims archive runs 2017–2026 and Mains covers 2017–2025 across older post-specific (up to 2022) and common Mains (2023–2025).",
  },
  GROUP_C: {
    title: "Group C Focus (Clerk-Typist • Tax Asst. • Sub-Inspector)",
    subtitle: "Anchored by verified 2023–2025 tagging of 296 real Group C Prelims questions.",
    focusCallout:
      "Intelligence & Arithmetic (20.3%), Economics (16.6%), Polity (15.5%), General Science (14.5%), and Current Affairs (14.5%) formed 81.4% of the 2023–2025 Group C Prelims papers.",
    archiveNote:
      "Verified Group C question tagging spans 98 Qs (2023), 99 Qs (2024), and 99 Qs (2025) = 296 Prelims questions total; Mains archive covers 2023–2025.",
  },
};

export const VERIFIED_PYQ_RESOURCE_LINKS: WeightageResourceLink[] = [
  {
    label: "MyPrepMaster PYQ Archive & Tagging",
    description: "Practice verified MPSC Prelims & Mains previous-year questions mapped inside this app.",
    url: "/pyq",
    isInternal: true,
  },
  {
    label: "Official MPSC Portal (mpsc.gov.in)",
    description: "Authoritative notifications, official syllabus PDFs, answer keys, and exam calendars.",
    url: "https://mpsc.gov.in/",
  },
  {
    label: "MPSC Group B Prelims Archive (2017–2026)",
    description: "External repository of Group B Prelims question papers for cross-verification.",
    url: "https://previousyearquestions.app/mpsc-group-b-prelims/",
  },
  {
    label: "MPSC Group B Mains Archive (2017–2025)",
    description: "External repository covering historical post-specific and common Group B Mains papers.",
    url: "https://previousyearquestions.app/mpsc-group-b-mains/",
  },
  {
    label: "MPSC Group C Prelims & Mains Papers",
    description: "External paper archive covering Group C Prelims & common Mains sets.",
    url: "https://www.ciasacademy.com/mpsc/group-c-previous-year-question-papers/",
  },
  {
    label: "Subject-Wise Question Analysis Source (Group C)",
    description: "External subject-by-subject question tagging reference for Group C papers.",
    url: "https://learnwithanil.in/mpsc-group-c/papers/",
  },
];
