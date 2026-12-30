import type { LanguagePref } from "@/types/domain";

export interface BreadcrumbItem {
  label: string;
  labelHi?: string;
  labelMr?: string;
  href: string;
}

interface RouteMeta {
  label: string;
  labelHi?: string;
  labelMr?: string;
  parent?: string;
}

const HOME_CRUMB: BreadcrumbItem = {
  label: "Home",
  labelHi: "होम",
  labelMr: "मुख्यपृष्ठ",
  href: "/",
};

const ROUTE_META: Record<string, RouteMeta> = {
  "/auth": { label: "Sign In / Get Started", labelHi: "साइन इन / शुरू करें", labelMr: "साइन इन / सुरुवात" },
  "/pricing": { label: "Pricing & Plans", labelHi: "योजनाएं व मूल्य", labelMr: "योजना व दर" },
  "/exams": { label: "MPSC Exams & Pattern", labelHi: "MPSC परीक्षा व पैटर्न", labelMr: "MPSC परीक्षा व स्वरूप" },
  "/docs": { label: "Documentation", labelHi: "प्रोजेक्ट दस्तावेज़", labelMr: "प्रकल्प दस्तऐवज" },
  "/contact": { label: "Contact & Support", labelHi: "संपर्क व सहायता", labelMr: "संपर्क व मदत" },
  "/privacy": { label: "Privacy Policy", labelHi: "गोपनीयता नीति", labelMr: "गोपनीयता धोरण" },
  "/terms": { label: "Terms of Use", labelHi: "उपयोग की शर्तें", labelMr: "वापराच्या अटी" },
  "/refund": { label: "Refund Policy", labelHi: "रिफंड नीति", labelMr: "परतावा धोरण" },
  "/disclaimer": { label: "Disclaimer", labelHi: "अस्वीकरण", labelMr: "अस्वीकरण" },

  // Onboarding Flow
  "/onboarding": { label: "Study Setup", labelHi: "अध्ययन सेटअप", labelMr: "अभ्यास सेटअप" },
  "/onboarding/custom-routine": {
    label: "Custom 24h Routine",
    labelHi: "कस्टम 24h रूटीन",
    labelMr: "स्वतःचे 24 तासांचे वेळापत्रक",
    parent: "/onboarding",
  },
  "/onboarding/templates": {
    label: "5 Ready-Made Plans",
    labelHi: "5 तैयार योजनाएं",
    labelMr: "५ तयार वेळापत्रक योजना",
    parent: "/onboarding",
  },
  "/onboarding/exam-setup": {
    label: "Exam & Study Plan",
    labelHi: "परीक्षा व अध्ययन योजना",
    labelMr: "परीक्षा व अभ्यास योजना",
    parent: "/onboarding",
  },

  // Ayushi Aim Study Tracking Module (NORCET, CHO, RRB, CRPF, ESIC)
  "/ayushi-aim": {
    label: "Ayushi Aim Dashboard",
    labelHi: "आयुषी एम डैशबोर्ड",
    labelMr: "आयुषी एम डॅशबोर्ड",
  },
  "/ayushi-aim/timesheet": {
    label: "Daily Timesheet",
    labelHi: "दैनिक टाइमशीट",
    labelMr: "दैनंदिन वेळापत्रक नोंद",
    parent: "/ayushi-aim",
  },
  "/ayushi-aim/syllabus": {
    label: "Exam & Syllabus",
    labelHi: "परीक्षा व पाठ्यक्रम",
    labelMr: "परीक्षा व अभ्यासक्रम",
    parent: "/ayushi-aim",
  },
  "/ayushi-aim/history": {
    label: "Study History",
    labelHi: "अध्ययन इतिहास",
    labelMr: "अभ्यास इतिहास",
    parent: "/ayushi-aim",
  },
  "/ayushi-aim/analytics": {
    label: "Analytics & Reports",
    labelHi: "विश्लेषण व रिपोर्ट",
    labelMr: "विश्लेषण व अहवाल",
    parent: "/ayushi-aim",
  },

  // Student Workspace Root & Core
  "/dashboard": { label: "Student Dashboard", labelHi: "डैशबोर्ड", labelMr: "विद्यार्थी डॅशबोर्ड" },
  "/today": { label: "Today's Study", labelHi: "आज का अध्ययन", labelMr: "आजचा अभ्यास", parent: "/dashboard" },
  "/my-plan": { label: "My Study Plan", labelHi: "मेरी अध्ययन योजना", labelMr: "माझी अभ्यास योजना", parent: "/dashboard" },
  "/weightage": { label: "Weightage & Pattern (2016–25)", labelHi: "विषय-वार वेटेज (2016-25)", labelMr: "विषयवार भारांश (२०१६–२५)", parent: "/dashboard" },
  "/calendar": { label: "Timer & Calendar", labelHi: "टाइमर व कैलेंडर", labelMr: "टायमर व वेळापत्रक", parent: "/dashboard" },
  "/timesheet": { label: "Daily Timesheet", labelHi: "दैनिक टाइमशीट", labelMr: "दैनंदिन वेळापत्रक नोंद", parent: "/dashboard" },
  "/study-history": { label: "Study History & Excel Sheet", labelHi: "अध्ययन इतिहास व एक्सेल शीट", labelMr: "अभ्यास इतिहास व एक्सेल शीट", parent: "/dashboard" },
  "/learning": { label: "Learning Centre", labelHi: "लर्निंग सेंटर", labelMr: "अध्ययन केंद्र", parent: "/dashboard" },
  "/syllabus": { label: "Syllabus Explorer", labelHi: "पाठ्यक्रम", labelMr: "अभ्यासक्रम", parent: "/dashboard" },
  "/revision": { label: "Revision Centre", labelHi: "रिवीजन सेंटर", labelMr: "उजळणी केंद्र", parent: "/dashboard" },
  "/practice": { label: "Practice MCQs", labelHi: "अभ्यास प्रश्न", labelMr: "सराव प्रश्न", parent: "/dashboard" },
  "/tests": { label: "Mock Tests", labelHi: "मॉक टेस्ट", labelMr: "सराव परीक्षा", parent: "/dashboard" },
  "/mock-tests": { label: "Mock Tests", labelHi: "मॉक टेस्ट", labelMr: "सराव परीक्षा", parent: "/dashboard" },
  "/pyq": { label: "PYQ Archive", labelHi: "पिछले प्रश्नपत्र", labelMr: "मागील प्रश्नपत्रिका", parent: "/dashboard" },
  "/mains": { label: "Mains Writing", labelHi: "मुख्य परीक्षा लेखन", labelMr: "मुख्य परीक्षा लेखन", parent: "/dashboard" },
  "/performance": { label: "My Performance", labelHi: "मेरा प्रदर्शन", labelMr: "माझी प्रगती", parent: "/dashboard" },
  "/mistakes": { label: "Mistake Notebook", labelHi: "गलती नोटबुक", labelMr: "चूक नोंदवही", parent: "/dashboard" },
  "/ai-tutor": { label: "AI Study Coach", labelHi: "AI स्टडी कोच", labelMr: "AI अभ्यास मार्गदर्शक", parent: "/dashboard" },
  "/ai-coach": { label: "AI Study Coach", labelHi: "AI स्टडी कोच", labelMr: "AI अभ्यास मार्गदर्शक", parent: "/dashboard" },
  "/bookmarks": { label: "Bookmarks", labelHi: "बुकमार्क", labelMr: "बुकमार्क्स", parent: "/dashboard" },
  "/notes": { label: "Personal Notes", labelHi: "व्यक्तिगत नोट्स", labelMr: "वैयक्तिक टिपणे", parent: "/dashboard" },
  "/my-notes": { label: "Personal Notes", labelHi: "व्यक्तिगत नोट्स", labelMr: "वैयक्तिक टिपणे", parent: "/dashboard" },
  "/subscription": { label: "My Plan & Billing", labelHi: "सदस्यता योजना", labelMr: "सदस्यत्व व बिलिंग", parent: "/dashboard" },
  "/support": { label: "Support & Feedback", labelHi: "सहायता व सुझाव", labelMr: "मदत व अभिप्राय", parent: "/dashboard" },
  "/settings": { label: "Account Settings", labelHi: "सेटिंग्स", labelMr: "खाते सेटिंग्ज", parent: "/dashboard" },
  "/settings/study": {
    label: "24h Routine & Study Settings",
    labelHi: "24h रूटीन सेटिंग्स",
    labelMr: "२४ तासांचे वेळापत्रक सेटिंग्ज",
    parent: "/settings",
  },

  // 11 MPSC Subject Hub & Subject Modules
  "/exam-guide": { label: "11-Subject Exam Guide", labelHi: "11-विषय गाइड", labelMr: "११ विषय मार्गदर्शक", parent: "/dashboard" },
  "/polity": { label: "Polity & RTI/RTS", labelHi: "राजव्यवस्था व RTI/RTS", labelMr: "राज्यघटना", parent: "/exam-guide" },
  "/history": { label: "History & MH Reformers", labelHi: "इतिहास", labelMr: "इतिहास", parent: "/exam-guide" },
  "/geography": { label: "Geography & MH", labelHi: "भूगोल", labelMr: "भूगोल", parent: "/exam-guide" },
  "/economy": { label: "Economy + STI", labelHi: "अर्थव्यवस्था + STI", labelMr: "अर्थशास्त्र", parent: "/exam-guide" },
  "/science": { label: "Science & Tech", labelHi: "विज्ञान व तकनीक", labelMr: "सामान्य विज्ञान", parent: "/exam-guide" },
  "/environment": { label: "Environment", labelHi: "पर्यावरण", labelMr: "पर्यावरण", parent: "/exam-guide" },
  "/aptitude": { label: "Maths & Reasoning", labelHi: "गणित व तर्कशक्ति", labelMr: "गणित व बुद्धिमत्ता", parent: "/exam-guide" },
  "/current-affairs": { label: "Current Affairs", labelHi: "करंट अफेयर्स", labelMr: "चालू घडामोडी", parent: "/exam-guide" },
  "/english": { label: "English Grammar", labelHi: "अंग्रेज़ी व्याकरण", labelMr: "इंग्रजी व्याकरण", parent: "/exam-guide" },
  "/marathi": { label: "Marathi Grammar", labelHi: "मराठी व्याकरण", labelMr: "मराठी व्याकरण", parent: "/exam-guide" },

  // Admin Console
  "/admin": { label: "Admin Console", labelHi: "एडमिन पैनल", labelMr: "प्रशासन पॅनेल" },
  "/admin/analytics": { label: "Product & AI Analytics", parent: "/admin" },
  "/admin/users": { label: "Users & Registrations", parent: "/admin" },
  "/admin/student-dashboard": { label: "Student Dashboard Inspector", parent: "/admin/users" },
  "/admin/subscriptions": { label: "Plans & Razorpay", parent: "/admin" },
  "/admin/support": { label: "Support Queue", parent: "/admin" },
  "/admin/syllabus": { label: "Exams & Syllabus CMS", parent: "/admin" },
  "/admin/ayushi-aim": { label: "Ayushi Aim Syllabus", parent: "/admin" },
  "/admin/questions": { label: "Questions, Tests & PYQ", parent: "/admin" },
  "/admin/ai-review": { label: "AI Content Review", parent: "/admin" },
  "/admin/current-affairs": { label: "Current Affairs", parent: "/admin" },
  "/admin/audit-logs": { label: "Audit Logs", parent: "/admin" },
  "/admin/settings": { label: "Platform Settings", parent: "/admin" },
};

function formatSegmentFallback(segment: string): string {
  return decodeURIComponent(segment)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Resolves the hierarchical breadcrumb trail starting from Home ("/") for any pathname.
 * Returns an empty array on the Home page ("/") itself.
 */
export function buildBreadcrumbTrail(rawPathname: string): BreadcrumbItem[] {
  const clean = (rawPathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  if (clean === "/") return [];

  // Dynamic routes cleanly anchored inside their parent module
  if (clean.startsWith("/study/")) {
    return [
      HOME_CRUMB,
      { label: ROUTE_META["/dashboard"].label, labelHi: ROUTE_META["/dashboard"].labelHi, labelMr: ROUTE_META["/dashboard"].labelMr, href: "/dashboard" },
      { label: ROUTE_META["/syllabus"].label, labelHi: ROUTE_META["/syllabus"].labelHi, labelMr: ROUTE_META["/syllabus"].labelMr, href: "/syllabus" },
      { label: "Topic Lesson", labelHi: "टॉपिक पाठ", labelMr: "विषय घटक", href: clean },
    ];
  }
  if (clean.startsWith("/tests/") && clean !== "/tests") {
    return [
      HOME_CRUMB,
      { label: ROUTE_META["/dashboard"].label, labelHi: ROUTE_META["/dashboard"].labelHi, labelMr: ROUTE_META["/dashboard"].labelMr, href: "/dashboard" },
      { label: ROUTE_META["/tests"].label, labelHi: ROUTE_META["/tests"].labelHi, labelMr: ROUTE_META["/tests"].labelMr, href: "/tests" },
      { label: "Test Attempt", labelHi: "परीक्षा प्रयास", labelMr: "चाचणी सराव", href: clean },
    ];
  }
  if (clean.startsWith("/results/")) {
    return [
      HOME_CRUMB,
      { label: ROUTE_META["/dashboard"].label, labelHi: ROUTE_META["/dashboard"].labelHi, labelMr: ROUTE_META["/dashboard"].labelMr, href: "/dashboard" },
      { label: ROUTE_META["/tests"].label, labelHi: ROUTE_META["/tests"].labelHi, labelMr: ROUTE_META["/tests"].labelMr, href: "/tests" },
      { label: "Test Result", labelHi: "परीक्षा परिणाम", labelMr: "निकाल विश्लेषण", href: clean },
    ];
  }

  const chain: BreadcrumbItem[] = [];
  const visited = new Set<string>();
  let cursor: string | undefined = clean;

  while (cursor && cursor !== "/" && !visited.has(cursor)) {
    visited.add(cursor);
    const meta: RouteMeta | undefined = ROUTE_META[cursor];
    if (meta) {
      chain.unshift({
        label: meta.label,
        labelHi: meta.labelHi,
        labelMr: meta.labelMr,
        href: cursor,
      });
      cursor = meta.parent;
    } else {
      const parts = cursor.split("/").filter(Boolean);
      const last = parts[parts.length - 1] || cursor;
      chain.unshift({ label: formatSegmentFallback(last), href: cursor });
      cursor = parts.length > 1 ? `/${parts.slice(0, -1).join("/")}` : undefined;
    }
  }

  return [HOME_CRUMB, ...chain];
}

export function pickBreadcrumbLabel(item: BreadcrumbItem, lang: LanguagePref): string {
  if (lang === "HI" && item.labelHi) return item.labelHi;
  if (lang === "MR" && item.labelMr) return item.labelMr;
  return item.label;
}
