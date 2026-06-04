import type { Sex } from "@/lib/types";

/** trailing slash 제거, http → https 보정 */
function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/$/, "");
  if (!trimmed) return "";

  if (trimmed.startsWith("http://")) {
    return `https://${trimmed.slice("http://".length)}`;
  }
  if (trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/\//, "")}`;
}

function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  const raw =
    fromEnv ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return normalizeSiteUrl(raw);
}

async function copyUrlToClipboard(url: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return false;
  await navigator.clipboard.writeText(url);
  return true;
}

function promptCopyUrl(url: string): void {
  window.prompt("아래 링크를 복사해 공유해 주세요.", url);
}

function alertLinkCopied(): void {
  alert(
    "결과 링크가 복사되었습니다. 카카오톡이나 문자에 붙여넣어 공유할 수 있습니다."
  );
}

/** 결과 페이지 링크 공유 (Web Share API → 클립보드 → prompt) */
export async function shareResultLink(params: {
  age: number;
  sex: Sex;
}): Promise<void> {
  const { age, sex } = params;
  const siteUrl = getSiteUrl();
  const sexLabel = sex === "M" ? "남성" : "여성";
  const url = `${siteUrl}/result?age=${age}&sex=${sex}`;

  console.log("[Share] siteUrl:", siteUrl);
  console.log("[Share] final url:", url);

  const title = `암·OK | ${age}세 ${sexLabel} 암 위험 인포시트`;
  const text =
    "국가암등록통계 기반으로 나이·성별별 암 발생 위험과 검진 가이드를 확인해보세요.";

  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return;
    }

    if (await copyUrlToClipboard(url)) {
      alertLinkCopied();
      return;
    }

    promptCopyUrl(url);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return;
    }

    console.error("Link share failed:", error);

    try {
      if (await copyUrlToClipboard(url)) {
        alertLinkCopied();
      } else {
        promptCopyUrl(url);
      }
    } catch {
      promptCopyUrl(url);
    }
  }
}
