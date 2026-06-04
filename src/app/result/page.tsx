"use client";

import { Suspense } from "react";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Info, Printer, Share2 } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppInfoModal } from "@/components/AppInfoModal";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { RiskTab } from "@/components/tabs/RiskTab";
import { GuideTab } from "@/components/tabs/GuideTab";
import type { Sex } from "@/lib/types";
import { shareKakaoResult } from "@/lib/kakaoShare";

const DATA_SOURCE = "국립암센터 국가암등록통계";

const actionBtnClass =
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:px-3.5";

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
  const pdfRef = React.useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);

  React.useEffect(() => {
    if (!isValid) router.replace("/");
  }, [isValid, router]);

  const handleSavePdf = React.useCallback(async () => {
    const isMobile =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches;

    if (!isMobile) {
      alert(
        'PDF 저장 시 인쇄 설정에서\n"배경 그래픽(또는 배경 색상)" 옵션을 켜주세요.\n그래야 색상이 정상 출력됩니다.'
      );
      window.print();
      return;
    }

    if (!pdfRef.current) return;

    const ageNum = Number(ageRaw);
    const sexCode = sexRaw as Sex;

    try {
      setIsGenerating(true);
      await new Promise((resolve) =>
        requestAnimationFrame(() => resolve(null))
      );

      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      const canvas = await html2canvas(pdfRef.current, {
        backgroundColor: "#F4F3EF",
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`im-ok-cancer-risk-${ageNum}-${sexCode}.pdf`);
    } catch (error) {
      console.error(error);
      alert("PDF 생성에 실패했습니다. 다시 시도해 주세요.");
    } finally {
      setIsGenerating(false);
    }
  }, [ageRaw, sexRaw]);

  if (!isValid) {
    return <div className="min-h-screen bg-background" />;
  }

  const sex = sexRaw as Sex;
  const sexLabel = sex === "M" ? "남성" : "여성";

  return (
    <main className="relative min-h-screen bg-background">
      <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:py-6">
        {/* 상단 액션 (인쇄 제외) */}
        <div className="mb-4 print:hidden">
          {/* 모바일 */}
          <div className="space-y-2 sm:hidden">
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                다시 입력
              </Link>
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className={actionBtnClass}
              >
                <Info className="h-4 w-4 shrink-0" />
                소개
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  console.log("[Kakao] button clicked");
                  await shareKakaoResult({ age, sex });
                }}
                className={`${actionBtnClass} relative z-10 w-full`}
              >
                <Share2 className="h-4 w-4 shrink-0" />
                카톡 공유
              </button>
              <button
                type="button"
                onClick={handleSavePdf}
                disabled={isGenerating}
                className={`${actionBtnClass} w-full ${
                  isGenerating ? "cursor-not-allowed opacity-60" : ""
                }`}
              >
                <Printer className="h-4 w-4 shrink-0" />
                {isGenerating ? "PDF 생성 중..." : "PDF 저장"}
              </button>
            </div>
            <p className="text-center text-[11px] leading-relaxed text-hint">
              카카오톡 안에서 저장이 안 되면, 우측 상단 메뉴에서 외부
              브라우저로 열기 후 다시 시도해 주세요.
            </p>
          </div>

          {/* sm 이상: 한 줄 */}
          <div className="hidden items-center justify-between gap-3 sm:flex">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              다시 입력
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className={actionBtnClass}
              >
                <Info className="h-4 w-4 shrink-0" />
                앱 소개
              </button>
              <button
                type="button"
                onClick={async () => {
                  console.log("[Kakao] button clicked");
                  await shareKakaoResult({ age, sex });
                }}
                className={`${actionBtnClass} relative z-10`}
              >
                <Share2 className="h-4 w-4 shrink-0" />
                카카오톡 공유
              </button>
              <button
                type="button"
                onClick={handleSavePdf}
                disabled={isGenerating}
                className={`${actionBtnClass} ${
                  isGenerating ? "cursor-not-allowed opacity-60" : ""
                }`}
              >
                <Printer className="h-4 w-4 shrink-0" />
                {isGenerating ? "PDF 생성 중..." : "PDF 저장"}
              </button>
            </div>
          </div>
        </div>

        {/* 초록 헤더바 */}
        <header className="print-color-exact flex flex-col gap-2 rounded-2xl bg-teal px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="break-keep text-lg font-bold tracking-tight sm:text-xl">
            {age}세 · {sexLabel} · 2025년 기준
          </div>
          <div className="text-[11px] leading-relaxed text-white/80 sm:text-right sm:leading-tight">
            <span className="font-medium text-white/90 sm:font-normal">
              데이터 출처
            </span>
            <span className="mt-0.5 block sm:mt-0">{DATA_SOURCE}</span>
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
              <TabsTrigger
                value="overview"
                className="rounded-full px-2 text-sm"
              >
                <span className="sm:hidden">전체</span>
                <span className="hidden sm:inline">전체 개요</span>
              </TabsTrigger>
              <TabsTrigger value="risk" className="rounded-full px-2 text-sm">
                <span className="sm:hidden">암위험</span>
                <span className="hidden sm:inline">암종별 위험도</span>
              </TabsTrigger>
              <TabsTrigger value="guide" className="rounded-full px-2 text-sm">
                <span className="sm:hidden">검진</span>
                <span className="hidden sm:inline">검진 가이드</span>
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

        <AppInfoModal
          open={infoOpen}
          onClose={() => setInfoOpen(false)}
          showCreator
        />
      </div>

      {/* 모바일 PDF 캡처용 — 화면 밖에 항상 렌더 (display:none 사용 금지) */}
      <div
        ref={pdfRef}
        aria-hidden="true"
        className="pdf-export-root"
        style={{
          position: "absolute",
          left: "-9999px",
          top: 0,
          width: 800,
          background: "#F4F3EF",
          padding: 24,
          color: "#171717",
        }}
      >
        <header
          className="flex items-center justify-between gap-3 rounded-2xl px-5 py-4 text-white"
          style={{ background: "#0F6E56" }}
        >
          <div className="text-lg font-bold tracking-tight">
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
            className="mt-3 flex items-start gap-2 rounded-xl border px-4 py-3 text-[12px] leading-relaxed"
            style={{
              background: "#FAEEDA",
              borderColor: "rgba(239,159,39,0.3)",
              color: "#92600A",
            }}
          >
            <span className="mt-0.5 shrink-0" style={{ color: "#EF9F27" }}>
              ⚠
            </span>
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

        <PrintSection title="전체 개요" first>
          <OverviewTab age={age} sex={sex} />
        </PrintSection>
        <PrintSection title="암종별 위험도">
          <RiskTab age={age} sex={sex} exportMode />
        </PrintSection>
        <PrintSection title="검진 가이드">
          <GuideTab age={age} sex={sex} />
        </PrintSection>

        <footer className="mt-8 space-y-1">
          <p
            className="text-center text-[11px] leading-relaxed"
            style={{ color: "#a0a09a" }}
          >
            본 인포시트는 통계 기반 참고 정보이며 의학적 진단을 대체하지
            않습니다.
          </p>
          <p
            className="text-center text-[11px] leading-relaxed"
            style={{ color: "#a0a09a" }}
          >
            이 결과는 입력한 나이와 성별에 따른 인구집단 통계이며, 개인의 암
            발생 여부나 진단 결과를 의미하지 않습니다. 증상, 가족력, 기존
            질환, 검사 이상 소견이 있다면 의료진과 상담하세요.
          </p>
          <p
            className="text-right text-[11px]"
            style={{ color: "rgba(160,160,154,0.6)" }}
          >
            Developed by 장혜윤 · 바른장내과의원
          </p>
        </footer>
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
