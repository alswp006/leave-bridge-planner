import { ListRow, Paragraph, Spacing } from "@toss/tds-mobile";
import { usePlans } from "@/state/PlansContext";
import { HOLIDAY_MAP } from "@/lib/holidays";
import { countPlannedLeave } from "@/lib/storage/planValidation";
import { formatMD, formatRange } from "@/lib/format";
import type { ISODate, LeavePlan } from "@/lib/types";

/** 계획의 날짜 범위 — 하루면 '9/22(화)', 여러 날이면 '9/22(화) ~ 9/23(수)'. */
function planRange(plan: LeavePlan): string {
  const first = plan.leaveDates[0];
  const last = plan.leaveDates[plan.leaveDates.length - 1];
  return first === last ? formatMD(first) : formatRange(first, last);
}

/**
 * 저장한 휴가 계획을 이름별 한 줄로 보여주고, 입력한 연차 대비 남은 일수를 한 줄로 요약한다.
 * 계획이 없으면 섹션 전체를 그리지 않는다. 일수는 countPlannedLeave로만 센다(쉬는 날 제외·중복 1회).
 */
export function MyPlans({
  leaveDays,
  holidays = HOLIDAY_MAP,
}: {
  leaveDays: number;
  holidays?: Record<ISODate, string>;
}) {
  const { plans } = usePlans();
  if (plans.length === 0) return null;

  const total = countPlannedLeave(plans, holidays);
  const summary =
    total <= leaveDays
      ? `계획 반영 후 남은 연차 ${leaveDays - total}일`
      : `남은 연차 ${leaveDays}일보다 ${total - leaveDays}일 많아요`;

  return (
    <section data-testid="my-plans">
      <Paragraph.Text typography="t4">내 계획</Paragraph.Text>
      <Spacing size={4} />
      {plans.map((plan) => (
        <ListRow
          key={plan.id}
          data-testid="plan-row"
          contents={
            <ListRow.Texts
              type="2RowTypeA"
              top={`${plan.name} · 연차 ${countPlannedLeave([plan], holidays)}일`}
              bottom={planRange(plan)}
            />
          }
        />
      ))}
      <Spacing size={8} />
      <Paragraph.Text typography="t6">{summary}</Paragraph.Text>
    </section>
  );
}
