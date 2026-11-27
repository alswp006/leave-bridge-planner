import { describe, it, expect, vi, afterEach } from "vitest";
import { addPlan, updatePlan, deletePlan } from "@/lib/storage/plansWrite";
import { loadPlans } from "@/lib/storage/plansRead";

afterEach(() => vi.restoreAllMocks());

describe("plansWrite", () => {
  it("추가·수정·삭제 round trip", () => {
    const added = addPlan({ name: " 여름 휴가 ", leaveDates: ["2026-08-04", "2026-08-03", "2026-08-03"] });
    expect(added.ok).toBe(true);
    const id = added.ok && added.plan ? added.plan.id : "";
    expect(loadPlans()[0]).toMatchObject({ name: "여름 휴가", leaveDates: ["2026-08-03", "2026-08-04"] });

    expect(updatePlan(id, { name: "여름", leaveDates: ["2026-08-03"] }).ok).toBe(true);
    expect(loadPlans()[0].name).toBe("여름");

    expect(deletePlan(id)).toEqual({ ok: true });
    expect(loadPlans()).toEqual([]);
  });

  it("저장 예외를 던지지 않고 문구로 돌려준다", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    expect(addPlan({ name: "휴가", leaveDates: ["2026-08-03"] })).toEqual({
      ok: false,
      error: "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요",
    });
  });
});
