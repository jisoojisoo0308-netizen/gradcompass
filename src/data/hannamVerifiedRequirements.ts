
export const HANNAM_MIS_2025 = {
  university: "한남대학교",
  department: "경영정보학과",
  campus: "대전",
  curriculumYear: 2025,
  admissionYear: 2025,
  majorType: "single",

  totalCredits: 126,
  majorFoundationCredits: 6,
  majorRequiredCredits: 15,
  majorElectiveCredits: null,
  majorMinimumTotalCredits: null,

  generalRequiredCredits: 13,
  generalElectiveCredits: 17,
  generalMinimumTotalCredits: 30,

  minimumGpa: null,
  requiredCourses: null,
  chapelSemesters: null,
  volunteerHours: null,

  verificationStatus: "partial",
  autoApplyEligible: false,

  certification: {
    regulationYear: 2025,
    totalPoints: 1200,
    mandatoryPoints: 200,
    optionalPoints: 1000,
    misDayPoints: 15,
    counselingPoints: 10,
    counselingMaxPoints: 60,
    multiMajorExempt: true,
    requiresOfficialReview: true,
  },

  sources: [
    {
      title: "2025학년도 경영정보학과 교육과정 편람",
      url: "https://www.hannam.ac.kr/data/edu_mis_2025.pdf",
    },
    {
      title: "경영정보학과 졸업인증제",
      url: "https://mis.hannam.ac.kr/certification/",
    },
    {
      title: "학부생 졸업사정원칙",
      url: "https://mis.hannam.ac.kr/notice/?mod=document&pageid=4&uid=75",
    },
  ],

  notes: [
    "2025학년도 교육과정 편람 기준",
    "전공선택 편성학점 96학점은 최소 이수학점과 구분",
    "졸업인증제는 졸업심사 시점 및 적용 규정 확인 필요",
    "미확인 항목은 자동 적용하지 않음",
  ],
} as const;
