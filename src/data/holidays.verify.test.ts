import { describe, it, expect } from "vitest";
import { HOLIDAY_DATA } from "@/data/holidays";
import { HOLIDAY_SOURCE } from "@/data/holidays.source";

function rows(data: typeof HOLIDAY_DATA) {
  return data
    .flatMap((y) => y.holidays.map((h) => ({ year: y.year, ...h })))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

describe("공휴일 번들 ↔ 원문 대조본", () => {
  it("연도 목록이 같다", () => {
    expect(HOLIDAY_DATA.map((y) => y.year)).toEqual(HOLIDAY_SOURCE.map((y) => y.year));
  });

  it("날짜·이름·대체 여부가 한 건도 다르지 않다", () => {
    expect(rows(HOLIDAY_DATA)).toEqual(rows(HOLIDAY_SOURCE));
  });

  it("대조본 안에서도 날짜가 해당 연도에 속하고 중복이 없다", () => {
    const dates = HOLIDAY_SOURCE.flatMap((y) => y.holidays.map((h) => h.date));
    expect(new Set(dates).size).toBe(dates.length);
    for (const y of HOLIDAY_SOURCE) for (const h of y.holidays) expect(h.date.startsWith(`${y.year}-`)).toBe(true);
  });
});
