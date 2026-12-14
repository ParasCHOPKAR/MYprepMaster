export type AptitudePillarId = "mathematics" | "reasoning";

export interface AptitudeChapter {
  chapterNo: number;
  titleEn: string;
  titleMr: string;
  bilingualTipMr: string;
  topics: string[];
}

export interface AptitudePillar {
  id: AptitudePillarId;
  title: string;
  marathiTitle: string;
  chapterCount: number;
  chapters: AptitudeChapter[];
}

export interface AptitudeFormula {
  topic: string;
  formula: string;
  note: string;
}

export interface AptitudeMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const OFFICIAL_APTITUDE_SCOPE = {
  stages: [
    {
      examStage: "Group B Prelims",
      coverage: "Mathematics / Arithmetic and Intelligence Test (Logical & Analytical Reasoning) in combined 100-mark Prelims",
    },
    {
      examStage: "Group C Prelims",
      coverage: "Same common Maths & Reasoning section inside combined 100-mark Prelims",
    },
    {
      examStage: "Group B & C Mains Paper 2",
      coverage: "Mental Ability & Quantitative Reasoning questions at Degree level alongside GS subjects",
    },
  ],
  curriculumNote:
    "Includes all 18 Mathematics & Arithmetic chapters and 16 Intelligence Test & Logical Reasoning chapters (34 chapters total) with quick formulas and interactive solvers.",
};

export const APTITUDE_PILLARS: AptitudePillar[] = [
  {
    id: "mathematics",
    title: "Mathematics & Arithmetic",
    marathiTitle: "अंकगणित व संख्याशास्त्र",
    chapterCount: 18,
    chapters: [
      {
        chapterNo: 1,
        titleEn: "Chapter 1: Number System & Divisibility Rules",
        titleMr: "संख्यापद्धती व विभाज्यतेच्या कसोट्या",
        bilingualTipMr: "मूळ संख्या (१ ते १०० मध्ये २५), सहमूळ संख्या व २ ते ११ च्या विभाज्यतेच्या कसोट्या.",
        topics: ["Natural, whole, prime, co-prime & rational numbers", "Divisibility rules (2 to 11), unit digit & remainder theorem"],
      },
      {
        chapterNo: 2,
        titleEn: "Chapter 2: LCM and HCF",
        titleMr: "लसावि व मसावि",
        bilingualTipMr: "पहिली संख्या × दुसरी संख्या = लसावि × मसावि; अपूर्णांकांचा लसावि-मसावि.",
        topics: ["Prime factorisation & division method", "LCM × HCF = Product; fractions LCM/HCF & bell/traffic light problems"],
      },
      {
        chapterNo: 3,
        titleEn: "Chapter 3: Simplification, BODMAS & Surds/Indices",
        titleMr: "सरळरूप, पदावली (BODMAS) व घातांक",
        bilingualTipMr: "कंस-भागाकार-गुणाकार-बेरीज-वजाबाकी क्रम आणि घातांकाचे नियम.",
        topics: ["VBODMAS order of operations & algebraic identities", "Laws of indices, square roots, cube roots & surds"],
      },
      {
        chapterNo: 4,
        titleEn: "Chapter 4: Fractions and Decimals",
        titleMr: "अपूर्णांक व दशांश अपूर्णांक",
        bilingualTipMr: "व्यावहारिक व आवर्ती दशांश अपूर्णांकांची तुलना व रूपांतरण.",
        topics: ["Comparing fractions, continued fractions & recurring decimals", "Decimal multiplication/division shortcuts"],
      },
      {
        chapterNo: 5,
        titleEn: "Chapter 5: Average",
        titleMr: "सरासरी",
        bilingualTipMr: "सरासरी = एकूण बेरीज ÷ एकूण घटक; क्रमवार संख्यांची सरासरी = मधली संख्या.",
        topics: ["Weighted average, consecutive numbers & age/marks replacement", "Cricket batting/bowling & speed averages"],
      },
      {
        chapterNo: 6,
        titleEn: "Chapter 6: Percentage",
        titleMr: "शेकडेवारी",
        bilingualTipMr: "१/२=५०%, १/४=२५%, १/५=२०%, १/८=१२.५%, १/१२=८.३३% अपूर्णांक-टक्केवारी तक्ता लक्षात ठेवा.",
        topics: ["Fraction-to-percentage table & successive percentage change", "Population growth/depreciation, exam marks & election votes"],
      },
      {
        chapterNo: 7,
        titleEn: "Chapter 7: Profit, Loss and Discount",
        titleMr: "नफा, तोटा व सूट",
        bilingualTipMr: "नफा/तोटा नेहमी खरेदी किमतीवर (CP) तर सूट (Discount) नेहमी छापील किमतीवर (MP) मोजतात.",
        topics: ["Cost price, selling price, marked price & discount%", "Dishonest dealer, two successive discounts & same SP cases"],
      },
      {
        chapterNo: 8,
        titleEn: "Chapter 8: Simple & Compound Interest",
        titleMr: "सरळव्याज व चक्रवाढ व्याज",
        bilingualTipMr: "२ वर्षांसाठी CI − SI = P(R/100)² हे जलद सूत्र वापरा.",
        topics: ["SI = P×R×T/100; Compound Interest annual/half-yearly/quarterly", "Difference between CI and SI for 2 & 3 years; instalments basics"],
      },
      {
        chapterNo: 9,
        titleEn: "Chapter 9: Ratio, Proportion and Partnership",
        titleMr: "गुणोत्तर, प्रमाण व भागीदारी",
        bilingualTipMr: "नफ्याचे गुणोत्तर = भांडवल × मुदत या प्रमाणात वाटले जाते.",
        topics: ["Combining ratios (A:B:C), direct & inverse proportion", "Working vs sleeping partners & time-weighted capital share"],
      },
      {
        chapterNo: 10,
        titleEn: "Chapter 10: Problems on Ages & Mixtures/Alligation",
        titleMr: "वय वारी व मिश्रण",
        bilingualTipMr: "दोघांच्या वयातील फरक कधीही बदलत नाही; क्रॉस Alligation पद्धत.",
        topics: ["Linear ratio age problems (present, past, future)", "Alligation rule & repeated replacement of mixture"],
      },
      {
        chapterNo: 11,
        titleEn: "Chapter 11: Time, Work and Pipes/Cisterns",
        titleMr: "काळ व काम / नळ व टाकी",
        bilingualTipMr: "एकूण काम = दिवसांचा लसावि (LCM Method) मानल्यास अपूर्णांक टळतात.",
        topics: ["M₁D₁H₁/W₁ = M₂D₂H₂/W₂, efficiency & alternate-day work", "Inlet/outlet pipes & cistern leaks"],
      },
      {
        chapterNo: 12,
        titleEn: "Chapter 12: Time, Speed, Distance, Trains & Boats",
        titleMr: "वेळ, वेग, अंतर / रेल्वे व बोट-प्रवाह",
        bilingualTipMr: "km/h चे m/s करण्यासाठी × 5/18 आणि उलट × 18/5 करा.",
        topics: ["km/h ↔ m/s conversion, average speed & relative speed", "Trains crossing poles/platforms & downstream/upstream boats"],
      },
      {
        chapterNo: 13,
        titleEn: "Chapter 13: Linear & Quadratic Equations",
        titleMr: "रेषीय व वर्गसमीकरणे",
        bilingualTipMr: "दोन चलांतील समीकरणे व वर्गसमीकरणांची मुळे (Roots) तुलना.",
        topics: ["Two-variable word equations (heads/legs, two-digit numbers)", "Factorisation & comparison of roots"],
      },
      {
        chapterNo: 14,
        titleEn: "Chapter 14: Mensuration 2D (Area & Perimeter)",
        titleMr: "क्षेत्रमिती २D (क्षेत्रफळ व परिमिती)",
        bilingualTipMr: "त्रिकोण, चौकोन, समभुज/समलंब चौकोन व वर्तुळाची क्षेत्रफळे.",
        topics: ["Triangles (Heron's formula), square, rectangle, rhombus, trapezium", "Circle area, circumference & sector/pathways"],
      },
      {
        chapterNo: 15,
        titleEn: "Chapter 15: Mensuration 3D (Surface Area & Volume)",
        titleMr: "घनफळ व पृष्ठफळ (३D)",
        bilingualTipMr: "घन, इष्टिकाचिती, दंडगोल, शंकू आणि गोल यांची घनफळे व वक्रपृष्ठफळ.",
        topics: ["Cube, cuboid, cylinder, cone, sphere & hemisphere", "Melting/recasting volume conservation"],
      },
      {
        chapterNo: 16,
        titleEn: "Chapter 16: Permutation, Combination & Probability",
        titleMr: "क्रमचय, संचय व संभाव्यता",
        bilingualTipMr: "नाणे, फासे व पत्त्यांवर आधारित मूलभूत संभाव्यता प्रश्न.",
        topics: ["nPr & nCr, word/digit arrangements & circular seating", "Coins, dice, balls & cards probability"],
      },
      {
        chapterNo: 17,
        titleEn: "Chapter 17: Data Interpretation (Tables, Bar & Pie)",
        titleMr: "माहिती विश्लेषण (तक्ते, स्तंभालेख व वृत्तालेख)",
        bilingualTipMr: "१००% = ३६०° (१% = ३.६°) हे वृत्तालेख रूपांतरण झटपट वापरा.",
        topics: ["Tables, bar graphs, line charts & pie charts (360° ↔ 100%)", "Ratio, average & percentage growth from charts"],
      },
      {
        chapterNo: 18,
        titleEn: "Chapter 18: Mixed Arithmetic Word Problems",
        titleMr: "संमिश्र शाब्दिक उदाहरणे व सराव",
        bilingualTipMr: "वेळ मर्यादेत अचूक आकडेमोड व पर्याय-निरीक्षण (Option Elimination).",
        topics: ["Approximation & option elimination techniques", "Previous MPSC Group B & C mixed Prelims questions"],
      },
    ],
  },
  {
    id: "reasoning",
    title: "Intelligence Test & Logical Reasoning",
    marathiTitle: "बुद्धिमत्ता चाचणी व तार्किक विश्लेषण",
    chapterCount: 16,
    chapters: [
      {
        chapterNo: 1,
        titleEn: "Chapter 1: Number & Alphabet Series",
        titleMr: "संख्यामालिका व अक्षरमालिका",
        bilingualTipMr: "फरकाचा फरक, वर्ग/घन ± n, एकांतर मालिका व वर्णमालेतील क्रमांक (EJOTY) तपासा.",
        topics: ["Difference, alternating, prime & square/cube series; missing & wrong term", "Alphabet positions (EJOTY) & letter-cluster patterns"],
      },
      {
        chapterNo: 2,
        titleEn: "Chapter 2: Coding–Decoding & Letter Shifting",
        titleMr: "सांकेतिक भाषा",
        bilingualTipMr: "सरळ क्रम, उलट जोडी (A–Z, B–Y) व शब्द-वाक्य कोडी.",
        topics: ["Forward/backward shift, opposite letter pairs & symbol coding", "Sentence-based common-word decoding"],
      },
      {
        chapterNo: 3,
        titleEn: "Chapter 3: Analogy & Classification (Odd One Out)",
        titleMr: "सहसंबंध व गटात न बसणारा शब्द/संख्या",
        bilingualTipMr: "शब्दार्थ, जीके, संख्या व अक्षर गट यांतील वेगळा पर्याय शोधणे.",
        topics: ["Word, number & letter analogies", "Odd-one-out classification using GK & numeric properties"],
      },
      {
        chapterNo: 4,
        titleEn: "Chapter 4: Blood Relations",
        titleMr: "नातेसंबंध",
        bilingualTipMr: "पिढी वृक्ष (Family Tree) आणि + (पुरुष) / − (स्त्री) चिन्हांचा वापर करून अचूक सोडवा.",
        topics: ["Pointing-to-a-person puzzles & family tree problems", "Coded blood relation equations"],
      },
      {
        chapterNo: 5,
        titleEn: "Chapter 5: Direction Sense & Distance",
        titleMr: "दिशाज्ञान व अंतर",
        bilingualTipMr: "पायथागोरस प्रमेय (३-४-५, ५-१२-१३ त्रिकुटे) व सकाळ-संध्याकाळ सावलीचे नियम.",
        topics: ["Shortest distance (Pythagoras), angle turns (45°/90°/135°)", "Morning vs evening shadow direction rules"],
      },
      {
        chapterNo: 6,
        titleEn: "Chapter 6: Ranking, Order & Sitting Arrangement",
        titleMr: "रांगेतील स्थान, क्रम व बैठक व्यवस्था",
        bilingualTipMr: "एकूण = डावीकडून + उजवीकडून − १; वर्तुळाकार व रेषीय बैठक व्यवस्था.",
        topics: ["Total = Left + Right − 1; minimum/maximum overlap cases", "Linear, parallel-row & circular (inward/outward) seating"],
      },
      {
        chapterNo: 7,
        titleEn: "Chapter 7: Venn Diagrams & Syllogism",
        titleMr: "वेन आकृत्या व तर्क व अनुमान",
        bilingualTipMr: "सर्व/काही/एकही नाही विधानांसाठी वेन आकृती व 'Either-Or' नियम.",
        topics: ["Logical Venn sets (intersection/subset/disjoint) & counts", "2–3 statement Syllogisms (All, Some, No, Possibility, Either–Or)"],
      },
      {
        chapterNo: 8,
        titleEn: "Chapter 8: Statement–Conclusion, Assumption & Course of Action",
        titleMr: "विधाने-निष्कर्ष, गृहीतके व कार्यवाही",
        bilingualTipMr: "बाह्य कल्पना न वापरता केवळ दिलेल्या विधानावर आधारित निष्कर्ष काढा.",
        topics: ["Implicit assumptions, strong vs weak arguments & logical conclusions", "Cause–effect & practical course of action"],
      },
      {
        chapterNo: 9,
        titleEn: "Chapter 9: Clocks & Calendar Reasoning",
        titleMr: "घड्याळ व दिनदर्शिका",
        bilingualTipMr: "कोन = |30H − 5.5M|; सामान्य वर्ष (+१ दिवस), लीप वर्ष (+२ दिवस).",
        topics: ["Clock angle formula |30H − 5.5M|, coincide/180°/90° & mirror clock", "Odd days, leap years (400-yr rule) & finding day of any date"],
      },
      {
        chapterNo: 10,
        titleEn: "Chapter 10: Cubes, Dice & Block Counting",
        titleMr: "घन, फासा व ठोकळे मोजणे",
        bilingualTipMr: "मानक फासा (विरुद्ध पृष्ठ बेरीज ७), ३-बाजू रंगीत कोपऱ्यांचे घन नेहमी ८ असतात.",
        topics: ["Opposite faces on open/closed dice", "Painted cube cuts: 3-face (8), 2-face, 1-face & 0-face sub-cubes"],
      },
      {
        chapterNo: 11,
        titleEn: "Chapter 11: Mirror, Water Images & Paper Folding",
        titleMr: "आरसा व पाण्यातील प्रतिमा / कागद घडी",
        bilingualTipMr: "आरशात डावी-उजवी बाजू बदलते; पाण्यात वर-खाली बाजू बदलते.",
        topics: ["Horizontal mirror vs vertical water reflections", "Paper folding, punching & unfolding symmetry"],
      },
      {
        chapterNo: 12,
        titleEn: "Chapter 12: Figure Counting & Embedded Figures",
        titleMr: "आकृत्या मोजणे (त्रिकोण, चौरस) व लपलेली आकृती",
        bilingualTipMr: "त्रिकोण, चौरस व आयत मोजण्यासाठी पद्धतशीर सूत्रे.",
        topics: ["Counting triangles, squares, rectangles & straight lines", "Spotting hidden shapes inside complex grids"],
      },
      {
        chapterNo: 13,
        titleEn: "Chapter 13: Mathematical Operations & Puzzles",
        titleMr: "चिन्हांची अदलाबदल व संख्या कोडी",
        bilingualTipMr: "दिलेली चिन्हे बदलून BODMAS नुसार अचूक समीकरण तपासणे.",
        topics: ["Symbol-number swapping & missing numbers inside matrices/circles", "Age-profession-city matching grid puzzles"],
      },
      {
        chapterNo: 14,
        titleEn: "Chapter 14: Data Sufficiency",
        titleMr: "माहितीची पर्याप्तता",
        bilingualTipMr: "दिलेले विधान I, II एकटे की दोन्ही एकत्र पुरेसे आहेत ते ठरवणे.",
        topics: ["Statement I alone vs II alone vs Both together", "Avoiding unnecessary full calculation once sufficiency is clear"],
      },
      {
        chapterNo: 15,
        titleEn: "Chapter 15: Decision Making & Administrative Logic",
        titleMr: "निर्णयक्षमता व समस्या निवारण",
        bilingualTipMr: "प्रशासकीय नियम व पात्रता अटींनुसार उमेदवाराची निवड किंवा निर्णय.",
        topics: ["Eligibility criteria evaluation & exception clauses", "Ethical/administrative situational judgment"],
      },
      {
        chapterNo: 16,
        titleEn: "Chapter 16: Non-Verbal Pattern Completion",
        titleMr: "अभाषिक आकृती मालिका व पूर्णत्व",
        bilingualTipMr: "घड्याळाच्या काट्याच्या दिशेने/उलट दिशांचे फिरणे (Rotation) तपासणे.",
        topics: ["Figure rotation, matrix completion & sequential shape progression"],
      },
    ],
  },
];

export const APTITUDE_FORMULAS_AND_SHORTCUTS: AptitudeFormula[] = [
  { topic: "Simple & Compound Interest", formula: "SI = (P×R×T)/100 | 2-Yr CI − SI = P×(R/100)²", note: "Fast difference check for 2-year questions." },
  { topic: "Profit & Loss", formula: "Profit% = ((SP − CP) / CP) × 100 | SP = MP × (1 − D/100)", note: "Discount applies on Marked Price; Profit on Cost Price." },
  { topic: "Successive % Change", formula: "Net % = x + y + (x×y)/100", note: "Use minus sign for decrease or discount." },
  { topic: "Average Speed", formula: "Avg Speed = (2×u×v)/(u + v) for equal distances", note: "Also convert km/h × 5/18 = m/s." },
  { topic: "Time & Work", formula: "Work = Efficiency × Time | M₁D₁H₁/W₁ = M₂D₂H₂/W₂", note: "Assume Total Work = LCM of days." },
  { topic: "Clock Angle", formula: "Angle = |30H − 5.5M| (reflex = 360° − θ)", note: "Check obtuse vs acute angle asked in question." },
  { topic: "Ranking Formula", formula: "Total = Left + Right − 1", note: "Remember −1 so the common person is not counted twice." },
  { topic: "Painted Cube (n cuts/side)", formula: "3-face=8 | 2-face=12(n−2) | 1-face=6(n−2)² | 0-face=(n−2)³", note: "Where n = big side ÷ small side." },
];

export const APTITUDE_BOOKS = [
  { source: "Quantitative Aptitude – R.S. Aggarwal", role: "Comprehensive arithmetic foundation & topic drills." },
  { source: "गणित व बुद्धिमत्ता – सचिन ढवळे / पंढरीनाथ राणे (Marathi)", role: "MPSC-specific bilingual tricks & previous-year solved sets." },
  { source: "MPSC Combined Group B & C Previous Papers", role: "Real speed, complexity & recurring question pattern practice." },
];

export const APTITUDE_MINI_TEST_QUESTIONS: AptitudeMiniMcq[] = [
  {
    id: "apt_q1",
    question: "Q1. What is the angle between the hour and minute hands of a clock at 3:30?",
    options: ["60°", "75°", "90°", "105°"],
    correctIndex: 1,
    explanation: "|30(3) − 5.5(30)| = |90 − 165| = 75°.",
  },
  {
    id: "apt_q2",
    question: "Q2. If 12 workers complete a job in 15 days, how many days will 18 workers take?",
    options: ["8 days", "10 days", "12 days", "22.5 days"],
    correctIndex: 1,
    explanation: "M₁D₁ = M₂D₂ → 12 × 15 = 18 × D₂ → D₂ = 180 / 18 = 10 days.",
  },
  {
    id: "apt_q3",
    question: "Q3. A price increases by 20% and then decreases by 20%. What is the net percentage change?",
    options: ["0% (No change)", "+4%", "−4%", "−2%"],
    correctIndex: 2,
    explanation: "Net % = +20 − 20 + (20 × −20)/100 = −4% (4% decrease).",
  },
  {
    id: "apt_q4",
    question: "Q4. In a row of students, A is 12th from the left and 19th from the right. Total students in the row?",
    options: ["29", "30", "31", "32"],
    correctIndex: 1,
    explanation: "Total = 12 + 19 − 1 = 30 students.",
  },
  {
    id: "apt_q5",
    question: "Q5. Find the difference between Compound Interest and Simple Interest on Rs 10,000 at 10% p.a. for 2 years.",
    options: ["Rs 50", "Rs 100", "Rs 200", "Rs 250"],
    correctIndex: 1,
    explanation: "2-Year Difference = P(R/100)² = 10000 × (10/100)² = 10000 × 0.01 = Rs 100.",
  },
];
