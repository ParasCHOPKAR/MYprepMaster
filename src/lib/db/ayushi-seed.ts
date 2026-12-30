import type {
  AyushiChapter,
  AyushiExam,
  AyushiExamVariant,
  AyushiStudyRecord,
  AyushiStudySessionLog,
  AyushiSubject,
  AyushiTopic,
  AyushiTopicProgress,
  AyushiUserExam,
} from "@/types/domain";

export interface AyushiSeedCollections {
  ayushiExams: AyushiExam[];
  ayushiExamVariants: AyushiExamVariant[];
  ayushiSubjects: AyushiSubject[];
  ayushiChapters: AyushiChapter[];
  ayushiTopics: AyushiTopic[];
  ayushiUserExams: AyushiUserExam[];
  ayushiStudyRecords: AyushiStudyRecord[];
  ayushiStudySessionLogs: AyushiStudySessionLog[];
  ayushiTopicProgress: AyushiTopicProgress[];
}

/**
 * Provides only the 5 configured Ayushi Aim examination groups and configurable
 * variant shells without inventing official syllabus topics or dummy study logs.
 */
export function createSeedAyushiData(nowIso = "2026-01-01T00:00:00.000Z"): AyushiSeedCollections {
  const ayushiExams: AyushiExam[] = [
    {
      id: "ayex_norcet",
      code: "NORCET",
      name: "AIIMS NORCET",
      shortDescription: "Nursing Officer Recruitment Common Eligibility Test — Admin-managed syllabus",
      hasVariants: false,
      syllabusVersion: "pending-admin-import",
      isActive: true,
      sortOrder: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayex_cho",
      code: "CHO",
      name: "Community Health Officer (CHO)",
      shortDescription: "NHM Community Health Officer Examination — Admin-managed syllabus",
      hasVariants: false,
      syllabusVersion: "pending-admin-import",
      isActive: true,
      sortOrder: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayex_rrb",
      code: "RRB",
      name: "RRB Recruitment",
      shortDescription: "Railway Recruitment Board Nursing & Paramedical Posts",
      hasVariants: true,
      syllabusVersion: "pending-admin-import",
      isActive: true,
      sortOrder: 3,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayex_crpf",
      code: "CRPF",
      name: "CRPF Paramedical / Medical",
      shortDescription: "Central Reserve Police Force Medical & Nursing Posts",
      hasVariants: true,
      syllabusVersion: "pending-admin-import",
      isActive: true,
      sortOrder: 4,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayex_esic",
      code: "ESIC",
      name: "ESIC Recruitment",
      shortDescription: "Employees' State Insurance Corporation Nursing & Medical Posts",
      hasVariants: true,
      syllabusVersion: "pending-admin-import",
      isActive: true,
      sortOrder: 5,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  // Configurable recruitment variants for multi-post exams (editable/extensible by admin)
  const ayushiExamVariants: AyushiExamVariant[] = [
    {
      id: "ayvar_rrb_nursing_supt",
      examId: "ayex_rrb",
      code: "RRB_NURSING_SUPT",
      name: "Nursing Superintendent / Staff Nurse",
      description: "RRB Nursing cadre recruitment post",
      isActive: true,
      sortOrder: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayvar_rrb_paramedical",
      examId: "ayex_rrb",
      code: "RRB_PARAMEDICAL",
      name: "Paramedical Categories (Pharmacist / Lab / Health Inspector)",
      description: "RRB Paramedical recruitment categories",
      isActive: true,
      sortOrder: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayvar_crpf_si_nurse",
      examId: "ayex_crpf",
      code: "CRPF_SI_STAFF_NURSE",
      name: "SI (Staff Nurse)",
      description: "CRPF Sub-Inspector Staff Nurse post",
      isActive: true,
      sortOrder: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayvar_crpf_asi_paramedical",
      examId: "ayex_crpf",
      code: "CRPF_ASI_PARAMEDICAL",
      name: "ASI (Pharmacist / Lab Tech / Paramedical)",
      description: "CRPF Assistant Sub-Inspector Paramedical post",
      isActive: true,
      sortOrder: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayvar_esic_nursing_officer",
      examId: "ayex_esic",
      code: "ESIC_NURSING_OFFICER",
      name: "Nursing Officer",
      description: "ESIC Nursing Officer recruitment post",
      isActive: true,
      sortOrder: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "ayvar_esic_paramedical",
      examId: "ayex_esic",
      code: "ESIC_PARAMEDICAL",
      name: "Paramedical & Allied Health Posts",
      description: "ESIC Pharmacist / Technical / Paramedical post",
      isActive: true,
      sortOrder: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  // Zero invented official syllabus topics & zero dummy study records in production
  return {
    ayushiExams,
    ayushiExamVariants,
    ayushiSubjects: [],
    ayushiChapters: [],
    ayushiTopics: [],
    ayushiUserExams: [],
    ayushiStudyRecords: [],
    ayushiStudySessionLogs: [],
    ayushiTopicProgress: [],
  };
}
