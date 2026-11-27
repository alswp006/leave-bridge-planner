import type { BridgeBlock, ISODate, LeavePlanDraft } from "@/lib/types";
import { weekdayIndex } from "@/lib/date";

const WEEKDAYS = "일월화수목금토";

function monthDay(iso: ISODate): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}`;
}

/** '9/22(화)' */
export function formatMD(iso: ISODate): string {
  return `${monthDay(iso)}(${WEEKDAYS.charAt(weekdayIndex(iso))})`;
}

/** '9/22(화) ~ 9/27(일)' */
export function formatRange(startDate: ISODate, endDate: ISODate): string {
  return `${formatMD(startDate)} ~ ${formatMD(endDate)}`;
}

/** '1,234,000원' */
export function formatWon(amount: number): string {
  return `${new Intl.NumberFormat("ko-KR").format(Math.round(amount))}원`;
}

/** BridgeBlock → 저장 전 휴가 계획 초안. 이름은 '9/22~9/27 휴가'(요일 없음) */
export function makeDraft(block: BridgeBlock): LeavePlanDraft {
  return {
    name: `${monthDay(block.startDate)}~${monthDay(block.endDate)} 휴가`,
    leaveDates: block.leaveDates,
  };
}
