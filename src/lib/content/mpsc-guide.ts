export interface GuidePostCard {
  name: string;
  nameMr: string;
  code: string;
  department: string;
  work: string;
}

export interface GroupCCadreRow {
  post: string;
  department: string;
  qualification: string;
  mainsExtraFocus?: string;
}

export interface EligibilityProfile {
  id: string;
  label: string;
  group: "GROUP_B" | "GROUP_C";
  typicalEducation: string;
  additionalConditions: string;
  requiresGraduation: boolean;
  requiresTyping: boolean;
  requiresPhysical: boolean;
  technicalNote?: string;
}

export const OFFICIAL_MPSC_LINKS = {
  mainPortal: "https://mpsc.gov.in",
  onlineApplication: "https://mpsconline.gov.in",
};

export const GROUP_COMPARISON_ROWS = [
  {
    feature: "General nature",
    groupB: "Supervisory, administrative and inspection roles",
    groupC: "Clerical, technical, inspection and field roles",
  },
  {
    feature: "Departments",
    groupB: "Taxation, police, Secretariat administration and allied services",
    groupC: "Revenue, finance, industries, health, agriculture, engineering & other departments",
  },
  {
    feature: "Recruitment mode",
    groupB: "Combined examination for notified non-gazetted posts",
    groupC: "Combined examination for notified cadres (separate advertisement)",
  },
  {
    feature: "Qualification",
    groupB: "Usually graduation; post-specific conditions apply",
    groupC: "Varies by cadre: graduation, diploma, typing or technical qualifications",
  },
  {
    feature: "Selection stages",
    groupB: "Prelims (screening), Mains (400 marks) + PSI physical/medical where prescribed",
    groupC: "Prelims (screening), Mains (400 marks) + typing/skill/physical where prescribed",
  },
];

export const GROUP_B_POSTS: GuidePostCard[] = [
  {
    name: "State Tax Inspector (STI)",
    nameMr: "राज्य कर निरीक्षक (STI)",
    code: "STI",
    department: "Maharashtra State Tax Department",
    work: "Tax administration, GST-related departmental work, verification, inspection and revenue responsibilities.",
  },
  {
    name: "Assistant Section Officer (ASO)",
    nameMr: "सहायक कक्ष अधिकारी (ASO)",
    code: "ASO",
    department: "Government Secretariat (Mantralaya) & notified offices",
    work: "Government files, drafting, noting, policy coordination and Secretariat administration.",
  },
  {
    name: "Police Sub-Inspector (PSI)",
    nameMr: "पोलीस उपनिरीक्षक (PSI)",
    code: "PSI",
    department: "Maharashtra Police (Home Department)",
    work: "Police station administration, investigation, law & order and uniformed field duties.",
  },
];

export const GROUP_C_CADRES: GroupCCadreRow[] = [
  {
    post: "Tax Assistant",
    department: "Finance / State Tax",
    qualification: "Graduation + prescribed typing (Marathi 30 / English 40 WPM)",
    mainsExtraFocus: "Bookkeeping, accounting, journal, ledger, trial balance, balance sheet & taxation",
  },
  {
    post: "Clerk-Typist",
    department: "Secretariat & district government offices",
    qualification: "Graduation + prescribed typing certification (GCC-TBC)",
    mainsExtraFocus: "Computer knowledge, office administration & typing requirements",
  },
  {
    post: "Technical Assistant",
    department: "Insurance Directorate",
    qualification: "Graduation / notified qualification",
    mainsExtraFocus: "Insurance concepts, insurance administration & financial markets",
  },
  {
    post: "Industry Inspector",
    department: "Industries Department",
    qualification: "Prescribed graduation / engineering diploma as notified",
    mainsExtraFocus: "Industrial development, MSMEs, industrial policy & factory laws",
  },
  {
    post: "Sub-Inspector, State Excise",
    department: "State Excise Department",
    qualification: "Graduation + physical standards",
    mainsExtraFocus: "Maharashtra prohibition & excise legislation and excise administration",
  },
  {
    post: "Assistant Motor Vehicle Inspector (AMVI)",
    department: "Motor Vehicle Department",
    qualification: "Automobile / Mechanical Engineering qualification + driving licence",
    mainsExtraFocus: "Automobile & mechanical engineering, vehicle systems & motor vehicle laws",
  },
  {
    post: "Talathi / Village Revenue Officer",
    department: "Revenue Department",
    qualification: "Graduation / notified requirements",
    mainsExtraFocus: "Revenue administration, land records & revenue rules where notified",
  },
  {
    post: "Senior Clerk / Record Keeper",
    department: "Various departments",
    qualification: "Graduation + notified conditions",
  },
  {
    post: "Supply Inspector",
    department: "Food & Civil Supplies",
    qualification: "Graduation / notified conditions",
  },
  {
    post: "Tribal Development Inspector",
    department: "Tribal Development",
    qualification: "Graduation / notified conditions",
  },
  {
    post: "Investigator",
    department: "Planning / Statistical work",
    qualification: "Prescribed statistics / mathematics / economics degree",
  },
  {
    post: "Assistant Fisheries Development Officer",
    department: "Fisheries Department",
    qualification: "Prescribed fisheries / life-science qualification",
  },
  {
    post: "Junior Skill, Employment & Guidance Officer",
    department: "Skill & Employment",
    qualification: "Graduation / notified conditions",
  },
  {
    post: "Junior Education Extension Officer",
    department: "Education Department",
    qualification: "Prescribed education degree / diploma",
  },
  {
    post: "Livestock Supervisor",
    department: "Animal Husbandry",
    qualification: "Prescribed veterinary / livestock course",
    mainsExtraFocus: "Animal husbandry, livestock management & dairy-related subjects",
  },
  {
    post: "Civil Engineering Assistant",
    department: "Public Works / Water Resources",
    qualification: "Civil Engineering diploma / degree / ITI as prescribed",
    mainsExtraFocus: "Civil engineering, construction, surveying & technical subjects",
  },
  {
    post: "Mathematics and Drawing Instructor",
    department: "Skill Development",
    qualification: "Prescribed technical / teaching qualification",
  },
  {
    post: "Craft Instructor",
    department: "Skill Development",
    qualification: "Prescribed ITI / NCTVT craft qualification",
  },
  {
    post: "Staff Nurse",
    department: "Medical Education",
    qualification: "Nursing qualification + Maharashtra Nursing Council registration",
    mainsExtraFocus: "Nursing, patient care & medical science",
  },
  {
    post: "Junior Chemist",
    department: "Water Supply",
    qualification: "Prescribed Chemistry-related degree",
    mainsExtraFocus: "Chemistry & laboratory testing topics",
  },
  {
    post: "Assistant Agriculture Officer",
    department: "Agriculture Department",
    qualification: "Prescribed Agriculture degree / diploma",
    mainsExtraFocus: "Agriculture, agronomy, soil science & crop science",
  },
  {
    post: "Assistant Storekeeper / Storekeeper",
    department: "Various departments",
    qualification: "Notified qualification",
  },
  {
    post: "Assistant Superintendent",
    department: "Food & Civil Supplies",
    qualification: "Graduation / notified qualification",
  },
  {
    post: "Accountant / Head Clerk",
    department: "Tribal Development",
    qualification: "Commerce / Accounts qualification as notified",
  },
  {
    post: "Secondary Inspector",
    department: "Notified department-specific cadre",
    qualification: "As prescribed in the advertisement",
  },
];

export const SELECTION_STAGES = [
  {
    stage: "Stage 1 – Online Application",
    detail: "Registration on mpsconline.gov.in, candidate profile, eligibility & post preferences.",
  },
  {
    stage: "Stage 2 – Preliminary Examination",
    detail: "Objective MCQ screening exam (100 Qs, 100 Marks, 60 min, -0.25 negative marking).",
  },
  {
    stage: "Stage 3 – Main Examination",
    detail: "Objective written merit stage: Paper 1 (Language 200M) + Paper 2 (GS & Intelligence 200M).",
  },
  {
    stage: "Stage 4 – Additional Tests (Post-Specific)",
    detail: "PSI Physical/Medical test, Clerk-Typist/Tax Asst Typing skill test, or AMVI practicals where notified.",
  },
  {
    stage: "Stage 5 – Final Selection",
    detail: "Category-wise & post-wise merit list, original document verification & appointment recommendation.",
  },
];

export const ELIGIBILITY_PROFILES: EligibilityProfile[] = [
  {
    id: "sti",
    label: "Group B – State Tax Inspector (STI)",
    group: "GROUP_B",
    typicalEducation: "Recognised Bachelor's degree or notified equivalent.",
    additionalConditions: "Indian citizenship + Marathi language proficiency. No physical test.",
    requiresGraduation: true,
    requiresTyping: false,
    requiresPhysical: false,
  },
  {
    id: "aso",
    label: "Group B – Assistant Section Officer (ASO)",
    group: "GROUP_B",
    typicalEducation: "Recognised Bachelor's degree or notified equivalent.",
    additionalConditions: "Indian citizenship + Marathi language proficiency. No physical test.",
    requiresGraduation: true,
    requiresTyping: false,
    requiresPhysical: false,
  },
  {
    id: "psi",
    label: "Group B – Police Sub-Inspector (PSI)",
    group: "GROUP_B",
    typicalEducation: "Recognised Bachelor's degree or notified equivalent.",
    additionalConditions: "Prescribed height/chest physical standards, physical efficiency test & medical fitness.",
    requiresGraduation: true,
    requiresTyping: false,
    requiresPhysical: true,
  },
  {
    id: "clerk_tax",
    label: "Group C – Clerk-Typist / Tax Assistant",
    group: "GROUP_C",
    typicalEducation: "Recognised Bachelor's degree + prescribed typing qualifications.",
    additionalConditions: "Typically Marathi 30 WPM / English 40 WPM (GCC-TBC / notified equivalent) + Marathi knowledge.",
    requiresGraduation: true,
    requiresTyping: true,
    requiresPhysical: false,
    technicalNote: "Check advertisement for accepted typing certificates & cut-off dates.",
  },
  {
    id: "amvi",
    label: "Group C – Assistant Motor Vehicle Inspector (AMVI)",
    group: "GROUP_C",
    typicalEducation: "Prescribed Automobile / Mechanical Engineering Diploma or Degree.",
    additionalConditions: "Valid driving licence (specified vehicle classes) + physical/medical standards.",
    requiresGraduation: false,
    requiresTyping: false,
    requiresPhysical: true,
    technicalNote: "General graduation alone does NOT qualify for AMVI.",
  },
  {
    id: "staff_nurse",
    label: "Group C – Staff Nurse",
    group: "GROUP_C",
    typicalEducation: "Prescribed GNM / B.Sc. Nursing qualification.",
    additionalConditions: "Active professional Nursing Council registration.",
    requiresGraduation: false,
    requiresTyping: false,
    requiresPhysical: false,
    technicalNote: "Requires nursing qualification & council registration.",
  },
  {
    id: "junior_chemist",
    label: "Group C – Junior Chemist",
    group: "GROUP_C",
    typicalEducation: "Prescribed Chemistry-related degree.",
    additionalConditions: "Satisfy laboratory/subject criteria in the notification.",
    requiresGraduation: true,
    requiresTyping: false,
    requiresPhysical: false,
    technicalNote: "Requires Chemistry-stream degree as specified.",
  },
  {
    id: "agri_officer",
    label: "Group C – Assistant Agriculture Officer",
    group: "GROUP_C",
    typicalEducation: "Prescribed Agriculture degree / diploma.",
    additionalConditions: "Satisfy Agriculture Department educational rules.",
    requiresGraduation: false,
    requiresTyping: false,
    requiresPhysical: false,
    technicalNote: "General arts/commerce graduation does not qualify.",
  },
  {
    id: "civil_eng",
    label: "Group C – Civil Engineering Assistant",
    group: "GROUP_C",
    typicalEducation: "Prescribed Civil Engineering Diploma / Degree / course.",
    additionalConditions: "Must satisfy PWD / Water Resources qualification conditions.",
    requiresGraduation: false,
    requiresTyping: false,
    requiresPhysical: false,
    technicalNote: "Requires Civil Engineering stream qualification.",
  },
];

export const PRELIMS_EIGHT_SUBJECTS = [
  {
    title: "1. Current Affairs (चालू घडामोडी)",
    sections: [
      {
        heading: "National",
        items: ["Government schemes & policies", "Important appointments & committees", "Awards, honours, bills, Acts, reports & indexes", "Science & technology developments"],
      },
      {
        heading: "Maharashtra",
        items: ["Maharashtra Government schemes", "State budget & economic survey", "Infrastructure projects & GR decisions", "Agriculture, industry & social welfare programmes"],
      },
      {
        heading: "International",
        items: ["International organisations & summits", "Agreements, global reports & economic trends", "Countries, capitals, currencies & international awards"],
      },
    ],
  },
  {
    title: "2. History (इतिहास)",
    sections: [
      {
        heading: "Ancient & Medieval India",
        items: ["Indus Valley, Vedic, Buddhism & Jainism", "Mauryan & Gupta Empires, culture & literature", "Delhi Sultanate, Mughals, Bhakti & Sufi movements", "Maratha history, Chhatrapati Shivaji Maharaj & Peshwa administration"],
      },
      {
        heading: "Modern India & Maharashtra",
        items: ["Arrival of Europeans, British expansion & Revolt of 1857", "INC, Moderates/Extremists, Swadeshi, Home Rule, Gandhi movements (1920, 1930, 1942)", "Maharashtra Reformers: Jyotirao Phule, Savitribai Phule, Shahu Maharaj, Dr. B.R. Ambedkar", "Formation of Maharashtra State (Samyukta Maharashtra)"],
      },
    ],
  },
  {
    title: "3. Geography (भूगोल)",
    sections: [
      {
        heading: "Physical & World Geography",
        items: ["Earth structure, latitude/longitude, rotation/revolution", "Mountains, plateaus, plains, climate & monsoon", "Continents, oceans, major rivers & climate zones"],
      },
      {
        heading: "Maharashtra & India Geography",
        items: ["Konkan, Sahyadri range & Deccan Plateau", "Rivers, dams, soils, rainfall, major crops & national parks", "36 districts & administrative divisions, minerals, ports & transport"],
      },
    ],
  },
  {
    title: "4. Indian Polity (भारतीय राज्यव्यवस्था)",
    sections: [
      {
        heading: "Constitution & Union/State Govt",
        items: ["Historical background, Constituent Assembly, Preamble & salient features", "Citizenship, Fundamental Rights, DPSP & Fundamental Duties", "President, PM, Parliament, Supreme Court, Governor, CM, State Legislature & High Courts"],
      },
      {
        heading: "Governance & Bodies",
        items: ["Centre-State relations, Emergency provisions & Constitutional Amendments", "Panchayati Raj (73rd CAA) & Municipalities (74th CAA)", "Election Commission, UPSC/MPSC, CAG, Finance Commission & statutory bodies"],
      },
    ],
  },
  {
    title: "5. Indian Economy (अर्थशास्त्र)",
    sections: [
      {
        heading: "Macroeconomy & Banking",
        items: ["GDP, GNP, Per Capita Income & Economic Growth vs Development", "RBI, Monetary Policy, Inflation/Deflation, Money & Banking", "Fiscal Policy, Union Budget, Direct & Indirect Taxes (GST)"],
      },
      {
        heading: "Sectors & Maharashtra Economy",
        items: ["Agriculture, Industry & Foreign Trade", "Poverty, Unemployment & Population", "Maharashtra State Budget, Economic Survey & Planning programmes"],
      },
    ],
  },
  {
    title: "6. General Science (सामान्य विज्ञान)",
    sections: [
      {
        heading: "Physics & Chemistry",
        items: ["Units, Motion, Force, Work/Power/Energy, Gravitation, Heat, Light, Sound, Electricity & Magnetism", "Matter, Atoms, Periodic Table, Acids/Bases/Salts, Metals/Non-metals, Carbon compounds"],
      },
      {
        heading: "Biology, Health & Hygiene",
        items: ["Cell biology, human organ systems (digestion, respiration, circulation, nervous, excretion)", "Genetics, plant biology, nutrition, vitamins, microorganisms, diseases, vaccination & sanitation"],
      },
    ],
  },
  {
    title: "7. Arithmetic (अंकगणित)",
    sections: [
      {
        heading: "Core Quantitative Topics",
        items: ["Number System, BODMAS, Fractions, Decimals, HCF & LCM, Simplification", "Percentage, Ratio & Proportion, Average, Partnership, Mixture & Alligation", "Profit & Loss, Discount, Simple & Compound Interest, Time & Work, Speed-Distance-Time, Mensuration & DI"],
      },
    ],
  },
  {
    title: "8. Intelligence Test (बुद्धिमत्ता चाचणी)",
    sections: [
      {
        heading: "Verbal & Non-Verbal Reasoning",
        items: ["Number & Alphabet series, Coding-Decoding, Analogy, Odd One Out", "Blood Relations, Direction Sense, Ranking & Seating Arrangement", "Syllogism, Venn diagrams, Statement & Conclusion, Mirror/Water images, Figure series & Paper folding"],
      },
    ],
  },
];

export const MAINS_PAPER_2_MODULES = [
  { title: "1. General Intelligence & Comprehension", desc: "Logical/analytical/verbal/non-verbal reasoning, decision-making & comprehension." },
  { title: "2. Current Affairs", desc: "Maharashtra, National & International policies, economy, science, awards & appointments." },
  { title: "3. Arithmetic & Statistics", desc: "Quantitative problem solving, tables, charts, graphs & basic statistics." },
  { title: "4. Right to Information Act, 2005", desc: "Objectives, public authorities, PIOs, timelines (30 days / 48 hrs life & liberty), exemptions (Sec 8), appeals & Information Commissions." },
  { title: "5. Maharashtra Right to Public Services Act, 2015", desc: "Notified public services, Designated Officers, time-bound delivery, first/second appeals & penalties." },
  { title: "6. Indian Constitution & Governance", desc: "Preamble, Rights, Duties, DPSP, Union & State Executives/Legislatures, Judiciary & Local Self-Government." },
  { title: "7. Modern Indian History (Maharashtra Focus)", desc: "Social reform movements, Maharashtra reformers, INC, nationalist & revolutionary press (1885–1947)." },
  { title: "8. Geography & Environment", desc: "India/MH physical & river geography, agriculture, climate change, biodiversity, forests & wildlife." },
  { title: "9. General Science & Technology", desc: "Health, ICT, computers, Remote Sensing, GIS, drone tech, space/satellite tech & science in governance." },
  { title: "10. Indian & Maharashtra Economy", desc: "National income, agriculture, industries, banking, inflation, fiscal policy, public finance & state schemes." },
];

export const RECRUITMENT_2026_CYCLES = [
  {
    group: "Group B – 2026 Cycle",
    badge: "Mains Postponed",
    advertisement: "011/2026",
    prelimsDate: "14 June 2026",
    mainsStatus: "Postponed — check revised date on mpsc.gov.in",
    posts: "PSI, STI and ASO (552 initially notified vacancies)",
    checkedDate: "4 December 2026",
  },
  {
    group: "Group C – 2026 Cycle",
    badge: "Prelims Scheduled",
    advertisement: "017/2026",
    prelimsDate: "24 January 2027 (Offline OMR)",
    mainsStatus: "Expanded to 27 cadres (Nov 2026 corrigendum); Mains date to be announced separately",
    posts: "Combined Group C multi-cadre recruitment",
    checkedDate: "4 December 2026",
  },
];

export const APPLICATION_DOCUMENTS = [
  { doc: "Aadhaar / Accepted Photo ID", purpose: "Identity verification" },
  { doc: "Passport Photograph & Signature", purpose: "Online application & hall ticket" },
  { doc: "10th & 12th Certificates", purpose: "Date of birth & schooling proof" },
  { doc: "Graduation / Diploma / Technical Degree", purpose: "Educational eligibility (post-specific)" },
  { doc: "Caste & Caste Validity Certificates", purpose: "Applicable reservation claim" },
  { doc: "Non-Creamy Layer (NCL) / EWS / PwBD", purpose: "Category & reservation benefits where applicable" },
  { doc: "Typing Certificate (GCC-TBC)", purpose: "Clerk-Typist / Tax Assistant (30/40 WPM)" },
  { doc: "Professional Registration / Domicile", purpose: "Regulated cadres (e.g. Staff Nurse) & domicile rules" },
];

export const PREP_PHASES = [
  {
    phase: "Phase 1: Foundation",
    goal: "Understand core concepts",
    tasks: ["Polity, Modern History & Maharashtra Geography basics", "Basic Economy, Science & Arithmetic rules", "Begin Marathi & English grammar"],
  },
  {
    phase: "Phase 2: Complete Syllabus",
    goal: "Cover all 8 Prelims & Mains areas",
    tasks: ["Cover all 8 Prelims subjects & Maharashtra facts", "Make concise revision notes & track daily CA", "Start Mains Paper 1 & 2 + cadre-specific topics"],
  },
  {
    phase: "Phase 3: Practice & Revision",
    goal: "Boost accuracy & speed",
    tasks: ["Topic-wise MCQs & official PYQs", "Maintain an error notebook for mistakes", "Practise calculations without calculator & revise 1/3/7/15/30/60"],
  },
  {
    phase: "Phase 4: Prelims Mock Tests",
    goal: "Master 60-min execution",
    tasks: ["Full 100-Q mocks within 60 minutes", "Manage -0.25 negative marking discipline", "Drill weak subjects immediately"],
  },
  {
    phase: "Phase 5: Mains Preparation",
    goal: "Maximize written merit score",
    tasks: ["Daily Marathi & English grammar + comprehension", "In-depth GS, RTI/RTS Acts & data interpretation", "Simulate back-to-back Paper 1 & Paper 2 tests"],
  },
];

export const DAILY_TIMETABLE = [
  { session: "History / Polity", duration: "1 hour" },
  { session: "Geography / Economics", duration: "1 hour" },
  { session: "Science / Current Affairs", duration: "1 hour" },
  { session: "Arithmetic and Reasoning", duration: "1 hour" },
  { session: "Marathi and English", duration: "1 hour" },
  { session: "Mains-specific study", duration: "1 hour" },
  { session: "MCQ practice and revision", duration: "30 minutes" },
];

export const WEEKLY_TIMETABLE = [
  { day: "Monday", focus: "Polity + Marathi" },
  { day: "Tuesday", focus: "History + English" },
  { day: "Wednesday", focus: "Geography + Arithmetic" },
  { day: "Thursday", focus: "Economics + Reasoning" },
  { day: "Friday", focus: "Science + Current Affairs" },
  { day: "Saturday", focus: "Mains GS + Language" },
  { day: "Sunday", focus: "Full mock test + revision" },
];

export const RECOMMENDED_BOOKS = [
  { title: "Indian Polity", author: "M. Laxmikanth", scope: "Constitution, Parliament, judiciary & governance" },
  { title: "A Brief History of Modern India", author: "Spectrum (Rajiv Ahir)", scope: "Modern Indian history & freedom struggle" },
  { title: "NCERT Geography + MH State Board", author: "NCERT / Balbharati", scope: "Physical, Indian & Maharashtra geography fundamentals" },
  { title: "NCERT Economics", author: "NCERT (Class 11–12)", scope: "Basic macroeconomic & fiscal concepts" },
  { title: "Quantitative Aptitude", author: "Dr. R.S. Aggarwal", scope: "Arithmetic & numerical practice" },
  { title: "Verbal & Non-Verbal Reasoning", author: "Dr. R.S. Aggarwal", scope: "Logical & analytical reasoning" },
  { title: "Paripurna Marathi Vyakaran", author: "Balasaheb Shinde", scope: "मराठी व्याकरण आणि शब्दसंग्रह" },
  { title: "Objective General English", author: "S.P. Bakshi", scope: "English grammar, vocabulary & comprehension" },
];

export const MPSC_GUIDE_FAQS = [
  { q: "Can I prepare for Group B and Group C together?", a: "Yes. Their Prelims syllabuses overlap substantially. Prepare the 8 common Prelims subjects together and separately target post-specific Mains requirements." },
  { q: "Are Group B and Group C Prelims conducted separately?", a: "Yes. They are separate recruitment examinations with separate advertisements, applications, question papers and results." },
  { q: "Is Prelims compulsory for Mains?", a: "Yes. Candidates must qualify the relevant Preliminary Examination to become eligible for Mains." },
  { q: "Are Prelims marks added to the final merit list?", a: "Generally, no. Prelims is a screening stage for these combined recruitments unless an explicit notification states otherwise." },
  { q: "Is Mains objective or descriptive?", a: "The recent combined Group B and Group C schemes use objective MCQ papers (Paper 1: 200 marks, Paper 2: 200 marks). Check each official notification for updates." },
  { q: "Is there negative marking?", a: "Recent schemes generally deduct one-fourth (1/4) of the marks assigned to a question for an incorrect answer (-0.25 on 1-mark Prelims questions)." },
  { q: "Is there an interview for STI?", a: "Do not assume an interview for STI; selection depends on the stages published in the active recruitment advertisement." },
  { q: "Does PSI have physical tests?", a: "Yes. PSI recruitment has prescribed height/chest physical standards, physical efficiency and medical requirements." },
  { q: "Is typing compulsory for every Group C post?", a: "No. Typing speed requirements (commonly Marathi 30 WPM / English 40 WPM) apply to designated cadres like Clerk-Typist and Tax Assistant." },
  { q: "Can a candidate apply for multiple Group C posts?", a: "Yes, provided the candidate satisfies the educational, technical, age and skill conditions for each selected post preference." },
  { q: "Can someone who passes Prelims but fails Mains reuse the old Prelims score next year?", a: "No. Prelims qualification applies only to that recruitment cycle unless explicitly notified otherwise." },
  { q: "Is graduation enough for every Group C post?", a: "No. Specialist cadres like AMVI, Staff Nurse, Junior Chemist, Assistant Agriculture Officer and Civil Engineering Assistant require stream-specific qualifications." },
];

export const LEARNING_CENTRE_ARCHITECTURE = [
  { no: "01", title: "Exam Overview", desc: "MPSC introduction, Group B, Group C, posts & selection stages", href: "/exams" },
  { no: "02", title: "Eligibility Checker", desc: "Education, age, category & post-specific conditions", href: "/exams#eligibility" },
  { no: "03", title: "Prelims Preparation", desc: "8 common subjects, syllabus notes & MCQs", href: "/syllabus" },
  { no: "04", title: "Mains Preparation", desc: "Paper 1, Paper 2 (400M) & cadre-specific modules", href: "/mains" },
  { no: "05", title: "Previous-Year Papers", desc: "Year-wise PYQs, keys & explanations", href: "/pyq" },
  { no: "06", title: "Mock Test Centre", desc: "Timed tests with negative-marking analytics", href: "/tests" },
  { no: "07", title: "Current Affairs", desc: "Maharashtra, National & International updates", href: "/current-affairs" },
  { no: "08", title: "Recruitment Updates", desc: "2026 Advt. 011/2026 & 017/2026 tracking", href: "/exams#cycles" },
  { no: "09", title: "Study Planner", desc: "Reality-based daily/weekly timetable & recovery", href: "/my-plan" },
  { no: "10", title: "AI Study Assistant", desc: "Free bilingual assistant & tutor", href: "/dashboard" },
];
