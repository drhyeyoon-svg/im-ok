import type { Sex, SurvivalRow } from "../types";
import { parseCsvToRows, parseNumberCell } from "./csv";
import { CANCER_CODE_MAP } from "./incidenceParser";

const TARGET_PERIOD = "2019-2023년"; // 가장 최신 시점만 사용
const SEX_MAP: Record<string, Sex> = { 남자: "M", 여자: "F" }; // "계" 무시

const COL_CANCER = 0;
const COL_SEX = 1;
const COL_PERIOD = 2;
const COL_COUNT = 3;
const COL_SURVIVAL = 4;

function stripIcd(name: string): string {
  return name.replace(/\([^)]*\)\s*$/, "").trim();
}

function mapCancerCode(rawName: string): string | null {
  const base = stripIcd(rawName);
  return CANCER_CODE_MAP[base] ?? CANCER_CODE_MAP[rawName] ?? null;
}

/**
 * cancer_mortality.csv 파싱.
 * - "2019-2023년" 행만, "남자"/"여자"만
 * - 생존율 100 초과는 100으로 cap, "-"/빈값은 null, 환자수 0이면 제외
 */
export function parseMortality(csvText: string): SurvivalRow[] {
  const rows = parseCsvToRows(csvText).slice(2);
  const out: SurvivalRow[] = [];

  for (const r of rows) {
    if (r[COL_PERIOD]?.trim() !== TARGET_PERIOD) continue;

    const sex = SEX_MAP[r[COL_SEX]?.trim()];
    if (!sex) continue;

    const cancerCode = mapCancerCode(r[COL_CANCER] ?? "");
    if (!cancerCode) continue;

    const count = parseNumberCell(r[COL_COUNT]) ?? 0;
    if (count <= 0) continue;

    let survival = parseNumberCell(r[COL_SURVIVAL]);
    if (survival != null && survival > 100) survival = 100;

    out.push({
      cancerCode,
      cancerName: stripIcd(r[COL_CANCER]),
      sex,
      survivalRate5yr: survival,
      patientCount: count,
    });
  }

  return out;
}
