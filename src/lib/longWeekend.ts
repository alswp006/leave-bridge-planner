import { HOLIDAY_MAP } from "@/lib/holidays";
import { addDays, diffDays, isWeekend, parseISODate } from "@/lib/date";
import type { ISODate, NextLongWeekend } from "@/lib/types";

/** 오늘이 연휴 안이면 inProgress true + dday null. */
export type NextLongWeekendResult = Omit<NextLongWeekend, "dday"> & { dday: number | null };

const MIN_DAYS = 3;

type Holidays = Record<ISODate, string>;

/**
 * 오늘 이후(오늘 포함) 가장 가까운 연휴.
 * 연휴 = 주말·공휴일이 이어진 구간 중 3일 이상이고 공휴일을 1일 이상 포함한 것.
 * 탐색은 공휴일 맵의 각 공휴일에서 앞뒤로 쉬는 날을 이어 붙이는 방식이라 일수 제한이 없다.
 * 후보가 없으면 null. 오늘 날짜는 호출부가 넘긴다(getToday를 부르지 않는다).
 */
export function nextLongWeekend(
  today: ISODate,
  holidays: Holidays = HOLIDAY_MAP,
): NextLongWeekendResult | null {
  if (!parseISODate(today)) return null;

  const isOff = (d: ISODate) =>
    isWeekend(d) || Object.prototype.hasOwnProperty.call(holidays, d);

  const blocks = new Map<ISODate, { startDate: ISODate; endDate: ISODate; days: number }>();
  for (const holiday of Object.keys(holidays)) {
    if (!parseISODate(holiday)) continue;
    let start = holiday;
    while (isOff(addDays(start, -1))) start = addDays(start, -1);
    let end = holiday;
    while (isOff(addDays(end, 1))) end = addDays(end, 1);
    const days = diffDays(start, end) + 1;
    if (days >= MIN_DAYS) blocks.set(start, { startDate: start, endDate: end, days });
  }

  const upcoming = [...blocks.values()]
    .filter((b) => b.endDate >= today)
    .sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
  const next = upcoming[0];
  if (!next) return null;

  const inProgress = next.startDate <= today;
  return {
    ...next,
    inProgress,
    dday: inProgress ? null : diffDays(today, next.startDate),
  };
}
