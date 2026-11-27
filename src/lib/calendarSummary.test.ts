import { describe, it, expect } from "vitest";
import type { LeavePlan } from "@/lib/types";
import {
  summarizePlan,
  defaultPlanName,
  summarizeSelection,
  draftStartMonth,
  MAX_MONTH,
} from "@/lib/calendarSummary";

const plan = (name: string): LeavePlan => ({ id: name, name, leaveDates: ["2026-09-22"], createdAt: 1 });

describe("calendarSummary", () => {
  it("summarizePlan: 범위·하루·정렬", () => {
    expect(summarizePlan(["2026-09-23", "2026-09-22"])).toBe("9/22~9/23 · 연차 2일");
    expect(summarizePlan(["2026-09-22"])).toBe("9/22 · 연차 1일");
  });

  it("defaultPlanName: 겹치지 않는 번호", () => {
    expect(defaultPlanName([])).toBe("내 휴가 1");
    expect(defaultPlanName([plan("내 휴가 2"), plan("내 휴가 1")])).toBe("내 휴가 3");
    expect(defaultPlanName([plan("내 휴가 2")])).toBe("내 휴가 3");
  });

  it("summarizeSelection: 남은 연차 없음·음수", () => {
    expect(summarizeSelection({ selectedCount: 1, remainingLeave: null })).toBe(
      "남은 연차는 홈에서 입력하면 비교해 드려요",
    );
    expect(summarizeSelection({ selectedCount: 5, remainingLeave: -2 })).toBe("선택 5일 · 남은 연차 0일");
  });

  it("draftStartMonth: 범위 안으로 맞춘다", () => {
    expect(draftStartMonth({ name: "x", leaveDates: ["2026-08-03"] }, "2026-09-21")).toBe("2026-09");
    expect(draftStartMonth({ name: "x", leaveDates: ["2030-01-02"] }, "2026-09-21")).toBe(MAX_MONTH);
    expect(draftStartMonth({ name: "x", leaveDates: [] }, "2026-09-21")).toBe("2026-09");
  });
});
