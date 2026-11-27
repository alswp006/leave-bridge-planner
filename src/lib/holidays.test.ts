import { describe, it, expect } from "vitest";
import { getHolidays, getHolidayName, isOffDay, HOLIDAY_MAP, getMissingYears } from "@/lib/holidays";
import { weekdayIndex } from "@/lib/date";

describe("holidays 조회", () => {
  it("빈 맵에서 토·일은 쉬는 날, 월은 근무일", () => {
    expect(isOffDay("2026-09-26", {})).toBe(true);
    expect(isOffDay("2026-09-27", {})).toBe(true);
    expect(isOffDay("2026-09-28", {})).toBe(false);
  });

  it("번들 공휴일 판별과 이름", () => {
    expect(isOffDay("2026-12-25")).toBe(true);
    expect(getHolidayName("2026-12-25")).toBe("성탄절");
    expect(getHolidayName("2026-12-24")).toBeUndefined();
  });

  it("대체공휴일은 isSubstitute=true이고 평일이다", () => {
    const subs = [...getHolidays(2026), ...getHolidays(2027)].filter((h) => h.isSubstitute);
    expect(subs.length).toBeGreaterThan(0);
    for (const h of subs) {
      const w = weekdayIndex(h.date);
      expect(w >= 1 && w <= 5).toBe(true);
    }
  });

  it("getHolidays는 복사본을 돌려주고 없는 연도는 []", () => {
    getHolidays(2026)[0].name = "변조";
    expect(getHolidays(2026)[0].name).not.toBe("변조");
    expect(getHolidays(2025)).toEqual([]);
  });

  it("getMissingYears", () => {
    expect(getMissingYears("2027-12-25", "2028-01-10")).toEqual([2028]);
    expect(getMissingYears("2026-01-01", "2027-12-31")).toEqual([]);
    expect(getMissingYears("2025-12-30", "2026-01-02")).toEqual([2025]);
  });

  it("HOLIDAY_MAP은 날짜→이름 맵이다", () => {
    expect(HOLIDAY_MAP["2027-01-01"]).toBe("신정");
  });
});
