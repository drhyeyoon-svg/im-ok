import {
  INCIDENCE,
  LIFE_TABLE,
  SCREENING_GUIDES,
  SURVIVAL,
  getCancerColor,
  getCancerName,
} from "@/lib/data";
import {
  calcCumulativeRisk,
  calcResidualRisk,
  getIncidenceByAge,
  getMortalityRanking,
} from "@/lib/calculator";
import { STANDARD_AGE_GROUPS, getAgeGroupFromAge } from "@/lib/ageUtils";
import type { GuideItem, InfosheetResult, Sex } from "@/lib/types";

const TO_AGE = 84;

/** 누적 곡선 표시용 나이 지점 (현재 나이 ~ 84세, 5세 간격) */
function curveAges(fromAge: number): number[] {
  const ages = new Set<number>([fromAge]);
  let a = Math.ceil(fromAge / 5) * 5;
  for (; a <= TO_AGE; a += 5) ages.add(a);
  ages.add(TO_AGE);
  return Array.from(ages)
    .filter((x) => x <= TO_AGE)
    .sort((x, y) => x - y);
}

export function buildInfosheet(age: number, sex: Sex): InfosheetResult {
  const ageGroup = getAgeGroupFromAge(age);

  const allRow = INCIDENCE.find(
    (r) => r.cancerCode === "ALL" && r.sex === sex && r.ageGroup === ageGroup
  );

  const cumulativeByAge = curveAges(age).map((a) => ({
    age: a,
    cumulativePct: Number(
      calcCumulativeRisk({
        incidenceRows: INCIDENCE,
        lifeTableRows: LIFE_TABLE,
        sex,
        cancerCode: "ALL",
        fromAge: age,
        toAge: a,
      }).toFixed(2)
    ),
  }));

  const incidenceByAgeGroup = STANDARD_AGE_GROUPS.map((g) => {
    const row = INCIDENCE.find(
      (r) => r.cancerCode === "ALL" && r.sex === sex && r.ageGroup === g
    );
    return { ageGroup: g, rate: row?.rate ?? 0 };
  });

  const residualRiskTo84 = Number(
    calcResidualRisk({
      incidenceRows: INCIDENCE,
      lifeTableRows: LIFE_TABLE,
      sex,
      cancerCode: "ALL",
      currentAge: age,
      toAge: TO_AGE,
    }).toFixed(1)
  );

  const topRisks = getIncidenceByAge(INCIDENCE, age, sex, LIFE_TABLE, SURVIVAL)
    .slice(0, 6)
    .map((r) => ({ ...r, color: getCancerColor(r.cancerCode) }));

  const mortalityRanking = getMortalityRanking(
    INCIDENCE,
    SURVIVAL,
    age,
    sex,
    LIFE_TABLE
  )
    .slice(0, 6)
    .map((r) => ({ ...r, color: getCancerColor(r.cancerCode) }));

  const guides: GuideItem[] = SCREENING_GUIDES.filter(
    (g) => g.target === "all" || g.target === sex
  )
    .map((g) => ({
      ...g,
      cancerName: getCancerName(g.cancerCode, g.cancerCode),
      color: getCancerColor(g.cancerCode),
      eligible: age >= g.startAge,
    }))
    .sort((a, b) => a.startAge - b.startAge);

  return {
    age,
    sex,
    ageGroup,
    overview: {
      ageGroup,
      allRate: allRow?.rate ?? 0,
      residualRiskTo84,
      cumulativeByAge,
      incidenceByAgeGroup,
    },
    topRisks,
    mortalityRanking,
    guides,
  };
}
