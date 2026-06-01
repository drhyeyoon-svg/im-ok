import type {
  CancerRisk,
  IncidenceRow,
  LifeTableRow,
  Sex,
  SurvivalRow,
  Trend,
} from "@/lib/types";
import { STANDARD_AGE_GROUPS, getAgeGroupFromAge } from "@/lib/ageUtils";
import { calculateSurvivalWeights } from "@/lib/lifeTable";
import cumulativeRiskTable from "@/lib/data/cumulativeRiskTable.json";

const GROUP_WIDTH = 5;
const isDev = process.env.NODE_ENV === "development";

function groupStart(group: string): number {
  return group === "85+" ? 85 : Number(group.split("-")[0]);
}

/** 생명표 보정 누적 발생 확률 (%) */
export function calcCumulativeRisk(params: {
  incidenceRows: IncidenceRow[];
  lifeTableRows: LifeTableRow[];
  sex: Sex;
  cancerCode: string;
  fromAge?: number;
  toAge: number;
}): number {
  const { incidenceRows, lifeTableRows, sex, cancerCode, toAge } = params;
  const fromAge = params.fromAge ?? 0;
  const fromStart = groupStart(getAgeGroupFromAge(fromAge));

  // sex + cancerCode 필터 → 연령군별 rate 맵
  const rateByGroup: Record<string, number> = {};
  for (const row of incidenceRows) {
    if (row.sex === sex && row.cancerCode === cancerCode) {
      rateByGroup[row.ageGroup] = row.rate;
    }
  }

  const hasLifeTable = lifeTableRows.length > 0;
  if (!hasLifeTable) {
    console.warn("생명표 없음: 단순 IARC fallback 사용");
  }
  const weights = hasLifeTable
    ? calculateSurvivalWeights(lifeTableRows, sex)
    : {};

  let weightedCR = 0;
  let simpleCR = 0;

  for (const group of STANDARD_AGE_GROUPS) {
    const start = groupStart(group);
    if (start < fromStart) continue;
    if (start > toAge) break; // 85+ 는 start=85, toAge>=85일 때 한 번만 포함

    const annualRate = (rateByGroup[group] ?? 0) / 100_000;
    const weight = weights[group] ?? 1.0;
    weightedCR += annualRate * GROUP_WIDTH * weight;
    simpleCR += annualRate * GROUP_WIDTH;
  }

  const finalResult = (1 - Math.exp(-weightedCR)) * 100;
  const simpleResult = (1 - Math.exp(-simpleCR)) * 100;

  if (isDev) {
    console.log("[calcCumulativeRisk]", {
      cancerCode,
      sex,
      fromAge,
      toAge,
      simpleIARC: Number(simpleResult.toFixed(2)),
      lifeTableAdjusted: Number(finalResult.toFixed(2)),
    });
  }

  return finalResult;
}

/** 현재 나이 기준 잔여 누적 확률 (현재 나이 ~ toAge, 기본 84세) */
export function calcResidualRisk(params: {
  incidenceRows: IncidenceRow[];
  lifeTableRows: LifeTableRow[];
  sex: Sex;
  cancerCode: string;
  currentAge: number;
  toAge?: number;
}): number {
  return calcCumulativeRisk({
    incidenceRows: params.incidenceRows,
    lifeTableRows: params.lifeTableRows,
    sex: params.sex,
    cancerCode: params.cancerCode,
    fromAge: params.currentAge,
    toAge: params.toAge ?? 84,
  });
}

/**
 * 사전 계산 테이블에서 "현재까지 누적 발생 확률" 조회 (%).
 * 0세부터 해당 나이가 속한 연령군의 끝까지 누적 (생명표 보정 IARC).
 * 테이블에 없으면 null 반환 → UI에서 "자료없음" 표시.
 */
const CUMULATIVE_TABLE = cumulativeRiskTable as {
  generated: string;
  description: string;
  table: Record<string, Record<string, Record<string, number>>>;
};

export function getCumulativeRiskFromTable(
  age: number,
  sex: Sex,
  cancerCode = "ALL"
): number | null {
  try {
    const byCancer = CUMULATIVE_TABLE.table?.[sex]?.[cancerCode];
    if (!byCancer) return null;
    const capped = age > 89 ? 89 : age;
    const val = byCancer[String(capped)];
    if (val != null) return val;
    // 85세 이상 등 테이블 범위 밖이면 89세 값으로 cap
    if (age >= 85) return byCancer["89"] ?? null;
    return null;
  } catch {
    return null;
  }
}

/** 암종별 연령대 비중 (%) — 전체 연령군 rate 합산 중 현재 연령군 비중 */
export function getAgeGroupShare(
  incidenceRows: IncidenceRow[],
  cancerCode: string,
  sex: Sex,
  age: number
): number {
  const group = getAgeGroupFromAge(age);
  let total = 0;
  let current = 0;
  for (const row of incidenceRows) {
    if (row.sex !== sex || row.cancerCode !== cancerCode) continue;
    total += row.rate;
    if (row.ageGroup === group) current = row.rate;
  }
  if (total <= 0) return 0;
  return Number(((current / total) * 100).toFixed(1));
}

function buildRisk(
  row: IncidenceRow,
  sex: Sex,
  age: number,
  ctx: {
    incidenceRows: IncidenceRow[];
    lifeTableRows: LifeTableRow[];
    survivalRows: SurvivalRow[];
  }
): CancerRisk {
  const survival = ctx.survivalRows.find(
    (s) => s.cancerCode === row.cancerCode && s.sex === sex
  );
  return {
    cancerCode: row.cancerCode,
    cancerName: row.cancerName,
    rate: row.rate,
    trend: (row.trend ?? "flat") as Trend,
    survivalRate5yr: survival?.survivalRate5yr ?? null,
    ageGroupShare: getAgeGroupShare(ctx.incidenceRows, row.cancerCode, sex, age),
    residualRisk: Number(
      calcResidualRisk({
        incidenceRows: ctx.incidenceRows,
        lifeTableRows: ctx.lifeTableRows,
        sex,
        cancerCode: row.cancerCode,
        currentAge: age,
      }).toFixed(2)
    ),
  };
}

/** 현재 연령군에서 암종별 발생률 (개별 암종, 발생률 높은 순) */
export function getIncidenceByAge(
  incidenceRows: IncidenceRow[],
  age: number,
  sex: Sex,
  lifeTableRows: LifeTableRow[] = [],
  survivalRows: SurvivalRow[] = []
): CancerRisk[] {
  const group = getAgeGroupFromAge(age);
  const rows = incidenceRows.filter(
    (r) => r.sex === sex && r.ageGroup === group && r.cancerCode !== "ALL"
  );
  return rows
    .map((r) => buildRisk(r, sex, age, { incidenceRows, lifeTableRows, survivalRows }))
    .sort((a, b) => b.rate - a.rate);
}

/** 사망위험 순위 — 발생률 × (1 - 5년생존율) 가중, 위험 높은 순 */
export function getMortalityRanking(
  incidenceRows: IncidenceRow[],
  survivalRows: SurvivalRow[],
  age: number,
  sex: Sex,
  lifeTableRows: LifeTableRow[] = []
): CancerRisk[] {
  const risks = getIncidenceByAge(
    incidenceRows,
    age,
    sex,
    lifeTableRows,
    survivalRows
  );
  return risks
    .filter((r) => r.survivalRate5yr != null)
    .map((r) => ({
      risk: r,
      score: r.rate * (1 - (r.survivalRate5yr ?? 0) / 100),
    }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.risk);
}
