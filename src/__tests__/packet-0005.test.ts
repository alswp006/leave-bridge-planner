/**
 * 패킷 0005 — 계획 검증·날짜 충돌 + 쓰기(add/update/delete).
 *
 * 순수 로직 + localStorage 테스트다. 렌더하지 않으므로 TDS·react-router·AppState 목은 걸지 않는다.
 * 쓰기 실패 경로는 Storage.prototype.setItem을 예외 던지도록 모킹해 검증한다.
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/lib/storage/planValidation.ts
 *      validateDraft(draft: LeavePlanDraft, existingPlans: LeavePlan[], opts: { mode: 'add' | 'update'; excludeId?: string })
 *        : { ok: true; normalized: LeavePlanDraft } | { ok: false; error: string }
 *      findConflict(date: ISODate, plans: LeavePlan[], excludeId?: string): LeavePlan | undefined
 *      countPlannedLeave(plans: LeavePlan[], holidays: Record<ISODate, string>): number
 *  - src/lib/storage/plansWrite.ts
 *      addPlan(draft: LeavePlanDraft): WriteResult
 *      updatePlan(id: string, draft: LeavePlanDraft): WriteResult
 *      deletePlan(id: string): WriteResult
 *      WriteResult = { ok: true; plan?: LeavePlan } | { ok: false; error: string }
 *
 * 저장 형태: 'lbp:plans' = { version: 1, plans: LeavePlan[] } (최대 20개). 쓰기는 readPlans().plans에 변경을 적용해 전체를 쓴다.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { validateDraft, findConflict, countPlannedLeave } from "@/lib/storage/planValidation";
import { addPlan, updatePlan, deletePlan } from "@/lib/storage/plansWrite";
import { loadPlans } from "@/lib/storage/plansRead";
import { HOL_B } from "@/test/fixtures";
import type { LeavePlan } from "@/lib/types";

const PLANS_KEY = "lbp:plans";

// 오늘 2026-11-28로 시계를 고정한다(createdAt 등 Date 의존 값을 결정적으로 만든다).
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-28T09:00:00+09:00"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const A: LeavePlan = { id: "plan-a", name: "9/22~9/23 휴가", leaveDates: ["2026-09-22", "2026-09-23"], createdAt: 1786000000000 };
const B: LeavePlan = { id: "plan-b", name: "10월 연휴", leaveDates: ["2026-10-02"], createdAt: 1786000100000 };
const C: LeavePlan = { id: "plan-c", name: "12월 휴가", leaveDates: ["2026-12-21", "2026-12-22"], createdAt: 1786000200000 };
const CHUSEOK: LeavePlan = { id: "plan-chuseok", name: "추석 연휴", leaveDates: ["2026-09-22", "2026-09-23"], createdAt: 1786000300000 };

function seed(plans: unknown[]) {
  localStorage.setItem(PLANS_KEY, JSON.stringify({ version: 1, plans }));
}

describe("계획 검증·날짜 충돌 + 쓰기(add/update/delete)", () => {
  it("AC-1[P0]: 이름·날짜 검증 실패 4종은 정해진 문구를 {ok:false,error}로 돌려주고, 20자 이름은 통과한다", () => {
    const add = { mode: "add" as const };

    expect(validateDraft({ name: "   ", leaveDates: ["2026-12-24"] }, [], add)).toEqual({
      ok: false,
      error: "계획 이름을 입력해주세요",
    });
    expect(validateDraft({ name: " " + "가".repeat(21) + " ", leaveDates: ["2026-12-24"] }, [], add)).toEqual({
      ok: false,
      error: "계획 이름은 20자 이내로 입력해주세요",
    });
    expect(validateDraft({ name: "휴가", leaveDates: [] }, [], add)).toEqual({
      ok: false,
      error: "연차 사용일을 1일 이상 선택해주세요",
    });
    expect(validateDraft({ name: "휴가", leaveDates: ["abc"] }, [], add)).toEqual({
      ok: false,
      error: "연차 사용일 형식이 올바르지 않아요",
    });
    expect(validateDraft({ name: "휴가", leaveDates: ["2026-02-30"] }, [], add)).toEqual({
      ok: false,
      error: "연차 사용일 형식이 올바르지 않아요",
    });

    // 경계: trim 후 정확히 20자는 허용된다
    const edge = validateDraft({ name: "가".repeat(20), leaveDates: ["2026-12-24"] }, [], add);
    expect(edge.ok).toBe(true);
    expect(edge.ok && edge.normalized.name).toBe("가".repeat(20));
  });

  it("AC-1[P0]: 유효한 초안은 name을 trim하고 leaveDates를 중복 제거·오름차순으로 정리해 normalized로 돌려준다", () => {
    const result = validateDraft({ name: " 가을 휴가 ", leaveDates: ["2026-09-23", "2026-09-22", "2026-09-22"] }, [], {
      mode: "add",
    });

    expect(result).toEqual({
      ok: true,
      normalized: { name: "가을 휴가", leaveDates: ["2026-09-22", "2026-09-23"] },
    });
    expect(result.ok && result.normalized.leaveDates).toHaveLength(2);
  });

  it("AC-2[P0]: 다른 계획이 가진 날짜는 addPlan이 거절하고, 같은 계획은 자기 날짜로 updatePlan해도 성공한다", () => {
    seed([CHUSEOK]);
    const setSpy = vi.spyOn(Storage.prototype, "setItem");

    expect(addPlan({ name: "가을 휴가", leaveDates: ["2026-09-22"] })).toEqual({
      ok: false,
      error: "이미 '추석 연휴' 계획에 포함된 날이에요",
    });
    expect(setSpy).not.toHaveBeenCalled();
    expect(findConflict("2026-09-22", [CHUSEOK])?.id).toBe("plan-chuseok");

    const self = updatePlan(CHUSEOK.id, { name: "추석 연휴", leaveDates: ["2026-09-22"] });
    expect(self.ok).toBe(true);
    expect(loadPlans().map((p) => p.leaveDates)).toEqual([["2026-09-22"]]);
  });

  it("AC-2[P0]: 유효 계획 20개가 있으면 21번째 addPlan은 상한 문구로 거절되고 목록은 20개 그대로다", () => {
    const twenty: LeavePlan[] = Array.from({ length: 20 }, (_, i) => ({
      id: `plan-${i + 1}`,
      name: `계획 ${i + 1}`,
      leaveDates: [`2027-01-${String(i + 1).padStart(2, "0")}`],
      createdAt: 1786000000000 + i,
    }));
    seed(twenty);
    const setSpy = vi.spyOn(Storage.prototype, "setItem");

    expect(addPlan({ name: "스물한 번째", leaveDates: ["2027-02-01"] })).toEqual({
      ok: false,
      error: "계획은 최대 20개까지 저장할 수 있어요",
    });
    expect(setSpy).not.toHaveBeenCalled();
    expect(loadPlans()).toHaveLength(20);
    expect(loadPlans()[19].id).toBe("plan-20");
  });

  it("AC-3[P0]: QuotaExceededError는 용량 문구, 그 외 예외는 저장소 문구를 돌려주고 저장 목록은 호출 전과 같다", () => {
    seed([A, B]);
    const before = loadPlans();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(addPlan({ name: "연말", leaveDates: ["2026-12-28"] })).toEqual({
      ok: false,
      error: "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요",
    });
    expect(updatePlan(A.id, { name: "가을", leaveDates: ["2026-09-22"] })).toEqual({
      ok: false,
      error: "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요",
    });
    // 삭제는 예외 종류와 무관하게 저장소 문구를 쓴다
    expect(deletePlan(B.id)).toEqual({ ok: false, error: "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요" });
    expect(loadPlans()).toEqual(before);

    vi.restoreAllMocks();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(addPlan({ name: "연말", leaveDates: ["2026-12-28"] })).toEqual({
      ok: false,
      error: "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요",
    });
    expect(loadPlans()).toEqual(before);
  });

  it("AC-4[P1]: 존재하지 않는 id의 updatePlan·deletePlan은 같은 문구로 거절하고 setItem을 부르지 않는다", () => {
    seed([A]);
    const setSpy = vi.spyOn(Storage.prototype, "setItem");

    expect(updatePlan("nonexistent", { name: "가을 휴가", leaveDates: ["2026-09-22"] })).toEqual({
      ok: false,
      error: "존재하지 않는 계획이에요",
    });
    expect(deletePlan("nonexistent")).toEqual({ ok: false, error: "존재하지 않는 계획이에요" });
    expect(setSpy).not.toHaveBeenCalled();
    expect(loadPlans()).toEqual([A]);
  });

  it("AC-5[P0]: 무효 요소 D가 섞인 저장소에 addPlan하면 A·B·C는 그대로 보존되고 D만 빠지며, countPlannedLeave는 2다", () => {
    const D = { id: "plan-d", name: "가".repeat(21), leaveDates: ["2026-12-24"], createdAt: 1786000400000 };
    seed([A, B, C, D]);

    const added = addPlan({ name: "연말 휴가", leaveDates: ["2026-12-28"] });
    expect(added.ok).toBe(true);

    const stored = JSON.parse(localStorage.getItem(PLANS_KEY) ?? "null");
    expect(Object.keys(stored).sort()).toEqual(["plans", "version"]);
    expect(stored.version).toBe(1);
    expect(stored.plans).toHaveLength(4);
    expect(stored.plans.slice(0, 3)).toEqual([A, B, C]);
    expect(stored.plans[3]).toMatchObject({ name: "연말 휴가", leaveDates: ["2026-12-28"] });
    expect(typeof stored.plans[3].id).toBe("string");
    expect(stored.plans[3].id).not.toBe("");
    expect(typeof stored.plans[3].createdAt).toBe("number");
    expect(stored.plans.some((p: { id: string }) => p.id === "plan-d")).toBe(false);

    // 계획 간 날짜가 겹치지 않는 두 계획: 9/22 + 10/01 (9/26은 토요일·HOL_B 공휴일이라 제외)
    const count = countPlannedLeave(
      [
        { ...A, leaveDates: ["2026-09-22", "2026-09-26"] },
        { ...B, leaveDates: ["2026-10-01"] },
      ],
      HOL_B,
    );
    expect(count).toBe(2);
  });
});
