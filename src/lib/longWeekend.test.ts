import { describe, it, expect } from "vitest";
import { nextLongWeekend } from "@/lib/longWeekend";

describe("nextLongWeekend", () => {
  it("공휴일 1일이 주말과 이어져 3일이 되면 후보다", () => {
    expect(nextLongWeekend("2026-09-28", { "2026-10-05": "개천절" })).toEqual({
      startDate: "2026-10-03",
      endDate: "2026-10-05",
      days: 3,
      inProgress: false,
      dday: 5,
    });
  });

  it("주말에 걸친 공휴일만으로 2일이면 후보가 아니다", () => {
    expect(nextLongWeekend("2026-09-28", { "2026-10-10": "토요 공휴일" })).toBeNull();
  });

  it("오늘이 구간 안이면 inProgress, dday null", () => {
    const r = nextLongWeekend("2026-12-26");
    expect(r).toMatchObject({ endDate: "2026-12-27", inProgress: true, dday: null });
  });

  it("먼 미래(탐색 제한 없음)의 연휴도 찾는다", () => {
    expect(nextLongWeekend("2026-01-01", { "2027-12-31": "휴일" })?.startDate).toBe("2027-12-31");
  });

  it("잘못된 오늘 값은 null", () => {
    expect(nextLongWeekend("not-a-date")).toBeNull();
  });
});
