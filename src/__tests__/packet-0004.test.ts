/**
 * 패킷 0004 — 저장소 읽기 계층(safeStorage · lbp:input · lbp:plans 읽기).
 *
 * 순수 로직 + localStorage 테스트다. 렌더하지 않으므로 TDS·react-router·AppState 목은 걸지 않는다.
 * 저장소 함수는 localStorage를 직접 쓰므로 Storage.prototype의 getItem·setItem·removeItem을 감시한다.
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/lib/storage/safeStorage.ts → export const STORAGE_VERSION = 1; safeGet(key): string | null; safeSet(key, raw): void
 *  - src/lib/storage/inputStorage.ts → parsePlannerInput(raw: unknown): PlannerInput | null;
 *                                      parseStoredInput(raw: unknown): PlannerInput | null;
 *                                      loadInput(): PlannerInput | null; saveInput(input: PlannerInput): void
 *  - src/lib/storage/plansRead.ts  → parseLeavePlan(raw: unknown): LeavePlan | null;
 *                                      readPlans(): PlansReadResult; loadPlans(): LeavePlan[]
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { STORAGE_VERSION, safeGet, safeSet } from "@/lib/storage/safeStorage";
import { parsePlannerInput, parseStoredInput, loadInput, saveInput } from "@/lib/storage/inputStorage";
import { parseLeavePlan, readPlans, loadPlans } from "@/lib/storage/plansRead";
import type { LeavePlan, PlannerInput } from "@/lib/types";

const INPUT_KEY = "lbp:input";
const PLANS_KEY = "lbp:plans";

// 오늘 2026-11-28로 시계를 고정한다(deadline 비교 등 날짜 의존 동작의 기대값 기준).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-28T09:00:00+09:00"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const A: LeavePlan = { id: "plan-a", name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"], createdAt: 1786000000000 };
const B: LeavePlan = { id: "plan-b", name: "10월 연휴", leaveDates: ["2026-10-02"], createdAt: 1786000100000 };
const C: LeavePlan = { id: "plan-c", name: "12월 휴가", leaveDates: ["2026-12-21", "2026-12-22"], createdAt: 1786000200000 };

describe("저장소 읽기 계층(safeStorage·lbp:input·plans 읽기)", () => {
  it("AC-1[P0]: v0(version 없음)·version:1 입력은 값을 돌려주고 읽는 동안 setItem·removeItem을 부르지 않는다", () => {
    // v0: version 없는 평평한 객체 — 메모리에서만 v1으로 본다
    localStorage.setItem(INPUT_KEY, JSON.stringify({ leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }));
    const setSpy = vi.spyOn(Storage.prototype, "setItem");
    const removeSpy = vi.spyOn(Storage.prototype, "removeItem");

    const v0 = loadInput();

    expect(v0).toEqual({ leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" });
    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();

    // version:1 — 같은 값을 돌려주고 여전히 쓰지 않는다
    localStorage.setItem(INPUT_KEY, JSON.stringify({ version: 1, leaveDays: 5, dailyWage: null, deadline: "2026-12-31" }));
    setSpy.mockClear();
    removeSpy.mockClear();

    const v1 = loadInput();

    expect(v1).toEqual({ leaveDays: 5, dailyWage: null, deadline: "2026-12-31" });
    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
  });

  it("AC-1[P0]: version:2·version:'1'·version:null·JSON 파싱 불가·빈 값은 모두 null이고 쓰기는 0회다", () => {
    const broken: Array<string | null> = [
      JSON.stringify({ version: 2, leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }),
      JSON.stringify({ version: "1", leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }),
      JSON.stringify({ version: null, leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }),
      "{broken",
      null,
    ];

    for (const raw of broken) {
      localStorage.clear();
      if (raw !== null) localStorage.setItem(INPUT_KEY, raw);
      const setSpy = vi.spyOn(Storage.prototype, "setItem");
      const removeSpy = vi.spyOn(Storage.prototype, "removeItem");

      expect(loadInput()).toBeNull();
      expect(setSpy).not.toHaveBeenCalled();
      expect(removeSpy).not.toHaveBeenCalled();

      setSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });

  it("AC-1[P0]: getItem이 예외를 던져도 loadInput은 예외를 밖으로 내보내지 않고 null을 돌려준다", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });

    let result: PlannerInput | null | undefined;
    expect(() => {
      result = loadInput();
    }).not.toThrow();
    expect(result).toBeNull();
    expect(safeGet(INPUT_KEY)).toBeNull();
  });

  it("AC-2[P0]: saveInput은 {version:1,leaveDays,dailyWage,deadline}만 쓰고, 이전 값의 알 수 없는 키를 이어 쓰지 않는다", () => {
    localStorage.setItem(INPUT_KEY, JSON.stringify({ version: 1, leaveDays: 3, dailyWage: 1, deadline: "2026-12-31", extra: "keep-out" }));

    saveInput({ leaveDays: 7, dailyWage: null, deadline: "2026-12-31" });

    const stored = JSON.parse(localStorage.getItem(INPUT_KEY) ?? "null");
    expect(stored).toEqual({ version: 1, leaveDays: 7, dailyWage: null, deadline: "2026-12-31" });
    expect(Object.keys(stored).sort()).toEqual(["dailyWage", "deadline", "leaveDays", "version"]);
    expect(stored.version).toBe(STORAGE_VERSION);
  });

  it("AC-2[P0]: setItem이 예외를 던져도 saveInput은 던지지 않고 이전 저장값을 그대로 둔다", () => {
    const previous = JSON.stringify({ version: 1, leaveDays: 3, dailyWage: 1, deadline: "2026-12-31" });
    localStorage.setItem(INPUT_KEY, previous);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });

    expect(() => saveInput({ leaveDays: 9, dailyWage: 100000, deadline: "2026-12-31" })).not.toThrow();
    expect(localStorage.getItem(INPUT_KEY)).toBe(previous);
    expect(safeGet(INPUT_KEY)).toBe(previous);
  });

  it("AC-3[P0]: 유효 A·B·C만 남고 D(이름 21자)·E(id 중복)·F(날짜 'abc')는 건너뛴다 — skippedCount 3, console.error 0건", () => {
    const D = { id: "plan-d", name: "가".repeat(21), leaveDates: ["2026-12-24"], createdAt: 1786000300000 };
    const E = { id: "plan-a", name: "중복 id 계획", leaveDates: ["2026-12-28"], createdAt: 1786000400000 };
    const F = { id: "plan-f", name: "잘못된 날짜", leaveDates: ["abc"], createdAt: 1786000500000 };
    localStorage.setItem(PLANS_KEY, JSON.stringify({ version: 1, plans: [A, B, C, D, E, F] }));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = readPlans();

    expect(result).toEqual({ plans: [A, B, C], skippedCount: 3 });
    expect(result.plans.map((p) => p.id)).toEqual(["plan-a", "plan-b", "plan-c"]);
    expect(loadPlans()).toEqual([A, B, C]);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("AC-4[P1]: 최상위가 배열인 v0는 요소 단위로 읽고, {}·5·null·{version:1}·{version:2,plans}는 빈 목록이다", () => {
    const bad = { id: "", name: "빈 id", leaveDates: ["2026-12-28"], createdAt: 1 };
    localStorage.setItem(PLANS_KEY, JSON.stringify([A, bad, B]));
    expect(readPlans()).toEqual({ plans: [A, B], skippedCount: 1 });

    const none: unknown[] = [{}, 5, null, { version: 1 }, { version: 2, plans: [A] }];
    for (const raw of none) {
      localStorage.setItem(PLANS_KEY, JSON.stringify(raw));
      expect(readPlans()).toEqual({ plans: [], skippedCount: 0 });
      expect(loadPlans()).toEqual([]);
    }
  });

  it("AC-5[P1]: 공백뿐인 name은 무효이고, 쉬는 날·계획 간 같은 날짜는 허용하며, leaveDates는 중복 제거·오름차순으로 정리된다", () => {
    // 공백뿐인 이름 → 무효
    expect(parseLeavePlan({ ...A, name: "   " })).toBeNull();
    expect(parseLeavePlan(A)?.name).toBe("9/22~9/27 휴가");

    // 2026-09-26은 토요일(쉬는 날), 두 계획이 같은 날짜를 가져도 둘 다 남는다
    const weekendPlan = { id: "plan-w", name: "주말 포함", leaveDates: ["2026-09-26"], createdAt: 1786000600000 };
    const sharedPlan = { id: "plan-s", name: "같은 날 계획", leaveDates: ["2026-09-26", "2026-09-28"], createdAt: 1786000700000 };
    // 중복·역순 날짜 → 정리해서 돌려준다
    const messy = { id: "plan-m", name: "정리 대상", leaveDates: ["2026-09-23", "2026-09-22", "2026-09-22"], createdAt: 1786000800000 };
    localStorage.setItem(PLANS_KEY, JSON.stringify({ version: 1, plans: [weekendPlan, sharedPlan, messy] }));

    const result = readPlans();

    expect(result.skippedCount).toBe(0);
    expect(result.plans).toHaveLength(3);
    expect(result.plans[0]).toEqual(weekendPlan);
    expect(result.plans[1]).toEqual(sharedPlan);
    expect(result.plans[2].leaveDates).toEqual(["2026-09-22", "2026-09-23"]);
  });

  it("AC-1[P0] 보조: safeStorage의 STORAGE_VERSION은 1이고 safeSet은 예외를 삼킨다", () => {
    expect(STORAGE_VERSION).toBe(1);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });

    expect(() => safeSet(INPUT_KEY, "{}")).not.toThrow();
    expect(localStorage.getItem(INPUT_KEY)).toBeNull();
    expect(parseStoredInput({ version: 1, leaveDays: 1, dailyWage: null, deadline: "2026-12-31" })).toEqual({
      leaveDays: 1,
      dailyWage: null,
      deadline: "2026-12-31",
    });
    expect(parsePlannerInput({ leaveDays: 99, dailyWage: null, deadline: "2026-12-31" })).toBeNull();
  });
});
