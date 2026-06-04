export async function waitForKakao(maxWaitMs = 3000): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const start = Date.now();
  while (!window.Kakao && Date.now() - start < maxWaitMs) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return Boolean(window.Kakao);
}

export async function initKakao(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

  console.log("[Kakao] env key exists:", Boolean(key));
  console.log("[Kakao] current origin:", window.location.origin);

  if (!key) {
    console.error("[Kakao] NEXT_PUBLIC_KAKAO_JS_KEY is missing");
    alert("카카오 JavaScript 키가 설정되어 있지 않습니다.");
    return false;
  }

  const loaded = await waitForKakao();

  console.log("[Kakao] SDK loaded:", loaded);
  console.log("[Kakao] window.Kakao:", window.Kakao);

  if (!loaded || !window.Kakao) {
    console.error("[Kakao] SDK is not loaded");
    alert("카카오 SDK를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.");
    return false;
  }

  if (!window.Kakao.isInitialized()) {
    window.Kakao.init(key);
    console.log("[Kakao] initialized");
  } else {
    console.log("[Kakao] already initialized");
  }

  return true;
}

export async function shareKakaoResult(params: {
  age: number;
  sex: "M" | "F";
}): Promise<void> {
  console.log("[Kakao] shareKakaoResult clicked", params);

  const ok = await initKakao();

  if (!ok || !window.Kakao) {
    console.error("[Kakao] init failed");
    return;
  }

  const { age, sex } = params;
  const sexLabel = sex === "M" ? "남성" : "여성";
  const url = `${window.location.origin}/result?age=${age}&sex=${sex}`;
  const imageUrl = `${window.location.origin}/og-image.png`;

  console.log("[Kakao] share url:", url);
  console.log("[Kakao] image url:", imageUrl);

  try {
    window.Kakao.Share.sendDefault({
      objectType: "feed",
      content: {
        title: `암·OK | ${age}세 ${sexLabel} 암 위험 인포시트`,
        description:
          "국가암등록통계 기반으로 나이·성별별 암 발생 위험과 검진 가이드를 확인해보세요.",
        imageUrl,
        link: {
          mobileWebUrl: url,
          webUrl: url,
        },
      },
      buttons: [
        {
          title: "결과 보기",
          link: {
            mobileWebUrl: url,
            webUrl: url,
          },
        },
      ],
    });

    console.log("[Kakao] sendDefault called");
  } catch (error) {
    console.error("[Kakao] share failed:", error);
    alert("카카오톡 공유에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  }
}
