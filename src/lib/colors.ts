import type { CancerMeta } from "@/lib/types";

type ColorToken = CancerMeta["color"];

/** 디자인 토큰 → 차트/배지용 실제 색상값 매핑 */
export const COLOR_HEX: Record<ColorToken, string> = {
  teal: "#0F6E56",
  coral: "#D85A30",
  blue: "#378ADD",
  amber: "#EF9F27",
};

/** 디자인 토큰 → 연한 배경색 매핑 */
export const COLOR_LIGHT_HEX: Record<ColorToken, string> = {
  teal: "#E1F5EE",
  coral: "#FAECE7",
  blue: "#E6F1FB",
  amber: "#FAEEDA",
};

/** 배지/칩에 쓰는 Tailwind 클래스 (배경 연한색 + 진한 텍스트) */
export const COLOR_CHIP_CLASS: Record<ColorToken, string> = {
  teal: "bg-teal-lt text-teal",
  coral: "bg-coral-lt text-coral",
  blue: "bg-blue-lt text-blue",
  amber: "bg-amber-lt text-amber",
};
