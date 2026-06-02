"use client";

import * as React from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import { INCIDENCE, LIFE_TABLE, SURVIVAL } from "@/lib/data";
import { getIncidenceByAge } from "@/lib/calculator";
import { STANDARD_AGE_GROUPS, getAgeGroupFromAge } from "@/lib/ageUtils";
import { COLOR_CHIP_CLASS } from "@/lib/colors";
import type { Sex, Trend } from "@/lib/types";

type SortKey = "deathRate" | "incidence" | "burden";
type SortDir = "asc" | "desc";

const BAR_TEAL = "#0F6E56";
const BAR_TEAL_LT = "#9FE1CB";

interface RiskTabProps {
  age: number;
  sex: Sex;
}

const cardStyle: React.CSSProperties = {
  background: "#fff",
  border: "0.5px solid rgba(0,0,0,0.08)",
  borderRadius: 12,
  padding: "14px 16px",
};

const CANCER_TABS_BASE: {
  code: string;
  label: string;
  sexOnly?: Sex;
}[] = [
  { code: "lung", label: "폐암" },
  { code: "colon", label: "대장암" },
  { code: "liver", label: "간암" },
  { code: "stomach", label: "위암" },
  { code: "pancreas", label: "췌장암" },
  { code: "breast", label: "유방암", sexOnly: "F" },
  { code: "prostate", label: "전립선암", sexOnly: "M" },
  { code: "bile_duct", label: "담낭·담도암" },
  { code: "thyroid", label: "갑상선암" },
  { code: "cervix", label: "자궁경부암", sexOnly: "F" },
];

const BINS = [
  { label: "0~34", min: 0, max: 34 },
  { label: "35~44", min: 35, max: 44 },
  { label: "45~54", min: 45, max: 54 },
  { label: "55~64", min: 55, max: 64 },
  { label: "65~74", min: 65, max: 74 },
  { label: "75+", min: 75, max: 200 },
];

function groupStart(group: string): number {
  return group === "85+" ? 85 : Number(group.split("-")[0]);
}

function rateAt(code: string, sex: Sex, group: string): number {
  return (
    INCIDENCE.find(
      (r) => r.cancerCode === code && r.sex === sex && r.ageGroup === group
    )?.rate ?? 0
  );
}

/** 조발생률(10만명당) → 확률(%) 표기 */
function ratePct(rate: number): string {
  const pct = (rate / 100000) * 100;
  if (pct >= 1) return `${pct.toFixed(1)}%`;
  if (pct < 0.1) return `${pct.toFixed(4)}%`;
  return `${pct.toFixed(3)}%`;
}

/** 사망률(%) → 색상 */
function mortalityColor(deathRate: number): string {
  if (deathRate >= 70) return "#D85A30"; // coral, 매우 위험
  if (deathRate >= 40) return "#EF9F27"; // amber, 주의
  return "#0F6E56"; // teal, 상대적 양호
}

/** 특성 뱃지 분류 (기존 로직 유지) */
function classifyBadge(
  survival: number,
  rate: number
): { label: string; color: "blue" | "teal" | "amber" | "coral" } {
  if (survival >= 90) return { label: "생존율 매우 높음", color: "blue" };
  if (survival >= 65) return { label: "생존율↑ 빈도↑", color: "teal" };
  if (rate >= 12) return { label: "사망률↑ 중간빈도", color: "amber" };
  return { label: "사망률↑ 빈도↓", color: "coral" };
}

const TREND_ARROW: Record<Trend, string> = { up: "↑", down: "↓", flat: "→" };
const TREND_COLOR: Record<Trend, string> = {
  up: "#D85A30",
  down: "#378ADD",
  flat: "#888780",
};

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: {
    value?: number | string;
    payload?: { cumulShare?: number };
  }[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;

  const cumulShare = payload[0]?.payload?.cumulShare ?? 0;

  return (
    <div className="rounded-xl border border-border bg-white px-3.5 py-2.5 text-[12px] shadow-lg">
      <p className="mb-1 font-semibold text-foreground">{label}세</p>
      <p className="text-muted-foreground">
        이 연령대 비중:{" "}
        <span className="font-semibold text-foreground">
          {Number(payload[0]?.value ?? 0).toFixed(1)}%
        </span>
      </p>
      <p className="mt-1 border-t border-border/60 pt-1 text-muted-foreground">
        이 연령대까지 누적:{" "}
        <span className="font-semibold text-teal">
          {cumulShare.toFixed(1)}%
        </span>
      </p>
    </div>
  );
}

export function RiskTab({ age, sex }: RiskTabProps) {
  const currentGroup = getAgeGroupFromAge(age);

  // ── 파트 A: 사망위험 순위 ──
  // 데이터 있는 암종 (성별 필터 후, 발생률>0, 생존율 존재)
  const filteredRows = React.useMemo(
    () =>
      getIncidenceByAge(INCIDENCE, age, sex, LIFE_TABLE, SURVIVAL).filter(
        (r) => r.survivalRate5yr != null && r.rate > 0
      ),
    [age, sex]
  );
  const maxRate = Math.max(...filteredRows.map((r) => r.rate), 1);

  // 전체/TOP10 토글 + 정렬 상태 (기본: 사망률 높은 순)
  const [showAll, setShowAll] = React.useState(false);
  const [sortKey, setSortKey] = React.useState<SortKey>("deathRate");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  // asc = 값 높은 것부터(사망률/발생률 높은 순), desc = 낮은 것부터
  const sortedRows = React.useMemo(() => {
    const val = (r: (typeof filteredRows)[number]) => {
      if (sortKey === "deathRate") return 100 - (r.survivalRate5yr ?? 100);
      if (sortKey === "burden")
        return r.rate * (1 - (r.survivalRate5yr ?? 100) / 100);
      return r.rate;
    };
    return [...filteredRows].sort((a, b) => {
      const aVal = val(a);
      const bVal = val(b);
      return sortDir === "asc" ? bVal - aVal : aVal - bVal;
    });
  }, [filteredRows, sortKey, sortDir]);

  const displayedRows = showAll ? sortedRows : sortedRows.slice(0, 10);

  // 암 부담 = 발생률 × 치명률. 정규화 기준은 sortedRows 전체.
  const maxBurden = Math.max(
    ...sortedRows.map((r) => r.rate * (1 - (r.survivalRate5yr ?? 100) / 100)),
    1
  );

  // 현재 연령대 조발생률 기준 상위 5개
  const topByRate = React.useMemo(
    () =>
      getIncidenceByAge(INCIDENCE, age, sex, LIFE_TABLE, SURVIVAL).slice(0, 5),
    [age, sex]
  );

  // ── 파트 B: 암종 선택 ──
  const filteredTabs = React.useMemo(
    () => CANCER_TABS_BASE.filter((t) => !t.sexOnly || t.sexOnly === sex),
    [sex]
  );
  const [selectedCancer, setSelectedCancer] = React.useState(
    filteredTabs[0].code
  );
  // 성별 변경 시 현재 선택이 목록에 없을 수 있으므로 첫 항목으로 초기화
  React.useEffect(() => {
    setSelectedCancer(filteredTabs[0].code);
  }, [sex, filteredTabs]);

  const BURDEN_TOP5 = React.useMemo(() => {
    return getIncidenceByAge(INCIDENCE, age, sex, LIFE_TABLE, SURVIVAL)
      .filter((r) => r.survivalRate5yr != null && r.rate > 0)
      .map((r) => ({
        ...r,
        burden: r.rate * (1 - (r.survivalRate5yr ?? 100) / 100),
      }))
      .sort((a, b) => b.burden - a.burden)
      .slice(0, 5)
      .map((r) => r.cancerCode);
  }, [age, sex]);

  const INCIDENCE_TOP5 = filteredTabs.slice(0, 5).map((t) => t.code);

  const selectedHasData = React.useMemo(
    () =>
      INCIDENCE.some(
        (r) =>
          r.cancerCode === selectedCancer && r.sex === sex && r.rate > 0
      ),
    [selectedCancer, sex]
  );

  const bins = React.useMemo(() => {
    return BINS.map((b) => {
      const groups = STANDARD_AGE_GROUPS.filter((g) => {
        const s = groupStart(g);
        return s >= b.min && s <= b.max;
      });
      const rates = groups.map((g) => rateAt(selectedCancer, sex, g));
      const mean = rates.length
        ? rates.reduce((a, c) => a + c, 0) / rates.length
        : 0;
      return { ...b, rate: mean };
    });
  }, [selectedCancer, sex]);

  const totalBinRate = bins.reduce((a, b) => a + b.rate, 0) || 1;
  const currentBinIdx = bins.findIndex((b) => age >= b.min && age <= b.max);
  const currentBin = bins[currentBinIdx] ?? bins[0];
  const peakBin = bins.reduce((a, b) => (b.rate > a.rate ? b : a), bins[0]);
  const currentShare = (currentBin.rate / totalBinRate) * 100;
  const selectedRate = Math.round(
    rateAt(selectedCancer, sex, currentGroup)
  );

  const binRangeLabel =
    currentBin.label === "75+"
      ? "75세 이상"
      : `${currentBin.min}~${currentBin.max}세`;

  // 세로 막대그래프 데이터 (연령대별 전체 환자 비중 %)
  const chartData = bins.map((b, i) => ({
    ageGroup: b.label,
    value: Number(((b.rate / totalBinRate) * 100).toFixed(1)),
    isCurrent: i === currentBinIdx,
  }));
  const chartDataWithCumul = React.useMemo(() => {
    let cumul = 0;
    return chartData.map((d) => {
      cumul += d.value;
      return { ...d, cumulShare: Math.round(cumul * 10) / 10 };
    });
  }, [chartData]);
  const printChartData = React.useMemo(
    () =>
      chartDataWithCumul.map(({ ageGroup, value, cumulShare }) => ({
        ageGroup,
        share: value,
        cumulShare,
      })),
    [chartDataWithCumul]
  );
  const currentAgeGroup = currentBin.label;
  const chartMax = Math.max(...chartData.map((d) => d.value), 0);

  return (
    <div className="space-y-6">
      {/* ── 파트 A: 사망위험 순위 (2열) ── */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              사망위험 순위
            </h3>
            <p className="text-xs text-muted-foreground">
              사망률 높은 순서 · 현재 나이({age}세) 기준
            </p>
          </div>
          <div className="flex shrink-0 overflow-hidden rounded-full border border-teal">
            <button
              type="button"
              onClick={() => setShowAll(false)}
              className={`px-3 py-1 text-[12px] font-medium transition-colors ${
                !showAll ? "bg-teal text-white" : "bg-transparent text-teal"
              }`}
            >
              TOP 10
            </button>
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className={`px-3 py-1 text-[12px] font-medium transition-colors ${
                showAll ? "bg-teal text-white" : "bg-transparent text-teal"
              }`}
            >
              전체 보기
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {/* 왼쪽 60%: 순위 테이블 */}
          <div className="lg:col-span-3">
            <div style={cardStyle} className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <colgroup>
                  <col style={{ width: "28px" }} />
                  <col />
                  <col style={{ width: "68px" }} />
                  <col style={{ width: "120px" }} />
                  <col style={{ width: "90px" }} />
                </colgroup>
                <thead>
                  <tr className="border-b border-border text-[11px] font-medium text-muted-foreground">
                    <th className="py-2 pr-2 font-medium text-center">순위</th>
                    <th className="py-2 pr-3 font-medium text-center">암종</th>
                    <th className="py-2 pr-2 font-medium text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("deathRate")}
                        className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-foreground"
                      >
                        사망률
                        <SortIcon
                          active={sortKey === "deathRate"}
                          dir={sortDir}
                        />
                      </button>
                    </th>
                    <th className="py-2 pr-2 font-medium text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("incidence")}
                        className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-foreground"
                      >
                        빈도
                        <SortIcon
                          active={sortKey === "incidence"}
                          dir={sortDir}
                        />
                      </button>
                    </th>
                    <th
                      className="py-2 font-medium text-center"
                      title="발생률 × 치명률 기반 질병 부담 추정치. 공식 DALY 아님."
                    >
                      <button
                        type="button"
                        onClick={() => handleSort("burden")}
                        className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-foreground"
                      >
                        암부담
                        <SortIcon active={sortKey === "burden"} dir={sortDir} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {displayedRows.map((r, i) => {
                    const survival = r.survivalRate5yr ?? 0;
                    const deathRate = 100 - survival;
                    const barPct = (r.rate / maxRate) * 100;
                    const badge = classifyBadge(survival, r.rate);
                    const burden =
                      r.rate * (1 - (r.survivalRate5yr ?? 100) / 100);
                    const burdenColor =
                      burden >= 5
                        ? "#D85A30"
                        : burden >= 1
                          ? "#EF9F27"
                          : "#0F6E56";
                    return (
                      <tr
                        key={r.cancerCode}
                        className="border-b border-border/60 last:border-0"
                      >
                        <td className="py-2.5 pr-2 text-right tabular-nums text-muted-foreground">
                          {i + 1}
                        </td>
                        <td className="py-2.5 pr-3 text-center">
                          <span className="font-medium text-foreground">
                            {r.cancerName}
                          </span>
                        </td>
                        <td
                          className="py-2.5 pr-2 text-right font-semibold"
                          style={{ color: mortalityColor(deathRate) }}
                        >
                          {deathRate.toFixed(1)}%
                        </td>
                        <td className="py-2.5 pr-2 text-left">
                          <div className="flex items-center gap-1.5">
                            <div className="h-1.5 w-10 shrink-0 overflow-hidden rounded-full bg-[rgba(0,0,0,0.06)]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(barPct, 4)}%`,
                                  backgroundColor: "#9FE1CB",
                                }}
                              />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[12px] font-medium tabular-nums text-foreground">
                                {ratePct(r.rate)}
                              </span>
                              <span className="text-[10px] tabular-nums text-muted-foreground">
                                {Math.round(r.rate)}명/10만명
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 pr-0 text-left">
                          <div className="flex items-center gap-1.5">
                            <div className="h-1.5 w-10 shrink-0 overflow-hidden rounded-full bg-[rgba(0,0,0,0.06)]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min((burden / maxBurden) * 100, 100)}%`,
                                  backgroundColor: burdenColor,
                                }}
                              />
                            </div>
                            <span
                              className="text-[12px] font-medium tabular-nums"
                              style={{ color: burdenColor }}
                            >
                              {burden.toFixed(1)}
                            </span>
                          </div>
                          <div className="mt-0.5">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                COLOR_CHIP_CLASS[badge.color]
                              }`}
                            >
                              {badge.label}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 오른쪽 40%: 호발암 TOP 5 (sticky) */}
          <div className="lg:col-span-2">
            <div
              className="lg:sticky lg:top-4"
              style={{
                background: "var(--teal-lt)",
                border: "0.5px solid rgba(15,110,86,0.2)",
                borderRadius: 12,
                padding: "14px 16px",
              }}
            >
              <h4 className="mb-2 text-[13px] font-semibold text-teal">
                이 나이 호발암 TOP 5
              </h4>
              <ul className="divide-y divide-[rgba(15,110,86,0.15)]">
                {topByRate.map((r, i) => (
                  <li key={r.cancerCode} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal text-[11px] font-semibold text-white">
                          {i + 1}
                        </span>
                        <span className="text-[13px] font-semibold text-foreground">
                          {r.cancerName}
                        </span>
                      </div>
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: TREND_COLOR[r.trend] }}
                      >
                        {TREND_ARROW[r.trend]}
                      </span>
                    </div>
                    <div className="mt-1 pl-[26px] text-[11.5px] leading-relaxed text-muted-foreground">
                      <div>
                        발생률{" "}
                        <b className="text-foreground">{ratePct(r.rate)}</b> (
                        {r.rate.toLocaleString()}/10만)
                      </div>
                      <div>
                        5년생존율{" "}
                        <b className="text-foreground">
                          {r.survivalRate5yr != null
                            ? `${r.survivalRate5yr}%`
                            : "—"}
                        </b>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 파트 B ── */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-foreground">
          암종별 연령대 발생 비중
        </h3>

        <div className="mb-4 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-[11px] font-bold text-hint">
              호발암
            </span>
            <div className="flex flex-wrap gap-1.5">
              {INCIDENCE_TOP5.map((code) => {
                const tab = filteredTabs.find((t) => t.code === code);
                if (!tab) return null;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setSelectedCancer(code)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                      selectedCancer === code
                        ? "bg-teal text-white"
                        : "bg-[var(--bg)] text-foreground hover:bg-teal-lt"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-[11px] font-bold text-hint">
              암부담
            </span>
            <div className="flex flex-wrap gap-1.5">
              {BURDEN_TOP5.map((code) => {
                const tab =
                  filteredTabs.find((t) => t.code === code) ??
                  { code, label: code };
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setSelectedCancer(code)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                      selectedCancer === code
                        ? "bg-coral text-white"
                        : "bg-[var(--bg)] text-foreground hover:bg-coral-lt"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div style={cardStyle} className="space-y-4">
          {!selectedHasData ? (
            <div className="flex h-[200px] items-center justify-center text-[13px] text-muted-foreground">
              해당 연령대 데이터가 없습니다
            </div>
          ) : (
            <>
              {/* 요약 메트릭 3개 */}
              <div className="grid grid-cols-3 gap-3">
                <Metric
                  label="10만명당 발생"
                  value={`${selectedRate}`}
                  unit="명"
                />
                <Metric
                  label="이 연령대 비중"
                  value={`${currentShare.toFixed(0)}`}
                  unit="%"
                />
                <Metric
                  label="발생 피크 연령대"
                  value={peakBin.label}
                  unit="세"
                />
              </div>

              {/* 연령대별 세로 막대그래프 */}
              <div style={{ minHeight: 220 }}>
                <div className="print:hidden">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart
                      data={chartDataWithCumul}
                      margin={{ top: 20, right: 8, left: -8, bottom: 0 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="rgba(0,0,0,0.06)"
                      />
                      <XAxis
                        dataKey="ageGroup"
                        tick={{ fontSize: 11, fill: "#6b6b67" }}
                        tickLine={false}
                        axisLine={{ stroke: "rgba(0,0,0,0.12)" }}
                      />
                      <YAxis
                        domain={[0, Math.ceil(chartMax + 5)]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: "#6b6b67" }}
                        tickLine={false}
                        axisLine={false}
                        width={40}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(15,110,86,0.06)" }}
                        content={(props) => (
                          <CustomTooltip
                            active={props.active}
                            payload={
                              props.payload as unknown as
                                | {
                                    value?: number | string;
                                    payload?: { cumulShare?: number };
                                  }[]
                                | undefined
                            }
                            label={props.label}
                          />
                        )}
                      />
                      <Bar
                        dataKey="value"
                        radius={[4, 4, 0, 0]}
                        label={<CurrentLabel data={chartDataWithCumul} />}
                      >
                        {chartDataWithCumul.map((d) => (
                          <Cell
                            key={d.ageGroup}
                            fill={d.isCurrent ? BAR_TEAL : BAR_TEAL_LT}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="hidden print:block">
                  <PrintBarChart
                    data={printChartData}
                    currentAgeGroup={currentAgeGroup}
                  />
                </div>
              </div>

              {/* 하단 중립 안내 */}
              <p className="border-t border-border pt-3 text-[12px] leading-relaxed text-muted-foreground">
                현재 연령대({binRangeLabel})는 이 암 전체 발생의 약{" "}
                <b className="text-foreground">{currentShare.toFixed(0)}%</b>에
                해당합니다. 발생 특성과 본인의 위험인자를 고려해 의사와
                상담하세요.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function PrintBarChart({
  data,
  currentAgeGroup,
}: {
  data: Array<{ ageGroup: string; share: number; cumulShare: number }>;
  currentAgeGroup: string;
}) {
  const maxShare = Math.max(...data.map((d) => d.share), 1);
  const svgWidth = 560;
  const svgHeight = 200;
  const paddingLeft = 36;
  const paddingBottom = 28;
  const paddingTop = 16;
  const paddingRight = 12;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingBottom - paddingTop;
  const barWidth = Math.floor(chartWidth / data.length) - 4;

  return (
    <svg
      width={svgWidth}
      height={svgHeight}
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      style={{ display: "block", width: "100%", maxWidth: svgWidth }}
    >
      {[0.25, 0.5, 0.75, 1].map((ratio) => {
        const y = paddingTop + chartHeight * (1 - ratio);
        const label = `${Math.round(maxShare * ratio)}%`;
        return (
          <g key={ratio}>
            <line
              x1={paddingLeft}
              y1={y}
              x2={svgWidth - paddingRight}
              y2={y}
              stroke="rgba(0,0,0,0.07)"
              strokeWidth={0.5}
            />
            <text
              x={paddingLeft - 4}
              y={y + 4}
              textAnchor="end"
              fontSize={9}
              fill="#a0a09a"
            >
              {label}
            </text>
          </g>
        );
      })}

      {data.map((d, i) => {
        const isCurrent = d.ageGroup === currentAgeGroup;
        const barH = (d.share / maxShare) * chartHeight;
        const x = paddingLeft + i * (chartWidth / data.length) + 2;
        const y = paddingTop + chartHeight - barH;
        return (
          <g key={d.ageGroup}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              fill={isCurrent ? "#0F6E56" : "#9FE1CB"}
              rx={2}
            />
            {isCurrent && (
              <text
                x={x + barWidth / 2}
                y={y - 4}
                textAnchor="middle"
                fontSize={8}
                fill="#0F6E56"
                fontWeight="600"
              >
                현재
              </text>
            )}
            <text
              x={x + barWidth / 2}
              y={svgHeight - paddingBottom + 12}
              textAnchor="middle"
              fontSize={9}
              fill="#6b6b67"
            >
              {d.ageGroup}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** 정렬 방향 아이콘 (asc=값 큰 순→ChevronDown, desc=값 작은 순→ChevronUp) */
function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  const Icon = active ? (dir === "asc" ? ChevronDown : ChevronUp) : ChevronDown;
  return (
    <Icon
      className={`h-3 w-3 ${active ? "text-foreground" : ""}`}
      style={active ? undefined : { opacity: 0.3 }}
    />
  );
}

/** 현재 연령대 막대 위 "← 현재" 라벨 */
function CurrentLabel(props: {
  data?: { isCurrent: boolean }[];
  x?: number;
  y?: number;
  width?: number;
  index?: number;
}) {
  const { data, x = 0, y = 0, width = 0, index = 0 } = props;
  if (!data?.[index]?.isCurrent) return null;
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      textAnchor="middle"
      fontSize={10}
      fontWeight={600}
      fill="#0F6E56"
    >
      ← 현재
    </text>
  );
}

function Metric({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-center">
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
      <p className="mt-1 text-base font-bold text-foreground">
        {value}
        <span className="ml-0.5 text-[11px] font-medium text-muted-foreground">
          {unit}
        </span>
      </p>
    </div>
  );
}
