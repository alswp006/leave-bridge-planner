/**
 * 패킷 0003 — 번들 공휴일 데이터(data/holidays.ts) + 조회(lib/holidays.ts) + 원문 대조 게이트(data/holidays.source.ts).
 *
 * 순수 로직 테스트다. 렌더하지 않으므로 TDS·react-router·AppState 목은 걸지 않는다.
 * 기대 날짜 요일: 2026-09-21 월, 09-26 토, 09-27 일, 09-28 월 (달력 기준).
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/data/holidays.ts        → export const HOLIDAY_DATA: HolidayYearData[]   (번들 원본, year 2026·2027)
 *  - src/data/holidays.source.ts → export const HOLIDAY_SOURCE: HolidayYearData[] (공식 원문 대조본)
 *  - src/lib/holidays.ts         → getHolidays(year), getHolidayName(date), isOffDay(date, map = HOLIDAY_MAP),
 *                                   HOLIDAY_MAP: Record<ISODate,string>, getMissingYears(start, end)
 */
import { describe, it, expect } from "vitest";
import {
  getHolidays,
  getHolidayName,
  isOffDay,
  HOLIDAY_MAP,
  getMissingYears,
} from "@/lib/holidays";
import { HOLIDAY_DATA } from "@/data/holidays";
import { HOLIDAY_SOURCE } from "@/data/holidays.source";
import type { Holiday, HolidayYearData } from "@/lib/types";

/** 연도별 (date, name) 쌍을 날짜순으로 평탄화한다 — 두 데이터 비교용 */
function flatten(data: HolidayYearData[]): Array<{ year: number; date: string; name: string; isSubstitute: boolean }> {
  return data
    .flatMap((y) => y.holidays.map((h: Holiday) => ({ year: y.year, date: h.date, name: h.name, isSubstitute: h.isSubstitute })))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

describe("번들 공휴일 데이터 + 조회 + 원문 대조 게이트", () => {
  it("AC-1[P0]: isOffDay는 빈 맵에서도 토·일을 쉬는 날로 보고 월요일은 근무일로 본다", () => {
    // 2026-09-26 토, 09-27 일, 09-28 월
    expect(isOffDay("2026-09-26", {})).toBe(true);
    expect(isOffDay("2026-09-27", {})).toBe(true);
    expect(isOffDay("2026-09-28", {})).toBe(false);
  });

  it("AC-2[P0]: 번들 데이터로 2026-12-25는 쉬는 날이고 이름은 '성탄절'이다", () => {
    expect(isOffDay("2026-12-25")).toBe(true);
    expect(getHolidayName("2026-12-25")).toBe("성탄절");
    expect(HOLIDAY_MAP["2026-12-25"]).toBe("성탄절");
  });

  it("AC-3[P0]: 번들 year는 [2026, 2027]이고 각 date는 그 year에 속하며 중복 date가 없고 1월 1일 두 건을 포함한다", () => {
    const years = HOLIDAY_DATA.map((y) => y.year);
    expect(years).toEqual([2026, 2027]);

    for (const y of HOLIDAY_DATA) {
      for (const h of y.holidays) {
        expect(h.date.startsWith(`${y.year}-`)).toBe(true);
      }
    }

    const allDates = HOLIDAY_DATA.flatMap((y) => y.holidays.map((h) => h.date));
    expect(new Set(allDates).size).toBe(allDates.length);

    expect(allDates).toContain("2026-01-01");
    expect(allDates).toContain("2027-01-01");
    expect(getHolidays(2026).some((h) => h.date === "2026-01-01")).toBe(true);
    expect(getHolidays(2027).some((h) => h.date === "2027-01-01")).toBe(true);
  });

  it("AC-4[W][P1]: getMissingYears는 미커버 연도 [2028]을 돌려주고, 번들에 없는 2025는 getHolidays에서 []다", () => {
    const missing = getMissingYears("2027-12-25", "2028-01-10");
    expect(missing).toEqual([2028]);
    expect(missing.length).toBe(1);

    const none = getHolidays(2025);
    expect(none).toEqual([]);
    expect(none.length).toBe(0);
  });

  it("AC-5[P0]: 번들(holidays.ts)과 원문 대조본(holidays.source.ts)은 연도·날짜·이름이 정확히 같다", () => {
    // holidays.verify.test.ts가 같은 조건을 검사한다. 여기서는 두 원본이 실제로 일치하는지 직접 확인한다.
    expect(HOLIDAY_SOURCE.map((y) => y.year)).toEqual(HOLIDAY_DATA.map((y) => y.year));

    const bundled = flatten(HOLIDAY_DATA);
    const source = flatten(HOLIDAY_SOURCE);
    expect(bundled.length).toBeGreaterThan(0);
    expect(source).toEqual(bundled);
  });
});
