import { useNavigate } from "react-router-dom";
import { Button, Paragraph, Spacing } from "@toss/tds-mobile";
import { Card } from "./Card";
import { formatMD, makeDraft } from "@/lib/format";
import type { BridgeBlock, CalendarRouteState } from "@/lib/types";

/** 무료 층(BridgeCards)이 이미 보여준 추천 개수 — 목록은 그 다음부터다. */
const SHOWN_COUNT = 3;

/** 4번째 이후 전체 조합 목록. 각 행에서 바로 달력에 담을 수 있다. */
export function BridgeListCard({ bridges }: { bridges: BridgeBlock[] }) {
  const navigate = useNavigate();
  const rest = bridges.slice(SHOWN_COUNT);

  return (
    <Card testId="bridge-list-card">
      <Paragraph.Text typography="t4">전체 조합 목록</Paragraph.Text>
      <Spacing size={12} />
      {rest.length === 0 ? (
        <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
          더 찾은 조합이 없어요
        </Paragraph.Text>
      ) : (
        rest.map((block, i) => {
          const state: CalendarRouteState = { draft: makeDraft(block) };
          return (
            <div key={`${block.startDate}-${block.endDate}-${i}`} data-testid="bridge-list-row">
              {i > 0 ? <Spacing size={16} /> : null}
              <Paragraph.Text typography="st9">
                {`${formatMD(block.startDate)}~${formatMD(block.endDate)} · ${block.totalDays}일 · 연차 ${block.leaveCount}일`}
              </Paragraph.Text>
              <Spacing size={8} />
              <Button
                variant="weak"
                size="large"
                display="block"
                onClick={() => navigate("/calendar", { state })}
              >
                달력에 담기
              </Button>
            </div>
          );
        })
      )}
    </Card>
  );
}
