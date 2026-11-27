import { describe, it, expect } from "vitest";
import { validateDraft, findConflict, countPlannedLeave } from "@/lib/storage/planValidation";
import type { LeavePlan } from "@/lib/types";

const P: LeavePlan = { id: "p1", name: "추석 연휴", leaveDates: ["2026-09-22"], createdAt: 1 };

describe("planValidation", () => {
  it("이름·날짜 오류 문구", () => {
    expect(validateDraft({ name: " ", leaveDates: ["2026-12-24"] }, [], { mode: "add" })).toEqual({
      ok: false,
      error: "계획 이름을 입력해주세요",
    });
    expect(validateDraft({ name: "휴가", leaveDates: ["2026-02-30"] }, [], { mode: "add" })).toEqual({
      ok: false,
      error: "연차 사용일 형식이 올바르지 않아요",
    });
  });

  it("충돌은 excludeId로 자기 자신을 제외한다", () => {
    expect(findConflict("2026-09-22", [P])?.id).toBe("p1");
    expect(findConflict("2026-09-22", [P], "p1")).toBeUndefined();
    expect(validateDraft({ name: "새", leaveDates: ["2026-09-22"] }, [P], { mode: "add" })).toEqual({
      ok: false,
      error: "이미 '추석 연휴' 계획에 포함된 날이에요",
    });
  });

  it("countPlannedLeave는 주말·공휴일을 제외하고 중복을 한 번만 센다", () => {
    const plans: LeavePlan[] = [
      { ...P, leaveDates: ["2026-09-22", "2026-09-26"] },
      { ...P, id: "p2", leaveDates: ["2026-09-22", "2026-10-01"] },
    ];
    expect(countPlannedLeave(plans, { "2026-09-26": "공휴일" })).toBe(2);
  });
});
