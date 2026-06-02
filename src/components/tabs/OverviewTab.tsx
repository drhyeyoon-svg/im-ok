"use client";

import * as React from "react";

import { buildInfosheet } from "@/lib/infosheet";
import { getCumulativeRiskFromTable } from "@/lib/calculator";
import { COLOR_HEX } from "@/lib/colors";
import type { Sex, Trend } from "@/lib/types";

interface OverviewTabProps {
  age: number;
  sex: Sex;
}

const TEAL = "#0F6E56";
const TREND_COLOR: Record<Trend, string> = {
  up: "#D85A30",
  down: "#378ADD",
  flat: "#888780",
};
const TREND_ARROW: Record<Trend, string> = { up: "↑", down: "↓", flat: "→" };
const TREND_LABEL: Record<Trend, string> = {
  up: "증가",
  down: "감소",
  flat: "보합",
};

const cardStyle: React.CSSProperties = {
  background: "#fff",
  border: "0.5px solid rgba(0,0,0,0.08)",
  borderRadius: 12,
  padding: "14px 16px",
};

/** Canvas API로 직접 그리는 도넛 링 */
function DonutRing({
  value,
  color,
  size = 72,
  stroke = 8,
  children,
}: {
  value: number; // 0~100
  color: string;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = (size - stroke) / 2;

    // 트랙
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = stroke;
    ctx.strokeStyle = "rgba(0,0,0,0.07)";
    ctx.stroke();

    // 값 아크
    const frac = Math.max(0, Math.min(1, value / 100));
    if (frac > 0) {
      const start = -Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + frac * Math.PI * 2);
      ctx.lineWidth = stroke;
      ctx.lineCap = "round";
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }, [value, color, size, stroke]);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <canvas ref={ref} style={{ width: size, height: size }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

function fmtPct(v: number): string {
  return v >= 10 ? Math.round(v).toString() : v.toFixed(1);
}

/** 조발생률(10만명당) → 확률(%) 표기 */
function ratePct(rate: number): string {
  const pct = (rate / 100000) * 100;
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  if (pct < 0.1) return `${pct.toFixed(4)}%`;
  return `${pct.toFixed(3)}%`;
}

export function OverviewTab({ age, sex }: OverviewTabProps) {
  const data = React.useMemo(() => buildInfosheet(age, sex), [age, sex]);
  const { overview } = data;
  const top5 = data.topRisks.slice(0, 5);
  const leader = top5[0];

  const allRate = Math.round(overview.allRate);
  const maxGroupRate = Math.max(
    ...overview.incidenceByAgeGroup.map((d) => d.rate),
    1
  );
  const tile1Fill = (overview.allRate / maxGroupRate) * 100;
  const topRate = Math.max(...top5.map((r) => r.rate), 1);
  const over85 = age >= 85; // 잔여 누적 확률 산출 기준 초과
  const cumulativeAll = getCumulativeRiskFromTable(age, sex, "ALL"); // 현재까지 누적

  return (
    <div className="space-y-6">
      {/* ── 섹션 A: 한눈에 보기 ── */}
      <section>
        <h3 className="mb-3 break-keep text-sm font-semibold text-foreground">
          한눈에 보기
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* 타일1: 전체 암 조발생률 */}
          <div style={cardStyle} className="flex min-w-0 flex-col items-center">
            <p className="mb-2 break-keep text-center text-xs leading-tight text-muted-foreground">
              전체 암 조발생률
            </p>
            <DonutRing value={tile1Fill} color={TEAL} size={72}>
              <span className="whitespace-nowrap text-base font-bold text-foreground">
                {ratePct(overview.allRate)}
              </span>
            </DonutRing>
            <p className="mt-2 break-keep text-center text-xs leading-relaxed text-muted-foreground sm:text-[11px]">
              10만 명 중{" "}
              <b className="whitespace-nowrap text-foreground">{allRate}</b>명
            </p>
          </div>

          {/* 타일2: 누적 발생 확률 (위: 현재까지 / 아래: 잔여) */}
          <div
            style={cardStyle}
            className="flex min-w-0 flex-col items-center justify-center text-center"
          >
            <p className="mb-2 break-keep text-xs leading-tight text-muted-foreground">
              현재 연령대까지 누적 발생 확률
            </p>
            {cumulativeAll != null ? (
              <DonutRing value={cumulativeAll} color={TEAL} size={72}>
                <span className="whitespace-nowrap text-lg font-bold text-foreground">
                  {fmtPct(cumulativeAll)}
                  <span className="text-xs">%</span>
                </span>
              </DonutRing>
            ) : (
              <p className="py-2 text-[12px] text-hint">자료없음</p>
            )}
            <p className="mt-2 break-keep text-xs leading-relaxed text-muted-foreground">
              5세 단위 통계자료 특성상 현재 나이가 속한 연령군의 끝까지
              포함한 값입니다.
            </p>

            {/* 구분선 */}
            <div className="my-3 h-px w-full bg-border" />

            {/* 아래쪽: 잔여 누적 (링 없이 숫자+텍스트) */}
            <p className="break-keep text-xs leading-tight text-muted-foreground">
              잔여 누적 발생 확률
            </p>
            {over85 ? (
              <p className="break-keep px-1 pt-1 text-xs leading-relaxed text-muted-foreground">
                해당 연령대는 누적 확률 산출 기준을 초과합니다
              </p>
            ) : (
              <>
                <p
                  className="mt-0.5 whitespace-nowrap text-lg font-bold"
                  style={{ color: "#5DCAA5" }}
                >
                  {fmtPct(overview.residualRiskTo84)}
                  <span className="text-xs">%</span>
                </p>
                <p className="break-keep text-xs leading-relaxed text-muted-foreground sm:text-[11px]">
                  현재 연령대부터 84세까지
                </p>
              </>
            )}
          </div>

          {/* 타일3: 발생 1위 암종 */}
          <div
            style={cardStyle}
            className="flex min-w-0 flex-col items-center justify-center"
          >
            <p className="mb-2 break-keep text-center text-xs leading-tight text-muted-foreground">
              발생 1위 암종
            </p>
            {leader && (
              <>
                <span
                  className="mb-1 inline-flex h-6 items-center rounded-full px-2 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: COLOR_HEX[leader.color] }}
                >
                  TOP 1
                </span>
                <span className="min-w-0 break-keep text-center text-[15px] font-bold leading-tight text-foreground">
                  {leader.cancerName}
                </span>
                <span className="mt-1 whitespace-nowrap text-lg font-bold text-teal">
                  {ratePct(leader.rate)}
                </span>
                <span className="whitespace-nowrap text-xs leading-relaxed text-muted-foreground sm:text-[11px]">
                  {leader.rate.toLocaleString()}명/10만명
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── 섹션 B: 이 나이 호발암 TOP 5 ── */}
      <section>
        <h3 className="mb-3 break-keep text-sm font-semibold text-foreground">
          이 나이 호발암 TOP 5
        </h3>
        <div style={cardStyle} className="space-y-3.5">
          {top5.map((risk, i) => {
            const pct = (risk.rate / topRate) * 100;
            const color = TREND_COLOR[risk.trend];
            return (
              <div key={risk.cancerCode} className="min-w-0 space-y-1.5">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                      {i + 1}
                    </span>
                    <span className="min-w-0 break-keep text-sm font-medium leading-tight text-foreground">
                      {risk.cancerName}
                    </span>
                    <span
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium"
                      style={{ color }}
                    >
                      {TREND_ARROW[risk.trend]} {TREND_LABEL[risk.trend]}
                    </span>
                  </div>
                  <span className="flex shrink-0 items-baseline gap-1 whitespace-nowrap">
                    <span className="text-[15px] font-medium text-foreground">
                      {ratePct(risk.rate)}
                    </span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      ({risk.rate.toLocaleString()}/10만)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[rgba(0,0,0,0.05)]">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${Math.max(pct, 2)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 섹션 C: 암종별 누적 발생률 미니 링 ── */}
      <section>
        <h3 className="mb-1 break-keep text-sm font-semibold text-foreground">
          암종별 누적 발생률
        </h3>
        <p className="mb-3 break-keep text-xs leading-relaxed text-muted-foreground">
          0세부터 현재까지 기준 누적 발생 확률
        </p>
        <div style={cardStyle}>
          <div className="grid grid-cols-5 gap-2">
            {top5.map((risk) => {
              const cum = getCumulativeRiskFromTable(
                age,
                sex,
                risk.cancerCode
              );
              if (cum == null) return null; // 자료없음 → 미니링 숨김
              return (
                <div
                  key={risk.cancerCode}
                  className="flex flex-col items-center gap-1.5"
                >
                  <DonutRing
                    value={cum}
                    color={COLOR_HEX[risk.color]}
                    size={54}
                    stroke={6}
                  >
                    <span className="text-[11px] font-bold text-foreground">
                      {fmtPct(cum)}%
                    </span>
                  </DonutRing>
                  <span className="min-w-0 break-keep text-center text-[11px] font-medium leading-tight text-foreground">
                    {risk.cancerName}
                  </span>
                  <span className="break-keep text-center text-[10px] leading-tight text-hint">
                    0세~현재
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
