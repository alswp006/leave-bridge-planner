import { Asset } from "@toss/tds-mobile";
import { SummaryHero } from "./SummaryHero";
import { BridgeCards } from "./BridgeCards";
import { AllowanceCard } from "./AllowanceCard";
import { MyPlans } from "./MyPlans";
import { ResultActions } from "./ResultActions";
import { EmptyState } from "./EmptyState";
import type { BridgeBlock, PlannerInput } from "@/lib/types";

const DEFAULT_EMPTY_MESSAGE = "붙여 쓸 수 있는 연휴가 없어요";

/**
 * 결과 무료 층 — 히어로 → 추천 카드 → 연차수당 → 내 계획 → 액션.
 * 잠금 층·광고는 이 안에 두지 않는다(결과 화면이 따로 이어 붙인다).
 * bridges가 비면 히어로·카드 대신 빈 상태를 보이고, 수당 카드와 내 계획은 그대로 둔다.
 */
export function FreeTier({
  input,
  bridges,
  emptyMessage,
}: {
  input: PlannerInput;
  bridges: BridgeBlock[];
  emptyMessage?: string;
}) {
  const hasBridges = bridges.length > 0;
  const maxDays = hasBridges ? Math.max(...bridges.map((b) => b.totalDays)) : 0;

  return (
    <div data-testid="free-tier" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {hasBridges ? (
        <>
          <SummaryHero maxDays={maxDays} />
          <div>
            <BridgeCards bridges={bridges} />
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Asset.ContentIcon name="iconStarRegular" alt="" style={{ width: 48, height: 48 }} />}
          text={emptyMessage ?? DEFAULT_EMPTY_MESSAGE}
        />
      )}
      <AllowanceCard dailyWage={input.dailyWage} days={input.leaveDays} />
      <MyPlans leaveDays={input.leaveDays} />
      <ResultActions />
    </div>
  );
}
