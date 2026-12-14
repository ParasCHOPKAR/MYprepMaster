export type CaPillarId =
  | "maharashtra"
  | "national"
  | "international"
  | "awards_sports_personalities"
  | "defence_security_disaster"
  | "reports_surveys";

export interface CaChapter {
  chapterNo: number;
  title: string;
  topics: string[];
}

export interface CaPillar {
  id: CaPillarId;
  title: string;
  marathiTitle: string;
  chapterCount: number;
  chapters: CaChapter[];
}

export interface CaMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const OFFICIAL_CA_SCOPE = {
  stages: [
    { examStage: "Group B Prelims", coverage: "World, India and Maharashtra" },
    { examStage: "Group C Prelims", coverage: "World, India and Maharashtra" },
    { examStage: "Group B Mains", coverage: "Current affairs in the applicable Mains Paper 2 syllabus" },
    { examStage: "Group C Mains", coverage: "Current affairs in Paper 2" },
  ],
  recommendedWindow: "12–18 months rolling archive (adjust after official notification dates)",
  curriculumNote:
    "There is no fixed official chapter-by-chapter Current Affairs list or universal number of months prescribed by MPSC. The 36 chapters and 12–18 month rolling window below are a structured MyPrepMaster framework connecting news to static History, Geography, Polity, Economy, Science, Environment & Maharashtra.",
  schemeChecklist: [
    "Launch date and implementing department / ministry",
    "Stated objective and target beneficiaries",
    "Eligibility criteria",
    "Financial assistance or benefits",
    "Implementation mechanism",
    "Recent changes and current status",
  ],
  reportChecklist: [
    "Name of the report",
    "Publishing organisation",
    "Year and edition",
    "Main objective",
    "Important findings",
    "India's position (if applicable)",
    "Maharashtra's position (if applicable)",
    "Important statistics and definitions",
  ],
  officialSources: [
    { label: "Press Information Bureau (PIB)", url: "https://www.pib.gov.in", focus: "Schemes, ministries, policies & national updates" },
    { label: "Maharashtra Government Portal", url: "https://maharashtra.gov.in", focus: "State decisions, schemes & official announcements" },
    { label: "MPSC Official Portal", url: "https://mpsc.gov.in", focus: "Syllabus, notifications, answer keys & PYQs" },
    { label: "Reserve Bank of India (RBI)", url: "https://www.rbi.org.in", focus: "Banking, monetary policy & financial updates" },
    { label: "Union Budget & Economic Survey", url: "https://www.indiabudget.gov.in", focus: "Budget documents & Economic Survey" },
    { label: "ISRO Official Website", url: "https://www.isro.gov.in", focus: "Space missions & scientific developments" },
    { label: "MoSPI", url: "https://www.mospi.gov.in", focus: "Official statistics, CPI & national accounts" },
    { label: "NITI Aayog", url: "https://www.niti.gov.in", focus: "SDG India Index, policy & development reports" },
    { label: "Ministry of External Affairs", url: "https://www.mea.gov.in", focus: "International summits, treaties & bilateral visits" },
    { label: "Ministry of Health (MoHFW)", url: "https://www.mohfw.gov.in", focus: "Health schemes, NFHS & immunisation" },
  ],
};

export const CURRENT_AFFAIRS_PILLARS: CaPillar[] = [
  {
    id: "maharashtra",
    title: "Maharashtra Current Affairs",
    marathiTitle: "महाराष्ट्र चालू घडामोडी",
    chapterCount: 8,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Maharashtra Government and Administration",
        topics: [
          "Chief Minister, Deputy CMs, Governor, Council of Ministers, Assembly & Council",
          "Cabinet decisions, new state policies, administrative reforms & state committees",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Maharashtra Government Schemes",
        topics: [
          "Welfare schemes for farmers, women, children, students, employment, health, housing, rural & tribal areas",
          "Apply 6-point checklist: launch date/department, objective, eligibility, benefits, mechanism & status",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Maharashtra Economy and Budget",
        topics: [
          "Maharashtra State Budget, Maharashtra Economic Survey, GSDP, per capita income & employment data",
          "Industrial investments, tax/revenue decisions & district-level development projects",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Maharashtra Agriculture",
        topics: [
          "Farmer assistance, crop insurance, MSP updates, agri-tech, irrigation & water conservation",
          "Horticulture, food processing, organic farming, cooperative sector & crop production reports",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Maharashtra Geography and Infrastructure",
        topics: [
          "Expressways, Metro rail, railways, airports, ports, dams, renewable energy & industrial corridors",
          "Smart cities and district-level infrastructure",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Maharashtra Environment and Wildlife",
        topics: [
          "New protected areas, tiger/wildlife census, wetlands, mangrove conservation & human-wildlife conflict",
          "Pollution control, climate action plans & environmental clearances",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Maharashtra Awards and Personalities",
        topics: [
          "Maharashtra Bhushan, state sahitya/sports awards & Maharashtra-linked national honours",
          "Social workers, scientists, artists, writers & key new appointments",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Maharashtra Culture and Events",
        topics: [
          "State & cultural festivals, literature conferences, folk arts, historical anniversaries & exhibitions",
          "State-level sports competitions & cultural institutions",
        ],
      },
    ],
  },
  {
    id: "national",
    title: "National Current Affairs",
    marathiTitle: "राष्ट्रीय चालू घडामोडी",
    chapterCount: 8,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: National Government and Politics",
        topics: [
          "President, Vice President, PM & Union Council of Ministers; Parliament bills, laws & amendments",
          "Supreme Court judgments, Election Commission, constitutional bodies & commissions",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Central Government Schemes",
        topics: [
          "Agriculture, education, health, women/child, skill, housing, financial inclusion, Digital India & rural schemes",
          "Track objective, ministry, launch date, beneficiaries, benefits & latest status",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Indian Economy",
        topics: [
          "Union Budget, Economic Survey, GDP, CPI/WPI, RBI monetary policy & banking reforms",
          "Taxation, GST, fiscal deficit, foreign trade, FDI & employment reports",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: National Science and Technology",
        topics: [
          "ISRO missions, satellite launches, defence tech, semiconductors, nuclear & renewable energy",
          "AI, biotechnology, medical research & digital tech breakthroughs",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: National Environment",
        topics: [
          "ISFR forest reports, tiger/elephant conservation, national parks & water conservation",
          "Climate action, renewable targets & environmental legislation",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: National Awards and Honours",
        topics: [
          "Bharat Ratna, Padma Awards, Gallantry, National Film, Sahitya Akademi & Jnanpith Awards",
          "National sports awards, S&T awards & international honours received by Indians",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: National Appointments",
        topics: [
          "Constitutional, Supreme Court/High Court, Election Commission, RBI, Armed Forces & PSU appointments",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: National Reports and Indices",
        topics: [
          "SDG India Index, NITI Aayog reports, NFHS, Census updates, labour reports & global rankings",
          "Record publishing body, purpose, edition, India rank & Maharashtra position",
        ],
      },
    ],
  },
  {
    id: "international",
    title: "International Current Affairs",
    marathiTitle: "आंतरराष्ट्रीय चालू घडामोडी",
    chapterCount: 8,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: International Organisations",
        topics: [
          "UN, WHO, UNESCO, UNICEF, World Bank, IMF, WTO, ILO, FAO, ICJ, ICC & IAEA",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: International Groupings",
        topics: [
          "G7, G20, BRICS, ASEAN, SAARC, BIMSTEC, SCO, QUAD, EU, African Union, NATO & OPEC",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: International Summits and Conferences",
        topics: [
          "G20, BRICS & G7 summits, UNGA, COP climate conferences, WEF & India-hosted conferences",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: International Relations",
        topics: [
          "India's bilateral ties with neighbours, USA, Russia, China, Japan, EU, Middle East, Africa & ASEAN",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Global Events",
        topics: [
          "Major elections, treaties, conflicts & peace initiatives, global trade & global health developments",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: International Awards",
        topics: [
          "Nobel Prizes, Booker & International Booker, Ramon Magsaysay, Pulitzer, Oscars, Grammys & S&T awards",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: International Reports and Indices",
        topics: [
          "HDR, WDR, World Economic Outlook, Global Gender Gap, Global Innovation Index, CPI & Happiness Report",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: International Geography in News",
        topics: [
          "Countries & capitals in news, rivers, straits, seas, islands, ports, strategic borders & summit venues",
        ],
      },
    ],
  },
  {
    id: "awards_sports_personalities",
    title: "Awards, Sports, Books and Personalities",
    marathiTitle: "पुरस्कार, क्रीडा, पुस्तके व व्यक्ती",
    chapterCount: 5,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Important Awards",
        topics: [
          "Nobel, Bharat Ratna, Padma, Dadasaheb Phalke, Sahitya Akademi, Jnanpith, Sports, Gallantry & MH awards",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Sports Current Affairs",
        topics: [
          "Olympics, Paralympics, Asian/Commonwealth Games, Cricket, Hockey, Football, Tennis, Badminton, Chess & Athletics",
          "Focus on hosts, winners, runners-up, records & Maharashtra sportspersons",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Books and Authors",
        topics: [
          "Recent autobiographies, biographies, political/historical/S&T books, award-winning & Marathi literature",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Important Personalities",
        topics: [
          "Leaders, scientists, athletes, authors, artists, social reformers, Maharashtra achievers & obituaries",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Important Days and Themes",
        topics: [
          "National, International & UN observances with annual themes (Environment, Health, Science, Women/Children)",
        ],
      },
    ],
  },
  {
    id: "defence_security_disaster",
    title: "Defence, Security and Disaster Management",
    marathiTitle: "संरक्षण, अंतर्गत सुरक्षा व आपत्ती व्यवस्थापन",
    chapterCount: 3,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Indian Defence",
        topics: [
          "Army, Navy & Air Force developments, joint military exercises & indigenous defence/missiles/DRDO",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Internal Security",
        topics: [
          "Border & coastal security, cybersecurity, counter-terrorism & security legislation/agencies",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Disaster Management",
        topics: [
          "Floods, droughts, cyclones, earthquakes, landslides, early warning systems, NDMA & MH initiatives",
        ],
      },
    ],
  },
  {
    id: "reports_surveys",
    title: "Government Reports, Surveys and Data",
    marathiTitle: "शासकीय अहवाल, सर्वेक्षणे व आकडेवारी",
    chapterCount: 4,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Important Economic Reports",
        topics: [
          "Union & Maharashtra Economic Surveys, Budgets, RBI reports, NITI Aayog & PLFS",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Social and Human Development Reports",
        topics: [
          "Human Development Report, NFHS, education, health/nutrition, gender & poverty assessments",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Environment and Agriculture Reports",
        topics: [
          "India State of Forest Report (ISFR), State of Environment, agri/water/climate/wildlife census reports",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: How to Study a Report (8-Point Method)",
        topics: [
          "Record Name, Publishing Body, Year/Edition, Objective, Key Findings, India Rank, MH Rank & Statistics",
        ],
      },
    ],
  },
];

export const CA_STUDY_TIMETABLE = [
  { frequency: "Daily", task: "Maharashtra and national news", time: "20 min" },
  { frequency: "Daily", task: "International news and important updates", time: "10 min" },
  { frequency: "Daily", task: "Make short notes (using 11-field template)", time: "10 min" },
  { frequency: "Daily", task: "Current affairs MCQs", time: "15 min" },
  { frequency: "Weekly", task: "Revise all weekly notes", time: "60 min" },
  { frequency: "Weekly", task: "Solve a 50-question quiz", time: "30 min" },
  { frequency: "Monthly", task: "Read monthly compilation", time: "2–3 hours" },
  { frequency: "Monthly", task: "Take a 100-question test", time: "60 min" },
];

export const CA_DAILY_NOTE_FIELDS = [
  { field: "Date", prompt: "When the event happened" },
  { field: "Category", prompt: "Polity, Economy, Science, Maharashtra Schemes, etc." },
  { field: "Event", prompt: "What happened (factual headline)" },
  { field: "Location", prompt: "Maharashtra, India or international" },
  { field: "Organisation", prompt: "Ministry, institution or organisation involved" },
  { field: "Key facts", prompt: "Verified names, numbers, dates and objectives" },
  { field: "Static connection", prompt: "Related syllabus topic (e.g., Agriculture & MH Economy)" },
  { field: "Prelims angle", prompt: "Possible factual MCQ" },
  { field: "Mains angle", prompt: "Importance, impact or implementation challenge" },
  { field: "Source", prompt: "Original government or institutional link (PIB / maharashtra.gov.in)" },
];

export const CURRENT_AFFAIRS_MINI_TEST: CaMiniMcq[] = [
  {
    id: "ca_q1",
    question: "Q1. Which organisation publishes the World Economic Outlook?",
    options: ["World Bank", "International Monetary Fund", "WTO", "UNESCO"],
    correctIndex: 1,
    explanation: "The International Monetary Fund (IMF) publishes the World Economic Outlook (WEO) biannually.",
  },
  {
    id: "ca_q2",
    question: "Q2. Which institution is India's central bank?",
    options: ["SBI", "NABARD", "RBI", "SEBI"],
    correctIndex: 2,
    explanation: "The Reserve Bank of India (RBI) is India's central bank and monetary authority.",
  },
  {
    id: "ca_q3",
    question: "Q3. Which organisation is associated with the Nobel Peace Prize?",
    options: ["Norwegian Nobel Committee", "UNESCO", "World Bank", "WHO"],
    correctIndex: 0,
    explanation: "The Norwegian Nobel Committee (in Oslo) selects and awards the Nobel Peace Prize.",
  },
  {
    id: "ca_q4",
    question: "Q4. Which portal should be used to verify official Maharashtra government announcements?",
    options: [
      "Maharashtra Government portal",
      "Private blog",
      "Social media post",
      "Unverified messaging group",
    ],
    correctIndex: 0,
    explanation: "Always verify state GRs, schemes and decisions at the official maharashtra.gov.in portal.",
  },
  {
    id: "ca_q5",
    question: "Q5. What is the best way to prepare a government scheme for an MCQ exam?",
    options: [
      "Memorise only its name",
      "Study its objective, ministry, beneficiaries and benefits",
      "Read only social media headlines",
      "Ignore the launch details",
    ],
    correctIndex: 1,
    explanation: "MPSC scheme MCQs routinely test implementing ministry/department, objective, eligibility, beneficiaries and exact assistance.",
  },
];
