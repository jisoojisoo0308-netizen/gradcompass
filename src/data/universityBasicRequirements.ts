import type { RequirementSource } from "../types";

export interface UniversityBasicRequirement {
  id: string;
  university: string;

  admissionYears?: number[];
  applicableFields?: string[];
  applicableDepartments?: string[];
  excludedDepartments?: string[];

  admissionType?: "freshman" | "transfer" | "all";
  campus?: string;

  totalCredits?: number;
  generalCredits?: number;
  majorCredits?: number;

  doubleMajorCredits?: number;
  minorCredits?: number;

  minGpa?: number;
  chapelSemesters?: number;
  volunteerHours?: number;
  transferVolunteerHours?: number;

  requiredCourseNames?: string[];

  transferRecognizedCredits?: number;

  verification: "verified" | "partial" | "unverified";

  sources: RequirementSource[];
  notes: string[];
}

const DANKOOK_SOURCE: RequirementSource = {
  title: "단국대학교 학칙 제47조 졸업요건",
  url: "https://rule.dankook.ac.kr/service/law/lawFullScreenContent.do?historySeq=3421&seq=7",
  checkedAt: "2026-12-10",
  verification: "verified",
};

const HANYANG_SOURCE: RequirementSource = {
  title: "한양대학교 서울캠퍼스 주전공 이수조건",
  url: "https://academic.hanyang.ac.kr/-44",
  checkedAt: "2026-12-10",
  verification: "verified",
};

const AJOU_SOURCE: RequirementSource = {
  title: "아주대학교 학칙 제50조 학사과정 졸업요건",
  url: "https://rules.ajou.ac.kr/IRS/rule/detail/917",
  checkedAt: "2026-12-10",
  verification: "verified",
};

export const UNIVERSITY_BASIC_REQUIREMENTS:
  UniversityBasicRequirement[] = [
  {
    id: "hannam-humanities-social-2023-2026",
    university: "한남대학교",
    admissionYears: [2023, 2024, 2025, 2026],
    applicableFields: ["인문계열", "사회계열"],
    totalCredits: 120,
    doubleMajorCredits: 36,
    minorCredits: 21,
    volunteerHours: 40,
    transferVolunteerHours: 20,
    requiredCourseNames: ["기업가정신"],
    verification: "unverified",
    sources: [
      {
        title: "2025학년도 교육과정 이수원칙",
        url: "https://hnu.kr/kor/about/ACollegeBulletin2025/ACollegeBulletin4.pdf",
        verification: "unverified",
      },
      {
        title: "균형교양 이수원칙 변경 안내",
        url: "https://hnu.kr/kor/guide/guide_02.html?isGongjiPostList=N&pPageNo=1&pPostNo=203512&pRowCount=30",
        verification: "unverified",
      },
    ],
    notes: [
      "기존 수집 데이터로 공식 자료 재확인 필요",
      "인문·사회계열 기준",
      "균형교양 변경 사항 확인 필요",
      "기업가정신 필수 이수 여부 확인 필요",
      "학과별 전공 이수학점 별도 확인",
    ],
  },

  {
    id: "snu-basic",
    university: "서울대학교",
    totalCredits: 130,
    generalCredits: 36,
    majorCredits: 39,
    doubleMajorCredits: 39,
    minorCredits: 21,
    minGpa: 2.0,
    verification: "unverified",
    sources: [
      {
        title: "서울대학교 학위취득 및 졸업 안내",
        url: "https://seoul.ac.kr/academics/resources/enrollment/requirement",
        verification: "unverified",
      },
    ],
    notes: [
      "기존 수집 데이터로 재확인 필요",
      "학과별 전공 이수 기준 별도 적용",
      "특수학과 별도 확인",
    ],
  },

  {
    id: "yonsei-business-2026",
    university: "연세대학교",
    campus: "서울",
    admissionYears: [2026],
    applicableFields: [
      "경영대학",
      "상경대학",
      "사회과학대학",
    ],
    totalCredits: 126,
    verification: "unverified",
    sources: [
      {
        title: "2026 연세대학교 대학요람",
        url: "https://www.yonsei.ac.kr/bbs/sc/61/1012667/download.do",
        verification: "unverified",
      },
    ],
    notes: [
      "기존 수집 데이터로 재확인 필요",
      "학과별 졸업학점 상이",
    ],
  },

  {
    id: "ajou-humanities-social",
    university: "아주대학교",
    applicableFields: [
      "경영대학",
      "인문대학",
      "사회과학대학",
      "자연과학대학",
      "첨단바이오융합대학",
    ],
    totalCredits: 120,
    minGpa: 2.0,
    verification: "partial",
    sources: [AJOU_SOURCE],
    notes: [
      "해당 단과대학 학칙 기준",
      "공인어학능력시험 요건 별도 적용",
      "학과별 졸업요건 별도 확인",
      "입학 연도별 적용 규정 확인 필요",
    ],
  },

  {
    id: "ajou-engineering",
    university: "아주대학교",
    applicableFields: [
      "공과대학",
      "첨단ICT융합대학",
      "소프트웨어융합대학",
      "간호대학",
    ],
    excludedDepartments: [
      "건축학전공",
      "건축학과",
      "국방디지털융합학과",
    ],
    totalCredits: 128,
    minGpa: 2.0,
    verification: "partial",
    sources: [AJOU_SOURCE],
    notes: [
      "건축학전공과 국방디지털융합학과 제외",
      "학과별 졸업요건 별도 확인",
    ],
  },

  {
    id: "ajou-architecture",
    university: "아주대학교",
    applicableDepartments: ["건축학전공"],
    totalCredits: 158,
    minGpa: 2.0,
    verification: "partial",
    sources: [AJOU_SOURCE],
    notes: [
      "건축학과 건축학전공 기준",
      "건축공학전공과 구분 필요",
    ],
  },

  {
    id: "ajou-defense",
    university: "아주대학교",
    applicableDepartments: ["국방디지털융합학과"],
    totalCredits: 140,
    minGpa: 2.5,
    verification: "partial",
    sources: [AJOU_SOURCE],
    notes: ["학과별 추가 졸업요건 확인 필요"],
  },

  {
    id: "ajou-medicine",
    university: "아주대학교",
    applicableFields: ["의과대학"],
    totalCredits: 270,
    verification: "partial",
    sources: [AJOU_SOURCE],
    notes: ["의과대학 별도 학사운영규칙 적용"],
  },

  {
    id: "ajou-pharmacy",
    university: "아주대학교",
    applicableFields: ["약학대학"],
    totalCredits: 260,
    minGpa: 2.0,
    verification: "partial",
    sources: [AJOU_SOURCE],
    notes: ["약학대학 별도 이수요건 확인 필요"],
  },

  {
    id: "dankook-general",
    university: "단국대학교",
    totalCredits: 130,
    excludedDepartments: [
      "법학과",
      "소프트웨어학과",
      "컴퓨터공학과",
      "통계데이터사이언스학과",
      "사이버보안학과",
      "해병대군사학과",
      "건축학과",
      "건축학전공",
      "국제경영학과",
      "모바일시스템공학과",
      "한국학과",
      "바이오소재융합공학과",
      "연기영상예술학과",
      "의예과",
      "의학과",
      "치의예과",
      "치의학과",
      "약학과",
    ],
    verification: "partial",
    sources: [DANKOOK_SOURCE],
    notes: [
      "학칙상 일반학과 기준",
      "특수학과 및 예외학과 별도 적용",
      "졸업논문 또는 대체 요건 확인 필요",
      "입학 연도별 적용 여부 확인 필요",
    ],
  },

  {
    id: "dankook-140",
    university: "단국대학교",
    applicableDepartments: [
      "법학과",
      "소프트웨어학과",
      "컴퓨터공학과",
      "통계데이터사이언스학과",
      "사이버보안학과",
      "해병대군사학과",
    ],
    totalCredits: 140,
    verification: "partial",
    sources: [DANKOOK_SOURCE],
    notes: [
      "학칙상 지정학과 기준",
      "학번별 세부 교육과정 확인 필요",
    ],
  },

  {
    id: "dankook-120",
    university: "단국대학교",
    applicableDepartments: [
      "국제경영학과",
      "모바일시스템공학과",
      "한국학과",
      "바이오소재융합공학과",
      "연기영상예술학과",
    ],
    totalCredits: 120,
    verification: "partial",
    sources: [DANKOOK_SOURCE],
    notes: [
      "학칙상 지정학과 기준",
      "소속 단과대학 및 입학 연도 확인 필요",
    ],
  },

  {
    id: "dankook-architecture",
    university: "단국대학교",
    applicableDepartments: ["건축학전공"],
    totalCredits: 165,
    verification: "partial",
    sources: [DANKOOK_SOURCE],
    notes: ["건축학부 건축학전공 기준"],
  },

  {
    id: "hanyang-transfer-126",
    university: "한양대학교",
    campus: "서울",
    admissionType: "transfer",
    applicableFields: [
      "인문과학대학",
      "사회과학대학",
      "경제금융대학",
      "경영대학",
      "생활과학대학",
      "예술체육대학",
      "음악대학",
      "국제학부",
    ],
    totalCredits: 126,
    transferRecognizedCredits: 70,
    verification: "partial",
    sources: [HANYANG_SOURCE],
    notes: [
      "서울캠퍼스 해당 편입생 이수조건 참고",
      "전적대학 학점 인정 상한 70학점",
      "실제 인정 학점은 별도 심사",
      "입학 연도별 적용 여부 확인 필요",
    ],
  },

  {
    id: "hanyang-transfer-130",
    university: "한양대학교",
    campus: "서울",
    admissionType: "transfer",
    applicableFields: [
      "공과대학",
      "자연과학대학",
      "사범대학",
    ],
    excludedDepartments: [
      "건축학부",
      "건축학과",
      "건축학전공",
    ],
    totalCredits: 130,
    transferRecognizedCredits: 70,
    verification: "partial",
    sources: [HANYANG_SOURCE],
    notes: [
      "서울캠퍼스 해당 편입생 기준",
      "건축학부 별도 기준 적용",
      "실제 학점 인정은 별도 심사",
      "입학 연도별 적용 여부 확인 필요",
    ],
  },

  {
    id: "hanyang-transfer-architecture",
    university: "한양대학교",
    campus: "서울",
    admissionType: "transfer",
    applicableDepartments: ["건축학부"],
    totalCredits: 162,
    transferRecognizedCredits: 70,
    verification: "partial",
    sources: [HANYANG_SOURCE],
    notes: [
      "서울캠퍼스 해당 편입생 기준",
      "입학 연도별 적용 여부 확인 필요",
    ],
  },
];