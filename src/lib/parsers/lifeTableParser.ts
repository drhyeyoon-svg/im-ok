import type { LifeTableRow, Sex } from "../types";
import {
  STANDARD_AGE_GROUPS,
  getAgeGroupEnd,
  getAgeGroupStart,
} from "../ageUtils";
import { parseCsvToRows, parseNumberCell } from "./csv";

/** 사용할 기준 연도 (간이생명표 컬럼 블록) */
const TARGET_YEAR = "2023";

/** qx 정규화: 10만명당/퍼센트 값을 0~1 확률로 변환 */
function normalizeQx(raw: number): number {
  if (raw > 1000) return raw / 100000;
  if (raw > 1) return raw / 100;
  return raw;
}

interface ColIndex {
  maleQx: number;
  femaleQx: number;
  maleEx: number;
  femaleEx: number;
}

/** HEADER0(연도) + HEADER1(지표명)에서 TARGET_YEAR 블록의 컬럼 인덱스를 찾는다 */
function resolveColumns(header0: string[], header1: string[]): ColIndex | null {
  const blockStart = header0.findIndex((h) => h.trim() === TARGET_YEAR);
  if (blockStart < 0) return null;
  const blockEnd = blockStart + 18; // 한 연도 블록 = 18개 지표

  const find = (label: string) => {
    for (let i = blockStart; i < blockEnd && i < header1.length; i++) {
      if (header1[i]?.replace(/\s+/g, "") === label.replace(/\s+/g, "")) {
        return i;
      }
    }
    return -1;
  };

  const idx: ColIndex = {
    maleQx: find("사망확률(남자)"),
    femaleQx: find("사망확률(여자)"),
    maleEx: find("기대여명(남자) (년)"),
    femaleEx: find("기대여명(여자) (년)"),
  };
  if (idx.maleQx < 0 || idx.femaleQx < 0) return null;
  return idx;
}

/**
 * life_table.csv 파싱 (단일연령 wide 포맷 → 5세 연령군 long 포맷).
 * 0-4 구간은 0세/1세 구간을 결합: qx = 1-(1-qx0)*(1-qx1)
 */
export function parseLifeTable(csvText: string): LifeTableRow[] {
  const rows = parseCsvToRows(csvText);
  if (rows.length < 3) return [];

  const header0 = rows[0];
  const header1 = rows[1];
  const cols = resolveColumns(header0, header1);
  if (!cols) {
    console.warn("lifeTable: TARGET_YEAR 블록 컬럼을 찾지 못함");
    return [];
  }

  const body = rows.slice(2);
  // 단일연령 → qx 맵 (성별)
  const qxByAge: Record<Sex, Record<string, number | null>> = { M: {}, F: {} };
  const exByAge: Record<Sex, Record<string, number | null>> = { M: {}, F: {} };

  for (const r of body) {
    const ageRaw = r[0]?.trim();
    if (!ageRaw) continue;
    const ageKey = ageRaw.replace("+", ""); // "100+" → "100"
    const mQx = parseNumberCell(r[cols.maleQx]);
    const fQx = parseNumberCell(r[cols.femaleQx]);
    qxByAge.M[ageKey] = mQx == null ? null : normalizeQx(mQx);
    qxByAge.F[ageKey] = fQx == null ? null : normalizeQx(fQx);
    exByAge.M[ageKey] = parseNumberCell(r[cols.maleEx]);
    exByAge.F[ageKey] = parseNumberCell(r[cols.femaleEx]);
  }

  const out: LifeTableRow[] = [];

  for (const sex of ["M", "F"] as Sex[]) {
    for (const group of STANDARD_AGE_GROUPS) {
      const start = getAgeGroupStart(group);
      let qx: number | null;

      if (group === "0-4") {
        const q0 = qxByAge[sex]["0"];
        const q1 = qxByAge[sex]["1"];
        qx =
          q0 == null && q1 == null
            ? null
            : 1 - (1 - (q0 ?? 0)) * (1 - (q1 ?? 0));
      } else {
        qx = qxByAge[sex][String(start)] ?? null;
      }

      if (qx == null) {
        console.warn("lifeTable: qx null for ageGroup:", group, sex);
      }

      out.push({
        sex,
        ageGroup: group,
        ageGroupStart: start,
        ageGroupEnd: getAgeGroupEnd(group),
        lifeExpectancy: exByAge[sex][String(start)] ?? null,
        qx: qx == null ? null : Number(qx.toFixed(6)),
        deathRatePer100k: null,
      });
    }
  }

  return out;
}
