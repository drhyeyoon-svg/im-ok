/**
 * 빌드타임 데이터 파이프라인.
 * public/data/*.csv → src/lib/data/*.json 로 변환한다.
 * 런타임에는 생성된 JSON만 import 해서 사용한다 (CSV 직접 읽지 않음).
 *
 * 실행: tsx scripts/parseData.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseIncidence } from "../src/lib/parsers/incidenceParser";
import { parseMortality } from "../src/lib/parsers/mortalityParser";
import { parseLifeTable } from "../src/lib/parsers/lifeTableParser";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "public", "data");
const OUT_DIR = path.join(ROOT, "src", "lib", "data");

function read(file: string): string {
  return fs.readFileSync(path.join(DATA_DIR, file), "utf8");
}

function write(file: string, data: unknown): void {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUT_DIR, file),
    JSON.stringify(data, null, 2),
    "utf8"
  );
}

function main() {
  console.log("▶ 데이터 파싱 시작\n");

  // 1. 발생률
  const incidence = parseIncidence(read("cancer_incidence.csv"));
  write("incidence.json", incidence);
  console.log(`✓ incidence.json — ${incidence.length} rows`);

  // 2. 생존율
  const survival = parseMortality(read("cancer_mortality.csv"));
  write("survival.json", survival);
  console.log(`✓ survival.json  — ${survival.length} rows`);

  // 3. 생명표
  const lifeTable = parseLifeTable(read("life_table.csv"));
  write("lifeTable.json", lifeTable);
  console.log(`✓ lifeTable.json — ${lifeTable.length} rows`);

  // 4. 검증
  console.log("\n▶ 검증");
  const requiredCancers = ["ALL", "stomach", "lung", "liver", "pancreas"];
  for (const code of requiredCancers) {
    const has = incidence.some((r) => r.cancerCode === code);
    console.log(`  ${has ? "✓" : "✗"} incidence: ${code} 존재`);
  }

  const maleAll45 = incidence.find(
    (r) => r.cancerCode === "ALL" && r.sex === "M" && r.ageGroup === "45-49"
  );
  console.log(`  남성 ALL 45-49 조발생률 = ${maleAll45?.rate} (기대: ~270)`);

  const checks: [string, string][] = [
    ["pancreas", "16.1"],
    ["lung", "35.4"],
    ["liver", "41.2"],
    ["thyroid", "100"],
  ];
  for (const [code, expected] of checks) {
    const s = survival.find((x) => x.cancerCode === code && x.sex === "M");
    console.log(
      `  남성 ${code} 5년생존율 = ${s?.survivalRate5yr} (기대: ${expected})`
    );
  }

  const ltMale = lifeTable.filter((r) => r.sex === "M").length;
  console.log(`  생명표 남성 연령군 수 = ${ltMale} (기대: 18)`);

  console.log("\n✅ 완료");
}

main();
