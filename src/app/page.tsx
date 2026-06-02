import { InputForm } from "@/components/InputForm";
import { AppInfoButton } from "@/components/AppInfoModal";

const FEATURES = [
  {
    icon: "📊",
    iconBg: "#E1F5EE",
    title: "연령·성별 맞춤 발생률",
    desc: "호발암 TOP5, 사망위험 순위, 암 부담 지수를 한눈에 비교합니다.",
  },
  {
    icon: "🔬",
    iconBg: "#FAECE7",
    title: "암 부담 TOP5 확진 가이드",
    desc: "표준 검진법과 확진 방법을 임상 지침 기반으로 간결하게 안내합니다.",
  },
  {
    icon: "⚠️",
    iconBg: "#FAEEDA",
    title: "위험인자별 연관 암종",
    desc: "흡연·음주·가족력 등 위험인자와 연관된 암종의 실제 발생률을 확인합니다.",
  },
] as const;

const DATA_SOURCES = [
  "국가암등록통계 2021-23",
  "통계청 생명표 2023",
  "국가암검진 가이드라인",
] as const;

export default function Home() {
  return (
    <main className="mx-auto min-h-screen max-w-lg bg-background px-4">
      {/* 1. 상단바 */}
      <div className="flex items-center justify-between pt-5">
        <div className="flex items-baseline gap-1.5">
          <span
            className="text-[18px] font-extrabold"
            style={{ color: "#0F6E56" }}
          >
            I&apos;m OK
          </span>
          <span className="text-[11px]" style={{ color: "#a0a09a" }}>
            암·OK
          </span>
        </div>
        <div className="flex items-center gap-2">
          <AppInfoButton
            showCreatorInModal
            className="inline-flex items-center gap-1 text-[12px] text-hint transition-colors hover:text-foreground"
          />
          <span
            className="rounded-full px-2.5 py-1 text-[10px] font-medium"
            style={{ backgroundColor: "#E1F5EE", color: "#0F6E56" }}
          >
            공익 · 무료
          </span>
        </div>
      </div>

      {/* 2. 히어로 */}
      <section className="py-11 text-center">
        <span
          className="inline-block rounded-full px-4 py-1.5 text-[11px] font-medium uppercase tracking-widest"
          style={{ backgroundColor: "#E1F5EE", color: "#0F6E56" }}
        >
          국가암등록통계 기반
        </span>
        <h1 className="mt-5 text-[36px] font-black leading-[1.1] tracking-tight">
          <span className="block">
            <span style={{ color: "#D85A30" }}>암?</span> OK.
          </span>
          <span className="block" style={{ color: "#0F6E56" }}>
            I&apos;m OK.
          </span>
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground">
          나이와 성별만 입력하면
          <br />
          내 암 위험도를 한눈에 확인할 수 있어요.
        </p>
        <p className="mt-1.5 text-[12px] text-hint">
          국립암센터 공식 통계 기반 · 의사 직접 개발
        </p>
      </section>

      {/* 3. 입력 카드 */}
      <InputForm />

      {/* 4. 면책 */}
      <p className="mb-8 mt-3 text-center text-[11px] text-hint">
        본 서비스는 통계 기반 참고 정보이며 의학적 진단을 대체하지 않습니다.
      </p>

      {/* 5. 기능 소개 */}
      <div className="flex flex-col gap-2.5">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="flex gap-3 rounded-[14px] border bg-white p-4"
            style={{ borderWidth: "0.5px", borderColor: "rgba(0,0,0,0.08)" }}
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-lg"
              style={{ backgroundColor: f.iconBg }}
            >
              {f.icon}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-foreground">{f.title}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                {f.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 6. 데이터 출처 */}
      <div className="mt-6 flex flex-wrap justify-center gap-2 pb-10">
        {DATA_SOURCES.map((label) => (
          <span
            key={label}
            className="inline-flex items-center rounded-full border bg-white px-3 py-1.5 text-[11px] text-muted-foreground"
            style={{ borderWidth: "0.5px", borderColor: "rgba(0,0,0,0.08)" }}
          >
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-teal" />
            {label}
          </span>
        ))}
      </div>
    </main>
  );
}
