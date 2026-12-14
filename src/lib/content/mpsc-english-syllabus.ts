export type EnglishPartId = "grammar" | "vocabulary" | "comprehension";

export interface EnglishChapter {
  chapterNo: number;
  title: string;
  marathiTitle: string;
  priorityTag?: string;
  bilingualNoteMr: string;
  topics: string[];
}

export interface EnglishPart {
  id: EnglishPartId;
  title: string;
  marathiTitle: string;
  chapterCount: number;
  chapters: EnglishChapter[];
}

export interface EnglishFlashcardItem {
  category: "Idiom & Phrase" | "One-Word Substitution" | "Phrasal Verb" | "Confusing Words";
  front: string;
  meaningEn: string;
  meaningMr: string;
  example: string;
}

export interface EnglishMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  explanationMr: string;
}

export const OFFICIAL_ENGLISH_SCOPE = {
  stages: [
    { examStage: "Group B Prelims", coverage: "Not separately listed in common Prelims syllabus" },
    { examStage: "Group C Prelims", coverage: "Not separately listed in common Prelims syllabus" },
    {
      examStage: "Group B Mains Paper 1",
      coverage: "English language (50 questions / 100 marks at degree standard alongside Marathi)",
    },
    {
      examStage: "Group C Mains Paper 1",
      coverage:
        "English language (50 questions / 100 marks at degree standard for combined non-technical cadres; technical cadres may differ)",
    },
  ],
  officialMainsTopics: [
    "Common vocabulary",
    "Sentence structure",
    "Grammar",
    "Idioms and phrases with their meanings and usage",
    "Comprehension of passages",
  ],
  stiNote:
    "For State Tax Inspector (STI) preparation, English is an integral part of common Mains Paper 1, while STI-specific Economics & Taxation belongs to post-specific Paper 2.",
  curriculumNote:
    "Official Mains Paper 1 lists five broad headings rather than a granular 26-chapter list. These 26 chapters (Parts A, B & C) expand those headings into a complete study sequence with bilingual English + Marathi explanations.",
  officialReferences: [
    { label: "MPSC Official Portal (Notifications & PYQs)", url: "https://mpsc.gov.in" },
    {
      label: "Group B Mains English & Marathi Syllabus Reference",
      url: "https://arvindthombre.com/exams/mpsc/group-b-combined/syllabus",
    },
    {
      label: "Group C Mains English & Marathi Syllabus Reference",
      url: "https://arvindthombre.com/exams/mpsc/group-c-combined/syllabus",
    },
  ],
};

export const ENGLISH_PARTS: EnglishPart[] = [
  {
    id: "grammar",
    title: "Part A – English Grammar",
    marathiTitle: "इंग्रजी व्याकरण",
    chapterCount: 15,
    chapters: [
      {
        chapterNo: 1,
        title: "Chapter 1: Parts of Speech",
        marathiTitle: "शब्दांच्या जाती",
        bilingualNoteMr: "नाम, सर्वनाम, क्रियापद, विशेषण, क्रियाविशेषण, शब्दयोगी/उभयान्वयी/केवलप्रयोगी अव्यये आणि उपपदे (Articles) ओळखणे.",
        topics: [
          "Noun, Pronoun, Verb, Adjective, Adverb",
          "Preposition, Conjunction, Interjection & Articles",
          "Identification of parts of speech in context sentences",
        ],
      },
      {
        chapterNo: 2,
        title: "Chapter 2: Nouns",
        marathiTitle: "नाम",
        bilingualNoteMr: "नामाचे प्रकार (Proper, Common, Collective, Abstract, Material), एकवचन-अनेकवचन, लिंग व षष्ठी विभक्ती.",
        topics: [
          "Proper, Common, Collective, Abstract & Material nouns",
          "Countable vs uncountable nouns; singular and plural nouns",
          "Gender, possessive nouns & noun formation",
        ],
      },
      {
        chapterNo: 3,
        title: "Chapter 3: Pronouns",
        marathiTitle: "सर्वनाम",
        bilingualNoteMr: "सर्वनामाचे प्रकार आणि कर्त्यानुसार योग्य सर्वनामाचा वापर.",
        topics: [
          "Personal, Possessive, Reflexive, Demonstrative & Relative pronouns",
          "Interrogative, Indefinite & Reciprocal pronouns",
          "Pronoun agreement & correct usage in sentences",
        ],
      },
      {
        chapterNo: 4,
        title: "Chapter 4: Verbs",
        marathiTitle: "क्रियापदे",
        bilingualNoteMr: "सकर्मक (Transitive), अकर्मक (Intransitive), सहाय्यकारी (Helping/Modal) क्रियापदे आणि V1–V5 रूपे.",
        topics: [
          "Main, Helping, Transitive, Intransitive, Regular & Irregular verbs",
          "Finite vs non-finite verbs & Modal auxiliary verbs",
          "Subject-verb agreement & verb forms (V1, V2, V3, V4, V5)",
        ],
      },
      {
        chapterNo: 5,
        title: "Chapter 5: Tenses",
        marathiTitle: "काळ",
        priorityTag: "High-Priority Grammar Chapter",
        bilingualNoteMr: "वर्तमान, भूत आणि भविष्य काळांचे सर्व १२ उपप्रकार, काळ ओळखणे व वाक्य रूपांतरण.",
        topics: [
          "All 4 Present tenses: Simple, Continuous, Perfect & Perfect Continuous",
          "All 4 Past tenses: Simple, Continuous, Perfect & Perfect Continuous",
          "All 4 Future tenses: Simple, Continuous, Perfect & Perfect Continuous",
          "Tense identification, tense transformation & correct tense selection",
        ],
      },
      {
        chapterNo: 6,
        title: "Chapter 6: Articles",
        marathiTitle: "उपपदे (A, An, The)",
        bilingualNoteMr: "स्वरोच्चारापूर्वी 'An' (उदा. an honest man), निश्चित नामापूर्वी 'The' आणि Zero Article नियम.",
        topics: [
          "Use of A, An (vowel sound) & The (definite); Zero article",
          "Articles with proper nouns, geographical names & unique objects",
          "Common article errors in MPSC MCQs",
        ],
      },
      {
        chapterNo: 7,
        title: "Chapter 7: Prepositions",
        marathiTitle: "शब्दयोगी अव्यय",
        bilingualNoteMr: "In/On/At, Since/For, Between/Among आणि 'good at English' यांसारखे अचूक Preposition वापर नियम.",
        topics: [
          "Prepositions of time, place, direction & movement",
          "In/On/At, By/With/From, Since/For, Between/Among, Above/Over, Below/Under",
          "Fixed prepositional phrases & correct usage",
        ],
      },
      {
        chapterNo: 8,
        title: "Chapter 8: Conjunctions",
        marathiTitle: "उभयान्वयी अव्यय",
        bilingualNoteMr: "Either–Or, Neither–Nor, Not only–But also, Although/Though या जोडशब्दांचे अचूक वाक्यसंयोजन.",
        topics: [
          "Coordinating, Subordinating & Correlative conjunctions",
          "And/But/Or/Nor, Either–Or, Neither–Nor, Not only–But also",
          "Although/Though, Because/Since & sentence joining",
        ],
      },
      {
        chapterNo: 9,
        title: "Chapter 9: Adjectives and Adverbs",
        marathiTitle: "विशेषण व क्रियाविशेषण",
        bilingualNoteMr: "तुलनेच्या पातळ्या (Positive, Comparative, Superlative Degree) आणि क्रियाविशेषणांचे प्रकार.",
        topics: [
          "Types of adjectives & Degrees of comparison (Positive, Comparative, Superlative)",
          "Adverbs of manner, time, place, frequency & degree",
          "Correct adjective vs adverb placement and usage",
        ],
      },
      {
        chapterNo: 10,
        title: "Chapter 10: Subject-Verb Agreement",
        marathiTitle: "कर्ता आणि क्रियापद सुसंगती",
        bilingualNoteMr: "एकवचनी/अनेकवचनी कर्ता, Each/Every, Along with, Neither–Nor नुसार क्रियापदाची सुसंगती.",
        topics: [
          "Singular/plural subject & verb; collective nouns",
          "Either/Neither, Each/Every, Along with/As well as, Neither–Nor/Either–Or",
          "Indefinite pronouns & subjects separated from verb",
        ],
      },
      {
        chapterNo: 11,
        title: "Chapter 11: Active and Passive Voice",
        marathiTitle: "कर्तरी व कर्मणी प्रयोग",
        bilingualNoteMr: "काळानुसार Active चे Passive Voice मध्ये रूपांतरण (उदा. 'English is taught by the teacher').",
        topics: [
          "Tense-wise Active ↔ Passive transformation",
          "Passive with modal verbs, two objects, imperatives, interrogatives & infinitives",
          "Voice identification & error correction",
        ],
      },
      {
        chapterNo: 12,
        title: "Chapter 12: Direct and Indirect Speech",
        marathiTitle: "प्रत्यक्ष व अप्रत्यक्ष कथन",
        bilingualNoteMr: "प्रत्यक्ष कथनाचे अप्रत्यक्ष कथनात रूपांतर करताना काळ, सर्वनाम व कालदर्शक शब्दांमधील बदल.",
        topics: [
          "Reporting verbs, tense changes, pronoun changes & time/place changes",
          "Assertive, Interrogative, Imperative & Exclamatory transformations",
          "Requests, commands & reporting exercises",
        ],
      },
      {
        chapterNo: 13,
        title: "Chapter 13: Sentence Structure",
        marathiTitle: "वाक्यरचना",
        bilingualNoteMr: "Simple, Compound आणि Complex वाक्य प्रकार, मुख्य व गौण उपवाक्ये (Clauses) ओळखणे.",
        topics: [
          "Subject, predicate, object and complement; phrase vs clause identification",
          "Simple, Compound & Complex sentences; independent & dependent clauses",
          "Sentence transformation, rearrangement & correct formation",
        ],
      },
      {
        chapterNo: 14,
        title: "Chapter 14: Modals and Conditionals",
        marathiTitle: "सहाय्यकारी क्रियापदे व अटींची वाक्ये",
        bilingualNoteMr: "Can/Could, May/Might, Shall/Should, Must/Ought to व Zero/First/Second/Third Conditionals.",
        topics: [
          "Can/Could, May/Might, Shall/Should, Will/Would, Must/Ought to, Need/Dare",
          "Zero, First, Second, Third & Mixed conditionals",
          "Modal-based sentence correction",
        ],
      },
      {
        chapterNo: 15,
        title: "Chapter 15: Question Tags and Other Grammar Rules",
        marathiTitle: "संक्षिप्त प्रश्न (Question Tags) व इतर नियम",
        bilingualNoteMr: "होकारार्थी वाक्याचा नकारार्थी Question Tag आणि नकारार्थी वाक्याचा होकारार्थी Question Tag व इतर अपवाद.",
        topics: [
          "Question tags; Affirmative, Negative, Interrogative, Imperative & Exclamatory transformations",
          "Parallelism, conditional expressions & common grammatical exceptions",
          "Sentence correction drills",
        ],
      },
    ],
  },
  {
    id: "vocabulary",
    title: "Part B – Vocabulary",
    marathiTitle: "शब्दसंग्रह",
    chapterCount: 6,
    chapters: [
      {
        chapterNo: 16,
        title: "Chapter 16: Synonyms",
        marathiTitle: "समानार्थी शब्द",
        bilingualNoteMr: "संदर्भानुसार समानार्थी शब्द ओळखणे (उदा. Abundant = Plentiful / विपुल).",
        topics: [
          "Common, advanced & context-based synonyms",
          "One-word meaning identification & vocabulary-based MCQs",
        ],
      },
      {
        chapterNo: 17,
        title: "Chapter 17: Antonyms",
        marathiTitle: "विरुद्धार्थी शब्द",
        bilingualNoteMr: "उपसर्ग (un-, in-, dis-) वापरून किंवा संदर्भानुसार विरुद्धार्थी शब्द ओळखणे.",
        topics: [
          "Common, advanced & prefix-based opposites",
          "Context-based antonyms & opposite-word identification",
        ],
      },
      {
        chapterNo: 18,
        title: "Chapter 18: Idioms and Phrases",
        marathiTitle: "वाक्प्रचार व म्हणी",
        bilingualNoteMr: "इंग्रजी वाक्प्रचारांचा अचूक अर्थ आणि वाक्यात वापर (उदा. A piece of cake = अतिशय सोपे काम).",
        topics: [
          "Common English idioms, idiomatic expressions & phrasal verbs",
          "Meaning identification, sentence usage & fill-in-the-blanks",
        ],
      },
      {
        chapterNo: 19,
        title: "Chapter 19: One-Word Substitution",
        marathiTitle: "शब्दसमूहाबद्दल एक शब्द",
        bilingualNoteMr: "संपूर्ण वर्णनासाठी नेमका एक शब्द (उदा. One who loves books = Bibliophile / पुस्तकप्रेमी).",
        topics: [
          "People/professions (Poet, Polyglot), places (Library) & traits (Illiterate, Bibliophile)",
          "Scientific, government & administration vocabulary",
        ],
      },
      {
        chapterNo: 20,
        title: "Chapter 20: Spelling and Word Formation",
        marathiTitle: "शब्दलेखन व शब्दनिर्मिती",
        bilingualNoteMr: "अचूक/चूक शुद्धलेखन (Spelling), उपसर्ग-प्रत्यय, Homophones आणि शब्दरूप बदल.",
        topics: [
          "Commonly confused words; correct & incorrect spelling identification",
          "Prefixes, suffixes, root words, compound words, homophones & homonyms",
          "Noun and adjective word forms",
        ],
      },
      {
        chapterNo: 21,
        title: "Chapter 21: Phrasal Verbs and Confusing Words",
        marathiTitle: "क्रियापद वाक्प्रचार व गोंधळात टाकणारे शब्द",
        bilingualNoteMr: "Look after, Look into, Give up, Call off तसेच Affect/Effect, Advice/Advise यांतील सूक्ष्म फरक.",
        topics: [
          "Look after, Look into, Give up, Put off, Carry on, Bring up, Call off, Turn down",
          "Affect vs Effect, Accept vs Except, Advice vs Advise, Their vs There vs They're",
        ],
      },
    ],
  },
  {
    id: "comprehension",
    title: "Part C – Sentence Skills and Comprehension",
    marathiTitle: "वाक्यकौशल्य व उतारा आकलन",
    chapterCount: 5,
    chapters: [
      {
        chapterNo: 22,
        title: "Chapter 22: Error Detection",
        marathiTitle: "त्रुटी शोधणे",
        bilingualNoteMr: "वाक्याच्या कोणत्या भागात व्याकरणाची चूक (Subject-verb, Tense, Article, Preposition) आहे ते शोधणे.",
        topics: [
          "Subject-verb, tense, article, preposition, pronoun, adjective/adverb & conjunction errors",
          "Singular-plural, incorrect word usage & sentence-level error spotting",
        ],
      },
      {
        chapterNo: 23,
        title: "Chapter 23: Sentence Improvement and Correction",
        marathiTitle: "वाक्य सुधारणा व दुरुस्ती",
        bilingualNoteMr: "अधोरेखित भाग व्याकरणदृष्ट्या अधिक अचूक शब्दांनी बदलणे व रिकाम्या जागा भरणे.",
        topics: [
          "Sentence correction, improvement, fill in the blanks & word selection",
          "Grammar-based completion, phrase replacement & transformation",
        ],
      },
      {
        chapterNo: 24,
        title: "Chapter 24: Sentence Arrangement",
        marathiTitle: "वाक्यांचा योग्य क्रम",
        bilingualNoteMr: "अव्यवस्थित दिलेली वाक्ये (PQRS / Para-jumbles) तार्किक क्रमाने लावणे.",
        topics: [
          "Jumbled words, jumbled sentences & paragraph arrangement",
          "Logical sequence, opening/closing sentences, coherence and flow",
        ],
      },
      {
        chapterNo: 25,
        title: "Chapter 25: Reading Comprehension",
        marathiTitle: "उतारा आकलन",
        bilingualNoteMr: "उताऱ्याची मध्यवर्ती कल्पना, शीर्षक, लेखक दृष्टिकोण, संदर्भानुसार शब्दार्थ व निष्कर्ष काढणे.",
        topics: [
          "Central idea, supporting details, author's purpose, tone & attitude",
          "Vocabulary in context, inference, fact vs opinion, true/false & suitable title selection",
        ],
      },
      {
        chapterNo: 26,
        title: "Chapter 26: Cloze Test and Fill in the Blanks",
        marathiTitle: "क्लोज टेस्ट व रिकाम्या जागा",
        bilingualNoteMr: "संपूर्ण परिच्छेदातील रिकाम्या जागा व्याकरण व संदर्भाच्या आधारे अचूक शब्दांनी भरणे.",
        topics: [
          "Single-word & multiple blanks; grammar, vocabulary & context-based blanks",
          "Paragraph completion and logical word selection",
        ],
      },
    ],
  },
];

export const ENGLISH_IDIOMS_EXAMPLES = [
  { idiom: "A piece of cake", meaningEn: "Very easy", meaningMr: "अतिशय सोपे काम" },
  { idiom: "Once in a blue moon", meaningEn: "Very rarely", meaningMr: "कधीतरी / अतिशय दुर्मिळ" },
  { idiom: "Break the ice", meaningEn: "Start a conversation", meaningMr: "संवादाची सुरुवात करणे / संकोच दूर करणे" },
  { idiom: "Hit the nail on the head", meaningEn: "Say exactly the right thing", meaningMr: "नेमके व अचूक बोलणे" },
  { idiom: "Under the weather", meaningEn: "Feeling unwell", meaningMr: "तब्येत ठीक नसणे" },
];

export const ENGLISH_ONE_WORD_EXAMPLES = [
  { description: "A person who writes poems", oneWord: "Poet", meaningMr: "कवी" },
  { description: "A person who cannot read or write", oneWord: "Illiterate", meaningMr: "निरक्षर" },
  { description: "A person who loves books", oneWord: "Bibliophile", meaningMr: "पुस्तकप्रेमी" },
  { description: "A place where books are kept", oneWord: "Library", meaningMr: "ग्रंथालय" },
  { description: "A person who speaks many languages", oneWord: "Polyglot", meaningMr: "बहुभाषी" },
];

export const ENGLISH_FLASHCARDS: EnglishFlashcardItem[] = [
  ...ENGLISH_IDIOMS_EXAMPLES.map((i) => ({
    category: "Idiom & Phrase" as const,
    front: i.idiom,
    meaningEn: i.meaningEn,
    meaningMr: i.meaningMr,
    example: `The English grammar section was ${i.idiom.toLowerCase()}.`,
  })),
  ...ENGLISH_ONE_WORD_EXAMPLES.map((o) => ({
    category: "One-Word Substitution" as const,
    front: o.oneWord,
    meaningEn: o.description,
    meaningMr: o.meaningMr,
    example: `${o.description} is called a/an ${o.oneWord.toLowerCase()}.`,
  })),
  {
    category: "Phrasal Verb",
    front: "Look after / Look into",
    meaningEn: "Look after = take care of; Look into = investigate",
    meaningMr: "सांभाळ करणे / सखोल चौकशी करणे",
    example: "The committee will look into the case while nurses look after patients.",
  },
  {
    category: "Phrasal Verb",
    front: "Give up / Put off / Call off",
    meaningEn: "Give up = stop trying/habit; Put off = postpone; Call off = cancel",
    meaningMr: "सोडून देणे / पुढे ढकलणे / रद्द करणे",
    example: "They called off the match after twice putting it off.",
  },
  {
    category: "Phrasal Verb",
    front: "Carry on / Bring up / Turn down",
    meaningEn: "Carry on = continue; Bring up = raise/mention; Turn down = reject/reduce",
    meaningMr: "सुरू ठेवणे / वाढवणे किंवा विषय मांडणे / नाकारणे",
    example: "Do not turn down an opportunity; carry on your revision.",
  },
  {
    category: "Confusing Words",
    front: "Affect vs Effect",
    meaningEn: "Affect (verb) = to influence; Effect (noun) = result/consequence",
    meaningMr: "परिणाम करणे (क्रियापद) विरुद्ध परिणाम (नाम)",
    example: "Heavy rain can affect crops and have a major effect on prices.",
  },
  {
    category: "Confusing Words",
    front: "Advice vs Advise / Accept vs Except",
    meaningEn: "Advice (noun) vs Advise (verb); Accept (receive) vs Except (excluding)",
    meaningMr: "सल्ला (नाम) वि. सल्ला देणे (क्रियापद); स्वीकारणे वि. सोडून/वगळता",
    example: "Please accept my advice: revise every chapter except skipped notes.",
  },
  {
    category: "Confusing Words",
    front: "Their vs There vs They're",
    meaningEn: "Their = possessive; There = place; They're = They are",
    meaningMr: "त्यांचे (षष्ठी) वि. तेथे (स्थळ) वि. ते आहेत",
    example: "They're keeping their books over there on the desk.",
  },
];

export const ENGLISH_BOOKS = [
  { book: "Objective General English – S.P. Bakshi", purpose: "Grammar and objective questions" },
  { book: "High School English Grammar and Composition – Wren & Martin", purpose: "Grammar fundamentals" },
  { book: "Word Power Made Easy – Norman Lewis", purpose: "Vocabulary building" },
  { book: "English Vocabulary in Use – Cambridge", purpose: "Vocabulary practice" },
];

export const ENGLISH_30_DAY_TIMETABLE = [
  { days: "Days 1–3", chapters: "Parts of speech, nouns, pronouns", dailyPractice: "30 questions" },
  { days: "Days 4–6", chapters: "Verbs, tenses", dailyPractice: "40 questions" },
  { days: "Days 7–9", chapters: "Articles, prepositions, conjunctions", dailyPractice: "40 questions" },
  { days: "Days 10–12", chapters: "Adjectives, adverbs, subject-verb agreement", dailyPractice: "40 questions" },
  { days: "Days 13–15", chapters: "Active/passive, direct/indirect speech", dailyPractice: "40 questions" },
  { days: "Days 16–18", chapters: "Sentence structure, modals, conditionals", dailyPractice: "40 questions" },
  { days: "Days 19–21", chapters: "Synonyms, antonyms, idioms", dailyPractice: "40 questions" },
  { days: "Days 22–23", chapters: "One-word substitution, spelling", dailyPractice: "40 questions" },
  { days: "Days 24–25", chapters: "Error detection, sentence improvement", dailyPractice: "40 questions" },
  { days: "Days 26–27", chapters: "Reading comprehension, cloze test", dailyPractice: "3 passages daily" },
  { days: "Day 28", chapters: "Sentence arrangement and revision", dailyPractice: "50 questions" },
  { days: "Day 29", chapters: "Previous-year questions", dailyPractice: "1 paper" },
  { days: "Day 30", chapters: "Full-length English mock test", dailyPractice: "1 timed test" },
];

export const ENGLISH_DAILY_ROUTINE = [
  { block: "Grammar lessons", duration: "30 minutes" },
  { block: "Vocabulary & idioms", duration: "20 minutes" },
  { block: "Reading comprehension", duration: "20 minutes" },
  { block: "MCQ practice", duration: "30 minutes" },
];

export const ENGLISH_MINI_TEST_QUESTIONS: EnglishMiniMcq[] = [
  {
    id: "eng_q1",
    question: "Q1. Choose the correct sentence.",
    options: [
      "A. He go to school every day.",
      "B. He goes to school every day.",
      "C. He going to school every day.",
      "D. He gone to school every day.",
    ],
    correctIndex: 1,
    explanationEn: "With a third-person singular subject ('He') in Simple Present Tense for daily habits, the verb takes '-es' ('goes').",
    explanationMr: "साध्या वर्तमानकाळात (Simple Present) तृतीय पुरुषी एकवचनी कर्ता ('He') असल्यास क्रियापदाला 's/es' प्रत्यय लागतो ('He goes').",
  },
  {
    id: "eng_q2",
    question: "Q2. Choose the correct article: He is ___ honest man.",
    options: ["A. A", "B. An", "C. The", "D. No article"],
    correctIndex: 1,
    explanationEn: "'Honest' begins with a silent 'h' and a vowel sound ('ऑनेस्ट'), so indefinite article 'An' is used.",
    explanationMr: "'honest' मध्ये 'h' चा उच्चार नसून स्वराचा ('ऑ') उच्चार होतो, म्हणून 'An' हे उपपद वापरतात.",
  },
  {
    id: "eng_q3",
    question: "Q3. Choose the synonym of 'Abundant'.",
    options: ["A. Rare", "B. Plentiful", "C. Little", "D. Empty"],
    correctIndex: 1,
    explanationEn: "'Abundant' means existing in large quantities — its synonym is 'Plentiful'.",
    explanationMr: "'Abundant' म्हणजे विपुल किंवा मुबलक; त्याचा समानार्थी शब्द 'Plentiful' आहे.",
  },
  {
    id: "eng_q4",
    question: "Q4. Choose the correct preposition: She is good ___ English.",
    options: ["A. in", "B. on", "C. at", "D. for"],
    correctIndex: 2,
    explanationEn: "With skill or proficiency after 'good/bad/clever', the fixed preposition is 'at' ('good at English').",
    explanationMr: "एखाद्या विषयातील किंवा कौशल्यातील प्राविण्य दर्शवण्यासाठी 'good at' हा स्थिर शब्दयोगी प्रयोग केला जातो.",
  },
  {
    id: "eng_q5",
    question: "Q5. Choose the correct passive voice: The teacher teaches English.",
    options: [
      "A. English taught by the teacher.",
      "B. English is taught by the teacher.",
      "C. English was teach by the teacher.",
      "D. English has teach by the teacher.",
    ],
    correctIndex: 1,
    explanationEn: "Simple Present Active ('teaches') converts to Passive as 'is/am/are + V3' → 'English is taught by the teacher.'",
    explanationMr: "साध्या वर्तमानकाळातील Passive Voice ची रचना 'is/am/are + क्रियापदाचे तिसरे रूप (taught)' अशी होते.",
  },
];
