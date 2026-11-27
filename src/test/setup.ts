// localStorage 모킹 헬퍼 — 저장 계층의 예외 경로(Quota·Security)와 호출 횟수를 검증한다.
// 사용: const m = installLocalStorageMock(); m.failSetItem = true; ... m.restore();

export interface LocalStorageMock {
  /** true면 getItem이 SecurityError를 던진다 */
  failGetItem: boolean;
  /** true면 setItem이 QuotaExceededError를 던진다 */
  failSetItem: boolean;
  /** true면 removeItem이 SecurityError를 던진다 */
  failRemoveItem: boolean;
  setItemCalls: number;
  removeItemCalls: number;
  /** 카운터와 스위치를 초기 상태로 되돌린다 (저장 내용은 유지) */
  reset: () => void;
  /** 원래 localStorage로 복원한다 */
  restore: () => void;
}

function makeError(name: string, message: string): Error {
  try {
    return new DOMException(message, name);
  } catch {
    const e = new Error(message);
    e.name = name;
    return e;
  }
}

export function installLocalStorageMock(): LocalStorageMock {
  const original = Object.getOwnPropertyDescriptor(window, "localStorage");
  const store = new Map<string, string>();

  const mock: LocalStorageMock = {
    failGetItem: false,
    failSetItem: false,
    failRemoveItem: false,
    setItemCalls: 0,
    removeItemCalls: 0,
    reset() {
      mock.failGetItem = false;
      mock.failSetItem = false;
      mock.failRemoveItem = false;
      mock.setItemCalls = 0;
      mock.removeItemCalls = 0;
    },
    restore() {
      if (original) Object.defineProperty(window, "localStorage", original);
    },
  };

  const storage: Storage = {
    get length() {
      return store.size;
    },
    key: (i) => Array.from(store.keys())[i] ?? null,
    clear: () => store.clear(),
    getItem(key) {
      if (mock.failGetItem) throw makeError("SecurityError", "localStorage 접근이 막혀 있어요");
      return store.has(key) ? (store.get(key) as string) : null;
    },
    setItem(key, value) {
      mock.setItemCalls += 1;
      if (mock.failSetItem) throw makeError("QuotaExceededError", "저장 공간이 부족해요");
      store.set(key, String(value));
    },
    removeItem(key) {
      mock.removeItemCalls += 1;
      if (mock.failRemoveItem) throw makeError("SecurityError", "localStorage 접근이 막혀 있어요");
      store.delete(key);
    },
  };

  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  return mock;
}
