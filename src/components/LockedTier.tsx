import { CompareCard } from "./CompareCard";
import { BridgeListCard } from "./BridgeListCard";
import type { BridgeBlock, LeaveCountRow } from "@/lib/types";

/** 결과 잠금 층 — 연차 일수별 비교 + 전체 조합 목록. 광고 게이트는 이 바깥(ResultLockedSection)이 씌운다. */
export function LockedTier({
  bridges,
  byLeaveCount,
}: {
  bridges: BridgeBlock[];
  byLeaveCount: LeaveCountRow[];
}) {
  return (
    <div data-testid="locked-tier" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <CompareCard rows={byLeaveCount} />
      <BridgeListCard bridges={bridges} />
    </div>
  );
}
