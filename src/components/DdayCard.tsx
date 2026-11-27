import { useState } from "react";
import { Badge, Paragraph, Spacing } from "@toss/tds-mobile";
import { Card } from "@/components/Card";
import { getToday } from "@/lib/date";
import { formatMD } from "@/lib/format";
import { nextLongWeekend } from "@/lib/longWeekend";

/**
 * 다음 연휴 D-day 카드 — 연휴 있음 / 연휴 중 / 정보 없음 3분기.
 * 라벨 끝의 공백은 카드 전체 텍스트가 "다음 연휴 D-27"처럼 읽히게 하는 것이다.
 */
export function DdayCard() {
  const [next] = useState(() => nextLongWeekend(getToday()));

  if (!next) {
    return (
      <Card testId="dday-card">
        <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
          {"다음 연휴 "}
        </Paragraph.Text>
        <Paragraph.Text typography="t5">정보가 아직 없어요</Paragraph.Text>
      </Card>
    );
  }

  const range = `${formatMD(next.startDate)}~${formatMD(next.endDate)} · ${next.days}일`;

  if (next.inProgress) {
    return (
      <Card testId="dday-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
            {"이번 연휴 "}
          </Paragraph.Text>
          <Badge size="small" variant="weak" color="blue">
            연휴 중
          </Badge>
        </div>
        <Spacing size={4} />
        <Paragraph.Text typography="t3">{`${formatMD(next.endDate)}까지`}</Paragraph.Text>
        <Spacing size={4} />
        <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
          {range}
        </Paragraph.Text>
      </Card>
    );
  }

  return (
    <Card testId="dday-card">
      <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
        {"다음 연휴 "}
      </Paragraph.Text>
      <Spacing size={4} />
      <Paragraph.Text typography="t3">{`D-${next.dday}`}</Paragraph.Text>
      <Spacing size={4} />
      <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
        {range}
      </Paragraph.Text>
    </Card>
  );
}
