export type MarathiPartId = "grammar" | "vocabulary" | "proverbs_idioms" | "comprehension";

export interface MarathiChapter {
  chapterNo: number;
  titleMr: string;
  titleEn: string;
  priorityTag?: string;
  examStage: "MAINS_PAPER_1";
  paper: "Group B & C Mains Paper 1";
  syllabusVersion: string;
  isOfficialTopic: boolean;
  bilingualRuleEn: string;
  topics: string[];
}

export interface MarathiPart {
  id: MarathiPartId;
  titleMr: string;
  titleEn: string;
  chapterCount: number;
  chapters: MarathiChapter[];
}

export interface MarathiFlashcardItem {
  category: "समानार्थी" | "विरुद्धार्थी" | "एक शब्द" | "म्हण" | "वाक्प्रचार";
  front: string;
  answerMr: string;
  noteEn: string;
}

export interface MarathiSandhiSamasDrill {
  id: string;
  type: "समास" | "संधी" | "शुद्धलेखन";
  prompt: string;
  options: string[];
  correctIndex: number;
  ruleMr: string;
}

export interface MarathiMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationMr: string;
  explanationEn: string;
  examMeta: string;
}

export const OFFICIAL_MARATHI_SCOPE = {
  officialHeadingMr:
    "सर्वसामान्य शब्दसंग्रह, वाक्यरचना, व्याकरण, म्हणी व वाक्प्रचार यांचा अर्थ आणि उपयोग तसेच उताऱ्यावरील प्रश्नांची उत्तरे.",
  officialHeadingEn:
    "General vocabulary, sentence structure, grammar, meanings and usage of proverbs and idioms, and comprehension questions based on passages.",
  stages: [
    { examStage: "Group B Prelims", coverage: "Not separately listed in the common Prelims syllabus" },
    { examStage: "Group C Prelims", coverage: "Not separately listed in the common Prelims syllabus" },
    {
      examStage: "Group B Mains Paper 1",
      coverage: "50 questions, 100 marks, Class 12 standard (combined non-gazetted Group B)",
    },
    {
      examStage: "Group C Mains Paper 1",
      coverage:
        "50 questions, 100 marks, Class 12 standard (common Group C cadres; verify post-wise notification)",
    },
  ],
  curriculumNote:
    "The official Mains syllabus uses broad headings. These 28 chapters across Parts A–D form an expanded MyPrepMaster teaching and practice curriculum (distinct from verbatim official notifications). Always check the relevant recruitment notification.",
  officialReferences: [
    { label: "MPSC Official Website", url: "https://mpsc.gov.in" },
    { label: "Official MPSC Syllabus PDF Directory", url: "https://www.vidyaprabodhini.com/resources" },
    {
      label: "Group B & Group C Syllabus Reference",
      url: "https://www.mpscplanner.com/articles/mpsc-combine-syllabus",
    },
  ],
};

export const MARATHI_PARTS: MarathiPart[] = [
  {
    id: "grammar",
    titleMr: "भाग अ – मराठी व्याकरण",
    titleEn: "Part A – Marathi Grammar",
    chapterCount: 18,
    chapters: [
      {
        chapterNo: 1,
        titleMr: "प्रकरण 1: वर्णविचार",
        titleEn: "Marathi Letters and Sounds",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Vowels (ह्रस्व/दीर्घ/संयुक्त), Consonants, अनुस्वार, विसर्ग, अनुनासिक, articulation places (उच्चारस्थान), and वर्ण vs अक्षर.",
        topics: [
          "वर्ण म्हणजे काय?",
          "स्वर",
          "व्यंजन",
          "स्वरांचे प्रकार",
          "व्यंजनांचे प्रकार",
          "ह्रस्व स्वर",
          "दीर्घ स्वर",
          "संयुक्त स्वर",
          "अनुस्वार",
          "विसर्ग",
          "अनुनासिक",
          "उच्चारस्थान",
          "वर्णमाला क्रम",
          "अक्षर आणि वर्ण यांतील फरक",
        ],
      },
      {
        chapterNo: 2,
        titleMr: "प्रकरण 2: शब्दांच्या जाती",
        titleEn: "Parts of Speech",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "8 Marathi Parts of Speech split into 4 विकारी (declinable) and 4 अविकारी (indeclinable) word classes.",
        topics: [
          "नाम",
          "सर्वनाम",
          "विशेषण",
          "क्रियापद",
          "क्रियाविशेषण अव्यय",
          "शब्दयोगी अव्यय",
          "उभयान्वयी अव्यय",
          "केवलप्रयोगी अव्यय",
          "विकारी शब्द",
          "अविकारी शब्द",
        ],
      },
      {
        chapterNo: 3,
        titleMr: "प्रकरण 3: नाम",
        titleEn: "Noun",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Proper, Common, Abstract, Collective & Material nouns plus noun derivation, gender, number & case forms.",
        topics: [
          "नामाची व्याख्या",
          "सामान्यनाम",
          "विशेषनाम",
          "भाववाचक नाम",
          "समूहवाचक नाम",
          "पदार्थवाचक नाम",
          "नामनिर्मिती",
          "नामाचे लिंग",
          "नामाचे वचन",
          "नामाचे विभक्तीनुसार रूप",
        ],
      },
      {
        chapterNo: 4,
        titleMr: "प्रकरण 4: सर्वनाम",
        titleEn: "Pronoun",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Personal, Demonstrative, Interrogative, Relative, Reflexive, Indefinite & General pronouns with common error checks.",
        topics: [
          "सर्वनामाची व्याख्या",
          "पुरुषवाचक सर्वनाम",
          "दर्शक सर्वनाम",
          "प्रश्नार्थक सर्वनाम",
          "संबंधी सर्वनाम",
          "आत्मवाचक सर्वनाम",
          "अनिश्चित सर्वनाम",
          "सामान्य सर्वनाम",
          "सर्वनामांचे उपयोग",
          "सर्वनामातील सामान्य चुका",
        ],
      },
      {
        chapterNo: 5,
        titleMr: "प्रकरण 5: विशेषण",
        titleEn: "Adjective",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Adjectives of quality, number, quantity, pronominal & ordinal forms modifying विशेष्य.",
        topics: [
          "विशेषणाची व्याख्या",
          "गुणवाचक विशेषण",
          "संख्यावाचक विशेषण",
          "परिमाणवाचक विशेषण",
          "सार्वनामिक विशेषण",
          "क्रमवाचक विशेषण",
          "विशेषण आणि विशेष्य",
          "विशेषणांचे योग्य उपयोग",
          "विशेषणांचे वाक्यांतील स्थान",
        ],
      },
      {
        chapterNo: 6,
        titleMr: "प्रकरण 6: क्रियापद",
        titleEn: "Verb",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Transitive/Intransitive, main/auxiliary, compound, derived & causative verbs built on verb stems (धातू).",
        topics: [
          "क्रियापदाची व्याख्या",
          "सकर्मक क्रियापद",
          "अकर्मक क्रियापद",
          "मुख्य क्रियापद",
          "सहाय्यक क्रियापद",
          "संयुक्त क्रियापद",
          "साधित क्रियापद",
          "प्रयोजक क्रियापद",
          "क्रियापदाचे रूप",
          "धातू आणि धातुसाधित शब्द",
        ],
      },
      {
        chapterNo: 7,
        titleMr: "प्रकरण 7: काळ",
        titleEn: "Tense",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Present, Past & Future tenses with Simple, Continuous & Perfect sub-forms plus tense transformation.",
        topics: [
          "वर्तमानकाळ",
          "भूतकाळ",
          "भविष्यकाळ",
          "साधा वर्तमानकाळ",
          "अपूर्ण वर्तमानकाळ",
          "पूर्ण वर्तमानकाळ",
          "साधा भूतकाळ",
          "अपूर्ण भूतकाळ",
          "पूर्ण भूतकाळ",
          "साधा भविष्यकाळ",
          "काळ ओळखणे",
          "काळानुसार वाक्यरूप बदल",
        ],
      },
      {
        chapterNo: 8,
        titleMr: "प्रकरण 8: लिंग",
        titleEn: "Gender",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Masculine, Feminine & Neuter identification, transformation, and adjective/verb agreement.",
        topics: [
          "पुल्लिंग",
          "स्त्रीलिंग",
          "नपुंसकलिंग",
          "लिंग ओळखणे",
          "लिंग बदल",
          "लिंगानुसार शब्दरूप",
          "लिंगानुसार विशेषण बदल",
          "लिंगानुसार क्रियापद बदल",
        ],
      },
      {
        chapterNo: 9,
        titleMr: "प्रकरण 9: वचन",
        titleEn: "Number",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Singular & Plural identification and inflection across nouns, pronouns & verbs.",
        topics: [
          "एकवचन",
          "अनेकवचन",
          "वचन ओळखणे",
          "एकवचनाचे अनेकवचन",
          "अनेकवचनाचे एकवचन",
          "नामांचे वचन बदल",
          "सर्वनामांचे वचन बदल",
          "वचनानुसार क्रियापद बदल",
        ],
      },
      {
        chapterNo: 10,
        titleMr: "प्रकरण 10: विभक्ती",
        titleEn: "Case System",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "All 8 cases (प्रथमा through सप्तमी + संबोधन), Vibhakti suffixes (प्रत्यय) & grammatical roles.",
        topics: [
          "विभक्तीची व्याख्या",
          "प्रथमा विभक्ती",
          "द्वितीया विभक्ती",
          "तृतीया विभक्ती",
          "चतुर्थी विभक्ती",
          "पंचमी विभक्ती",
          "षष्ठी विभक्ती",
          "सप्तमी विभक्ती",
          "संबोधन",
          "विभक्ती प्रत्यय",
          "विभक्ती ओळखणे",
          "विभक्तीचे वाक्यातील उपयोग",
        ],
      },
      {
        chapterNo: 11,
        titleMr: "प्रकरण 11: प्रयोग",
        titleEn: "Voice and Usage",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Identifying and converting between कर्तरी, कर्मणी & भावे प्रयोग.",
        topics: [
          "प्रयोग म्हणजे काय?",
          "कर्तरी प्रयोग",
          "कर्मणी प्रयोग",
          "भावे प्रयोग",
          "प्रयोग ओळखणे",
          "कर्तरी ते कर्मणी रूपांतर",
          "कर्मणी ते कर्तरी रूपांतर",
          "प्रयोगानुसार क्रियापद बदल",
          "प्रयोगातील सामान्य चुका",
        ],
      },
      {
        chapterNo: 12,
        titleMr: "प्रकरण 12: समास",
        titleEn: "Compound Words",
        priorityTag: "महत्त्वाचा व्याकरण विभाग",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Compound dissolution (समासविग्रह) across अव्ययीभाव, तत्पुरुष, कर्मधारय, द्विगू, द्वंद्व & बहुव्रीही.",
        topics: [
          "समासाची व्याख्या",
          "समास आणि समासविग्रह",
          "अव्ययीभाव समास",
          "तत्पुरुष समास",
          "कर्मधारय समास",
          "द्विगू समास",
          "द्वंद्व समास",
          "बहुव्रीही समास",
          "समास ओळखणे",
          "समासविग्रह करणे",
          "समासातील फरक ओळखणे",
        ],
      },
      {
        chapterNo: 13,
        titleMr: "प्रकरण 13: संधी",
        titleEn: "Joining of Words",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "स्वरसंधी, व्यंजनसंधी & विसर्गसंधी rules, exceptions & how संधी differs from समास.",
        topics: [
          "संधीची व्याख्या",
          "संधी आणि संधिविग्रह",
          "स्वरसंधी",
          "व्यंजनसंधी",
          "विसर्गसंधी",
          "संधी ओळखणे",
          "संधिविग्रह करणे",
          "संधीचे नियम",
          "संधीतील अपवाद",
          "संधी आणि समास यांतील फरक",
        ],
      },
      {
        chapterNo: 14,
        titleMr: "प्रकरण 14: अव्यय",
        titleEn: "Indeclinables",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Indeclinable word classes (क्रियाविशेषण, शब्दयोगी, उभयान्वयी & केवलप्रयोगी अव्यय).",
        topics: [
          "अव्ययाची व्याख्या",
          "क्रियाविशेषण अव्यय",
          "शब्दयोगी अव्यय",
          "उभयान्वयी अव्यय",
          "केवलप्रयोगी अव्यय",
          "अव्ययांचे उपयोग",
          "अव्यय ओळखणे",
          "अव्ययांमधील फरक",
        ],
      },
      {
        chapterNo: 15,
        titleMr: "प्रकरण 15: वाक्यविचार",
        titleEn: "Sentence Structure",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Subject (उद्देश), Predicate (विधेय), Simple, Compound & Complex sentence construction and word order.",
        topics: [
          "वाक्याची व्याख्या",
          "वाक्याचे घटक",
          "उद्देश",
          "विधेय",
          "कर्ता",
          "कर्म",
          "क्रियापद",
          "साधे वाक्य",
          "संयुक्त वाक्य",
          "मिश्र वाक्य",
          "वाक्यांचे प्रकार",
          "वाक्यरचना",
          "वाक्य पूर्ण करणे",
          "वाक्यांतील शब्दांचा योग्य क्रम",
        ],
      },
      {
        chapterNo: 16,
        titleMr: "प्रकरण 16: वाक्यरूपांतर",
        titleEn: "Sentence Transformation",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Transforming sentence moods/clauses while keeping core meaning unchanged (अर्थ न बदलता वाक्यरूपांतर).",
        topics: [
          "विधानार्थी वाक्य",
          "प्रश्नार्थी वाक्य",
          "उद्गारार्थी वाक्य",
          "नकारार्थी वाक्य",
          "होकारार्थी वाक्य",
          "आज्ञार्थी वाक्य",
          "इच्छार्थी वाक्य",
          "उद्गारार्थी ते विधानार्थी रूपांतर",
          "होकारार्थी ते नकारार्थी रूपांतर",
          "संयुक्त ते मिश्र वाक्य",
          "मिश्र ते साधे वाक्य",
          "अर्थ न बदलता वाक्यरूपांतर",
        ],
      },
      {
        chapterNo: 17,
        titleMr: "प्रकरण 17: विरामचिन्हे",
        titleEn: "Punctuation",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Correct punctuation mark usage and error spotting across all 10 standard marks.",
        topics: [
          "पूर्णविराम (.)",
          "स्वल्पविराम (,)",
          "अर्धविराम (;)",
          "अपूर्णविराम (:)",
          "प्रश्नचिन्ह (?)",
          "उद्गारचिन्ह (!)",
          "अवतरणचिन्हे (“ ”)",
          "कंस ( )",
          "संयोगचिन्ह (-)",
          "अपसारणचिन्ह (—)",
          "योग्य विरामचिन्हांचा वापर",
          "विरामचिन्हांच्या चुका दुरुस्त करणे",
        ],
      },
      {
        chapterNo: 18,
        titleMr: "प्रकरण 18: शुद्धलेखन",
        titleEn: "Correct Spelling",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Standard Marathi orthography (प्रमाणलेखन): अनुस्वार, अनुनासिक, ऱ्हस्व-दीर्घ स्वर, जोडाक्षरे, रफार & sentence correction.",
        topics: [
          "शुद्ध आणि अशुद्ध शब्द",
          "अनुस्वाराचा योग्य वापर",
          "अनुनासिकाचा योग्य वापर",
          "ऱ्हस्व आणि दीर्घ स्वर",
          "जोडाक्षरांचे लेखन",
          "रफार आणि रेफ",
          "शब्दांतील मात्रा",
          "तत्सम आणि तद्भव शब्द",
          "समान उच्चार असलेले शब्द",
          "सामान्य शुद्धलेखनाच्या चुका",
          "वाक्यशुद्धी",
          "प्रमाणलेखन",
        ],
      },
    ],
  },
  {
    id: "vocabulary",
    titleMr: "भाग ब – मराठी शब्दसंग्रह",
    titleEn: "Part B – Marathi Vocabulary",
    chapterCount: 5,
    chapters: [
      {
        chapterNo: 19,
        titleMr: "प्रकरण 19: समानार्थी शब्द",
        titleEn: "Synonyms",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Contextual synonyms across nature, emotion, personality, governance & literature.",
        topics: [
          "सामान्य समानार्थी शब्द",
          "भावनांशी संबंधित शब्द",
          "निसर्गाशी संबंधित शब्द",
          "व्यक्तिमत्त्वाशी संबंधित शब्द",
          "सामाजिक आणि सांस्कृतिक शब्द",
          "प्रशासनाशी संबंधित शब्द",
          "साहित्यिक शब्द",
          "संदर्भानुसार समानार्थी शब्द",
        ],
      },
      {
        chapterNo: 20,
        titleMr: "प्रकरण 20: विरुद्धार्थी शब्द",
        titleEn: "Antonyms",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Antonyms across abstract nouns, adjectives, verbs & administrative vocabulary.",
        topics: [
          "सामान्य विरुद्धार्थी शब्द",
          "भाववाचक विरुद्धार्थी शब्द",
          "विशेषणांचे विरुद्धार्थी शब्द",
          "क्रियापदांचे विरुद्धार्थी शब्द",
          "सामाजिक शब्द",
          "प्रशासनिक शब्द",
          "साहित्यिक शब्द",
          "संदर्भानुसार विरुद्धार्थी शब्द",
        ],
      },
      {
        chapterNo: 21,
        titleMr: "प्रकरण 21: शब्दसमूहाबद्दल एक शब्द",
        titleEn: "One-Word Substitution",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Single-word substitutions for human traits, professions, nature, religion, literature & administration.",
        topics: [
          "व्यक्तीचे गुणधर्म",
          "व्यक्तीचे स्वभाव",
          "व्यवसाय आणि पदे",
          "निसर्गाशी संबंधित संज्ञा",
          "सामाजिक संज्ञा",
          "धार्मिक आणि सांस्कृतिक संज्ञा",
          "साहित्यिक संज्ञा",
          "प्रशासनिक संज्ञा",
          "विज्ञानाशी संबंधित संज्ञा",
          "सामान्य शब्दसमूह",
        ],
      },
      {
        chapterNo: 22,
        titleMr: "प्रकरण 22: अनेकार्थी शब्द",
        titleEn: "Multiple Meaning Words",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: false,
        bilingualRuleEn:
          "Context-dependent meanings of polysemous Marathi words in exam sentences.",
        topics: [
          "एकाच शब्दाचे अनेक अर्थ",
          "संदर्भानुसार अर्थ",
          "वाक्यातील योग्य अर्थ",
          "समान शब्दांचे भिन्न अर्थ",
          "शब्दप्रयोगावर आधारित प्रश्न",
        ],
      },
      {
        chapterNo: 23,
        titleMr: "प्रकरण 23: शब्दनिर्मिती",
        titleEn: "Word Formation",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: false,
        bilingualRuleEn:
          "Prefixes (उपसर्ग), suffixes (प्रत्यय), compound words & Marathi etymology (तत्सम, तद्भव, देशी, परभाषीय).",
        topics: [
          "उपसर्ग",
          "प्रत्यय",
          "उपसर्गयुक्त शब्द",
          "प्रत्यययुक्त शब्द",
          "मूळ शब्द",
          "साधित शब्द",
          "सामासिक शब्द",
          "तत्सम शब्द",
          "तद्भव शब्द",
          "देशी शब्द",
          "परभाषीय शब्द",
        ],
      },
    ],
  },
  {
    id: "proverbs_idioms",
    titleMr: "भाग क – म्हणी व वाक्प्रचार",
    titleEn: "Part C – Proverbs and Idioms",
    chapterCount: 2,
    chapters: [
      {
        chapterNo: 24,
        titleMr: "प्रकरण 24: म्हणी",
        titleEn: "Proverbs",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Proverb meanings, completion, situational matching & distinguishing म्हणी from वाक्प्रचार.",
        topics: [
          "म्हणींचा अर्थ",
          "म्हणींचा योग्य उपयोग",
          "अपूर्ण म्हण पूर्ण करणे",
          "परिस्थितीनुसार म्हण निवडणे",
          "समान अर्थाच्या म्हणी",
          "म्हणी आणि वाक्प्रचार यांतील फरक",
          "म्हणींवर आधारित MCQs",
        ],
      },
      {
        chapterNo: 25,
        titleMr: "प्रकरण 25: वाक्प्रचार",
        titleEn: "Idioms",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Definition, meaning, contextual sentence usage & synonymous Marathi idioms.",
        topics: [
          "वाक्प्रचारांची व्याख्या",
          "वाक्प्रचारांचा अर्थ",
          "वाक्प्रचारांचा वाक्यात उपयोग",
          "समानार्थी वाक्प्रचार",
          "योग्य वाक्प्रचार निवडणे",
          "वाक्प्रचार पूर्ण करणे",
          "वाक्प्रचार आणि म्हण यांतील फरक",
        ],
      },
    ],
  },
  {
    id: "comprehension",
    titleMr: "भाग ड – आकलन व भाषिक कौशल्य",
    titleEn: "Part D – Comprehension and Language Skills",
    chapterCount: 3,
    chapters: [
      {
        chapterNo: 26,
        titleMr: "प्रकरण 26: उतारा आकलन",
        titleEn: "Reading Comprehension",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Central theme, suitable title, contextual meanings, truth-checking, inference & author perspective.",
        topics: [
          "उताऱ्याचा मुख्य आशय",
          "मध्यवर्ती कल्पना",
          "योग्य शीर्षक निवडणे",
          "उताऱ्यातील महत्त्वाची माहिती",
          "शब्दांचे संदर्भानुसार अर्थ",
          "विधानांची सत्यता तपासणे",
          "निष्कर्ष काढणे",
          "लेखकाचा दृष्टिकोन",
          "उताऱ्यावर आधारित प्रश्नांची उत्तरे",
        ],
      },
      {
        chapterNo: 27,
        titleMr: "प्रकरण 27: वाक्यशुद्धी आणि वाक्यरचना",
        titleEn: "Sentence Correction & Structure",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: true,
        bilingualRuleEn:
          "Spotting errors, reordering words, filling blanks cleanly & improving sentences without altering meaning.",
        topics: [
          "अशुद्ध वाक्य ओळखणे",
          "शुद्ध वाक्य निवडणे",
          "शब्दक्रम दुरुस्त करणे",
          "व्याकरणदृष्ट्या योग्य वाक्य",
          "अर्थपूर्ण वाक्य तयार करणे",
          "चुकीचा शब्दप्रयोग दुरुस्त करणे",
          "वाक्य पूर्ण करणे",
          "रिकाम्या जागा भरणे",
          "योग्य शब्द निवडणे",
          "वाक्याचा अर्थ न बदलता सुधारणा",
        ],
      },
      {
        chapterNo: 28,
        titleMr: "प्रकरण 28: भाषिक उपयोग आणि संदर्भाधारित प्रश्न",
        titleEn: "Contextual Language Usage",
        examStage: "MAINS_PAPER_1",
        paper: "Group B & C Mains Paper 1",
        syllabusVersion: "mpsc-mains-p1-2027",
        isOfficialTopic: false,
        bilingualRuleEn:
          "Nuances in word meaning, paragraph completion & mixed Mains Paper 1 grammar integration.",
        topics: [
          "शब्दांचा संदर्भानुसार उपयोग",
          "योग्य शब्दप्रयोग",
          "वाक्यांतील अर्थसंबंध",
          "शब्दांच्या छटा",
          "समानार्थी शब्दांचा संदर्भ",
          "वाक्प्रचारांचा योग्य वापर",
          "म्हणींचा परिस्थितीनुसार उपयोग",
          "परिच्छेदातील रिकाम्या जागा",
          "भाषिक अचूकता",
          "मिश्र व्याकरण प्रश्न",
        ],
      },
    ],
  },
];

export const MARATHI_SYNONYMS_EXAMPLES = [
  { word: "सूर्य", synonyms: "रवि, भास्कर, दिनकर" },
  { word: "पृथ्वी", synonyms: "धरा, भूमी, वसुंधरा" },
  { word: "पाणी", synonyms: "जल, नीर, तोय" },
  { word: "राजा", synonyms: "नृप, भूप, नरेंद्र" },
  { word: "समुद्र", synonyms: "सागर, सिंधू, जलधी" },
];

export const MARATHI_ANTONYMS_EXAMPLES = [
  { word: "दिवस", antonym: "रात्र" },
  { word: "सुख", antonym: "दुःख" },
  { word: "यश", antonym: "अपयश" },
  { word: "प्रगती", antonym: "अधोगती" },
  { word: "सत्य", antonym: "असत्य" },
  { word: "उदार", antonym: "कृपण" },
];

export const MARATHI_ONE_WORD_EXAMPLES = [
  { phrase: "जो कधीही मरत नाही", oneWord: "अमर" },
  { phrase: "जो सर्व काही जाणतो", oneWord: "सर्वज्ञ" },
  { phrase: "जो दुसऱ्याचे भले करतो", oneWord: "परोपकारी" },
  { phrase: "ज्याला वाचता येत नाही", oneWord: "निरक्षर" },
  { phrase: "जो उपकार मानतो", oneWord: "कृतज्ञ" },
];

export const MARATHI_PROVERBS_EXAMPLES = [
  { proverb: "अति तिथे माती", meaning: "कोणत्याही गोष्टीचा अतिरेक वाईट" },
  { proverb: "थेंबे थेंबे तळे साचे", meaning: "थोड्या थोड्या प्रयत्नांतून मोठे यश मिळते" },
  { proverb: "नाचता येईना अंगण वाकडे", meaning: "स्वतःचा दोष दुसऱ्यावर ढकलणे" },
  { proverb: "हातचे सोडून पळत्याच्या पाठी", meaning: "निश्चित गोष्ट सोडून अनिश्चित गोष्टीमागे धावणे" },
  { proverb: "शितावरून भाताची परीक्षा", meaning: "छोट्या उदाहरणावरून मोठ्या गोष्टीचा अंदाज घेणे" },
];

export const MARATHI_IDIOMS_EXAMPLES = [
  { idiom: "डोळ्यात तेल घालून पाहणे", meaning: "अत्यंत सावधपणे लक्ष ठेवणे" },
  { idiom: "हात टेकणे", meaning: "हार मानणे" },
  { idiom: "नाक खुपसणे", meaning: "दुसऱ्याच्या कामात हस्तक्षेप करणे" },
  { idiom: "तोंडाची वाफ दवडणे", meaning: "व्यर्थ बोलणे" },
  { idiom: "पाय रोवणे", meaning: "ठामपणे उभे राहणे" },
];

export const MARATHI_FLASHCARDS: MarathiFlashcardItem[] = [
  ...MARATHI_PROVERBS_EXAMPLES.map((p) => ({
    category: "म्हण" as const,
    front: p.proverb,
    answerMr: p.meaning,
    noteEn: "Marathi Proverb (म्हण) — understand literal context and implied moral.",
  })),
  ...MARATHI_IDIOMS_EXAMPLES.map((i) => ({
    category: "वाक्प्रचार" as const,
    front: i.idiom,
    answerMr: i.meaning,
    noteEn: "Marathi Idiom (वाक्प्रचार) — changes form when used inside a sentence.",
  })),
  ...MARATHI_ONE_WORD_EXAMPLES.map((o) => ({
    category: "एक शब्द" as const,
    front: o.phrase,
    answerMr: o.oneWord,
    noteEn: "One-Word Substitution (शब्दसमूहाबद्दल एक शब्द).",
  })),
  ...MARATHI_SYNONYMS_EXAMPLES.map((s) => ({
    category: "समानार्थी" as const,
    front: s.word,
    answerMr: s.synonyms,
    noteEn: "High-frequency MPSC Mains synonym set.",
  })),
  ...MARATHI_ANTONYMS_EXAMPLES.map((a) => ({
    category: "विरुद्धार्थी" as const,
    front: a.word,
    answerMr: a.antonym,
    noteEn: "Direct opposite pair.",
  })),
];

export const MARATHI_SANDHI_SAMAS_DRILLS: MarathiSandhiSamasDrill[] = [
  {
    id: "drill_samas_1",
    type: "समास",
    prompt: "'पंचवटी' (पाच वडांचा समूह) हा कोणत्या समासाचा प्रकार आहे?",
    options: ["द्विगू समास", "द्वंद्व समास", "अव्ययीभाव समास", "बहुव्रीही समास"],
    correctIndex: 0,
    ruleMr: "ज्या तत्पुरुष समासातील पहिले पद संख्याविशेषण असून संपूर्ण सामासिक शब्दावरून समूहाचा बोध होतो, त्याला 'द्विगू समास' म्हणतात.",
  },
  {
    id: "drill_sandhi_1",
    type: "संधी",
    prompt: "'सूर्योदय' या शब्दाचा योग्य संधिविग्रह कोणता?",
    options: ["सूर्य + दय", "सूर्य + उदय", "सूर्या + उदय", "सूर + उदय"],
    correctIndex: 1,
    ruleMr: "अ/आ पुढे उ/ऊ आल्यास त्यांचा 'ओ' होतो (गुणादेश स्वरसंधी): सूर्य + उदय = सूर्योदय.",
  },
  {
    id: "drill_shuddha_1",
    type: "शुद्धलेखन",
    prompt: "खालीलपैकी शुद्धलेखनदृष्ट्या अचूक शब्द कोणता?",
    options: ["आशिर्वाद", "आशीर्वाद", "आशिर्वाध", "अशीर्वाद"],
    correctIndex: 1,
    ruleMr: "मूळ संस्कृत शब्दानुसार 'आशीर्वाद' मध्ये 'शी' दीर्घ असतो व रफार 'वा' वर येतो.",
  },
  {
    id: "drill_sandhi_2",
    type: "संधी",
    prompt: "'सज्जन' या शब्दाचा संधिविग्रह कोणता?",
    options: ["सत् + जन", "सज् + जन", "सद + जन", "सत + जन"],
    correctIndex: 0,
    ruleMr: "'त्' पुढे 'ज' आल्यास 'त्' चा 'ज्' होतो (व्यंजनसंधी): सत् + जन = सज्जन.",
  },
];

export const MARATHI_EXAM_PRIORITIES = [
  { area: "General vocabulary", groupB: "Important", groupC: "Important" },
  { area: "Parts of speech", groupB: "Important", groupC: "Important" },
  { area: "Tenses and verbs", groupB: "Important", groupC: "Important" },
  { area: "Sandhi and Samas", groupB: "Practise", groupC: "Practise" },
  { area: "Vibhakti and Prayog", groupB: "Practise", groupC: "Practise" },
  { area: "Sentence structure", groupB: "Important", groupC: "Important" },
  { area: "Spelling and punctuation", groupB: "Important", groupC: "Important" },
  { area: "Synonyms and antonyms", groupB: "Important", groupC: "Important" },
  { area: "Proverbs and idioms", groupB: "Important", groupC: "Important" },
  { area: "Reading comprehension", groupB: "Important", groupC: "Important" },
];

export const MARATHI_BOOKS = [
  {
    book: "महाराष्ट्र राज्य पाठ्यपुस्तक मंडळ – Marathi Grammar-related textbooks",
    purpose: "Grammar foundation",
  },
  { book: "सुगम मराठी व्याकरण – मो. रा. वाळिंबे", purpose: "Detailed grammar concepts" },
  { book: "मराठी व्याकरण – बाळासाहेब शिंदे", purpose: "Grammar practice" },
  { book: "MPSC previous-year papers", purpose: "Actual exam-style practice" },
  { book: "Marathi dictionary (मराठी शब्दकोश)", purpose: "Vocabulary and word meanings" },
];

export const MARATHI_30_DAY_TIMETABLE = [
  { days: "Days 1–3", topics: "वर्णविचार, शब्दांच्या जाती", dailyTarget: "30 MCQs" },
  { days: "Days 4–6", topics: "नाम, सर्वनाम, विशेषण, क्रियापद", dailyTarget: "40 MCQs" },
  { days: "Days 7–9", topics: "काळ, लिंग, वचन, विभक्ती", dailyTarget: "40 MCQs" },
  { days: "Days 10–12", topics: "प्रयोग, समास, संधी", dailyTarget: "40 MCQs" },
  { days: "Days 13–15", topics: "अव्यय, वाक्यविचार, वाक्यरूपांतर", dailyTarget: "40 MCQs" },
  { days: "Days 16–18", topics: "विरामचिन्हे, शुद्धलेखन", dailyTarget: "40 MCQs" },
  { days: "Days 19–21", topics: "समानार्थी, विरुद्धार्थी, एक शब्द", dailyTarget: "50 MCQs" },
  { days: "Days 22–24", topics: "अनेकार्थी शब्द, शब्दनिर्मिती", dailyTarget: "40 MCQs" },
  { days: "Days 25–26", topics: "म्हणी आणि वाक्प्रचार", dailyTarget: "50 MCQs" },
  { days: "Days 27–28", topics: "उतारा आकलन, वाक्यशुद्धी", dailyTarget: "3 passages daily" },
  { days: "Day 29", topics: "Previous-year questions", dailyTarget: "1 paper" },
  { days: "Day 30", topics: "Full-length Marathi mock test", dailyTarget: "1 timed test" },
];

export const MARATHI_DAILY_ROUTINE = [
  { activity: "Grammar concepts", duration: "30 minutes" },
  { activity: "Vocabulary", duration: "20 minutes" },
  { activity: "Proverbs and idioms", duration: "15 minutes" },
  { activity: "MCQ practice", duration: "25 minutes" },
  { activity: "Revision of mistakes", duration: "10 minutes" },
];

export const MARATHI_MINI_TEST_QUESTIONS: MarathiMiniMcq[] = [
  {
    id: "mar_q1",
    question: "प्रश्न 1. 'सूर्य' या शब्दाचा समानार्थी शब्द कोणता?",
    options: ["A. चंद्र", "B. रवि", "C. तारा", "D. मेघ"],
    correctIndex: 1,
    explanationMr: "'सूर्य' या शब्दाचे समानार्थी शब्द रवि, भास्कर, दिनकर असे आहेत.",
    explanationEn: "'Ravi' (रवि) is a standard synonym for Sun (सूर्य).",
    examMeta: "Class 12 Standard • Practice • Part B (Ch 19)",
  },
  {
    id: "mar_q2",
    question: "प्रश्न 2. 'अति तिथे माती' या म्हणीचा अर्थ काय?",
    options: [
      "A. अतिरेक वाईट असतो",
      "B. माती महत्त्वाची आहे",
      "C. जास्त मेहनत करावी",
      "D. वेळ वाया घालवणे",
    ],
    correctIndex: 0,
    explanationMr: "कोणत्याही गोष्टीचा अतिरेक केल्यास नुकसान होते हा या म्हणीचा अर्थ आहे.",
    explanationEn: "Excess of anything leads to ruin.",
    examMeta: "Class 12 Standard • Practice • Part C (Ch 24)",
  },
  {
    id: "mar_q3",
    question: "प्रश्न 3. 'राजपुत्र' या शब्दाचा समासविग्रह कोणता?",
    options: [
      "A. राजा आणि पुत्र",
      "B. राजाचा पुत्र",
      "C. राजा किंवा पुत्र",
      "D. राजासारखा पुत्र",
    ],
    correctIndex: 1,
    explanationMr: "'राजपुत्र' = 'राजाचा पुत्र' हा षष्ठी तत्पुरुष समास आहे (विभक्ती तत्पुरुष).",
    explanationEn: "'Rajaputra' resolves to 'Raja-cha putra' (king's son), making it Shashthi Tatpurush Samas.",
    examMeta: "Class 12 Standard • Practice • Part A (Ch 12)",
  },
  {
    id: "mar_q4",
    question: "प्रश्न 4. 'तो शाळेत जातो.' या वाक्यातील काळ कोणता?",
    options: ["A. भूतकाळ", "B. वर्तमानकाळ", "C. भविष्यकाळ", "D. पूर्ण भूतकाळ"],
    correctIndex: 1,
    explanationMr: "'जातो' हे क्रियापदाचे रूप साध्या वर्तमानकाळातील नित्य घडणारी कृती दर्शवते.",
    explanationEn: "The verb form 'जातो' indicates Simple Present Tense.",
    examMeta: "Class 12 Standard • Practice • Part A (Ch 7)",
  },
  {
    id: "mar_q5",
    question: "प्रश्न 5. 'हात टेकणे' या वाक्प्रचाराचा अर्थ काय?",
    options: ["A. काम सुरू करणे", "B. मदत करणे", "C. हार मानणे", "D. हात धुणे"],
    correctIndex: 2,
    explanationMr: "'हात टेकणे' म्हणजे एखाद्या परिस्थितीसमोर शरणागती पत्करणे किंवा हार मानणे.",
    explanationEn: "'Haat tekane' means to give up / accept defeat.",
    examMeta: "Class 12 Standard • Practice • Part C (Ch 25)",
  },
];

export const MPSC_SUBJECT_SERIES_INDEX = [
  { subject: "History", href: "/history", status: "Active Module" },
  { subject: "Geography", href: "/geography", status: "Active Module" },
  { subject: "Indian Polity and Constitution", href: "/polity", status: "Active Module" },
  { subject: "Indian Economy and Maharashtra Economy", href: "/economy", status: "Active Module" },
  { subject: "General Science", href: "/science", status: "Active Module" },
  { subject: "Environment and Ecology", href: "/environment", status: "Active Module" },
  { subject: "Current Affairs", href: "/current-affairs", status: "Active Module" },
  { subject: "Mathematics and Arithmetic", href: "/aptitude", status: "Active Module" },
  { subject: "Intelligence Test and Logical Reasoning", href: "/aptitude", status: "Active Module" },
  { subject: "English Grammar and Language", href: "/english", status: "Active Module" },
  { subject: "Marathi Grammar and Language", href: "/marathi", status: "Active Module" },
];
