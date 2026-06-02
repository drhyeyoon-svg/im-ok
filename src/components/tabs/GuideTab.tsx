"use client";

import * as React from "react";

import { CANCER_GUIDE, INCIDENCE, LIFE_TABLE, SURVIVAL, RISK_FACTORS } from "@/lib/data";
import { getIncidenceByAge } from "@/lib/calculator";
import { COLOR_HEX } from "@/lib/colors";
import type { CancerMeta, Sex } from "@/lib/types";

interface GuideTabProps {
  age: number;
  sex: Sex;
}

type ColorToken = CancerMeta["color"];

interface GuideEntry {
  name: string;
  cycle: string;
  cost?: string;
  desc: string;
  color: ColorToken;
  show: boolean;
}

const cardStyle: React.CSSProperties = {
  background: "#fff",
  border: "0.5px solid rgba(0,0,0,0.08)",
  borderRadius: 12,
  padding: "16px 18px",
};

const CHECKPOINTS = [
  {
    q: "이 검사가 제 나이와 위험인자에 맞는 건가요?",
    d: "연령·성별·가족력 등 본인의 조건에 맞는 검사인지 확인해 보세요.",
  },
  {
    q: "검사에서 이상 소견이 나오면 다음 단계는 무엇인가요?",
    d: "추가 검사나 추적 관찰 등 이후 과정을 미리 알아두면 도움이 됩니다.",
  },
  {
    q: "국가암검진 항목에 해당하나요?",
    d: "해당 시 정해진 주기에 따라 무료 또는 소액으로 검진을 받을 수 있습니다.",
  },
];

function Dot({ color }: { color: ColorToken }) {
  return (
    <span
      className="mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: COLOR_HEX[color] }}
      aria-hidden
    />
  );
}

function GuideList({ entries }: { entries: GuideEntry[] }) {
  const visible = entries.filter((e) => e.show);
  if (visible.length === 0) {
    return (
      <p className="py-2 text-[13px] leading-relaxed text-muted-foreground">
        현재 나이·성별 기준으로 표시할 항목이 없습니다.
      </p>
    );
  }
  return (
    <ul className="space-y-4">
      {visible.map((e) => (
        <li key={e.name} className="flex gap-2.5">
          <Dot color={e.color} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[14px] font-semibold text-foreground">
                {e.name}
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {e.cycle}
              </span>
              {e.cost && (
                <span className="rounded-full bg-teal-lt px-2 py-0.5 text-[11px] font-medium text-teal">
                  {e.cost}
                </span>
              )}
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
              {e.desc}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function GuideTab({ age, sex }: GuideTabProps) {
  // ── 국가 권고 검진 (나이/성별 조건으로 필터) ──
  const national: GuideEntry[] = [
    {
      name: "위내시경 (위암)",
      cycle: "2년마다",
      cost: "무료",
      color: "teal",
      desc: "만 40세 이상 대상. 국가암검진으로 위내시경(또는 위장조영) 검사를 받을 수 있습니다.",
      show: age >= 40,
    },
    {
      name: "분변잠혈검사 (대장암)",
      cycle: "매년",
      cost: "무료",
      color: "blue",
      desc: "만 50세 이상 대상. 매년 분변잠혈검사를 받고, 이상 소견 시 대장내시경으로 확인합니다.",
      show: age >= 50,
    },
    {
      name: "유방촬영술 (유방암)",
      cycle: "2년마다",
      cost: "무료",
      color: "coral",
      desc: "만 40세 이상 여성 대상. 유방촬영(맘모그래피) 검사를 받을 수 있습니다.",
      show: sex === "F" && age >= 40,
    },
    {
      name: "자궁경부세포검사 (자궁경부암)",
      cycle: "2년마다",
      cost: "무료",
      color: "blue",
      desc: "만 20세 이상 여성 대상. 자궁경부세포검사를 받을 수 있습니다.",
      show: sex === "F" && age >= 20,
    },
    {
      name: "간 초음파 + AFP (간암)",
      cycle: "6개월마다",
      cost: "무료",
      color: "amber",
      desc: "B형·C형 간염 보유자, 간경변 등 고위험군 대상. 해당 시 만 40세부터 6개월마다 검사를 받을 수 있습니다.",
      show: age >= 40,
    },
  ];

  const [selectedFactor, setSelectedFactor] = React.useState<string | null>(null);

  const filteredFactors = React.useMemo(
    () => RISK_FACTORS.filter((f) => f.sexFilter === null || f.sexFilter === sex),
    [sex]
  );

  const factorCancers = React.useMemo(() => {
    if (!selectedFactor) return [];
    const factor = filteredFactors.find((f) => f.id === selectedFactor);
    if (!factor) return [];

    const incidenceData = getIncidenceByAge(INCIDENCE, age, sex, LIFE_TABLE, SURVIVAL);
    const maxBurden = Math.max(
      ...incidenceData
        .filter((r) => factor.cancerCodes.includes(r.cancerCode))
        .map((r) => r.rate * (1 - (r.survivalRate5yr ?? 100) / 100)),
      1
    );

    return factor.cancerCodes
      .map((code) => incidenceData.find((r) => r.cancerCode === code))
      .filter(Boolean)
      .map((r) => ({
        ...r!,
        burden: r!.rate * (1 - (r!.survivalRate5yr ?? 100) / 100),
        burdenPct:
          (r!.rate * (1 - (r!.survivalRate5yr ?? 100) / 100)) / maxBurden * 100,
      }))
      .sort((a, b) => b.burden - a.burden);
  }, [selectedFactor, age, sex, filteredFactors]);

  const burdenTop5 = React.useMemo(() => {
    return getIncidenceByAge(INCIDENCE, age, sex, LIFE_TABLE, SURVIVAL)
      .filter((r) => r.survivalRate5yr != null && r.rate > 0)
      .map((r) => ({
        ...r,
        burden: r.rate * (1 - (r.survivalRate5yr ?? 100) / 100),
      }))
      .sort((a, b) => b.burden - a.burden)
      .slice(0, 5);
  }, [age, sex]);

  return (
    <div className="space-y-6">
      {/* ── 2컬럼 카드 ── */}
      <div className="grid gap-4 md:grid-cols-2">
        <section style={cardStyle}>
          <h3 className="text-sm font-semibold text-foreground">
            국가 권고 검진
          </h3>
          <p className="mb-4 mt-0.5 text-[12px] text-muted-foreground">
            현재 나이·성별에 해당하는 국가암검진 항목입니다.
          </p>
          <GuideList entries={national} />
        </section>

        <section style={cardStyle}>
          <h3 className="text-sm font-semibold text-foreground">
            위험인자별 연관 암종
          </h3>
          <p className="mb-4 mt-0.5 text-[12px] text-muted-foreground">
            해당하는 위험인자를 선택하면 연관 암종과 현재 나이 기준 발생률을
            확인할 수 있습니다.
          </p>
          <p className="mb-4 text-[12px] leading-relaxed text-muted-foreground">
            위험인자는 암 발생 가능성과 관련된 요인이지만, 위험인자가 있다고
            해서 곧바로 해당 암 검사가 필요한 것은 아닙니다. 증상, 가족력, 기존
            질환, 의사의 진찰 소견을 함께 고려해야 합니다.
          </p>

          <div className="mb-4 flex flex-wrap gap-2">
            {filteredFactors.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  setSelectedFactor(selectedFactor === f.id ? null : f.id)
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  selectedFactor === f.id
                    ? "bg-teal text-white"
                    : "bg-[var(--bg)] text-foreground hover:bg-teal-lt"
                }`}
              >
                <span>{f.icon}</span>
                <span>{f.label}</span>
              </button>
            ))}
          </div>

          {selectedFactor &&
            (() => {
              const factor = filteredFactors.find(
                (f) => f.id === selectedFactor
              )!;
              return (
                <div className="rounded-xl bg-[var(--bg)] p-4">
                  <p className="mb-1 text-[13px] font-semibold text-foreground">
                    {factor.icon} {factor.label}
                  </p>
                  <p className="mb-4 text-[12px] leading-relaxed text-muted-foreground">
                    {factor.desc}
                  </p>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-hint">
                    연관 암종 · {age}세 {sex === "M" ? "남성" : "여성"} 기준
                  </p>
                  {factorCancers.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">
                      현재 연령·성별 기준 데이터가 없습니다.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {factorCancers.map((r) => {
                        const burdenColor =
                          r.burden >= 20
                            ? "#D85A30"
                            : r.burden >= 5
                              ? "#EF9F27"
                              : "#0F6E56";
                        return (
                          <li key={r.cancerCode} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[13px] font-medium text-foreground">
                                {r.cancerName}
                              </span>
                              <div className="flex items-center gap-3 text-[12px]">
                                <span className="text-muted-foreground">
                                  {((r.rate / 100000) * 100).toFixed(4)}%
                                </span>
                                <span
                                  className="font-semibold tabular-nums"
                                  style={{ color: burdenColor }}
                                >
                                  암부담 {r.burden.toFixed(1)}
                                </span>
                              </div>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(0,0,0,0.06)]">
                              <div
                                className="h-full rounded-full transition-[width] duration-500"
                                style={{
                                  width: `${Math.max(r.burdenPct, 3)}%`,
                                  backgroundColor: burdenColor,
                                }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })()}

          {!selectedFactor && (
            <p className="py-2 text-center text-[12px] text-hint">
              위험인자를 선택해 주세요
            </p>
          )}
        </section>
      </div>

      {/* ── 검진 전 확인 포인트 ── */}
      <section style={cardStyle}>
        <h3 className="mb-4 text-sm font-semibold text-foreground">
          검진 전 확인 포인트
        </h3>
        <ul className="space-y-4">
          {CHECKPOINTS.map((c, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-lt text-[12px] font-semibold text-teal">
                {i + 1}
              </span>
              <div>
                <p className="text-[14px] font-medium text-foreground">
                  {c.q}
                </p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                  {c.d}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ── 섹션4: 암 부담 TOP 5 확진 가이드 ── */}
      <section style={cardStyle}>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-hint">
          암 부담 TOP 5 — 확진 가이드
        </p>
        <ul className="divide-y divide-border">
          {burdenTop5.map((r) => {
            const guide = CANCER_GUIDE[r.cancerCode];
            if (!guide) return null;
            return (
              <li key={r.cancerCode} className="py-4 first:pt-0 last:pb-0">
                <div className="mb-2 flex flex-wrap items-baseline gap-2">
                  <span className="text-[14px] font-semibold text-foreground">
                    {guide.name || r.cancerName}
                  </span>
                  <span className="text-[12px] font-medium text-teal">
                    부담 {r.burden.toFixed(1)}
                  </span>
                </div>
                <div className="space-y-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                  <p>
                    <span className="mr-1">🔍</span>
                    <span className="font-medium text-foreground">검진:</span>{" "}
                    {guide.screening}
                  </p>
                  <p>
                    <span className="mr-1">🩺</span>
                    <span className="font-medium text-foreground">확진:</span>{" "}
                    {guide.diagnosis}
                  </p>
                  <p>
                    <span className="mr-1">💡</span>
                    <span className="font-medium text-foreground">포인트:</span>{" "}
                    {guide.note}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 border-t border-border pt-3 text-[11px] leading-relaxed text-hint">
          본 가이드는 일반적 임상 지침 기반 참고 정보입니다. 개인 상황에 따라
          담당 의사와 상담하세요.
        </p>
      </section>
    </div>
  );
}
