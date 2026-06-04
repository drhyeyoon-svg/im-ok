import type { Metadata } from "next";
import { KakaoSdkScript } from "@/components/KakaoSdkScript";
import "./globals.css";

export const metadata: Metadata = {
  title: "암 위험 인포시트 | I'm OK",
  description:
    "나이와 성별 기반으로 주요 암종의 발생률과 누적 위험도, 권장 검진 가이드를 한눈에 보여주는 인포시트",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <KakaoSdkScript />
      </body>
    </html>
  );
}
