import type { BridgeBlock, ISODate } from "@/lib/types";
import { addDays, diffDays, isWeekend } from "@/lib/date";

/**
 * 징검다리 후보 구간 전체를 정렬해서 돌려준다(순수 함수 — 시계·저장소·네트워크 없음).
 *
 * 후보 [s,e]는 6규칙을 모두 만족한다.
 *  1) 구간 내 근무일 수 k(=연차)가 1 ≤ k ≤ leaveDays
 *  2) 길이 L ≥ 3 이고 L > k
 *  3) s-1이 창 안이면 근무일
 *  4) e+1이 창 안이면 근무일
 *  5) 창 밖 날짜는 3·4의 검사에서 근무일로 간주
 *  6) 구간 전체가 창(today+1 ~ deadline, 양끝 포함) 안
 * 정렬: L 내림차순 → k 오름차순 → 시작일 오름차순.
 */
export function findCandidates(
  leaveDays: number,
  today: ISODate,
  deadline: ISODate,
  holidays: Record<ISODate, string>,
): BridgeBlock[] {
  const first = addDays(today, 1);
  const n = diffDays(first, deadline) + 1;
  if (n < 3 || leaveDays < 1) return [];

  const dates: ISODate[] = [];
  const off: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(first, i);
    dates.push(d);
    off.push(isWeekend(d) || Object.prototype.hasOwnProperty.call(holidays, d));
  }

  // work[i] = dates[0..i) 중 근무일 수
  const work: number[] = [0];
  for (let i = 0; i < n; i++) work.push(work[i] + (off[i] ? 0 : 1));

  const out: BridgeBlock[] = [];
  for (let s = 0; s < n; s++) {
    if (s > 0 && off[s - 1]) continue;
    for (let e = s + 2; e < n; e++) {
      const k = work[e + 1] - work[s];
      if (k > leaveDays) break;
      if (e < n - 1 && off[e + 1]) continue;
      const len = e - s + 1;
      if (k < 1 || len <= k) continue;

      const leaveDates: ISODate[] = [];
      const names: string[] = [];
      for (let i = s; i <= e; i++) {
        if (!off[i]) leaveDates.push(dates[i]);
        else if (Object.prototype.hasOwnProperty.call(holidays, dates[i])) {
          const name = holidays[dates[i]];
          if (!names.includes(name)) names.push(name);
        }
      }
      out.push({
        startDate: dates[s],
        endDate: dates[e],
        totalDays: len,
        leaveCount: k,
        leaveDates,
        efficiency: Math.round((len / k) * 10) / 10,
        holidayNames: names,
      });
    }
  }

  out.sort(
    (a, b) =>
      b.totalDays - a.totalDays ||
      a.leaveCount - b.leaveCount ||
      (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0),
  );
  return out;
}
