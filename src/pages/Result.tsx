import { ScreenScaffold } from "@/components/ScreenScaffold";
import { LoadingState } from "@/components/LoadingState";
import { FreeTier } from "@/components/FreeTier";
import { ResultLockedSection } from "@/components/ResultLockedSection";
import { PlansProvider } from "@/state/PlansContext";
import { useResultInput } from "@/state/useResultInput";
import { useBridgePlan } from "@/state/useBridgePlan";
import { HOLIDAY_MAP } from "@/lib/holidays";
import type { PlannerInput } from "@/lib/types";

const NO_DATA_MESSAGE = "공휴일 데이터가 아직 갱신되지 않았어요";

function ResultBody({ input }: { input: PlannerInput }) {
  const plan = useBridgePlan(input, HOLIDAY_MAP);
  if (!plan) return <LoadingState />;

  // 계산 실패·빈 조합에는 잠금 층도 광고도 두지 않는다
  const bridges = plan.ok ? plan.bridges : [];
  const emptyMessage = !plan.ok && plan.error === "no_holiday_data" ? NO_DATA_MESSAGE : undefined;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <FreeTier input={input} bridges={bridges} emptyMessage={emptyMessage} />
      {plan.ok && bridges.length > 0 ? (
        <ResultLockedSection bridges={bridges} byLeaveCount={plan.byLeaveCount} />
      ) : null}
    </div>
  );
}

export default function Result() {
  const resolved = useResultInput();

  return (
    <ScreenScaffold>
      {resolved.status === "ready" ? (
        <PlansProvider>
          <ResultBody input={resolved.input} />
        </PlansProvider>
      ) : (
        <LoadingState />
      )}
    </ScreenScaffold>
  );
}
