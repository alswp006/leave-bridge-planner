import { shareApp, type ShareAppOptions } from "@/lib/share";
import { logImpression } from "@/lib/analytics";
import { requestReviewOnce } from "@/lib/review";

/**
 * 네이티브 호출 안전 래퍼 — 각각 독립 try/catch, 재시도 없음.
 * 실패는 조용히 삼킨다(브릿지 없는 환경에서 화면이 죽지 않게).
 */

/** 공유 시트 호출. 성공하면 true, 예외·거부면 false. reject하지 않는다. */
export async function safeShare(opts: ShareAppOptions): Promise<boolean> {
  try {
    await shareApp(opts);
    return true;
  } catch {
    return false;
  }
}

export function safeLogImpression(name: string): void {
  try {
    logImpression(name);
  } catch {
    // 계측 실패는 무시한다.
  }
}

export function safeRequestReviewOnce(): void {
  try {
    void Promise.resolve(requestReviewOnce()).catch(() => {});
  } catch {
    // 리뷰 요청 실패는 무시한다.
  }
}
