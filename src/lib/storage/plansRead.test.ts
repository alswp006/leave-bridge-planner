import { describe, it, expect } from "vitest";
import { parseLeavePlan, readPlans } from "@/lib/storage/plansRead";

const plan = (i: number) => ({ id: `p${i}`, name: `계획 ${i}`, leaveDates: ["2026-12-24"], createdAt: i });

describe("plansRead", () => {
  it("이름 앞뒤 공백은 잘라 돌려주고, 빈 leaveDates는 무효다", () => {
    expect(parseLeavePlan({ ...plan(1), name: " 휴가 " })?.name).toBe("휴가");
    expect(parseLeavePlan({ ...plan(1), leaveDates: [] })).toBeNull();
  });

  it("21번째 이후 요소는 skippedCount에 포함된다", () => {
    const plans = Array.from({ length: 23 }, (_, i) => plan(i + 1));
    localStorage.setItem("lbp:plans", JSON.stringify({ version: 1, plans }));
    const result = readPlans();
    expect(result.plans).toHaveLength(20);
    expect(result.skippedCount).toBe(3);
  });

  it("깨진 JSON은 빈 목록이다", () => {
    localStorage.setItem("lbp:plans", "{broken");
    expect(readPlans()).toEqual({ plans: [], skippedCount: 0 });
  });
});
