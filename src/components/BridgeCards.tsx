import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, Paragraph, Spacing } from "@toss/tds-mobile";
import { Card } from "./Card";
import { formatRange, makeDraft } from "@/lib/format";
import { safeLogImpression, safeRequestReviewOnce } from "@/lib/native";
import type { BridgeBlock, CalendarRouteState } from "@/lib/types";

const TOP_COUNT = 3;

/** 연차 1일당 쉬는 일수 — 소수 첫째 자리까지('3', '2.5'). */
function formatEfficiency(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function subline(block: BridgeBlock): string {
  const names = block.holidayNames.join(", ");
  const eff = `효율 ${formatEfficiency(block.efficiency)}배`;
  return names ? `${names} · ${eff}` : eff;
}

/**
 * 추천 징검다리 상위 3개 카드.
 * 결과가 보이는 순간(마운트) 노출 로그 → 리뷰 요청을 한 번만 보낸다(ref 가드 — StrictMode 이중 effect·재렌더 무관).
 */
export function BridgeCards({ bridges }: { bridges: BridgeBlock[] }) {
  const navigate = useNavigate();
  const top = bridges.slice(0, TOP_COUNT);
  const reported = useRef(false);
  const hasCards = top.length > 0;

  useEffect(() => {
    if (!hasCards || reported.current) return;
    reported.current = true;
    safeLogImpression("bridge_top3_result");
    safeRequestReviewOnce();
  }, [hasCards]);

  return (
    <>
      {top.map((block, i) => {
        const state: CalendarRouteState = { draft: makeDraft(block) };
        return (
          <div key={`${block.startDate}-${block.endDate}-${i}`}>
            {i > 0 ? <Spacing size={12} /> : null}
            <Card testId="bridge-card">
              <Badge size="small" variant="weak" color="blue">
                {`추천 ${i + 1}`}
              </Badge>
              <Spacing size={8} />
              <Paragraph.Text typography="st8">
                {`${formatRange(block.startDate, block.endDate)} · 총 ${block.totalDays}일 · 연차 ${block.leaveCount}일`}
              </Paragraph.Text>
              <Spacing size={4} />
              <Paragraph.Text typography="t7" color="var(--adaptiveGrey600)">
                {subline(block)}
              </Paragraph.Text>
              <Spacing size={12} />
              <Button
                variant="weak"
                size="large"
                display="block"
                onClick={() => navigate("/calendar", { state })}
              >
                달력에 담기
              </Button>
            </Card>
          </div>
        );
      })}
    </>
  );
}
