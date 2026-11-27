/**
 * localStorage 안전 접근 — 접근 자체(window.localStorage getter의 SecurityError)·getItem·setItem 예외를 모두 삼킨다.
 * 템플릿 헬퍼(src/lib/storage.ts)와 별개다.
 */

/** 저장 스키마 버전 */
export const STORAGE_VERSION = 1;

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

/** 값이 없거나 접근이 막혀 있으면 null */
export function safeGet(key: string): string | null {
  try {
    const storage = getStorage();
    if (!storage) return null;
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/** 저장 실패(용량 초과·접근 차단)는 조용히 무시한다 */
export function safeSet(key: string, raw: string): void {
  try {
    const storage = getStorage();
    if (!storage) return;
    storage.setItem(key, raw);
  } catch {
    // 저장 실패는 앱 동작을 막지 않는다
  }
}
