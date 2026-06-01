import Papa from "papaparse";

/** CSV 텍스트를 2차원 문자열 배열로 파싱 (헤더 처리는 호출부에서) */
export function parseCsvToRows(text: string): string[][] {
  const result = Papa.parse<string[]>(text.trim(), {
    header: false,
    skipEmptyLines: true,
  });
  return result.data;
}

/** 숫자 셀 파싱: "-", "", "..." 등은 null */
export function parseNumberCell(raw: string | undefined): number | null {
  if (raw == null) return null;
  const s = String(raw).replace(/,/g, "").trim();
  if (s === "" || s === "-" || s === "..." || s === "NA") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
