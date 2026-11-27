import { describe, it, expect } from "vitest";
import { planBridges } from "@/lib/planner/planBridges";
import { TODAY_FIX, HOL_A, HOL_B } from "@/test/fixtures";

describe("planBridges", () => {
  it("연차 1일·HOL_A면 9/23~9/27 하나를 효율 5.0으로 돌려준다", () => {
    const r = planBridges({ leaveDays: 1, deadline: "2026-09-30" }, TODAY_FIX, HOL_A);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.bridges).toHaveLength(1);
    expect(r.bridges[0]).toMatchObject({ startDate: "2026-09-23", endDate: "2026-09-27", efficiency: 5 });
  });

  it("byLeaveCount는 1..N행이고 구간이 없으면 block이 null이다", () => {
    const r = planBridges({ leaveDays: 3, deadline: "2026-09-25" }, TODAY_FIX, {});
    expect(r).toEqual({
      ok: true,
      bridges: [],
      byLeaveCount: [1, 2, 3].map((leaveCount) => ({ leaveCount, block: null })),
    });
  });

  it("bridges는 겹치지 않고 최대 20개다", () => {
    const r = planBridges({ leaveDays: 30, deadline: "2027-09-21" }, TODAY_FIX, HOL_B);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.bridges.length).toBeLessThanOrEqual(20);
    const sorted = [...r.bridges].sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].startDate > sorted[i - 1].endDate).toBe(true);
  });

  it("잘못된 입력과 미커버 연도는 오류를 돌려준다", () => {
    expect(planBridges({ leaveDays: 0, deadline: "2026-09-30" }, TODAY_FIX, HOL_A)).toEqual({ ok: false, error: "invalid_leave_days" });
    expect(planBridges({ leaveDays: 1, deadline: TODAY_FIX }, TODAY_FIX, HOL_A)).toEqual({ ok: false, error: "invalid_deadline" });
    expect(planBridges({ leaveDays: 1, deadline: "2028-01-31" }, "2027-12-20", HOL_A)).toEqual({
      ok: false,
      error: "no_holiday_data",
      missingYears: [2028],
    });
  });
});
