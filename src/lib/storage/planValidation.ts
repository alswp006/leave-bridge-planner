import type { ISODate, LeavePlan, LeavePlanDraft } from "@/lib/types";
import { isWeekend, parseISODate } from "@/lib/date";

export const MAX_PLANS = 20;
export const PLAN_NAME_MAX = 20;

export type ValidateOptions = { mode: "add" | "update"; excludeId?: string };
export type ValidateResult = { ok: true; normalized: LeavePlanDraft } | { ok: false; error: string };

/** date를 가진 계획(excludeId 제외). 없으면 undefined */
export function findConflict(date: ISODate, plans: LeavePlan[], excludeId?: string): LeavePlan | undefined {
  return plans.find((p) => p.id !== excludeId && p.leaveDates.includes(date));
}

/** 초안 검증. 저장소는 읽지 않고 목록을 인자로 받는다. 통과하면 정리된 초안을 돌려준다 */
export function validateDraft(draft: LeavePlanDraft, existingPlans: LeavePlan[], opts: ValidateOptions): ValidateResult {
  const name = typeof draft.name === "string" ? draft.name.trim() : "";
  if (name.length < 1) return { ok: false, error: "계획 이름을 입력해주세요" };
  if (name.length > PLAN_NAME_MAX) return { ok: false, error: "계획 이름은 20자 이내로 입력해주세요" };

  const rawDates: unknown[] = Array.isArray(draft.leaveDates) ? draft.leaveDates : [];
  if (rawDates.length < 1) return { ok: false, error: "연차 사용일을 1일 이상 선택해주세요" };

  const dates = new Set<ISODate>();
  for (const d of rawDates) {
    const iso = parseISODate(d);
    if (!iso) return { ok: false, error: "연차 사용일 형식이 올바르지 않아요" };
    dates.add(iso);
  }
  const leaveDates = [...dates].sort();

  if (opts.mode === "add" && existingPlans.length >= MAX_PLANS) {
    return { ok: false, error: "계획은 최대 20개까지 저장할 수 있어요" };
  }

  for (const date of leaveDates) {
    const conflict = findConflict(date, existingPlans, opts.excludeId);
    if (conflict) return { ok: false, error: `이미 '${conflict.name}' 계획에 포함된 날이에요` };
  }

  return { ok: true, normalized: { name, leaveDates } };
}

/** 계획들에 담긴 연차 중 실제로 연차가 드는 날(평일·비공휴일) 수. 같은 날은 한 번만 센다 */
export function countPlannedLeave(plans: LeavePlan[], holidays: Record<ISODate, string>): number {
  const counted = new Set<ISODate>();
  for (const plan of plans) {
    for (const date of plan.leaveDates) {
      if (isWeekend(date) || holidays[date] !== undefined) continue;
      counted.add(date);
    }
  }
  return counted.size;
}
