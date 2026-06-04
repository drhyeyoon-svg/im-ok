"use client";

import Script from "next/script";

export function KakaoSdkScript() {
  return (
    <Script
      src="https://t1.kakaocdn.net/kakao_js_sdk/2.7.5/kakao.min.js"
      strategy="afterInteractive"
      crossOrigin="anonymous"
      onLoad={() => {
        console.log("[Kakao] SDK script loaded");
      }}
      onError={() => {
        console.error("[Kakao] SDK script failed to load");
      }}
    />
  );
}
