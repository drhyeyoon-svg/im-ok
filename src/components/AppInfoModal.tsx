"use client";

import * as React from "react";
import { Info, X } from "lucide-react";

type InfoSection = {
  title: string;
  content: React.ReactNode;
};

export const INFO_SECTIONS: InfoSection[] = [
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

export function AppInfoModal({
  open,
  onClose,
  showCreator = false,
}: {
  open: boolean;
  onClose: () => void;
  showCreator?: boolean;
}) {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/40 print:hidden"
        onClick={onClose}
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
            onClick={onClose}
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

        {showCreator && (
          <p className="mt-4 border-t border-border pt-4 text-center text-[11px] text-hint">
            만든이 · 바른장내과의원 장혜윤
          </p>
        )}
      </div>
    </>
  );
}

export function AppInfoButton({
  className,
  showCreatorInModal = false,
}: {
  className?: string;
  showCreatorInModal?: boolean;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        }
      >
        <Info className="h-4 w-4" />
        앱 소개
      </button>
      <AppInfoModal
        open={open}
        onClose={() => setOpen(false)}
        showCreator={showCreatorInModal}
      />
    </>
  );
}
