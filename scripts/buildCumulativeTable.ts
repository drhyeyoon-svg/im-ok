/**
 * 누적 암 발생 확률 사전 계산 테이블 생성 스크립트.
 *
 * "누적 발생 확률" = 0세부터 현재 나이가 속한 연령군의 끝까지
 * 살아오면서 암에 걸렸을 확률 (생명표 보정 IARC 방식).
 *
 * 빌드 타임에 실행되어 src/lib/data/cumulativeRiskTable.json 을 생성한다.
 * parseData.ts 이후에 실행되어야 한다 (incidence.json, lifeTable.json 필요).
 *
 * 실행: tsx scripts/buildCumulativeTable.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { calcCumulativeRisk } from "../src/lib/calculator";
import { INCIDENCE, LIFE_TABLE } from "../src/lib/data";
import { getAgeGroupEnd, getAgeGroupFromAge } from "../src/lib/ageUtils";
import type { Sex } from "../src/lib/types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_FILE = path.join(ROOT, "src", "lib", "data", "cumulativeRiskTable.json");

const SEXES: Sex[] = ["M", "F"];
const MIN_AGE = 20;
const MAX_AGE = 89;
const CANCER_CODES = [
  "ALL",
  "stomach",
  "colon",
  "liver",
  "pancreas",
  "lung",
  "breast",
  "cervix",
  "uterus",
  "ovary",
  "prostate",
  "thyroid",
  "bile_duct",
  "esophagus",
  "kidney",
  "bladder",
  "leukemia",
  "brain",
];

/** 입력 나이 → 누적 종료 나이 (연령군의 끝, 85+ 는 85) */
function toAgeFor(age: number): number {
  const group = getAgeGroupFromAge(age);
  if (group === "85+") return 85;
  return getAgeGroupEnd(group) ?? age;
}

function main() {
  console.log("▶ 누적 발생 확률 테이블 생성 시작\n");

  const table: Record<string, Record<string, Record<string, number>>> = {
    M: {},
    F: {},
  };

  for (const sex of SEXES) {
    for (const code of CANCER_CODES) {
      // 해당 성별/암종 데이터가 없으면 테이블에서 제외 → UI에서 "자료없음"
      const hasData = INCIDENCE.some(
        (r) => r.cancerCode === code && r.sex === sex
      );
      if (!hasData) continue;

      const byAge: Record<string, number> = {};
      // 같은 연령군 내 나이는 동일 값 → toAge 기준으로 메모이즈
      const cache = new Map<number, number>();

      for (let age = MIN_AGE; age <= MAX_AGE; age++) {
        const toAge = toAgeFor(age);
        let value = cache.get(toAge);
        if (value === undefined) {
          const risk = calcCumulativeRisk({
            incidenceRows: INCIDENCE,
            lifeTableRows: LIFE_TABLE,
            sex,
            cancerCode: code,
            fromAge: 0,
            toAge,
          });
          value = Number(risk.toFixed(2));
          cache.set(toAge, value);
        }
        byAge[String(age)] = value;
      }

      table[sex][code] = byAge;
    }
  }

  const output = {
    generated: new Date().toISOString(),
    description:
      "0세부터 해당 나이 연령군까지 생명표 보정 누적 암 발생 확률 (% 단위)",
    table,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(output, null, 2), "utf8");

  const sizeKb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
  console.log(`✓ cumulativeRiskTable.json 생성 (${sizeKb} KB)\n`);

  // ── 검증 기준값 ──
  console.log("▶ 검증 (ALL 누적 발생 확률)");
  const probe = (sex: Sex, age: number) => table[sex]?.["ALL"]?.[String(age)];
  const rows: [Sex, number, string][] = [
    ["M", 20, "0.3~0.5%"],
    ["M", 40, "1.5~2.5%"],
    ["M", 52, "3.5~5.0%"],
    ["M", 70, "15~22%"],
    ["M", 84, "30~42% (공표치 39.3%)"],
    ["F", 52, "4.0~6.0%"],
    ["F", 84, "28~38% (공표치 36.0%)"],
  ];
  for (const [sex, age, expected] of rows) {
    console.log(
      `  ${sex} ${age}세 ALL = ${probe(sex, age)}%  (기대: ${expected})`
    );
  }

  console.log("\n✅ 완료");
}

main();
