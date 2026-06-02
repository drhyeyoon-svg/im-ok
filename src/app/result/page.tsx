"use client";

import { Suspense } from "react";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Info, Printer, X } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { RiskTab } from "@/components/tabs/RiskTab";
import { GuideTab } from "@/components/tabs/GuideTab";
import type { Sex } from "@/lib/types";

const DATA_SOURCE = "국립암센터 국가암등록통계";

type InfoSection = {
  title: string;
  content: React.ReactNode;
};

const INFO_SECTIONS: InfoSection[] = [
  {
    title: "이 앱을 만든 이유",
    content:
      "진료실에서 환자에게 암 위험도를 직관적으로 설명할 도구가 필요했습니다. 국가 공식 통계를 기반으로 개인화된 정보를 제공하는 공익 목적의 앱입니다.",
  },
  {
    title: "사용 데이터",
    content:
      "국립암센터 국가암등록통계 (2021~2023년 가중평균), 통계청 생명표 (2023년), 국가암검진 프로그램 가이드라인.",
  },
  {
    title: "수치 해석 방법",
    content:
      "조발생률은 해당 연령·성별 인구 10만 명당 1년간 새로 발생하는 환자 수입니다. 누적 발생확률은 0세부터 현재까지 해당 암이 발생할 확률로, 생명표로 보정한 값입니다.",
  },
  {
    title: "암 부담 지수 산출 방법",
    content: (
      <div className="space-y-3 text-[12.5px] leading-relaxed text-muted-foreground">
        <p>
          <span className="font-semibold text-foreground">공식</span>
          <br />
          암 부담 지수 = 조발생률(10만명당) × (1 − 5년 생존율)
        </p>
        <p>
          <span className="font-semibold text-foreground">구성 요소</span>
          <br />
          • <b className="text-foreground">조발생률</b>: 해당 연령·성별 인구 10만
          명당 1년간 새로 발생하는 환자 수 (국가암등록통계)
          <br />
          • <b className="text-foreground">5년 생존율</b>: 암 진단 후 5년간
          생존할 확률. 높을수록 예후가 좋은 암 (국가암등록통계)
          <br />• <b className="text-foreground">1 − 5년 생존율</b>: 치명률
          추정치. 생존율 35%면 치명률 65%
        </p>
        <p>
          <span className="font-semibold text-foreground">해석 예시</span>
          <br />
          폐암: 조발생률 411 × 치명률 0.646 = 부담 지수 265
          <br />
          갑상선암: 조발생률 92 × 치명률 0.02 = 부담 지수 1.8
          <br />→ 폐암이 갑상선암보다 약 150배 높은 부담
        </p>
        <p>
          <span className="font-semibold text-foreground">이 지표의 의미</span>
          <br />
          &quot;얼마나 자주 걸리는가(빈도)&quot;와 &quot;걸리면 얼마나
          위험한가(치명률)&quot;를 하나의 숫자로 통합해 암종 간 상대적 위험을
          비교합니다.
          <br />
          발생은 잦지만 잘 낫는 암(갑상선)과, 드물지만 치명적인 암(췌장)을 같은
          기준으로 비교할 수 있습니다.
        </p>
        <div className="rounded-lg bg-amber-lt px-3 py-2.5 text-[11.5px]">
          ⚠ 이 지수는 공식 DALY(장애보정수명)가 아니며, 개인 예측 모델이
          아닙니다. 연령·성별 집단의 상대적 비교 목적으로만 사용되며, 개인의
          유전·환경·생활습관은 반영되지 않습니다.
        </div>
      </div>
    ),
  },
  {
    title: "주의사항 및 한계",
    content:
      "본 수치는 집단 통계 기반이며 개인의 유전·환경·생활습관을 반영하지 않습니다. 의학적 진단이나 처방을 대체하지 않으며, 반드시 담당 의사와 상담하세요.",
  },
];

export default function ResultPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <ResultBody />
    </Suspense>
  );
}

function ResultBody() {
  const router = useRouter();
  const params = useSearchParams();

  const ageRaw = params.get("age");
  const sexRaw = params.get("sex");
  const age = Number(ageRaw);
  const isValid =
    ageRaw !== null &&
    !Number.isNaN(age) &&
    Number.isInteger(age) &&
    age >= 20 &&
    (sexRaw === "M" || sexRaw === "F");

  const [infoOpen, setInfoOpen] = React.useState(false);

  React.useEffect(() => {
    if (!isValid) router.replace("/");
  }, [isValid, router]);

  if (!isValid) {
    return <div className="min-h-screen bg-background" />;
  }

  const sex = sexRaw as Sex;
  const sexLabel = sex === "M" ? "남성" : "여성";

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:py-6">
        {/* 상단 버튼 2개 (인쇄 제외) */}
        <div className="mb-4 flex items-center justify-between print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            다시 입력
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="print:hidden inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Info className="h-4 w-4" />
              앱 소개
            </button>
            <button
              type="button"
              onClick={() => {
                alert(
                  'PDF 저장 시 인쇄 설정에서\n"배경 그래픽(또는 배경 색상)" 옵션을 켜주세요.\n그래야 색상이 정상 출력됩니다.'
                );
                window.print();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Printer className="h-4 w-4" />
              PDF 저장
            </button>
          </div>
        </div>

        {/* 초록 헤더바 */}
        <header className="print-color-exact flex items-center justify-between gap-3 rounded-2xl bg-teal px-5 py-4 text-white">
          <div className="text-lg font-bold tracking-tight sm:text-xl">
            {age}세 · {sexLabel} · 2025년 기준
          </div>
          <div className="text-right text-[11px] leading-tight text-white/80">
            데이터 출처
            <br />
            {DATA_SOURCE}
          </div>
        </header>

        {age >= 85 && (
          <div
            className="print:hidden mt-3 flex items-start gap-2 rounded-xl border bg-amber-lt px-4 py-3 text-[12px] leading-relaxed"
            style={{ borderColor: "rgba(239,159,39,0.3)", color: "#92600A" }}
          >
            <span className="mt-0.5 shrink-0 text-amber">⚠</span>
            <span>
              <b>85세 이상 데이터 안내</b>
              <br />
              {age >= 99 && (
                <>
                  99세 이상도 85세 이상과 동일한 값으로 계산·표시됩니다.
                  <br />
                </>
              )}
              85세 이상은 국가암등록통계 85+ 통합 구간 값을 기준으로 표시됩니다.
              실제 개인차가 클 수 있으며, 잔여 누적 발생확률은 산출 기준을
              초과해 제공되지 않습니다.
            </span>
          </div>
        )}

        {/* 화면용: 탭 UI */}
        <div className="mt-5 print:hidden">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid h-11 w-full grid-cols-3 rounded-full bg-[var(--bg)] p-1">
              <TabsTrigger value="overview" className="rounded-full">
                전체 개요
              </TabsTrigger>
              <TabsTrigger value="risk" className="rounded-full">
                암종별 위험도
              </TabsTrigger>
              <TabsTrigger value="guide" className="rounded-full">
                검진 가이드
              </TabsTrigger>
            </TabsList>

            <TabsContent
              value="overview"
              className="animate-in fade-in-50 duration-300"
            >
              <OverviewTab age={age} sex={sex} />
            </TabsContent>
            <TabsContent
              value="risk"
              className="animate-in fade-in-50 duration-300"
            >
              <RiskTab age={age} sex={sex} />
            </TabsContent>
            <TabsContent
              value="guide"
              className="animate-in fade-in-50 duration-300"
            >
              <GuideTab age={age} sex={sex} />
            </TabsContent>
          </Tabs>
        </div>

        {/* 인쇄용: 모든 탭 순서대로 출력 */}
        <div className="hidden print:block">
          <PrintSection title="전체 개요" first>
            <OverviewTab age={age} sex={sex} />
          </PrintSection>
          <PrintSection title="암종별 위험도">
            <RiskTab age={age} sex={sex} />
          </PrintSection>
          <PrintSection title="검진 가이드">
            <GuideTab age={age} sex={sex} />
          </PrintSection>
        </div>

        <footer className="mt-8 space-y-1">
          <p className="text-center text-[11px] leading-relaxed text-hint">
            본 인포시트는 통계 기반 참고 정보이며 의학적 진단을 대체하지
            않습니다.
          </p>
          <p className="text-center text-[11px] leading-relaxed text-hint">
            이 결과는 입력한 나이와 성별에 따른 인구집단 통계이며, 개인의 암
            발생 여부나 진단 결과를 의미하지 않습니다. 증상, 가족력, 기존
            질환, 검사 이상 소견이 있다면 의료진과 상담하세요.
          </p>
          <p className="text-right text-[11px] text-hint/60">
            Developed by 장혜윤 · 바른장내과의원
          </p>
        </footer>

        {infoOpen && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/40 print:hidden"
              onClick={() => setInfoOpen(false)}
              aria-hidden
            />
            <div
              className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl print:hidden"
              role="dialog"
              aria-labelledby="info-modal-title"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2
                  id="info-modal-title"
                  className="text-[15px] font-bold text-foreground"
                >
                  앱 소개
                </h2>
                <button
                  type="button"
                  onClick={() => setInfoOpen(false)}
                  className="rounded-full p-1 hover:bg-muted"
                  aria-label="닫기"
                >
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              <ul className="divide-y divide-border">
                {INFO_SECTIONS.map((item) => (
                  <li key={item.title} className="py-4 first:pt-0 last:pb-0">
                    <h3 className="mb-1.5 text-[13px] font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <div>
                      {typeof item.content === "string" ? (
                        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                          {item.content}
                        </p>
                      ) : (
                        item.content
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function PrintSection({
  title,
  children,
  first = false,
}: {
  title: string;
  children: React.ReactNode;
  first?: boolean;
}) {
  return (
    <section
      style={{
        breakBefore: first ? "auto" : "page",
        marginTop: first ? "16px" : "0",
      }}
    >
      <h2
        style={{
          fontSize: "15px",
          fontWeight: "700",
          borderBottom: "1px solid rgba(0,0,0,0.1)",
          paddingBottom: "8px",
          marginBottom: "16px",
          breakAfter: "avoid",
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
