import { describe, it, expect, afterEach } from "vitest";
import { parseISODate, getToday, __setClock, addDays, diffDays, weekdayIndex, isWeekend } from "@/lib/date";

afterEach(() => __setClock(null));

describe("date", () => {
  it("parseISODate: 잘못된 입력은 null, 윤일은 허용", () => {
    expect(parseISODate("2026-02-30")).toBeNull();
    expect(parseISODate("2026-9-1")).toBeNull();
    expect(parseISODate("abc")).toBeNull();
    expect(parseISODate(undefined)).toBeNull();
    expect(parseISODate("2026-02-29")).toBeNull();
    expect(parseISODate("2028-02-29")).toBe("2028-02-29");
  });

  it("getToday: 자정 직전·직후에도 로컬 날짜를 쓴다", () => {
    __setClock(() => new Date(2026, 10, 28, 23, 30));
    expect(getToday()).toBe("2026-11-28");
    __setClock(() => new Date(2026, 10, 29, 0, 0));
    expect(getToday()).toBe("2026-11-29");
    __setClock(() => new Date(2026, 0, 1, 0, 5));
    expect(getToday()).toBe("2026-01-01");
  });

  it("addDays·diffDays: 달·연·윤년 경계", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(diffDays("2026-09-21", "2026-09-24")).toBe(3);
    expect(diffDays("2026-09-24", "2026-09-21")).toBe(-3);
    expect(diffDays("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("weekdayIndex·isWeekend", () => {
    expect(weekdayIndex("2026-09-21")).toBe(1);
    expect(weekdayIndex("2026-09-27")).toBe(0);
    expect(isWeekend("2026-09-26")).toBe(true);
    expect(isWeekend("2026-09-22")).toBe(false);
  });
});
