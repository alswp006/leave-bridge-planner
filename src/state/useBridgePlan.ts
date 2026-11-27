import { useMemo } from "react";
import type { ISODate, PlanResult } from "@/lib/types";
import { getToday } from "@/lib/date";
import { planBridges } from "@/lib/planner/planBridges";

/** 입력이 null이면 null, 아니면 오늘(getToday) 기준 징검다리 계산 결과 */
export function useBridgePlan(
  input: { leaveDays: number; deadline: ISODate } | null,
  holidays: Record<ISODate, string>,
): PlanResult | null {
  const today = getToday();
  const leaveDays = input?.leaveDays;
  const deadline = input?.deadline;
  return useMemo(() => {
    if (leaveDays === undefined || deadline === undefined) return null;
    return planBridges({ leaveDays, deadline }, today, holidays);
  }, [leaveDays, deadline, today, holidays]);
}
