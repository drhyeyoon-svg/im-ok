import type { Sex } from "@/lib/types";

declare global {
  interface Window {
    Kakao?: {
      init: (key: string) => void;
      isInitialized: () => boolean;
      Share: {
        sendDefault: (settings: KakaoFeedSettings) => void;
      };
    };
  }
}

type KakaoFeedSettings = {
  objectType: "feed";
  content: {
    title: string;
    description: string;
    imageUrl: string;
    link: {
      mobileWebUrl: string;
      webUrl: string;
    };
  };
  buttons?: Array<{
    title: string;
    link: {
      mobileWebUrl: string;
      webUrl: string;
    };
  }>;
};

const KAKAO_JS_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

/** Kakao JavaScript SDK 초기화 (중복 init 방지) */
export function initKakao(): boolean {
  if (typeof window === "undefined" || !window.Kakao) {
    return false;
  }

  if (!window.Kakao.isInitialized()) {
    if (!KAKAO_JS_KEY) {
      console.error("NEXT_PUBLIC_KAKAO_JS_KEY is not set");
      return false;
    }
    window.Kakao.init(KAKAO_JS_KEY);
  }

  return window.Kakao.isInitialized();
}

/** 결과 페이지 카카오톡 공유 */
export function shareKakaoResult({
  age,
  sex,
}: {
  age: number;
  sex: Sex;
}): boolean {
  if (!initKakao() || !window.Kakao?.Share) {
    return false;
  }

  const sexLabel = sex === "M" ? "남성" : "여성";
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const shareUrl = `${origin}/result?age=${age}&sex=${sex}`;
  const imageUrl = `${origin}/og-image.png`;

  try {
    window.Kakao.Share.sendDefault({
      objectType: "feed",
      content: {
        title: `암 위험 인포시트 · ${age}세 ${sexLabel}`,
        description:
          "나이·성별 기반 암 발생률, 누적 위험도, 검진 가이드를 확인해 보세요.",
        imageUrl,
        link: {
          mobileWebUrl: shareUrl,
          webUrl: shareUrl,
        },
      },
      buttons: [
        {
          title: "결과 보기",
          link: {
            mobileWebUrl: shareUrl,
            webUrl: shareUrl,
          },
        },
      ],
    });
    return true;
  } catch (error) {
    console.error("카카오톡 공유 중 오류:", error);
    return false;
  }
}
