import type { IncidenceRow, Sex, Trend } from "../types";
import {
  getAgeGroupEnd,
  getAgeGroupStart,
  isStandardAgeGroup,
  normalizeAgeGroup,
} from "../ageUtils";
import { parseCsvToRows, parseNumberCell } from "./csv";

/**
 * 암종 한글명 → 내부 코드 매핑.
 * 원본 파일명에는 ICD 코드가 붙어 있어("위(C16)") 괄호 부분을 제거한 기본명으로도 매칭한다.
 */
const CANCER_CODE_MAP: Record<string, string> = {
  "모든 암": "ALL",
  모든암: "ALL",
  위: "stomach",
  대장: "colon",
  간: "liver",
  췌장: "pancreas",
  폐: "lung",
  유방: "breast",
  자궁경부: "cervix",
  자궁체부: "uterus",
  난소: "ovary",
  전립선: "prostate",
  갑상선: "thyroid",
  "담낭 및 기타 담도": "bile_duct",
  식도: "esophagus",
  신장: "kidney",
  방광: "bladder",
  백혈병: "leukemia",
  "비호지킨 림프종": "lymphoma",
  "뇌 및 중추신경계": "brain",
  "입술, 구강 및 인두": "oral",
};

const SEX_MAP: Record<string, Sex> = { 남자: "M", 여자: "F" };

/** ICD 코드 괄호 제거: "위(C16)" → "위" */
function stripIcd(name: string): string {
  return name.replace(/\([^)]*\)\s*$/, "").trim();
}

function mapCancerCode(rawName: string): string | null {
  const base = stripIcd(rawName);
  return CANCER_CODE_MAP[base] ?? CANCER_CODE_MAP[rawName] ?? null;
}

// 컬럼 인덱스 (HEADER0/HEADER1 기준)
const COL_CANCER = 0;
const COL_SEX = 1;
const COL_AGE = 2;
// 조발생률(명/10만명) 컬럼: 2019,2020,2021,2022,2023 → index 4,6,8,10,12
const RATE_COL_2021 = 8;
const RATE_COL_2022 = 10;
const RATE_COL_2023 = 12;

function computeTrend(r2021: number | null, r2023: number | null): Trend {
  if (r2021 == null || r2023 == null || r2021 === 0) return "flat";
  const change = (r2023 - r2021) / r2021;
  if (change > 0.05) return "up";
  if (change < -0.05) return "down";
  return "flat";
}

/**
 * cancer_incidence.csv 파싱.
 * - 조발생률(10만명당) 컬럼만 사용, 발생자수는 사용하지 않음
 * - 가중평균 = (2021×3 + 2022×4 + 2023×5) / 12, 2020/2019 제외
 */
export function parseIncidence(csvText: string): IncidenceRow[] {
  const rows = parseCsvToRows(csvText).slice(2); // 헤더 2줄 제거
  const out: IncidenceRow[] = [];

  for (const r of rows) {
    const sex = SEX_MAP[r[COL_SEX]?.trim()];
    if (!sex) continue; // "계" 무시

    const ageGroup = normalizeAgeGroup(r[COL_AGE] ?? "");
    if (!isStandardAgeGroup(ageGroup)) continue; // 계, 연령미상 무시

    const cancerCode = mapCancerCode(r[COL_CANCER] ?? "");
    if (!cancerCode) continue; // 매핑되지 않은 암종 무시

    const r2021 = parseNumberCell(r[RATE_COL_2021]);
    const r2022 = parseNumberCell(r[RATE_COL_2022]);
    const r2023 = parseNumberCell(r[RATE_COL_2023]);

    if (r2021 == null && r2022 == null && r2023 == null) continue;

    const v2021 = r2021 ?? 0;
    const v2022 = r2022 ?? 0;
    const v2023 = r2023 ?? 0;
    const rate = (v2021 * 3 + v2022 * 4 + v2023 * 5) / 12;

    out.push({
      cancerCode,
      cancerName: stripIcd(r[COL_CANCER]),
      sex,
      ageGroup,
      ageGroupStart: getAgeGroupStart(ageGroup),
      ageGroupEnd: getAgeGroupEnd(ageGroup),
      rate: Number(rate.toFixed(2)),
      trend: computeTrend(r2021, r2023),
    });
  }

  return out;
}

export { CANCER_CODE_MAP };
