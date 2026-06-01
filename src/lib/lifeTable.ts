import type { LifeTableRow, Sex } from "@/lib/types";

/**
 * 연령군별 생존 보정계수(weight) 계산.
 * weight[group] = 출생 시점부터 해당 연령군 시작 시점까지의 누적 생존확률.
 *
 * 예: { "0-4": 1.0, "5-9": 0.998, ..., "80-84": 0.42, "85+": 0.29 }
 */
export function calculateSurvivalWeights(
  lifeTableRows: LifeTableRow[],
  sex: Sex
): Record<string, number> {
  const rows = lifeTableRows
    .filter((r) => r.sex === sex)
    .sort((a, b) => a.ageGroupStart - b.ageGroupStart);

  const weights: Record<string, number> = {};
  let survival = 1.0;

  for (const row of rows) {
    weights[row.ageGroup] = survival;
    const qx = row.qx ?? 0; // qx null이면 보정 없음 (생존확률 유지)
    survival *= 1 - qx;
  }

  return weights;
}
