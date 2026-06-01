// 연령군 정규화 유틸리티

/** 내부 표준 5세 연령군 */
export const STANDARD_AGE_GROUPS = [
  "0-4",
  "5-9",
  "10-14",
  "15-19",
  "20-24",
  "25-29",
  "30-34",
  "35-39",
  "40-44",
  "45-49",
  "50-54",
  "55-59",
  "60-64",
  "65-69",
  "70-74",
  "75-79",
  "80-84",
  "85+",
] as const;

/**
 * 다양한 표기를 내부 정규화 형태로 변환.
 * 입력 예: "0-4", "0~4", "0세~4세", "85+", "85세이상", "85세 이상"
 * 출력 예: "0-4", "5-9", ..., "80-84", "85+"
 */
export function normalizeAgeGroup(raw: string): string {
  const s = raw.replace(/\s+/g, "").trim();

  // 85세이상 / 85 이상 / 85+ / 85세+ 형태
  const plusMatch = s.match(/^(\d+)\s*(?:세)?\s*(?:이상|\+)/);
  if (plusMatch) return `${plusMatch[1]}+`;

  // "0-4", "0~4", "0세-4세", "0세~4세"
  const rangeMatch = s.match(/^(\d+)\s*세?\s*[-~]\s*(\d+)\s*세?/);
  if (rangeMatch) return `${rangeMatch[1]}-${rangeMatch[2]}`;

  // 단일 숫자만 있을 경우 그대로 시작값으로 사용
  const single = s.match(/^(\d+)\s*세?\+?$/);
  if (single) return single[1];

  return s;
}

/** 나이 숫자 → 연령군 문자열 (예: 45 → "45-49", 87 → "85+") */
export function getAgeGroupFromAge(age: number): string {
  if (age >= 85) return "85+";
  const start = Math.floor(age / 5) * 5;
  return `${start}-${start + 4}`;
}

/** 연령군 문자열 → 시작 나이 숫자 (예: "45-49" → 45, "85+" → 85) */
export function getAgeGroupStart(ageGroup: string): number {
  const normalized = normalizeAgeGroup(ageGroup);
  const m = normalized.match(/^(\d+)/);
  return m ? Number(m[1]) : 0;
}

/** 연령군 문자열 → 끝 나이 숫자 (85+ 는 null) */
export function getAgeGroupEnd(ageGroup: string): number | null {
  const normalized = normalizeAgeGroup(ageGroup);
  if (normalized.endsWith("+")) return null;
  const m = normalized.match(/-(\d+)$/);
  return m ? Number(m[1]) : null;
}

/** 표준 연령군 여부 */
export function isStandardAgeGroup(ageGroup: string): boolean {
  return (STANDARD_AGE_GROUPS as readonly string[]).includes(ageGroup);
}
