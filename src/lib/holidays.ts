import { HOLIDAY_DATA } from "@/data/holidays";
import type { Holiday, ISODate } from "@/lib/types";
import { weekdayIndex } from "@/lib/date";

/** 번들 공휴일 맵. 날짜 → 이름. 모듈 로드 시 한 번 만든다. */
export const HOLIDAY_MAP: Record<ISODate, string> = Object.fromEntries(
  HOLIDAY_DATA.flatMap((y) => y.holidays.map((h) => [h.date, h.name] as const)),
);

/** 해당 연도의 번들 공휴일. 번들에 없는 연도는 빈 배열. */
export function getHolidays(year: number): Holiday[] {
  const found = HOLIDAY_DATA.find((y) => y.year === year);
  return found ? found.holidays.map((h) => ({ ...h })) : [];
}

/** 번들 공휴일 이름. 공휴일이 아니면 undefined. */
export function getHolidayName(date: ISODate): string | undefined {
  return Object.prototype.hasOwnProperty.call(HOLIDAY_MAP, date) ? HOLIDAY_MAP[date] : undefined;
}

/** 토·일이거나 맵에 있는 날이면 쉬는 날. */
export function isOffDay(date: ISODate, map: Record<ISODate, string> = HOLIDAY_MAP): boolean {
  const w = weekdayIndex(date);
  if (w === 0 || w === 6) return true;
  return Object.prototype.hasOwnProperty.call(map, date);
}

/** start~end(포함)가 걸치는 연도 중 번들에 없는 연도. 오름차순, 예외 없음. */
export function getMissingYears(start: ISODate, end: ISODate): number[] {
  const sy = Number(start.slice(0, 4));
  const ey = Number(end.slice(0, 4));
  if (!Number.isInteger(sy) || !Number.isInteger(ey) || ey < sy) return [];
  const covered = new Set(HOLIDAY_DATA.map((y) => y.year));
  const missing: number[] = [];
  for (let y = sy; y <= ey; y++) if (!covered.has(y)) missing.push(y);
  return missing;
}
