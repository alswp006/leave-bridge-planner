import type { ISODate, LeavePlan, LeavePlanDraft } from "@/lib/types";

/** 달 표기 'YYYY-MM' */
export type MonthKey = string;

/** 계획 달력에서 넘길 수 있는 마지막 달 */
export const MAX_MONTH: MonthKey = "2027-12";

const NO_INPUT_SUMMARY = "남은 연차는 홈에서 입력하면 비교해 드려요";

function monthDay(iso: ISODate): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}`;
}

/** 'YYYY-MM-DD' → 'YYYY-MM' */
export function monthOf(iso: ISODate): MonthKey {
  return iso.slice(0, 7);
}

/** 계획 한 줄 요약. 예: '9/22~9/23 · 연차 2일'(하루면 '9/22 · 연차 1일') */
export function summarizePlan(leaveDates: ISODate[]): string {
  const sorted = [...new Set(leaveDates)].sort();
  if (sorted.length === 0) return "연차 0일";
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const range = first === last ? monthDay(first) : `${monthDay(first)}~${monthDay(last)}`;
  return `${range} · 연차 ${sorted.length}일`;
}

/** 새 계획의 기본 이름 '내 휴가 N' — 이미 쓰는 이름과 겹치지 않는 가장 작은 N(계획 수 + 1부터) */
export function defaultPlanName(plans: LeavePlan[]): string {
  const names = new Set(plans.map((p) => p.name));
  let n = plans.length + 1;
  while (names.has(`내 휴가 ${n}`)) n += 1;
  return `내 휴가 ${n}`;
}

/** 선택 요약. remainingLeave는 계획 반영 후 남은 연차이고, 홈 입력이 없으면 null */
export function summarizeSelection(args: { selectedCount: number; remainingLeave: number | null }): string {
  if (args.remainingLeave === null) return NO_INPUT_SUMMARY;
  return `선택 ${args.selectedCount}일 · 남은 연차 ${Math.max(0, args.remainingLeave)}일`;
}

/** 달력을 처음 열 달. 초안의 가장 이른 날이 있는 달, 없으면 오늘의 달(범위 밖이면 범위 안으로) */
export function draftStartMonth(draft: LeavePlanDraft | undefined, today: ISODate): MonthKey {
  const todayMonth = monthOf(today);
  const dates = draft && Array.isArray(draft.leaveDates) ? [...draft.leaveDates].sort() : [];
  const first = dates[0];
  const month = first ? monthOf(first) : todayMonth;
  if (month < todayMonth) return todayMonth;
  if (month > MAX_MONTH) return MAX_MONTH;
  return month;
}
