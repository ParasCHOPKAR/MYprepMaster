import type { LanguagePref } from "@/types/domain";

export type TargetLang = "EN" | "HI" | "MR";

export interface LanguageOptionMeta {
  code: LanguagePref;
  short: string;
  label: string;
  htmlLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOptionMeta[] = [
  { code: "EN", short: "EN", label: "English", htmlLang: "en" },
  { code: "HI", short: "हिंदी", label: "हिंदी (Hindi)", htmlLang: "hi" },
  { code: "MR", short: "मराठी", label: "मराठी (Marathi)", htmlLang: "mr" },
  { code: "BOTH", short: "ALL", label: "Multilingual (EN + मराठी + हिंदी)", htmlLang: "en" },
];

export interface TrilingualEntry {
  en: string;
  hi: string;
  mr: string;
}

/**
 * Curated high-precision trilingual UI & MPSC domain phrase table.
 * Supports bidirectional lookup across English <-> Hindi <-> Marathi.
 */
export const TRILINGUAL_ENTRIES: TrilingualEntry[] = [
  // Top Public & Student Navigation
  { en: "Home", hi: "होम", mr: "मुख्यपृष्ठ" },
  { en: "Exams", hi: "परीक्षाएं", mr: "परीक्षा" },
  { en: "Subjects", hi: "विषय", mr: "विषय" },
  { en: "Mock Tests", hi: "मॉक टेस्ट", mr: "सराव परीक्षा" },
  { en: "Study Plan", hi: "अध्ययन योजना", mr: "अभ्यास योजना" },
  { en: "Resources", hi: "संसाधन", mr: "संसाधने" },
  { en: "Pricing", hi: "योजनाएं और शुल्क", mr: "किंमत व योजना" },
  { en: "Login", hi: "लॉगिन", mr: "लॉगिन" },
  { en: "Get Started", hi: "शुरू करें", mr: "सुरुवात करा" },
  { en: "Sign Out", hi: "साइन आउट", mr: "बाहेर पडा" },
  { en: "Admin Panel", hi: "एडमिन पैनल", mr: "प्रशासक पॅनेल" },
  { en: "Admin Console", hi: "एडमिन कंसोल", mr: "प्रशासक कन्सोल" },
  { en: "Student Dashboard", hi: "छात्र डैशबोर्ड", mr: "विद्यार्थी डॅशबोर्ड" },
  { en: "Dashboard", hi: "डैशबोर्ड", mr: "डॅशबोर्ड" },
  { en: "My Study Plan", hi: "मेरी अध्ययन योजना", mr: "माझी अभ्यास योजना" },
  { en: "Daily Timer & Calendar", hi: "दैनिक टाइमर और कैलेंडर", mr: "दैनंदिन टायमर व वेळापत्रक" },
  { en: "11-Subject Guide & Pattern", hi: "11-विषय गाइड और पैटर्न", mr: "११-विषय मार्गदर्शक व आराखडा" },
  { en: "Syllabus Explorer", hi: "पाठ्यक्रम एक्सप्लोरर", mr: "अभ्यासक्रम एक्सप्लोरर" },
  { en: "Practice & Quiz", hi: "अभ्यास और क्विज़", mr: "सराव प्रश्नमंजुषा" },
  { en: "PYQ Archive", hi: "पिछले प्रश्नपत्र", mr: "मागील प्रश्नपत्रिका" },
  { en: "Mains Writing", hi: "मुख्य परीक्षा लेखन", mr: "मुख्य परीक्षा लेखन" },
  { en: "Spaced Revision", hi: "नियमित दोहराव", mr: "पुनरावृत्ती व उजळणी" },
  { en: "AI Learning Assistant", hi: "AI शिक्षण सहायक", mr: "AI अभ्यास सहाय्यक" },
  { en: "Performance", hi: "प्रदर्शन विश्लेषण", mr: "प्रगती विश्लेषण" },
  { en: "Bookmarks", hi: "बुकमार्क", mr: "बुकमार्क्स" },
  { en: "Personal Notes", hi: "व्यक्तिगत नोट्स", mr: "वैयक्तिक टिपणे" },
  { en: "Subscription", hi: "सदस्यता योजना", mr: "सदस्यत्व" },
  { en: "Settings", hi: "सेटिंग्स", mr: "सेटिंग्ज" },
  { en: "Support & Issues", hi: "सहायता और समस्याएं", mr: "मदत व तक्रारी" },
  { en: "Workspace & Planning", hi: "कार्यक्षेत्र और योजना", mr: "कार्यक्षेत्र व नियोजन" },
  { en: "MPSC Subject Modules", hi: "MPSC विषय मॉड्यूल", mr: "MPSC विषयनिहाय अभ्यास" },
  { en: "Practice, Tests & AI", hi: "अभ्यास, टेस्ट और AI", mr: "सराव, परीक्षा व AI" },
  { en: "Account & Support", hi: "खाता और सहायता", mr: "खाते व मदत" },
  { en: "11 Subjects Hub", hi: "11 विषय केंद्र", mr: "११ विषय केंद्र" },
  { en: "My Profile & Settings", hi: "मेरी प्रोफ़ाइल और सेटिंग्स", mr: "माझी प्रोफाइल व सेटिंग्ज" },
  { en: "Translator", hi: "अनुवादक", mr: "भाषांतरकार" },
  { en: "Language Translator", hi: "भाषा अनुवादक", mr: "भाषा भाषांतरकार" },

  // Hero & Landing Page
  {
    en: "Structured Study • Practice Tests • Expert Resources • Real Exam Experience",
    hi: "व्यवस्थित अध्ययन • अभ्यास परीक्षा • विशेषज्ञ संसाधन • वास्तविक परीक्षा अनुभव",
    mr: "नियोजनबद्ध अभ्यास • सराव परीक्षा • तज्ज्ञ संसाधने • प्रत्यक्ष परीक्षेचा अनुभव",
  },
  {
    en: "Your Complete Preparation Partner for MPSC & Other Competitive Exams",
    hi: "MPSC और अन्य प्रतियोगी परीक्षाओं के लिए आपका संपूर्ण तैयारी साथी",
    mr: "MPSC आणि इतर स्पर्धा परीक्षांसाठी तुमचा संपूर्ण तयारीचा सोबती",
  },
  { en: "Exam Guide", hi: "परीक्षा गाइड", mr: "परीक्षा मार्गदर्शक" },
  { en: "Exams Overview", hi: "परीक्षा अवलोकन", mr: "परीक्षा आढावा" },
  { en: "Privacy Policy", hi: "गोपनीयता नीति", mr: "गोपनीयता धोरण" },
  { en: "Terms of Use", hi: "उपयोग की शर्तें", mr: "वापराच्या अटी" },
  { en: "Refund & Cancellation", hi: "रिफंड और रद्दीकरण", mr: "परतावा व रद्दीकरण" },
  { en: "AI & Official Disclaimer", hi: "AI और आधिकारिक अस्वीकरण", mr: "AI व अधिकृत अस्वीकरण" },
  { en: "Contact & Support", hi: "संपर्क और सहायता", mr: "संपर्क व मदत" },
  { en: "Project Docs", hi: "प्रोजेक्ट दस्तावेज़", mr: "प्रकल्प दस्तऐवज" },

  // 11 Subjects
  { en: "Polity & RTI/RTS", hi: "राजव्यवस्था और RTI/RTS", mr: "राज्यघटना व RTI/RTS" },
  { en: "Indian Polity", hi: "भारतीय राजव्यवस्था", mr: "भारतीय राज्यघटना" },
  { en: "Indian Polity & Governance", hi: "भारतीय राजव्यवस्था और शासन", mr: "भारतीय राज्यघटना व प्रशासन" },
  { en: "History", hi: "इतिहास", mr: "इतिहास" },
  { en: "History (India & Maharashtra)", hi: "इतिहास (भारत और महाराष्ट्र)", mr: "इतिहास (भारत व महाराष्ट्र)" },
  { en: "Modern History (India & Maharashtra)", hi: "आधुनिक इतिहास (भारत और महाराष्ट्र)", mr: "आधुनिक इतिहास (भारत व महाराष्ट्र)" },
  { en: "Indian Polity, Constitution & Governance", hi: "भारतीय राजव्यवस्था, संविधान और शासन", mr: "भारतीय राज्यघटना, संविधान व प्रशासन" },
  { en: "Physical, World, Indian & Maharashtra Geography", hi: "भौतिक, विश्व, भारतीय और महाराष्ट्र भूगोल", mr: "भौतिक, जागतिक, भारतीय व महाराष्ट्र भूगोल" },
  { en: "Indian Economy, Maharashtra Economy & STI Taxation", hi: "भारतीय, महाराष्ट्र अर्थव्यवस्था और STI कराधान", mr: "भारतीय, महाराष्ट्र अर्थव्यवस्था व STI करप्रणाली" },
  { en: "General Science & Technology", hi: "सामान्य विज्ञान और प्रौद्योगिकी", mr: "सामान्य विज्ञान व तंत्रज्ञान" },
  { en: "Environment, Ecology & Climate Change", hi: "पर्यावरण, पारिस्थितिकी और जलवायु परिवर्तन", mr: "पर्यावरण, परिसंस्था व हवामान बदल" },
  { en: "Current Affairs (Maharashtra, India & World)", hi: "करंट अफेयर्स (महाराष्ट्र, भारत और विश्व)", mr: "चालू घडामोडी (महाराष्ट्र, भारत व जग)" },
  { en: "Mathematics and Arithmetic", hi: "गणित और अंकगणित", mr: "गणित व अंकगणित" },
  { en: "Intelligence Test & Logical Reasoning", hi: "बुद्धिमत्ता परीक्षण और तार्किक तर्कशक्ति", mr: "बुद्धिमत्ता चाचणी व तार्किक तर्कशास्त्र" },
  { en: "English Grammar and Language", hi: "अंग्रेज़ी व्याकरण और भाषा", mr: "इंग्रजी व्याकरण व भाषा" },
  { en: "Marathi Grammar and Language", hi: "मराठी व्याकरण और भाषा", mr: "मराठी व्याकरण व भाषा" },
  { en: "Geography", hi: "भूगोल", mr: "भूगोल" },
  { en: "Geography (Maharashtra, India & World)", hi: "भूगोल (महाराष्ट्र, भारत और विश्व)", mr: "भूगोल (महाराष्ट्र, भारत व जग)" },
  { en: "Economy + STI", hi: "अर्थव्यवस्था + STI", mr: "अर्थशास्त्र + STI" },
  { en: "Indian & Maharashtra Economy", hi: "भारतीय और महाराष्ट्र अर्थव्यवस्था", mr: "भारतीय व महाराष्ट्राची अर्थव्यवस्था" },
  { en: "Science & Tech", hi: "विज्ञान और प्रौद्योगिकी", mr: "सामान्य विज्ञान व तंत्रज्ञान" },
  { en: "General Science & Tech", hi: "सामान्य विज्ञान और प्रौद्योगिकी", mr: "सामान्य विज्ञान व तंत्रज्ञान" },
  { en: "General Science", hi: "सामान्य विज्ञान", mr: "सामान्य विज्ञान" },
  { en: "Environment", hi: "पर्यावरण", mr: "पर्यावरण" },
  { en: "Environment & Ecology", hi: "पर्यावरण और पारिस्थितिकी", mr: "पर्यावरण व परिसंस्था" },
  { en: "Maths & Reasoning", hi: "गणित और तर्कशक्ति", mr: "गणित व बुद्धिमत्ता" },
  { en: "Maths, Reasoning & CSAT", hi: "गणित, तर्कशक्ति और CSAT", mr: "गणित, बुद्धिमत्ता व CSAT" },
  { en: "Current Affairs", hi: "करंट अफेयर्स", mr: "चालू घडामोडी" },
  { en: "English Grammar", hi: "अंग्रेज़ी व्याकरण", mr: "इंग्रजी व्याकरण" },
  { en: "English Grammar & Language", hi: "अंग्रेज़ी व्याकरण और भाषा", mr: "इंग्रजी व्याकरण व भाषा" },
  { en: "Marathi Grammar", hi: "मराठी व्याकरण", mr: "मराठी व्याकरण" },
  { en: "Marathi Grammar & Language", hi: "मराठी व्याकरण और भाषा", mr: "मराठी व्याकरण व भाषा" },

  // AI Study Architect, Planner & Onboarding
  { en: "Personalised 5-Plan Study Architecture", hi: "व्यक्तिगत 5-प्लान अध्ययन संरचना", mr: "वैयक्तिकृत ५-योजना अभ्यास आराखडा" },
  { en: "AI Study Architect – Onboarding & Baseline", hi: "AI स्टडी आर्किटेक्ट – ऑनबोर्डिंग और बेसलाइन", mr: "AI स्टडी आर्किटेक्ट – प्रारंभिक माहिती व चाचणी" },
  { en: "Plan 5: Daily Schedule", hi: "योजना 5: दैनिक समय-सारणी", mr: "योजना ५: दैनंदिन वेळापत्रक" },
  { en: "Plan 4: Weekly Timetable", hi: "योजना 4: साप्ताहिक समय-सारणी", mr: "योजना ४: साप्ताहिक वेळापत्रक" },
  { en: "Plan 3: Monthly Targets", hi: "योजना 3: मासिक लक्ष्य", mr: "योजना ३: मासिक उद्दिष्टे" },
  { en: "Plans 1 & 2: Course & Exam Roadmap", hi: "योजना 1 और 2: पाठ्यक्रम और परीक्षा रोडमैप", mr: "योजना १ व २: अभ्यासक्रम व परीक्षा रोडमॅप" },
  { en: "Honest Coach & Audit Log", hi: "ईमानदार कोच और ऑडिट लॉग", mr: "वास्तवदर्शी मार्गदर्शक व नोंदवही" },
  { en: "Start Focus Timer", hi: "फ़ोकस टाइमर शुरू करें", mr: "फोकस टायमर सुरू करा" },
  { en: "Open Live Study Timer →", hi: "लाइव स्टडी टाइमर खोलें →", mr: "लाइव्ह अभ्यास टायमर उघडा →" },
  { en: "Pause Plan", hi: "योजना रोकें", mr: "योजना थांबवा" },
  { en: "Resume Plan", hi: "योजना फिर से शुरू करें", mr: "योजना पुन्हा सुरू करा" },
  { en: "Update 8-Step Profile", hi: "8-चरणीय प्रोफ़ाइल अपडेट करें", mr: "८-टप्प्यांची प्रोफाइल अद्ययावत करा" },
  { en: "Adjust Capacity & Regenerate New Version", hi: "क्षमता बदलें और नया संस्करण बनाएं", mr: "वेळ बदला आणि नवीन आवृत्ती तयार करा" },
  { en: "Save New Plan Version", hi: "नया योजना संस्करण सहेजें", mr: "नवीन योजना आवृत्ती जतन करा" },
  { en: "Add Manual Study Block (Conflict-Checked)", hi: "मैनुअल अध्ययन ब्लॉक जोड़ें", mr: "स्वतःचा अभ्यास टप्पा जोडा" },
  { en: "Add to Schedule", hi: "समय-सारणी में जोड़ें", mr: "वेळापत्रकात जोडा" },
  { en: "Approve & Apply", hi: "स्वीकृत करें और लागू करें", mr: "मंजूर करून लागू करा" },
  { en: "Decline", hi: "अस्वीकार करें", mr: "नाकारा" },

  // Daily Study Tracker & Focus Timer
  { en: "Daily Study Tracker & Persistent Focus Timer", hi: "दैनिक अध्ययन ट्रैकर और फ़ोकस टाइमर", mr: "दैनंदिन अभ्यास नोंद व फोकस टायमर" },
  { en: "Planned vs Actual Today", hi: "आज का नियोजित बनाम वास्तविक समय", mr: "आजचा नियोजित विरुद्ध प्रत्यक्ष अभ्यास" },
  { en: "Today's MCQ Practice", hi: "आज का MCQ अभ्यास", mr: "आजचा MCQ सराव" },
  { en: "Auto-Revision Flags", hi: "स्वतः दोहराव संकेत", mr: "स्वयंचलित उजळणी नोंदी" },
  { en: "Missed Sessions Backlog", hi: "छूटे हुए सत्रों का बैकलॉग", mr: "चुकलेल्या सत्रांची थकबाकी" },
  { en: "Start Timer", hi: "टाइमर शुरू करें", mr: "टायमर सुरू करा" },
  { en: "Pause", hi: "रोकें", mr: "थांबवा" },
  { en: "Reset", hi: "रीसेट करें", mr: "रीसेट करा" },
  { en: "Stop & Save Structured Log", hi: "रोकें और विस्तृत लॉग सहेजें", mr: "थांबवा आणि सविस्तर नोंद जतन करा" },
  { en: "Add Offline / Manual Study Log", hi: "ऑफ़लाइन / मैनुअल अध्ययन लॉग जोड़ें", mr: "ऑफलाइन / स्वतःची अभ्यास नोंद जोडा" },
  { en: "Save Structured Manual Study Entry", hi: "विस्तृत मैनुअल एंट्री सहेजें", mr: "सविस्तर अभ्यास नोंद जतन करा" },
  { en: "Recent & Scheduled Sessions", hi: "हाल के और निर्धारित सत्र", mr: "अलीकडील व नियोजित सत्रे" },
  { en: "View 5-Plan Command Centre →", hi: "5-प्लान कमांड सेंटर देखें →", mr: "५-योजना मुख्य केंद्र पहा →" },

  // Performance Analytics & Settings
  { en: "Performance Analytics & Honest Readiness Report", hi: "प्रदर्शन विश्लेषण और वास्तविक तैयारी रिपोर्ट", mr: "प्रगती विश्लेषण व वास्तवदर्शी सज्जता अहवाल" },
  { en: "Export JSON Report", hi: "JSON रिपोर्ट डाउनलोड करें", mr: "JSON अहवाल डाउनलोड करा" },
  { en: "Practise Weak Topics →", hi: "कमज़ोर विषयों का अभ्यास करें →", mr: "कमकुवत घटकांचा सराव करा →" },
  { en: "Weekly Subject Calibration & AI Action Rules", hi: "साप्ताहिक विषय मूल्यांकन और AI सुझाव", mr: "साप्ताहिक विषय मूल्यमापन व AI सूचना" },
  { en: "Diagnostic Baseline vs Confidence Calibration", hi: "बेसलाइन जांच बनाम आत्मविश्वास तुलना", mr: "प्राथमिक चाचणी विरुद्ध आत्मविश्वास तुलना" },
  { en: "Subject-Wise Test Accuracy", hi: "विषयवार टेस्ट सटीकता", mr: "विषयनिहाय चाचणी अचूकता" },
  { en: "Recent Mock Score Trend", hi: "हाल के मॉक टेस्ट स्कोर", mr: "अलीकडील मॉक टेस्ट गुण" },
  { en: "Weak Topics & Next Actions", hi: "कमज़ोर विषय और अगले कदम", mr: "कमकुवत विषय व पुढील पावले" },
  { en: "Profile, Privacy Consents & Account Controls", hi: "प्रोफ़ाइल, गोपनीयता सहमति और खाता नियंत्रण", mr: "प्रोफाइल, गोपनीयता संमती व खाते नियंत्रण" },
  { en: "Default Study Language", hi: "डिफ़ॉल्ट अध्ययन भाषा", mr: "प्राथमिक अभ्यासाची भाषा" },
  { en: "Save Profile & Consents", hi: "प्रोफ़ाइल और सहमति सहेजें", mr: "प्रोफाइल व संमती जतन करा" },
  { en: "Notifications", hi: "सूचनाएं", mr: "सूचना" },
  { en: "Mark all read", hi: "सभी को पढ़ा हुआ चिह्नित करें", mr: "सर्व वाचलेले चिन्हांकित करा" },
  { en: "No notifications yet.", hi: "अभी तक कोई सूचना नहीं है।", mr: "अद्याप कोणत्याही सूचना नाहीत." },
  { en: "Delete", hi: "हटाएं", mr: "हटवा" },
  { en: "Cancel", hi: "रद्द करें", mr: "रद्द करा" },
  { en: "Save", hi: "सहेजें", mr: "जतन करा" },
  { en: "Submit", hi: "सबमिट करें", mr: "सबमिट करा" },
  { en: "Loading...", hi: "लोड हो रहा है...", mr: "लोड होत आहे..." },
  { en: "Loading analytics...", hi: "विश्लेषण लोड हो रहा है...", mr: "विश्लेषण लोड होत आहे..." },
  { en: "Continue", hi: "जारी रखें", mr: "सुरू ठेवा" },
  { en: "Revise", hi: "दोहराएं", mr: "उजळणी करा" },
  { en: "More practice", hi: "अधिक अभ्यास करें", mr: "अधिक सराव करा" },
  { en: "Relearn concepts", hi: "अवधारणाएं फिर से सीखें", mr: "संकल्पना पुन्हा शिका" },
  { en: "Maintain", hi: "निरंतरता बनाए रखें", mr: "सातत्य राखा" },
  { en: "COMPLETED", hi: "पूर्ण", mr: "पूर्ण" },
  { en: "PENDING", hi: "लंबित", mr: "प्रलंबित" },
  { en: "MISSED", hi: "छूटा हुआ", mr: "चुकलेले" },

  // Dashboard & KPI Labels
  { en: "Welcome back,", hi: "वापसी पर स्वागत है,", mr: "पुन्हा स्वागत आहे," },
  { en: "Daily Goal:", hi: "दैनिक लक्ष्य:", mr: "दैनंदिन लक्ष्य:" },
  { en: "Start Study Timer", hi: "अध्ययन टाइमर शुरू करें", mr: "अभ्यास टायमर सुरू करा" },
  { en: "Practice Quiz", hi: "अभ्यास प्रश्नोत्तरी", mr: "सराव प्रश्नमंजुषा" },
  { en: "Adjust Goals", hi: "लक्ष्य समायोजित करें", mr: "ध्येय बदला" },
  { en: "View Plan Details →", hi: "योजना विवरण देखें →", mr: "योजना तपशील पहा →" },
  { en: "Quick Subject Launchpad", hi: "त्वरित विषय लॉन्चपैड", mr: "त्वरित विषय केंद्र" },
  { en: "All 11 MPSC Group B & Group C Subjects (Prelims + Mains)", hi: "सभी 11 MPSC ग्रुप B और ग्रुप C विषय (प्रारंभिक + मुख्य)", mr: "सर्व ११ MPSC गट ब व गट क विषय (पूर्व + मुख्य)" },
  { en: "Full 11-Subject Guide & Exam Pattern", hi: "संपूर्ण 11-विषय गाइड और परीक्षा पैटर्न", mr: "संपूर्ण ११-विषय मार्गदर्शक व परीक्षा आराखडा" },
  { en: "Score Calculator & Blueprint", hi: "स्कोर कैलकुलेटर और ब्लूप्रिंट", mr: "गुण गणक व आराखडा" },
  { en: "Open Hub →", hi: "हब खोलें →", mr: "केंद्र उघडा →" },
  { en: "Syllabus Progress", hi: "पाठ्यक्रम प्रगति", mr: "अभ्यासक्रम प्रगती" },
  { en: "Weekly Study Rhythm", hi: "साप्ताहिक अध्ययन लय", mr: "साप्ताहिक अभ्यास लय" },
  { en: "Revisions Due", hi: "दोहराव बाकी", mr: "उजळणी बाकी" },
  { en: "Test Accuracy", hi: "टेस्ट सटीकता", mr: "चाचणी अचूकता" },
  { en: "/ 7 days", hi: "/ 7 दिन", mr: "/ ७ दिवस" },
  { en: "Today's Study Plan", hi: "आज की अध्ययन योजना", mr: "आजची अभ्यास योजना" },
  { en: "Manage Plan →", hi: "योजना प्रबंधित करें →", mr: "योजना व्यवस्थापित करा →" },
  { en: "Stay on track by completing today's scheduled blocks.", hi: "आज के निर्धारित अध्ययन सत्र पूरे करके लक्ष्य पर बने रहें।", mr: "आजचे नियोजित अभ्यास सत्र पूर्ण करून प्रगती पथावर राहा." },
  { en: "Open Topic", hi: "विषय खोलें", mr: "घटक उघडा" },
  { en: "AI Revision Coach", hi: "AI दोहराव कोच", mr: "AI उजळणी मार्गदर्शक" },
  { en: "Refresh Insights", hi: "विश्लेषण ताज़ा करें", mr: "माहिती ताजी करा" },
  { en: "Open AI Tutor & Generators", hi: "AI ट्यूटर और जनरेटर खोलें", mr: "AI शिक्षक व साधने उघडा" },
  { en: "Evening Check-in", hi: "शाम की समीक्षा", mr: "संध्याकाळची नोंद" },
  { en: "Logged Today", hi: "आज दर्ज किया गया", mr: "आज नोंदवले" },
  { en: "Focus & Energy:", hi: "ध्यान और ऊर्जा:", mr: "एकाग्रता व ऊर्जा:" },
  { en: "Submit Check-in & Check Recovery", hi: "चेक-इन सबमिट करें और रिकवरी जांचें", mr: "नोंद सबमिट करा व पुनर्प्राप्ती तपासा" },
  { en: "Weak Topics Detected", hi: "कमज़ोर विषय पहचाने गए", mr: "कमकुवत घटक आढळले" },
  { en: "Practise", hi: "अभ्यास करें", mr: "सराव करा" },
  { en: "No weak topics flagged right now. Keep practising quizzes!", hi: "अभी कोई कमज़ोर विषय नहीं है। क्विज़ का अभ्यास जारी रखें!", mr: "सध्या कोणताही कमकुवत घटक नाही. सराव प्रश्न सुरू ठेवा!" },
  { en: "Subject-Wise Syllabus Coverage", hi: "विषयवार पाठ्यक्रम कवरेज", mr: "विषयनिहाय अभ्यासक्रम व्याप्ती" },
  { en: "Full Syllabus →", hi: "संपूर्ण पाठ्यक्रम →", mr: "संपूर्ण अभ्यासक्रम →" },
  { en: "7-Day Study Consistency", hi: "7-दिन अध्ययन निरंतरता", mr: "७-दिवस अभ्यास सातत्य" },
  { en: "Analytics →", hi: "विश्लेषण →", mr: "विश्लेषण →" },
  { en: "Estimate", hi: "अनुमान", mr: "अंदाज" },
  { en: "Pro Plan", hi: "प्रो प्लान", mr: "प्रो योजना" },
  { en: "AI Coach Plan", hi: "AI कोच प्लान", mr: "AI कोच योजना" },
  { en: "Starter Plan", hi: "स्टार्टर प्लान", mr: "स्टार्टर योजना" },
  { en: "Free Plan", hi: "फ्री प्लान", mr: "मोफत योजना" },
  { en: "Free", hi: "मुफ़्त", mr: "मोफत" },
  { en: "Starter", hi: "स्टार्टर", mr: "स्टार्टर" },
  { en: "AI Coach", hi: "AI कोच", mr: "AI कोच" },
  { en: "Pro", hi: "प्रो", mr: "प्रो" },
  { en: "Advanced analytics, full mocks, PYQs & Mains feedback", hi: "उन्नत विश्लेषण, पूर्ण मॉक टेस्ट, PYQ और मुख्य परीक्षा फीडबैक", mr: "प्रगत विश्लेषण, पूर्ण मॉक टेस्ट, मागील प्रश्नपत्रिका व मुख्य अभिप्राय" },
  { en: "Unlimited Prelims & Post-specific Mains Mock Tests", hi: "असीमित प्रारंभिक और पद-विशिष्ट मुख्य मॉक टेस्ट", mr: "अमर्यादित पूर्व व पदनिहाय मुख्य सराव परीक्षा" },
  { en: "Complete MPSC PYQ Library with bilingual explanations", hi: "स्पष्टीकरण सहित संपूर्ण MPSC पिछले प्रश्नपत्र संग्रह", mr: "स्पष्टीकरणासह संपूर्ण MPSC मागील प्रश्नपत्रिका संग्रह" },
  { en: "Explainable Readiness Profile & weak-topic analytics", hi: "स्पष्ट तैयारी प्रोफ़ाइल और कमज़ोर विषय विश्लेषण", mr: "स्पष्ट सज्जता अहवाल व कमकुवत घटक विश्लेषण" },
  { en: "AI Mains Answer Writing Evaluation (indicative rubric)", hi: "AI मुख्य परीक्षा उत्तर लेखन मूल्यांकन", mr: "AI मुख्य परीक्षा उत्तर लेखन मूल्यमापन" },

  // Onboarding Steps 1-8 UI Phrases
  { en: "Back to Dashboard", hi: "डैशबोर्ड पर वापस जाएं", mr: "डॅशबोर्डवर परत जा" },
  { en: "Your Profile", hi: "आपकी प्रोफ़ाइल", mr: "तुमची प्रोफाइल" },
  { en: "Your Examination", hi: "आपकी परीक्षा", mr: "तुमची परीक्षा" },
  { en: "Your Preparation", hi: "आपकी तैयारी", mr: "तुमची तयारी" },
  { en: "Your Availability", hi: "आपकी उपलब्धता", mr: "तुमचा उपलब्ध वेळ" },
  { en: "Subject Knowledge", hi: "विषय ज्ञान", mr: "विषय ज्ञान" },
  { en: "Your Resources", hi: "आपके संसाधन", mr: "तुमची अभ्यास साधने" },
  { en: "Preferences & Targets", hi: "प्राथमिकताएं और लक्ष्य", mr: "प्राधान्ये व उद्दिष्टे" },
  { en: "Baseline Assessment", hi: "बेसलाइन मूल्यांकन", mr: "प्राथमिक चाचणी" },
  { en: "Show Multilingual Explanations (English / हिंदी / मराठी)", hi: "बहुभाषी स्पष्टीकरण दिखाएं (English / हिंदी / मराठी)", mr: "बहुभाषिक स्पष्टीकरण दाखवा (English / हिंदी / मराठी)" },
  { en: "NOT STARTED", hi: "शुरू नहीं किया", mr: "सुरू नाही" },
  { en: "WEAK", hi: "कमज़ोर", mr: "कमकुवत" },
  { en: "AVERAGE", hi: "औसत", mr: "मध्यम" },
  { en: "GOOD", hi: "अच्छा", mr: "चांगला" },
  { en: "Confidence Level (1=Low, 5=High):", hi: "आत्मविश्वास स्तर (1=कम, 5=उच्च):", mr: "आत्मविश्वास पातळी (१=कमी, ५=उच्च):" },
  { en: "Grade Assessment & Preview 5-Plan Blueprint", hi: "मूल्यांकन जांचें और 5-प्लान ब्लूप्रिंट देखें", mr: "चाचणी तपासा व ५-योजना आराखडा पहा" },
  { en: "Activate 5-Plan AI Study Architect", hi: "5-प्लान AI स्टडी आर्किटेक्ट सक्रिय करें", mr: "५-योजना AI स्टडी आर्किटेक्ट सुरू करा" },

  // Student Command Centre Navigation & Mastery Stages
  { en: "Overview Dashboard", hi: "ओवरव्यू डैशबोर्ड", mr: "मुख्य डॅशबोर्ड" },
  { en: "Today's Study", hi: "आज का अध्ययन", mr: "आजचा अभ्यास" },
  { en: "Learning Centre", hi: "लर्निंग सेंटर", mr: "अध्ययन केंद्र" },
  { en: "Timer & Calendar", hi: "टाइमर और कैलेंडर", mr: "टायमर व वेळापत्रक" },
  { en: "Revision Centre", hi: "रिवीजन सेंटर", mr: "उजळणी केंद्र" },
  { en: "My Performance", hi: "मेरा प्रदर्शन", mr: "माझी प्रगती" },
  { en: "Mistake Notebook", hi: "गलती नोटबुक", mr: "चूक नोंदवही" },
  { en: "AI Study Coach", hi: "AI स्टडी कोच", mr: "AI अभ्यास मार्गदर्शक" },
  { en: "Study Preferences", hi: "अध्ययन प्राथमिकताएं", mr: "अभ्यास प्राधान्ये" },
  { en: "Open Today's Study", hi: "आज का अध्ययन खोलें", mr: "आजचा अभ्यास उघडा" },
  { en: "Today's Scheduled Routine", hi: "आज की निर्धारित दिनचर्या", mr: "आजचे नियोजित वेळापत्रक" },
  { en: "Recommended Next Action", hi: "अनुशंसित अगला कदम", mr: "शिफारस केलेले पुढील पाऊल" },
  { en: "Start This Task →", hi: "यह कार्य शुरू करें →", mr: "हे काम सुरू करा →" },
  { en: "Preparation Progress", hi: "तैयारी प्रगति", mr: "तयारीची प्रगती" },
  { en: "Study Time Today", hi: "आज का अध्ययन समय", mr: "आजचा अभ्यास वेळ" },
  { en: "Tasks Completed", hi: "पूर्ण कार्य", mr: "पूर्ण कामे" },
  { en: "Practice Accuracy", hi: "अभ्यास सटीकता", mr: "सराव अचूकता" },
  { en: "Study Streak", hi: "अध्ययन निरंतरता", mr: "अभ्यास सातत्य" },
  { en: "Not started", hi: "शुरू नहीं किया", mr: "सुरू नाही" },
  { en: "In progress", hi: "प्रगति पर", mr: "सुरू आहे" },
  { en: "Learning completed", hi: "अध्ययन पूर्ण", mr: "वाचन पूर्ण" },
  { en: "Practice completed", hi: "अभ्यास पूर्ण", mr: "सराव पूर्ण" },
  { en: "Mastered", hi: "मास्टर किया गया", mr: "प्रभुत्व प्राप्त" },

  // Goal Filter & System-Recommended 4-Plan Picker
  { en: "Complete 100% Syllabus", hi: "100% पाठ्यक्रम पूर्ण करें", mr: "१००% अभ्यासक्रम पूर्ण करा" },
  { en: "Score 80%+ Accuracy", hi: "80%+ सटीकता प्राप्त करें", mr: "८०%+ अचूकता मिळवा" },
  { en: "Balanced Prelims+Mains", hi: "संतुलित प्रारंभिक + मुख्य परीक्षा", mr: "संतुलित पूर्व + मुख्य परीक्षा" },
  { en: "Fast-Track Revision", hi: "तेज़ दोहराव और अभ्यास", mr: "जलद उजळणी व सराव" },
  { en: "Top Rank Mastery", hi: "शीर्ष रैंक मास्टरी", mr: "सर्वोच्च रँक प्राविण्य" },
  { en: "Analyze & Compare 4 Plans", hi: "विश्लेषण करें और 4 योजनाओं की तुलना करें", mr: "विश्लेषण करा व ४ योजनांची तुलना करा" },
  { en: "Select & Activate Plan", hi: "योजना चुनें और सक्रिय करें", mr: "योजना निवडा आणि सक्रिय करा" },
  { en: "Activate Selected Study Plan", hi: "चयनित अध्ययन योजना सक्रिय करें", mr: "निवडलेली अभ्यास योजना सक्रिय करा" },
  { en: "Plan 1: AI Optimal Blueprint", hi: "प्लान 1: AI इष्टतम ब्लूप्रिंट", mr: "योजना १: AI सर्वोत्तम आराखडा" },
  { en: "Plan 2: Accelerated Rank Sprint", hi: "प्लान 2: त्वरित रैंक स्प्रिंट", mr: "योजना २: वेगवान रँक स्प्रिंट" },
  { en: "Plan 3: 80%+ Accuracy & Mock Builder", hi: "प्लान 3: 80%+ सटीकता और मॉक बिल्डर", mr: "योजना ३: ८०%+ अचूकता व सराव परीक्षा" },
  { en: "Plan 4: Burnout-Free Steady Path", hi: "प्लान 4: तनाव-मुक्त स्थिर पथ", mr: "योजना ४: तणावमुक्त स्थिर मार्ग" },

  // Ayushi Aim Study Tracking Module
  { en: "Ayushi Aim", hi: "आयुषी एम", mr: "आयुषी एम" },
  { en: "Ayushi Aim Dashboard", hi: "आयुषी एम डैशबोर्ड", mr: "आयुषी एम डॅशबोर्ड" },
  { en: "Daily Timesheet", hi: "दैनिक टाइमशीट", mr: "दैनंदिन टाइमशीट" },
  { en: "Exam & Syllabus", hi: "परीक्षा और पाठ्यक्रम", mr: "परीक्षा व अभ्यासक्रम" },
  { en: "Study History", hi: "अध्ययन इतिहास", mr: "अभ्यास इतिहास" },
  { en: "Analytics", hi: "विश्लेषण", mr: "विश्लेषण" },
  { en: "Start Study", hi: "अध्ययन शुरू करें", mr: "अभ्यास सुरू करा" },
  { en: "Pause", hi: "रोकें", mr: "थांबवा" },
  { en: "Resume", hi: "पुनः शुरू करें", mr: "पुन्हा सुरू करा" },
  { en: "Stop & Save", hi: "रोकें और सहेजें", mr: "थांबवा व जतन करा" },
  { en: "Not Started", hi: "शुरू नहीं हुआ", mr: "सुरू नाही" },
  { en: "Planned", hi: "नियोजित", mr: "नियोजित" },
  { en: "In Progress", hi: "प्रगति पर", mr: "सुरू आहे" },
  { en: "Studied", hi: "पढ़ा हुआ", mr: "वाचन पूर्ण" },
  { en: "Revised", hi: "दोहराया गया", mr: "उजळणी पूर्ण" },
  { en: "Completed", hi: "पूर्ण", mr: "पूर्ण झाले" },
  { en: "Planned vs Actual Study Time", hi: "नियोजित बनाम वास्तविक अध्ययन समय", mr: "नियोजित विरुद्ध प्रत्यक्ष अभ्यास वेळ" },
];

/**
 * Domain vocabulary map used by the offline deterministic translator fallback
 * whenever a full sentence isn't in `TRILINGUAL_ENTRIES`.
 */
export const TERM_GLOSSARY: Array<{ en: RegExp; hi: string; mr: string }> = [
  { en: /\bIndian Constitution\b/gi, hi: "भारतीय संविधान", mr: "भारतीय संविधान" },
  { en: /\bFundamental Rights\b/gi, hi: "मौलिक अधिकार", mr: "मूलभूत हक्क" },
  { en: /\bDirective Principles\b/gi, hi: "नीति निदेशक तत्व", mr: "मार्गदर्शक तत्त्वे" },
  { en: /\bSupreme Court\b/gi, hi: "सर्वोच्च न्यायालय", mr: "सर्वोच्च न्यायालय" },
  { en: /\bHigh Court\b/gi, hi: "उच्च न्यायालय", mr: "उच्च न्यायालय" },
  { en: /\bParliament\b/gi, hi: "संसद", mr: "संसद" },
  { en: /\bPresident\b/gi, hi: "राष्ट्रपति", mr: "राष्ट्रपती" },
  { en: /\bPrime Minister\b/gi, hi: "प्रधानमंत्री", mr: "पंतप्रधान" },
  { en: /\bGovernor\b/gi, hi: "राज्यपाल", mr: "राज्यपाल" },
  { en: /\bChief Minister\b/gi, hi: "मुख्यमंत्री", mr: "मुख्यमंत्री" },
  { en: /\bPanchayat Raj\b/gi, hi: "पंचायती राज", mr: "पंचायत राज" },
  { en: /\bMaharashtra\b/gi, hi: "महाराष्ट्र", mr: "महाराष्ट्र" },
  { en: /\bPreliminary Exam\b/gi, hi: "प्रारंभिक परीक्षा", mr: "पूर्व परीक्षा" },
  { en: /\bPrelims\b/gi, hi: "प्रारंभिक परीक्षा", mr: "पूर्व परीक्षा" },
  { en: /\bMains\b/gi, hi: "मुख्य परीक्षा", mr: "मुख्य परीक्षा" },
  { en: /\bSyllabus\b/gi, hi: "पाठ्यक्रम", mr: "अभ्यासक्रम" },
  { en: /\bMock Test\b/gi, hi: "मॉक टेस्ट", mr: "सराव परीक्षा" },
  { en: /\bRevision\b/gi, hi: "दोहराव", mr: "उजळणी" },
  { en: /\bStudy Plan\b/gi, hi: "अध्ययन योजना", mr: "अभ्यास योजना" },
  { en: /\bDaily Target\b/gi, hi: "दैनिक लक्ष्य", mr: "दैनंदिन लक्ष्य" },
  { en: /\bWeekly Timetable\b/gi, hi: "साप्ताहिक समय-सारणी", mr: "साप्ताहिक वेळापत्रक" },
  { en: /\bMonthly Target\b/gi, hi: "मासिक लक्ष्य", mr: "मासिक उद्दिष्ट" },
  { en: /\bChapter\b/gi, hi: "अध्याय", mr: "प्रकरण" },
  { en: /\bSubject\b/gi, hi: "विषय", mr: "विषय" },
  { en: /\bTopic\b/gi, hi: "विषय-वस्तु", mr: "घटक" },
  { en: /\bQuestions?\b/gi, hi: "प्रश्न", mr: "प्रश्न" },
  { en: /\bAnswer\b/gi, hi: "उत्तर", mr: "उत्तर" },
  { en: /\bExplanation\b/gi, hi: "स्पष्टीकरण", mr: "स्पष्टीकरण" },
  { en: /\bAccuracy\b/gi, hi: "सटीकता", mr: "अचूकता" },
  { en: /\bMinutes\b/gi, hi: "मिनट", mr: "मिनिटे" },
  { en: /\bHours?\b/gi, hi: "घंटे", mr: "तास" },
  { en: /\bCompleted\b/gi, hi: "पूर्ण", mr: "पूर्ण" },
  { en: /\bPractice\b/gi, hi: "अभ्यास", mr: "सराव" },
  { en: /\bStart\b/gi, hi: "शुरू करें", mr: "सुरू करा" },
  { en: /\bNext\b/gi, hi: "अगला", mr: "पुढील" },
  { en: /\bBack\b/gi, hi: "पीछे", mr: "मागे" },
];

const LOOKUP_BY_TEXT = new Map<string, TrilingualEntry>();
for (const entry of TRILINGUAL_ENTRIES) {
  LOOKUP_BY_TEXT.set(entry.en.toLowerCase(), entry);
  LOOKUP_BY_TEXT.set(entry.hi.toLowerCase(), entry);
  LOOKUP_BY_TEXT.set(entry.mr.toLowerCase(), entry);
}

/**
 * Normalizes trailing parenthetical counters e.g. "(30 Ch)" or "(26+29 Ch)"
 * so navigation items match the base label seamlessly.
 */
export function getExactTranslation(rawText: string, targetLang: TargetLang): string | null {
  const leading = rawText.match(/^\s*/)?.[0] ?? "";
  const trailing = rawText.match(/\s*$/)?.[0] ?? "";
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const direct = LOOKUP_BY_TEXT.get(trimmed.toLowerCase());
  if (direct) {
    const val = targetLang === "HI" ? direct.hi : targetLang === "MR" ? direct.mr : direct.en;
    return `${leading}${val}${trailing}`;
  }

  // Handle labels with trailing parenthetical tag like "History (26+29 Ch)"
  const parenMatch = trimmed.match(/^(.+?)\s*(\([^)]+\))$/);
  if (parenMatch) {
    const baseEntry = LOOKUP_BY_TEXT.get(parenMatch[1].trim().toLowerCase());
    if (baseEntry) {
      const val =
        targetLang === "HI" ? baseEntry.hi : targetLang === "MR" ? baseEntry.mr : baseEntry.en;
      return `${leading}${val} ${parenMatch[2]}${trailing}`;
    }
  }

  // Dynamic numeric / KPI patterns across Dashboard, Planner & Modules
  if (targetLang === "HI" || targetLang === "MR") {
    const isHi = targetLang === "HI";
    // e.g. "6 Units • 30 Chapters" or "10 Prelims Units (26 Ch) + 6 Mains Units (29 Ch)"
    if (/\b(Units|Chapters|Pillars|Study Areas|Chapters|Formula Lab)\b/i.test(trimmed)) {
      const s = trimmed
        .replace(/\bPrelims Units\b/gi, isHi ? "प्रारंभिक इकाइयाँ" : "पूर्व घटक")
        .replace(/\bMains Units\b/gi, isHi ? "मुख्य इकाइयाँ" : "मुख्य घटक")
        .replace(/\bMains\/STI Units\b/gi, isHi ? "मुख्य/STI इकाइयाँ" : "मुख्य/STI घटक")
        .replace(/\bUnits\b/gi, isHi ? "इकाइयाँ" : "घटक")
        .replace(/\bPillars\b/gi, isHi ? "स्तंभ" : "स्तंभ")
        .replace(/\bStudy Areas\b/gi, isHi ? "अध्ययन क्षेत्र" : "अभ्यास क्षेत्रे")
        .replace(/\bBilingual Chapters\b/gi, isHi ? "द्विभाषी अध्याय" : "द्विभाषिक प्रकरणे")
        .replace(/\bChapters\b/gi, isHi ? "अध्याय" : "प्रकरणे")
        .replace(/\bFormula Lab\b/gi, isHi ? "फ़ॉर्मूला लैब" : "सूत्र सराव");
      if (s !== trimmed) return `${leading}${s}${trailing}`;
    }

    // Dashboard fragmented dynamic counters & sentences
    if (/^(Welcome back,|Daily Goal:)/i.test(trimmed) || /hrs\/day|Duration:|months|core topics completed|-day streak|this week|overdue|on-time|mock\/sectional/i.test(trimmed)) {
      const s = trimmed
        .replace(/^Welcome back,\s*/i, isHi ? "वापसी पर स्वागत है, " : "पुन्हा स्वागत आहे, ")
        .replace(/\bDaily Goal:\s*/gi, isHi ? "दैनिक लक्ष्य: " : "दैनंदिन लक्ष्य: ")
        .replace(/\bTarget:\s*/gi, isHi ? "लक्ष्य: " : "लक्ष्य: ")
        .replace(/\(Estimated\)/gi, isHi ? "(अनुमानित)" : "(अंदाजे)")
        .replace(/\(Official\)/gi, isHi ? "(आधिकारिक)" : "(अधिकृत)")
        .replace(/\bhrs\/day\b/gi, isHi ? "घंटे/दिन" : "तास/दिवस")
        .replace(/\bDuration:\s*/gi, isHi ? "अवधि: " : "कालावधी: ")
        .replace(/\bmonths\b/gi, isHi ? "महीने" : "महिने")
        .replace(/\bcore topics completed\b/gi, isHi ? "मुख्य विषय पूर्ण" : "मुख्य घटक पूर्ण")
        .replace(/-day streak\b/gi, isHi ? "-दिन की निरंतरता" : "-दिवसांची मालिका")
        .replace(/\bthis week\b/gi, isHi ? "इस सप्ताह" : "या आठवड्यात")
        .replace(/\boverdue\b/gi, isHi ? "अतिदेय" : "थकित")
        .replace(/\bon-time\b/gi, isHi ? "समय पर" : "वेळेवर")
        .replace(/\bAcross\b/gi, isHi ? "कुल" : "एकूण")
        .replace(/mock\/sectional attempt\(s\)/gi, isHi ? "मॉक/सेक्शनल प्रयास" : "मॉक/विभागनिहाय चाचण्या")
        .replace(/^\s*of\s*$/gi, isHi ? " में से " : " पैकी ");
      if (s !== trimmed) return `${leading}${s}${trailing}`;
    }
  }

  return null;
}

/**
 * Offline/instant deterministic fallback when network/API translation is unavailable.
 */
export function translateLocalFallback(text: string, targetLang: TargetLang): string {
  const exact = getExactTranslation(text, targetLang);
  if (exact) return exact;
  if (targetLang === "EN") return text;

  let output = text;
  for (const term of TERM_GLOSSARY) {
    output = output.replace(term.en, targetLang === "HI" ? term.hi : term.mr);
  }
  return output;
}

/**
 * Picks best text field across EN / HI / MR, automatically falling back cleanly.
 */
export function pickLocalizedText(
  opts: { en: string; hi?: string; mr?: string },
  lang: LanguagePref
): string {
  if (lang === "MR") return opts.mr || opts.en;
  if (lang === "HI") return opts.hi || getExactTranslation(opts.en, "HI") || opts.en;
  return opts.en;
}
