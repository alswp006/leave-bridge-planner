import { Paragraph, Spacing } from "@toss/tds-mobile";
import { Card } from "./Card";
import { MiniBar } from "./MiniBar";
import { formatMD } from "@/lib/format";
import type { LeaveCountRow } from "@/lib/types";

/** 막대 비율 = 구간 전체 일수 ÷ 행 중 최대 일수(소수 2자리는 MiniBar가 data-value로 맞춘다). */
function ratioOf(row: LeaveCountRow, maxDays: number): number {
  if (!row.block || maxDays <= 0) return 0;
  return row.block.totalDays / maxDays;
}

/** 연차 일수별 최적 구간 비교 — 행마다 한 줄 요약 + 길이 막대. */
export function CompareCard({ rows }: { rows: LeaveCountRow[] }) {
  const maxDays = Math.max(0, ...rows.map((r) => r.block?.totalDays ?? 0));

  return (
    <Card testId="compare-card">
      <Paragraph.Text typography="t4">연차 일수별 비교</Paragraph.Text>
      <Spacing size={12} />
      {rows.map((row, i) => {
        const block = row.block;
        return (
          <div key={row.leaveCount} data-testid="compare-row">
            {i > 0 ? <Spacing size={16} /> : null}
            {block ? (
              <Paragraph.Text typography="st9">
                {`연차 ${row.leaveCount}일 · ${formatMD(block.startDate)}~${formatMD(block.endDate)} · ${block.totalDays}일 · 효율 ${block.efficiency.toFixed(1)}배`}
              </Paragraph.Text>
            ) : (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <Paragraph.Text typography="st9">{`연차 ${row.leaveCount}일`}</Paragraph.Text>
                <Spacing size={4} />
                <Paragraph.Text typography="t7" color="var(--adaptiveGrey600)">
                  해당하는 조합이 없어요
                </Paragraph.Text>
              </div>
            )}
            <Spacing size={8} />
            <MiniBar ratio={ratioOf(row, maxDays)} testId="compare-bar" />
          </div>
        );
      })}
    </Card>
  );
}
