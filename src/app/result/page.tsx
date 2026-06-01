"use client";

import { Suspense } from "react";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { RiskTab } from "@/components/tabs/RiskTab";
import { GuideTab } from "@/components/tabs/GuideTab";
import type { Sex } from "@/lib/types";

const DATA_SOURCE = "국립암센터 국가암등록통계";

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
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Printer className="h-4 w-4" />
            PDF 저장
          </button>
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
          <PrintSection title="전체 개요">
            <OverviewTab age={age} sex={sex} />
          </PrintSection>
          <PrintSection title="암종별 위험도">
            <RiskTab age={age} sex={sex} />
          </PrintSection>
          <PrintSection title="검진 가이드">
            <GuideTab age={age} sex={sex} />
          </PrintSection>
        </div>

        <footer className="mt-8 text-center text-[11px] leading-relaxed text-hint">
          본 인포시트는 통계 기반 참고 정보이며 의학적 진단을 대체하지 않습니다.
        </footer>
      </div>
    </main>
  );
}

function PrintSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="mb-3 border-b border-border pb-2 text-base font-bold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}
