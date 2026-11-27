import { TossRewardAd } from "./TossRewardAd";
import { AdSlot } from "./AdSlot";
import { LockedTier } from "./LockedTier";
import type { BridgeBlock, LeaveCountRow } from "@/lib/types";

/**
 * 결과 잠금 층 + 배너. 게이트(TossRewardAd)는 잠금 층만 감싼다 — 무료 층은 바깥에 둔다.
 * 광고 ID는 콘솔 발급값(VITE_*)이고, 없으면 해당 영역을 그리지 않는다(게이트는 fail-open).
 */
export function ResultLockedSection({
  bridges,
  byLeaveCount,
}: {
  bridges: BridgeBlock[];
  byLeaveCount: LeaveCountRow[];
}) {
  const slotId: string = import.meta.env.VITE_TOSS_AD_SLOT_ID ?? "";
  const adGroupId: string = import.meta.env.VITE_TOSS_AD_GROUP_ID ?? "";

  return (
    <>
      <TossRewardAd slotId={slotId}>
        <LockedTier bridges={bridges} byLeaveCount={byLeaveCount} />
      </TossRewardAd>
      {adGroupId ? (
        <div data-testid="result-ad">
          <AdSlot adGroupId={adGroupId} />
        </div>
      ) : null}
    </>
  );
}
