import type { BridgeBlock, ISODate, LeaveCountRow, PlanResult } from "@/lib/types";
import { addDays, parseISODate } from "@/lib/date";
import { getMissingYears } from "@/lib/holidays";
import { findCandidates } from "./candidates";

const MAX_BRIDGES = 20;
const MAX_LEAVE_DAYS = 30;

/**
 * 징검다리 조합 계산. today는 항상 인자로 받는다(getToday를 부르지 않는다).
 * 창은 today+1 ~ deadline(양끝 포함).
 */
export function planBridges(
  input: { leaveDays: number; deadline: ISODate },
  today: ISODate,
  holidays: Record<ISODate, string>,
): PlanResult {
  const { leaveDays } = input;
  if (
    typeof leaveDays !== "number" ||
    !Number.isInteger(leaveDays) ||
    leaveDays < 1 ||
    leaveDays > MAX_LEAVE_DAYS
  ) {
    return { ok: false, error: "invalid_leave_days" };
  }

  const deadline = parseISODate(input.deadline);
  const base = parseISODate(today);
  if (!deadline || !base || deadline <= base) {
    return { ok: false, error: "invalid_deadline" };
  }

  const missingYears = getMissingYears(addDays(base, 1), deadline);
  if (missingYears.length > 0) {
    return { ok: false, error: "no_holiday_data", missingYears };
  }

  const candidates = findCandidates(leaveDays, base, deadline, holidays);

  const bridges: BridgeBlock[] = [];
  for (const c of candidates) {
    if (bridges.length >= MAX_BRIDGES) break;
    const overlaps = bridges.some((b) => c.startDate <= b.endDate && c.endDate >= b.startDate);
    if (!overlaps) bridges.push(c);
  }

  // candidates는 L 내림차순·k 오름차순·시작일 오름차순이라 k별 첫 항목이 L 최대·시작일 최소다
  const byLeaveCount: LeaveCountRow[] = [];
  for (let k = 1; k <= leaveDays; k++) {
    byLeaveCount.push({ leaveCount: k, block: candidates.find((c) => c.leaveCount === k) ?? null });
  }

  return { ok: true, bridges, byLeaveCount };
}
