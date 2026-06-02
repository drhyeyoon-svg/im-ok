// 암 위험 인포시트 도메인 타입 정의 (Phase 2)

export type Sex = "M" | "F";

/** 연령군별 조발생률 행 */
export interface IncidenceRow {
  cancerCode: string; // 내부 코드 (예: "stomach", "ALL")
  cancerName: string; // 원본 한글명
  sex: Sex;
  ageGroup: string; // 정규화된 연령군 (예: "45-49", "85+")
  ageGroupStart: number;
  ageGroupEnd: number | null;
  rate: number; // 10만명당 조발생률 (가중평균값)
  /** 2021→2023 추세 (UI 표시용 보조 필드) */
  trend?: Trend;
}

export type Trend = "up" | "down" | "flat";

/** 암종별 5년 생존율 */
export interface SurvivalRow {
  cancerCode: string;
  cancerName: string;
  sex: Sex;
  survivalRate5yr: number | null; // 0~100 사이 % 값
  patientCount: number;
}

/** 생명표 행 (5세 연령군 단위로 집계된 형태) */
export interface LifeTableRow {
  sex: Sex;
  ageGroup: string; // 정규화된 연령군
  ageGroupStart: number;
  ageGroupEnd: number | null;
  lifeExpectancy: number | null;
  qx: number | null; // 5년 사망확률 (0~1 사이)
  deathRatePer100k: number | null;
}

/** 계산 결과 — 암종별 위험도 */
export interface CancerRisk {
  cancerCode: string;
  cancerName: string;
  rate: number; // 현재 연령군 조발생률 (10만명당)
  trend: Trend;
  survivalRate5yr: number | null;
  ageGroupShare: number; // 전체 환자 중 이 연령대 비중 (%)
  residualRisk: number; // 현재 나이 기준 잔여 누적확률 (%)
}

// ---- UI 메타데이터 / 부가 타입 ----

/** 암종 표시용 메타데이터 (이름·색상·설명) */
export interface CancerMeta {
  code: string;
  name: string;
  color: "teal" | "coral" | "blue" | "amber";
  organ?: string;
  description?: string;
  sexSpecific?: Sex;
}

/** 권장 검진 가이드 */
export interface ScreeningGuide {
  cancerCode: string;
  target: Sex | "all";
  startAge: number;
  intervalYears: number; // 0.5 = 6개월
  method: string;
  note?: string;
}

export interface GuideItem extends ScreeningGuide {
  cancerName: string;
  color: CancerMeta["color"];
  eligible: boolean;
}

/** 위험인자 (검진 가이드 등 UI 표시용) */
export interface RiskFactor {
  id: string;
  icon: string;
  label: string;
  sexFilter: "M" | "F" | null;
  desc: string;
  cancerCodes: string[];
}

/** 암종별 검진/진단 가이드 항목 */
export interface CancerGuideEntry {
  name: string;
  screening: string;
  diagnosis: string;
  note: string;
}

export type CancerGuideMap = Record<string, CancerGuideEntry>;

/** 인포시트 전체 결과 (UI 조립용) */
export interface InfosheetResult {
  age: number;
  sex: Sex;
  ageGroup: string;
  overview: {
    ageGroup: string;
    allRate: number;
    residualRiskTo84: number;
    cumulativeByAge: { age: number; cumulativePct: number }[];
    incidenceByAgeGroup: { ageGroup: string; rate: number }[];
  };
  topRisks: (CancerRisk & { color: CancerMeta["color"] })[];
  mortalityRanking: (CancerRisk & { color: CancerMeta["color"] })[];
  guides: GuideItem[];
}
