export type MasterExamStageFilter =
  | "ALL"
  | "PRELIMS"
  | "MAINS_P1"
  | "MAINS_P2";

export interface MasterSubjectOverview {
  id: string;
  nameEn: string;
  nameMr: string;
  href: string;
  stages: MasterExamStageFilter[];
  stageBadge: string;
  standardAndMarks: string;
  chapterSummary: string;
  highlights: string[];
}

export const MPSC_COMBINED_EXAM_SCHEME = [
  {
    stage: "Combined Prelims (Group B & Group C — Separate Exams)",
    papersAndMarks: "1 Objective Paper • 100 Questions • 100 Marks • 60 Minutes • 1/4 Negative Marking",
    standard: "Degree (General Knowledge & Aptitude)",
    subjectsCovered:
      "History, Geography, Indian Polity, Economy, General Science, Environment basics, Current Affairs, Arithmetic & Reasoning",
  },
  {
    stage: "Mains Paper 1 (Common Language Paper — Group B & C)",
    papersAndMarks: "100 Questions • 200 Marks (Marathi 50Q/100M + English 50Q/100M) • 60 Minutes",
    standard: "Marathi: Class 12 | English: Degree",
    subjectsCovered: "Marathi Grammar & Comprehension + English Grammar, Vocabulary & Comprehension",
  },
  {
    stage: "Mains Paper 2 (GS + Post-Specific — Group B & C)",
    papersAndMarks: "100 Questions • 200 Marks • 60 Minutes",
    standard: "Degree + Post-Specific Notification Rules",
    subjectsCovered:
      "Polity & Governance (RTI 2005, MH RTS 2015), History, Geography, Economy (+ STI GST/Tax), Science & Tech (ICT/GIS/Drones/Remote Sensing), Environment, Current Affairs, Maths/Reasoning & Cadre Acts (PSI/Tax Asst/Excise/AMVI)",
  },
];

export const MPSC_ALL_11_SUBJECTS: MasterSubjectOverview[] = [
  {
    id: "polity",
    nameEn: "Indian Polity, Constitution & Governance",
    nameMr: "भारतीय राज्यघटना व राज्यशास्त्र",
    href: "/polity",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Paper 2",
    standardAndMarks: "High-weightage core in Prelims & Mains Paper 2 (incl. RTI 2005 & RTS 2015)",
    chapterSummary: "6 Units • 30 Chapters",
    highlights: [
      "Fundamental Rights (Art. 12–35), DPSP & Fundamental Duties",
      "Parliament, President, PM, SC & Maharashtra Legislature / Bombay HC",
      "73rd & 74th Amendments & Maharashtra Zilla Parishad / Panchayat Raj",
      "RTI Act 2005, Maharashtra RTS Act 2015 & Constitutional Bodies",
    ],
  },
  {
    id: "history",
    nameEn: "Modern History (India & Maharashtra)",
    nameMr: "आधुनिक भारत व महाराष्ट्राचा इतिहास",
    href: "/history",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Paper 2",
    standardAndMarks: "Core Prelims & Mains Paper 2 (1885–1947 Social/Economic Awakening)",
    chapterSummary: "10 Prelims Units (26 Ch) + 6 Mains Units (29 Ch)",
    highlights: [
      "Establishment of British Rule & Revolt of 1857 in India and Maharashtra",
      "19 Maharashtra Social Reformers (Phule, Shahu Maharaj, Ambedkar, Tilak, Agarkar, Karve)",
      "Indian National Congress, Gandhian Era, Revolutionary & Samyukta Maharashtra",
      "Historic Newspapers, Institutions & 1757–1947 Chronology",
    ],
  },
  {
    id: "geography",
    nameEn: "Physical, World, Indian & Maharashtra Geography",
    nameMr: "भूगोल (महाराष्ट्र, भारत व जग)",
    href: "/geography",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Paper 2",
    standardAndMarks: "Special Maharashtra focus in Prelims; Physical & Human Geo in Mains P2",
    chapterSummary: "9 Prelims Units (40 Ch) + 8 Mains Units (32 Ch)",
    highlights: [
      "Maharashtra Physiography, Konkan, Sahyadri & Mountain Passes (Ghats)",
      "Godavari, Krishna, Tapi, Bhima & West-flowing River Systems",
      "Monsoon Climate, Regur Soil, Agro-Climatic Zones & Major Crops",
      "10 Interactive Maharashtra Map Drill Layers + Remote Sensing & GIS links",
    ],
  },
  {
    id: "economy",
    nameEn: "Indian Economy, Maharashtra Economy & STI Taxation",
    nameMr: "भारतीय व महाराष्ट्राची अर्थव्यवस्था",
    href: "/economy",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains P2 + STI Special",
    standardAndMarks: "Prelims Economy/Govt Finance + Mains Macro/MH Economy + STI GST Focus",
    chapterSummary: "11 Prelims Units (44 Ch) + 10 Mains/STI Units (40 Ch)",
    highlights: [
      "National Income, 5-Year Plans, NITI Aayog & 1991 LPG Reforms",
      "RBI Monetary Policy (Repo/CRR/SLR), Banking, NABARD & SEBI",
      "Union/MH Budget Deficits (FRBM), Finance Commission & 13 Key Formulas",
      "STI Post-Specific Module: CGST, SGST, IGST, ITC & GST Council (Ch 37–40)",
    ],
  },
  {
    id: "science",
    nameEn: "General Science & Technology",
    nameMr: "सामान्य विज्ञान व तंत्रज्ञान",
    href: "/science",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Paper 2 Tech",
    standardAndMarks: "Physics, Chemistry, Botany, Zoology, Hygiene + Mains ICT/GIS/Drones",
    chapterSummary: "6 Pillars • 56 Chapters (46 Prelims + 10 Mains Tech)",
    highlights: [
      "Physics (10 Ch), Chemistry (10 Ch), Botany (8 Ch), Zoology (10 Ch) & Hygiene (8 Ch)",
      "Mains Sci-Tech (10 Ch): ICT, Remote Sensing, Aerial & Drone Photography & GIS",
      "ISRO Space Missions, Biotechnology, Renewable Energy & Emerging Tech",
      "Interactive pH/Temp/Ohm Lab, 8-Week Plan & 5-MCQ Mini Test",
    ],
  },
  {
    id: "environment",
    nameEn: "Environment and Ecology",
    nameMr: "पर्यावरण आणि परिसंस्था",
    href: "/environment",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Integrated Prelims + Group B/C Mains",
    standardAndMarks: "Explicit Group B Mains heading; linked via Geo/Science/CA in Prelims & Group C",
    chapterSummary: "8 Sections • 49 Chapters",
    highlights: [
      "Ecology, Food Chains, Biogeochemical Cycles & Biodiversity Hotspots",
      "Pollution Control, Climate Change, Montreal/Kyoto/Paris Protocols",
      "Indian Environmental Acts (1972, 1974, 1980, 1981, 1986, 2002, NGT 2010)",
      "Maharashtra Tiger Reserves, National Parks & Ramsar Wetlands (Lonar/Thane Creek)",
    ],
  },
  {
    id: "current_affairs",
    nameEn: "Current Affairs (Maharashtra, India & World)",
    nameMr: "चालू घडामोडी (महाराष्ट्र, राष्ट्रीय व आंतरराष्ट्रीय)",
    href: "/current-affairs",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Paper 2",
    standardAndMarks: "World, India & Maharashtra; recommended rolling 12–18 month archive",
    chapterSummary: "6 Pillars • 36 Study Areas + Live Feed",
    highlights: [
      "Maharashtra Govt Decisions, Schemes (6-Point Checklist), State Budget & Survey",
      "National Schemes, Union Budget, RBI/ISRO Updates, Awards & Appointments",
      "International Summits (G20/BRICS/UN), Defence, Disasters & Global Indices",
      "Live Bilingual Feed + 10-Field Daily Note Builder & 10 Official Portals",
    ],
  },
  {
    id: "maths",
    nameEn: "Mathematics and Arithmetic",
    nameMr: "अंकगणित व संख्याशास्त्र",
    href: "/aptitude",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Mental Ability",
    standardAndMarks: "Fast-scoring numerical accuracy in Prelims & Mains Paper 2",
    chapterSummary: "18 Chapters + Formula Lab",
    highlights: [
      "Number System, LCM/HCF, BODMAS, Average & Percentage",
      "Profit-Loss & Discount, Simple & Compound Interest, Ratio & Partnership",
      "Time-Work-Pipes, Time-Speed-Distance-Trains-Boats & 2D/3D Mensuration",
      "Permutation/Probability Basics & Data Interpretation (Tables/Bar/Pie)",
    ],
  },
  {
    id: "reasoning",
    nameEn: "Intelligence Test & Logical Reasoning",
    nameMr: "बुद्धिमत्ता चाचणी व तार्किक विश्लेषण",
    href: "/aptitude",
    stages: ["PRELIMS", "MAINS_P2"],
    stageBadge: "Prelims + Mains Mental Ability",
    standardAndMarks: "Critical reasoning, speed & puzzle accuracy in Prelims & Mains P2",
    chapterSummary: "16 Chapters + Clocks/Rank Solver",
    highlights: [
      "Number/Alphabet Series, Coding–Decoding, Blood Relations & Direction Sense",
      "Sitting Arrangement, Ranking, Venn Diagrams & Syllogism",
      "Clocks |30H − 5.5M|, Calendars, Cubes/Dice & Non-Verbal Images",
      "Statement–Conclusion, Data Sufficiency & Decision Making",
    ],
  },
  {
    id: "english",
    nameEn: "English Grammar and Language",
    nameMr: "इंग्रजी व्याकरण व भाषा",
    href: "/english",
    stages: ["MAINS_P1"],
    stageBadge: "Mains Paper 1 (50 Q / 100 M)",
    standardAndMarks: "Degree Standard • Mains Paper 1 alongside Marathi (vital for STI/ASO/PSI & Group C)",
    chapterSummary: "3 Parts • 26 Bilingual Chapters",
    highlights: [
      "Part A Grammar (15 Ch): Parts of Speech, Tenses, Voice, Speech, Clauses, Modals",
      "Part B Vocabulary (6 Ch): Synonyms, Antonyms, Idioms, OWS, Phrasal Verbs",
      "Part C Comprehension (5 Ch): Error Spotting, Improvement, Para-jumbles, Cloze",
      "Bilingual Marathi Notes, Flashcard Deck & 30-Day Timetable",
    ],
  },
  {
    id: "marathi",
    nameEn: "Marathi Grammar and Language",
    nameMr: "मराठी व्याकरण व भाषा",
    href: "/marathi",
    stages: ["MAINS_P1"],
    stageBadge: "Mains Paper 1 (50 Q / 100 M)",
    standardAndMarks: "Class 12 Standard • Mains Paper 1 alongside English",
    chapterSummary: "4 Parts • 28 Chapters (270+ Subtopics)",
    highlights: [
      "भाग अ (18 Ch): वर्णविचार, शब्दांच्या जाती, काळ, विभक्ती, प्रयोग, समास, संधी, शुद्धलेखन",
      "भाग ब (5 Ch): समानार्थी, विरुद्धार्थी, एक शब्द, अनेकार्थी व शब्दनिर्मिती",
      "भाग क व ड (5 Ch): म्हणी, वाक्प्रचार, उतारा आकलन, वाक्यशुद्धी व भाषिक उपयोग",
      "संधी/समास Lab, Flashcards, Wrong-Answer Notebook & 30-Day Plan",
    ],
  },
];
