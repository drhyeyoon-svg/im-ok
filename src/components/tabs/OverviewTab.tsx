"use client";

import * as React from "react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";

import { buildInfosheet } from "@/lib/infosheet";
import { getCumulativeRiskFromTable } from "@/lib/calculator";
import { COLOR_HEX } from "@/lib/colors";
import type { Sex, Trend } from "@/lib/types";

interface OverviewTabProps {
  age: number;
  sex: Sex;
}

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
  background: "var(--surface)",
  border: "0.5px solid var(--border)",
  borderRadius: 12,
  padding: "16px 14px",
  display: "flex",
  flexDirection: "column",
};

const cardEyebrowStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 500,
  color: "#0F6E56",
  paddingBottom: 8,
  borderBottom: "0.5px solid var(--border)",
  marginBottom: 10,
};

const TREND_CHIP: Record<
  Trend,
  { bg: string; color: string; label: string; Icon: typeof TrendingUp }
> = {
  up: { bg: "#FAEEDA", color: "#633806", label: "증가 추세", Icon: TrendingUp },
  down: {
    bg: "#E1F5EE",
    color: "#085041",
    label: "감소 추세",
    Icon: TrendingDown,
  },
  flat: { bg: "#F1EFE8", color: "#444441", label: "보합", Icon: Minus },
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
  const allRatePct = ((overview.allRate / 100000) * 100).toFixed(1);
  const sexLabel = sex === "M" ? "남성" : "여성";
  const topRate = Math.max(...top5.map((r) => r.rate), 1);
  const over85 = age >= 85;
  const cumulativeAll = getCumulativeRiskFromTable(age, sex, "ALL");

  return (
    <div className="space-y-6">
      {/* ── 섹션 A: 한눈에 보기 ── */}
      <section>
        <h3 className="mb-3 break-keep text-sm font-semibold text-foreground">
          한눈에 보기
        </h3>
        <div
          className="min-w-0"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 10,
          }}
        >
          {/* 카드 1: 올해 암 발생 위험 */}
          <div style={cardStyle} className="min-w-0">
            <p className="card-eyebrow break-keep" style={cardEyebrowStyle}>
              올해 암 발생 위험
            </p>
            <p
              className="whitespace-nowrap tabular-nums text-foreground"
              style={{ fontSize: 30, fontWeight: 500 }}
            >
              {allRatePct}%
            </p>
            <p
              className="mt-1 break-keep"
              style={{ fontSize: 12, color: "var(--muted)" }}
            >
              {sexLabel} {age}세 기준
            </p>
            <p
              className="break-keep"
              style={{ fontSize: 12, color: "var(--muted)" }}
            >
              10만명 중 {allRate}명
            </p>
          </div>

          {/* 카드 2: {age}세까지 암 발생 위험 */}
          <div style={cardStyle} className="min-w-0">
            <p className="card-eyebrow break-keep" style={cardEyebrowStyle}>
              {age}세까지 암 발생 위험
            </p>
            {over85 ? (
              <>
                <p
                  className="tabular-nums text-foreground"
                  style={{ fontSize: 30, fontWeight: 500 }}
                >
                  –
                </p>
                <p
                  className="mt-1 break-keep"
                  style={{ fontSize: 12, color: "var(--muted)" }}
                >
                  85세 이상은 누적 산출 기준 초과
                </p>
              </>
            ) : cumulativeAll != null ? (
              <>
                <p
                  className="whitespace-nowrap tabular-nums text-foreground"
                  style={{ fontSize: 30, fontWeight: 500 }}
                >
                  {cumulativeAll.toFixed(0)}%
                </p>
                <p
                  className="mt-1 break-keep"
                  style={{ fontSize: 12, color: "var(--muted)" }}
                >
                  태어나서 지금까지 누적
                </p>
                <div
                  className="my-3"
                  style={{
                    height: 0.5,
                    background: "var(--border)",
                  }}
                />
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="break-keep"
                      style={{ fontSize: 11, color: "var(--muted)" }}
                    >
                      앞으로 암 발생 위험
                    </p>
                    <p
                      className="break-keep"
                      style={{ fontSize: 10, color: "var(--hint)" }}
                    >
                      지금부터 84세까지
                    </p>
                  </div>
                  <p
                    className="shrink-0 whitespace-nowrap tabular-nums"
                    style={{
                      fontSize: 18,
                      fontWeight: 500,
                      color: "#5DCAA5",
                    }}
                  >
                    {overview.residualRiskTo84.toFixed(0)}%
                  </p>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 12, color: "var(--hint)" }}>자료없음</p>
            )}
          </div>

          {/* 카드 3: 이 나이대 가장 흔한 암 */}
          <div style={cardStyle} className="min-w-0">
            <p className="card-eyebrow break-keep" style={cardEyebrowStyle}>
              이 나이대 가장 흔한 암
            </p>
            {leader && (
              <>
                <p
                  className="min-w-0 break-keep leading-tight text-foreground"
                  style={{ fontSize: 28, fontWeight: 500 }}
                >
                  {leader.cancerName}
                </p>
                <p
                  className="mt-1 whitespace-nowrap tabular-nums"
                  style={{ fontSize: 12, color: "var(--muted)" }}
                >
                  {(leader.rate / 100000 * 100).toFixed(3)}% ·{" "}
                  {Math.round(leader.rate)}명/10만
                </p>
                {(() => {
                  const chip = TREND_CHIP[leader.trend];
                  const ChipIcon = chip.Icon;
                  return (
                    <span
                      className="inline-flex items-center"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        fontSize: 11,
                        fontWeight: 500,
                        padding: "3px 8px",
                        borderRadius: 20,
                        marginTop: 8,
                        background: chip.bg,
                        color: chip.color,
                      }}
                    >
                      <ChipIcon
                        className="shrink-0"
                        style={{ width: 12, height: 12 }}
                        aria-hidden
                      />
                      {chip.label}
                    </span>
                  );
                })()}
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
