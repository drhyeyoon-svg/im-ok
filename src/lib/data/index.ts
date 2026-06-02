import type {
  CancerGuideMap,
  CancerMeta,
  IncidenceRow,
  LifeTableRow,
  ScreeningGuide,
  SurvivalRow,
} from "@/lib/types";

import incidenceRaw from "./incidence.json";
import survivalRaw from "./survival.json";
import lifeTableRaw from "./lifeTable.json";
import cancersRaw from "./cancers.json";
import screeningRaw from "./screening.json";
import cancerGuideRaw from "./cancerGuide.json";
import riskFactorsRaw from "./riskFactors.json";
import type { RiskFactor } from "../types";

/**
 * 빌드타임 파이프라인(scripts/parseData.ts)이 CSV로부터 생성한 데이터셋.
 * 출처: 국가암등록통계 + 통계청 간이생명표.
 */
export const INCIDENCE = incidenceRaw as IncidenceRow[];
export const SURVIVAL = survivalRaw as SurvivalRow[];
export const LIFE_TABLE = lifeTableRaw as LifeTableRow[];
export const CANCERS = cancersRaw as CancerMeta[];
export const SCREENING_GUIDES = screeningRaw as ScreeningGuide[];
export const CANCER_GUIDE = cancerGuideRaw as CancerGuideMap;
export const RISK_FACTORS = riskFactorsRaw as RiskFactor[];

const CANCER_META_MAP: Record<string, CancerMeta> = Object.fromEntries(
  CANCERS.map((c) => [c.code, c])
);

export function getCancerMeta(code: string): CancerMeta | undefined {
  return CANCER_META_MAP[code];
}

export function getCancerColor(code: string): CancerMeta["color"] {
  return CANCER_META_MAP[code]?.color ?? "teal";
}

export function getCancerName(code: string, fallback = ""): string {
  return CANCER_META_MAP[code]?.name ?? fallback;
}
