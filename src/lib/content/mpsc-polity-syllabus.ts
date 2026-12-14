export interface PolityChapter {
  chapterNo: number;
  titleEn: string;
  titleMr: string;
  examStage: "PRELIMS_AND_MAINS" | "MAINS_PAPER_2";
  bilingualSummaryMr: string;
  topics: string[];
}

export interface PolityUnit {
  unitNo: number;
  title: string;
  marathiTitle: string;
  chapters: PolityChapter[];
}

export interface PolityArticleCard {
  article: string;
  title: string;
  summary: string;
}

export interface PolityMiniMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const OFFICIAL_POLITY_SCOPE = {
  stages: [
    {
      examStage: "Group B Prelims",
      coverage: "Indian Constitution, Political System, Panchayat Raj & Urban Local Government",
    },
    {
      examStage: "Group C Prelims",
      coverage: "Indian Constitution, Political System, Panchayat Raj & Urban Local Government",
    },
    {
      examStage: "Group B Mains Paper 2",
      coverage:
        "Constitution of India, Centre–State relations, Fundamental Rights/Duties, Judiciary, Parliament & Maharashtra Legislature/Admin, Local Self-Govt, RTI Act 2005 & Maharashtra RTS Act 2015",
    },
    {
      examStage: "Group C Mains Paper 2",
      coverage:
        "Constitution, Union & State administration, Rural & Urban Local Self-Govt, Constitutional bodies & Citizen Governance (RTI/RTS)",
    },
  ],
  curriculumNote:
    "Official MPSC syllabuses list broad Polity headings. These 6 Units (30 Chapters) organise Prelims and Mains Paper 2 topics cleanly alongside Fundamental Rights, Panchayat Raj, RTI Act 2005 & Maharashtra RTS Act 2015.",
  officialReferences: [
    { label: "MPSC Official Portal", url: "https://mpsc.gov.in" },
    { label: "Constitution of India (Legislative Dept)", url: "https://legislative.gov.in" },
    { label: "Maharashtra Government Portal", url: "https://maharashtra.gov.in" },
  ],
};

export const POLITY_UNITS: PolityUnit[] = [
  {
    unitNo: 1,
    title: "Unit 1 – Constitutional Framework & Historical Evolution",
    marathiTitle: "घटक १ – घटनात्मक चौकट व ऐतिहासिक पार्श्वभूमी",
    chapters: [
      {
        chapterNo: 1,
        titleEn: "Chapter 1: Historical Background & British Acts",
        titleMr: "ऐतिहासिक पार्श्वभूमी व ब्रिटिश कायदे",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "१७७३ चा रेग्युलेटिंग ॲक्ट ते १९४७ चा भारतीय स्वातंत्र्य कायदा व १९३५ च्या कायद्याचा प्रभाव.",
        topics: [
          "Regulating Act 1773, Pitt's India Act 1784, Charter Acts (1813, 1833, 1853)",
          "Government of India Acts 1858, 1909 (Morley–Minto), 1919 (Montagu–Chelmsford)",
          "Government of India Act 1935 (Provincial Autonomy, Federal Court) & Indian Independence Act 1947",
        ],
      },
      {
        chapterNo: 2,
        titleEn: "Chapter 2: Making of the Constitution & Constituent Assembly",
        titleMr: "संविधान निर्मिती व घटना समिती",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कॅबिनेट मिशन १९४६, मसुदा समिती (डॉ. बाबासाहेब आंबेडकर) आणि संविधानाची स्वीकृती (२६ नोव्हेंबर १९४९).",
        topics: [
          "Cabinet Mission Plan 1946; composition, sessions & committees of Constituent Assembly",
          "Drafting Committee (Dr. B.R. Ambedkar), Objectives Resolution & borrowed features",
          "Adoption (26 Nov 1949) and enforcement (26 Jan 1950)",
        ],
      },
      {
        chapterNo: 3,
        titleEn: "Chapter 3: Preamble & Salient Features",
        titleMr: "सरनामा व संविधानाची वैशिष्ट्ये",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "सरनाम्यातील शब्द (सार्वभौम, समाजवादी, धर्मनिरपेक्ष, लोकशाही, गणराज्य) आणि ४२ वी घटनादुरुस्ती.",
        topics: [
          "Keywords in Preamble: Sovereign, Socialist, Secular, Democratic, Republic",
          "Justice, Liberty, Equality, Fraternity; 42nd Amendment (1976) & Kesavananda Bharati ruling",
          "Salient features: Federal with unitary bias, Parliamentary system & Basic Structure",
        ],
      },
      {
        chapterNo: 4,
        titleEn: "Chapter 4: Union & Its Territory and Citizenship",
        titleMr: "संघराज्य व त्याचे राज्यक्षेत्र आणि नागरिकत्व",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "भाग १ (कलम १–४), राज्यांची पुनर्रचना (१९५६, संयुक्त महाराष्ट्र १९६०) आणि भाग २ नागरिकत्व (कलम ५–११).",
        topics: [
          "Articles 1–4; Formation of new states, Dhar/JVP/Fazl Ali Commissions",
          "States Reorganisation Act 1956 & Creation of Maharashtra State (1 May 1960)",
          "Articles 5–11 & Citizenship Act 1955 (acquisition and termination)",
        ],
      },
    ],
  },
  {
    unitNo: 2,
    title: "Unit 2 – Fundamental Rights, DPSP & Fundamental Duties",
    marathiTitle: "घटक २ – मूलभूत हक्क, मार्गदर्शक तत्त्वे व कर्तव्ये",
    chapters: [
      {
        chapterNo: 5,
        titleEn: "Chapter 5: Fundamental Rights (Articles 12–35)",
        titleMr: "मूलभूत हक्क (कलम १२ ते ३५)",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "समानतेचा, स्वातंत्र्याचा, शोषणाविरुद्धचा, धार्मिक स्वातंत्र्याचा, सांस्कृतिक व संवैधानिक उपाययोजनांचा हक्क (कलम ३२).",
        topics: [
          "Right to Equality (Art. 14–18) & Right to Freedom (Art. 19–22)",
          "Right against Exploitation (Art. 23–24) & Freedom of Religion (Art. 25–28)",
          "Cultural & Educational Rights (Art. 29–30) & Constitutional Remedies (Art. 32: 5 Writs)",
        ],
      },
      {
        chapterNo: 6,
        titleEn: "Chapter 6: Directive Principles of State Policy (DPSP, Art. 36–51)",
        titleMr: "राज्याच्या धोरणाची मार्गदर्शक तत्त्वे",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कल्याणकारी राज्य, कलम ४० (ग्रामपंचायती), कलम ४४ (समान नागरी कायदा) व मूलभूत हक्कांशी संबंध.",
        topics: [
          "Socialistic, Gandhian & Liberal-Intellectual principles (Articles 36–51)",
          "Important Amendments: 42nd, 44th, 86th (Art. 45) & 97th (Art. 43B)",
          "Comparison & balance between Fundamental Rights and DPSP",
        ],
      },
      {
        chapterNo: 7,
        titleEn: "Chapter 7: Fundamental Duties (Article 51A)",
        titleMr: "मूलभूत कर्तव्ये (कलम ५१अ)",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "स्वर्णसिंग समिती, ४२ वी घटनादुरुस्ती (१९७६) आणि ८६ वी घटनादुरुस्ती (११ वे कर्तव्य).",
        topics: [
          "Swaran Singh Committee recommendations & 42nd Amendment (1976)",
          "86th Constitutional Amendment (2002) adding the 11th Fundamental Duty",
          "Significance, legal enforceability & Verma Committee notes",
        ],
      },
      {
        chapterNo: 8,
        titleEn: "Chapter 8: Amendment Procedure & Landmark Amendments",
        titleMr: "घटनादुरुस्ती प्रक्रिया व महत्त्वाच्या दुरुस्त्या",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम ३६८, साधे व विशेष बहुमत आणि महत्त्वाच्या घटनादुरुस्त्या (४२, ४४, ६१, ७३, ७४, ८६, १०१, १०६).",
        topics: [
          "Article 368: Special majority & state ratification",
          "Basic Structure Doctrine (Kesavananda Bharati, Minerva Mills)",
          "Key Amendments: 1st, 42nd, 44th, 52nd (Anti-Defection), 61st, 73rd/74th, 86th, 101st (GST), 106th (Nari Shakti Vandan)",
        ],
      },
    ],
  },
  {
    unitNo: 3,
    title: "Unit 3 – Union & State Executive, Legislature and Judiciary",
    marathiTitle: "घटक ३ – केंद्र व राज्य शासन, कायदेमंडळ आणि न्यायपालिका",
    chapters: [
      {
        chapterNo: 9,
        titleEn: "Chapter 9: President & Vice-President of India",
        titleMr: "राष्ट्रपती व उपराष्ट्रपती",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "निवडणूक, महाभियोग (कलम ६१), क्षमादानाचा अधिकार (कलम ७२), अध्यादेश (कलम १२३) व नकाराधिकार.",
        topics: [
          "Election, qualifications, term & impeachment (Art. 61)",
          "Executive, legislative, ordinance (Art. 123), veto & pardoning powers (Art. 72)",
          "Role and election of Vice-President (ex-officio Chairman of Rajya Sabha)",
        ],
      },
      {
        chapterNo: 10,
        titleEn: "Chapter 10: Prime Minister & Union Council of Ministers",
        titleMr: "पंतप्रधान व केंद्रीय मंत्रिमंडळ",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "सामूहिक जबाबदारी (कलम ७५), ९१ वी घटनादुरुस्ती (१५% मर्यादा) आणि मंत्रिमंडळ समित्या.",
        topics: [
          "Articles 74 & 75; Collective & individual responsibility",
          "91st Amendment (15% cap on Council of Ministers) & Cabinet vs Council",
        ],
      },
      {
        chapterNo: 11,
        titleEn: "Chapter 11: Parliament of India",
        titleMr: "भारतीय संसद (लोकसभा व राज्यसभा)",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "लोकसभा व राज्यसभा रचना, धनविधेयक (कलम ११०), संयुक्त बैठक (कलम १०८), संसदीय समित्या (PAC/Estimates).",
        topics: [
          "Lok Sabha & Rajya Sabha composition, Speaker, Chairman & Anti-Defection (10th Schedule)",
          "Ordinary, Money (Art. 110), Financial Bills, Joint Sitting (Art. 108) & Budget process",
          "Parliamentary motions, Question Hour, Zero Hour & Committees (PAC, Estimates, COPU)",
        ],
      },
      {
        chapterNo: 12,
        titleEn: "Chapter 12: Supreme Court & Judicial Review",
        titleMr: "सर्वोच्च न्यायालय व न्यायिक पुनर्विलोकन",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम १२४, नियुक्ती, मूळ/अपील/सल्लागार अधिकारक्षेत्र (कलम १४३), जनहित याचिका (PIL) व न्यायिक सक्रियता.",
        topics: [
          "Appointment (Collegium), removal & jurisdiction (Original, Appellate, Writ, Advisory Art. 143)",
          "Judicial Review, Judicial Activism & Public Interest Litigation (PIL)",
        ],
      },
      {
        chapterNo: 13,
        titleEn: "Chapter 13: Governor of State",
        titleMr: "राज्याचे राज्यपाल",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "राज्यपालांची नेमणूक, कलम १६१ (क्षमादान), कलम २१३ (अध्यादेश) व स्वेच्छाधिकार.",
        topics: [
          "Appointment, tenure, executive/legislative/discretionary powers",
          "Pardoning power (Art. 161), Ordinance power (Art. 213) & President's assent reservation (Art. 200)",
        ],
      },
      {
        chapterNo: 14,
        titleEn: "Chapter 14: Chief Minister & State Council of Ministers",
        titleMr: "मुख्यमंत्री व राज्य मंत्रिमंडळ",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम १६३–१६७, मुख्यमंत्र्यांची भूमिका व राज्य प्रशासन समन्वय.",
        topics: [
          "Articles 163, 164 & 167; Powers & duties of Chief Minister",
          "Advocate General of State (Art. 165) & State Secretariat (Mantralaya)",
        ],
      },
      {
        chapterNo: 15,
        titleEn: "Chapter 15: Maharashtra State Legislature",
        titleMr: "महाराष्ट्र विधिमंडळ (विधानसभा व विधानपरिषद)",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "महाराष्ट्रातील द्विसदनी विधिमंडळ (२८८ विधानसभा + ७८ विधानपरिषद सदस्य), कार्यपद्धती व समित्या.",
        topics: [
          "Bicameral structure in Maharashtra: Vidhan Sabha (288 seats) & Vidhan Parishad (78 seats)",
          "Speaker, Legislative procedure & difference from Parliament",
        ],
      },
      {
        chapterNo: 16,
        titleEn: "Chapter 16: High Courts & Subordinate Judiciary",
        titleMr: "उच्च न्यायालय व दुय्यम न्यायालये",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम २१४–२३७, मुंबई उच्च न्यायालय (नागपूर, छ. संभाजीनगर व पणजी खंडपीठे), रिट अधिकार (कलम २२६) व लोकअदालत.",
        topics: [
          "Bombay High Court (Nagpur, Chhatrapati Sambhajinagar & Panaji benches)",
          "Writ jurisdiction (Art. 226), District Courts, Gram Nyayalayas & Lok Adalats",
        ],
      },
    ],
  },
  {
    unitNo: 4,
    title: "Unit 4 – Federalism, Centre–State Relations & Emergency",
    marathiTitle: "घटक ४ – संघराज्य व्यवस्था, केंद्र-राज्य संबंध व आणीबाणी",
    chapters: [
      {
        chapterNo: 17,
        titleEn: "Chapter 17: Centre–State Legislative, Admin & Financial Relations",
        titleMr: "केंद्र-राज्य संबंध (कायदेविषयक, प्रशासकीय व आर्थिक)",
        examStage: "MAINS_PAPER_2",
        bilingualSummaryMr: "सातवी अनुसूची (संघ, राज्य, समवर्ती सूची), सरकारीया व पुंछी आयोग आणि जीएसटी कौन्सिल (कलम २७९अ).",
        topics: [
          "7th Schedule: Union, State & Concurrent Lists; Residuary powers",
          "Sarkaria & Punchhi Commissions, Inter-State Council (Art. 263) & GST Council (Art. 279A)",
        ],
      },
      {
        chapterNo: 18,
        titleEn: "Chapter 18: Emergency Provisions (Articles 352, 356, 360)",
        titleMr: "आणीबाणीच्या तरतुदी",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "राष्ट्रीय आणीबाणी (३५२), राष्ट्रपती राजवट (३५६) व आर्थिक आणीबाणी (३६०) तसेच ४४ वी घटनादुरुस्ती.",
        topics: [
          "National Emergency (Art. 352), President's Rule (Art. 356) & Financial Emergency (Art. 360)",
          "Effects on Fundamental Rights (Art. 358/359) & 44th Amendment safeguards",
        ],
      },
      {
        chapterNo: 19,
        titleEn: "Chapter 19: Special Provisions (Art. 371), Official Language & UTs",
        titleMr: "कलम ३७१ व महाराष्ट्रासाठी विशेष तरतुदी",
        examStage: "MAINS_PAPER_2",
        bilingualSummaryMr: "कलम ३७१(२) — विदर्भ, मराठवाडा व उर्वरित महाराष्ट्रासाठी वैधानिक विकास मंडळे आणि अधिकृत भाषा.",
        topics: [
          "Article 371(2): Special responsibility of Maharashtra Governor for Vidarbha, Marathwada & rest of Maharashtra",
          "Administration of Union Territories, Scheduled Areas (5th/6th Schedules) & Official Languages",
        ],
      },
    ],
  },
  {
    unitNo: 5,
    title: "Unit 5 – Local Self-Government & Maharashtra Panchayat Raj",
    marathiTitle: "घटक ५ – स्थानिक स्वराज्य संस्था व महाराष्ट्रातील पंचायत राज",
    chapters: [
      {
        chapterNo: 20,
        titleEn: "Chapter 20: Evolution & Committees of Panchayati Raj",
        titleMr: "पंचायत राज विकास व प्रमुख समित्या",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "बलवंतराय मेहता, वसंतराव नाईक (महाराष्ट्र), अशोक मेहता, जी.व्ही.के. राव, एल.एम. सिंघवी व पी.बी. पाटील समिती.",
        topics: [
          "Balwant Rai Mehta, Ashok Mehta, GVK Rao & LM Singhvi Committees",
          "Maharashtra Committees: Vasantrao Naik (1960), Bongirwar & P.B. Patil Committees",
        ],
      },
      {
        chapterNo: 21,
        titleEn: "Chapter 21: 73rd Amendment & Gram Sabha / Gram Panchayat",
        titleMr: "७३ वी घटनादुरुस्ती, ग्रामसभा व ग्रामपंचायत",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम २४३ ते २४३ओ, ११ वी अनुसूची (२९ विषय), ग्रामसभा, सरपंच व ग्रामसेवक.",
        topics: [
          "73rd CAA (1992): Articles 243–243O & 11th Schedule (29 matters)",
          "Gram Sabha, Gram Panchayat structure, 50% women reservation in Maharashtra & PESA Act 1996",
        ],
      },
      {
        chapterNo: 22,
        titleEn: "Chapter 22: Zilla Parishad & Panchayat Samiti in Maharashtra",
        titleMr: "जिल्हा परिषद व पंचायत समिती (महाराष्ट्र)",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "महाराष्ट्र जिल्हा परिषद व पंचायत समिती अधिनियम १९६१, सीईओ, बीडीओ व स्थायी समिती.",
        topics: [
          "Maharashtra Zilla Parishad & Panchayat Samiti Act 1961 (adopted 1 May 1962)",
          "Zilla Parishad President, CEO (IAS), Panchayat Samiti Sabhapati & BDO roles",
        ],
      },
      {
        chapterNo: 23,
        titleEn: "Chapter 23: 74th Amendment & Urban Local Government",
        titleMr: "७४ वी घटनादुरुस्ती व नागरी स्थानिक स्वराज्य संस्था",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "१२ वी अनुसूची (१८ विषय), महानगरपालिका, नगरपरिषद, नगरपंचायत व कटक मंडळे.",
        topics: [
          "74th CAA (1992): Articles 243P–243ZG & 12th Schedule (18 matters)",
          "Municipal Corporations (Mayor/Commissioner), Municipal Councils & Nagar Panchayats in Maharashtra",
        ],
      },
      {
        chapterNo: 24,
        titleEn: "Chapter 24: State Election Commission & State Finance Commission",
        titleMr: "राज्य निवडणूक आयोग व राज्य वित्त आयोग",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम २४३K (राज्य निवडणूक आयोग) आणि कलम २४३I (राज्य वित्त आयोग) ची कार्ये.",
        topics: [
          "State Election Commission (Art. 243K & 243ZA): local body elections",
          "State Finance Commission (Art. 243I & 243Y): financial devolution to PRIs/ULBs",
        ],
      },
    ],
  },
  {
    unitNo: 6,
    title: "Unit 6 – Constitutional Bodies, Governance, RTI 2005 & MH RTS 2015",
    marathiTitle: "घटक ६ – घटनात्मक संस्था, सुशासन, माहिती अधिकार व सेवा हक्क कायदा",
    chapters: [
      {
        chapterNo: 25,
        titleEn: "Chapter 25: Election Commission, UPSC & MPSC",
        titleMr: "निवडणूक आयोग, UPSC व महाराष्ट्र लोकसेवा आयोग (MPSC)",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम ३२४ (निवडणूक आयोग) आणि कलम ३१५–३२३ (UPSC व MPSC रचना, नेमणूक व अधिकार).",
        topics: [
          "Election Commission of India (Art. 324): powers, EVM/VVPAT & Model Code of Conduct",
          "UPSC & MPSC (Art. 315–323): composition, removal & independence",
        ],
      },
      {
        chapterNo: 26,
        titleEn: "Chapter 26: CAG, Finance Commission & National Commissions",
        titleMr: "कॅग (CAG), वित्त आयोग व राष्ट्रीय आयोग",
        examStage: "PRELIMS_AND_MAINS",
        bilingualSummaryMr: "कलम १४८ (CAG), कलम २८० (वित्त आयोग), अनुसूचित जाती/जमाती/इतर मागास वर्ग आयोग.",
        topics: [
          "Comptroller & Auditor General (Art. 148–151) & Finance Commission (Art. 280)",
          "NCSC (Art. 338), NCST (Art. 338A) & NCBC (Art. 338B)",
        ],
      },
      {
        chapterNo: 27,
        titleEn: "Chapter 27: Attorney General, Advocate General & Statutory Bodies",
        titleMr: "महान्यायवादी, महाधिवक्ता व वैधानिक संस्था",
        examStage: "MAINS_PAPER_2",
        bilingualSummaryMr: "कलम ७६, कलम १६५, मानवाधिकार आयोग (NHRC/SHRC), केंद्रीय सतर्कता आयोग (CVC) व लोकपाल/लोकायुक्त.",
        topics: [
          "Attorney General (Art. 76) & Advocate General of Maharashtra (Art. 165)",
          "NHRC, Maharashtra SHRC, CVC, CBI, Lokpal & Maharashtra Lokayukta",
        ],
      },
      {
        chapterNo: 28,
        titleEn: "Chapter 28: Good Governance, Citizen Charter & E-Governance",
        titleMr: "सुशासन, नागरिकांची सनद व ई-गव्हर्नन्स",
        examStage: "MAINS_PAPER_2",
        bilingualSummaryMr: "प्रशासकीय पारदर्शकता, उत्तरदायित्व, Aaple Sarkar पोर्टल व ई-प्रशासन उपक्रम.",
        topics: [
          "Principles of Good Governance, Citizen's Charters & Sevottam Model",
          "E-Governance in India & Maharashtra (Aaple Sarkar, MahaOnline, DBT)",
        ],
      },
      {
        chapterNo: 29,
        titleEn: "Chapter 29: Right to Information Act, 2005 (RTI)",
        titleMr: "माहितीचा अधिकार अधिनियम, २००५",
        examStage: "MAINS_PAPER_2",
        bilingualSummaryMr: "कलम २, ६, ७ (३० दिवस / ४८ तास मर्यादा), कलम ८ (अपवाद), PIO, प्रथम/द्वितीय अपील व माहिती आयोग.",
        topics: [
          "Definitions (Sec. 2), Request procedure (Sec. 6) & Time limits: 30 days / 48 hours for life or liberty (Sec. 7)",
          "Exemptions (Sec. 8), Third-party info (Sec. 11), First & Second Appeals (Sec. 19), CIC & SIC penalties (Sec. 20)",
        ],
      },
      {
        chapterNo: 30,
        titleEn: "Chapter 30: Maharashtra Right to Public Services Act, 2015 (RTS)",
        titleMr: "महाराष्ट्र लोकसेवा हक्क अधिनियम, २०१५",
        examStage: "MAINS_PAPER_2",
        bilingualSummaryMr: "महाराष्ट्र राज्य लोकसेवा हक्क आयोग, पदनिर्देशित अधिकारी, अपील अधिकारी व विहित कालमर्यादेत सेवा हक्क.",
        topics: [
          "Objective, notified public services, Designated Officers & Appellate Authorities",
          "Maharashtra State Commission for Right to Services, timelines & penalty/compensation provisions",
        ],
      },
    ],
  },
];

export const POLITY_KEY_ARTICLES: PolityArticleCard[] = [
  { article: "Article 14", title: "Equality before law", summary: "Equal protection of laws for all persons." },
  { article: "Article 17", title: "Abolition of Untouchability", summary: "Punishable offence under law." },
  { article: "Article 19", title: "Six Fundamental Freedoms", summary: "Speech, assembly, association, movement, residence, profession." },
  { article: "Article 21 / 21A", title: "Life, Personal Liberty & Free Education", summary: "Core right + 86th CAA compulsory education (6–14 yrs)." },
  { article: "Article 32 / 226", title: "Constitutional Remedies & Writs", summary: "Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo-Warranto." },
  { article: "Article 40 / 44", title: "Gram Panchayats & UCC (DPSP)", summary: "Village panchayat organisation & Uniform Civil Code goal." },
  { article: "Article 51A", title: "Fundamental Duties", summary: "11 duties added via 42nd & 86th Amendments." },
  { article: "Article 72 / 161", title: "Pardoning Powers", summary: "President (Art. 72 incl. death/court-martial) & Governor (Art. 161)." },
  { article: "Article 110 / 108", title: "Money Bill & Joint Sitting", summary: "Speaker certifies Money Bill; President summons joint sitting." },
  { article: "Article 148", title: "CAG of India", summary: "Independent audit guardian of the public purse." },
  { article: "Article 243–243ZG", title: "Panchayati Raj & Municipalities", summary: "73rd & 74th Constitutional Amendments framework." },
  { article: "Article 280 / 324", title: "Finance Commission & Election Commission", summary: "Tax devolution every 5 yrs & free/fair elections." },
  { article: "Article 352 / 356 / 360", title: "Emergency Provisions", summary: "National, President's Rule (State) & Financial Emergencies." },
  { article: "Article 368 / 371(2)", title: "Amendment & MH Development Boards", summary: "Constitutional amendment process & Vidarbha/Marathwada boards." },
];

export const POLITY_BOOKS_AND_STRATEGY = [
  { source: "Indian Polity – M. Laxmikanth", role: "Core reference for Constitution, Parliament, Judiciary & Bodies." },
  { source: "Ranjan Kolambe / Tukaram Jadhao (Marathi)", role: "Maharashtra Legislature, Panchayat Raj & Mains Paper 2 framing." },
  { source: "NCERT Class 11 – Indian Constitution at Work", role: "Conceptual clarity on federalism, rights & separation of powers." },
  { source: "Bare Act Extracts (RTI Act 2005 & MH RTS Act 2015)", role: "Exact sections, timelines (48 hrs / 30 days) & penalties for Mains Paper 2." },
];

export const POLITY_MINI_TEST_QUESTIONS: PolityMiniMcq[] = [
  {
    id: "pol_q1",
    question: "Q1. Which Article of the Indian Constitution is described as the 'Heart and Soul' by Dr. B.R. Ambedkar?",
    options: ["Article 14", "Article 19", "Article 32", "Article 44"],
    correctIndex: 2,
    explanation: "Article 32 provides Right to Constitutional Remedies before the Supreme Court.",
  },
  {
    id: "pol_q2",
    question: "Q2. On which date did Maharashtra State come into existence following linguistic reorganisation?",
    options: ["15 August 1947", "26 January 1950", "1 November 1956", "1 May 1960"],
    correctIndex: 3,
    explanation: "Maharashtra was formed on 1 May 1960 (Maharashtra Day) under the Bombay Reorganisation Act, 1960.",
  },
  {
    id: "pol_q3",
    question: "Q3. Under the RTI Act 2005, information concerning the 'life or liberty of a person' must be provided within:",
    options: ["48 hours", "7 days", "15 days", "30 days"],
    correctIndex: 0,
    explanation: "Section 7(1) proviso mandates 48 hours for life or liberty requests (30 days is the general limit).",
  },
  {
    id: "pol_q4",
    question: "Q4. Which Constitutional Amendment gave constitutional status to Panchayati Raj Institutions?",
    options: ["42nd Amendment", "61st Amendment", "73rd Amendment", "74th Amendment"],
    correctIndex: 2,
    explanation: "The 73rd Amendment Act (1992) added Part IX and 11th Schedule (29 subjects) for rural local bodies.",
  },
  {
    id: "pol_q5",
    question: "Q5. How many seats are there in Maharashtra Vidhan Sabha and Vidhan Parishad respectively?",
    options: ["288 and 78", "250 and 75", "288 and 100", "294 and 78"],
    correctIndex: 0,
    explanation: "Maharashtra Legislative Assembly has 288 elected seats and Legislative Council has 78 members.",
  },
];
