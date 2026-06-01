import { InputForm } from "@/components/InputForm";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-[480px]">
        <header className="mb-9 text-center">
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-3xl">
            암 위험 인포시트
          </h1>
          <p className="mt-2.5 text-[15px] text-muted-foreground">
            나이와 성별로 확인하는 나의 암 발생률·위험도·검진 가이드
          </p>
        </header>

        <InputForm />

        <p className="mt-7 text-center text-xs leading-relaxed text-hint">
          국립암센터 국가암등록통계 기반 · 의학적 진단을 대체하지 않습니다
        </p>
      </div>
    </main>
  );
}
