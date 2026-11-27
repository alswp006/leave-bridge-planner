import { useNavigate } from "react-router-dom";
import { Button, Paragraph, Spacing } from "@toss/tds-mobile";
import { Card } from "./Card";
import { Amount } from "./Amount";
import { formatWon } from "@/lib/format";

/**
 * 미사용 연차수당 추정 카드.
 * dailyWage가 없으면 금액 대신 입력 유도(홈으로)를 보여준다.
 */
export function AllowanceCard({ dailyWage, days }: { dailyWage: number | null; days: number }) {
  const navigate = useNavigate();

  if (dailyWage === null) {
    return (
      <Card testId="allowance-prompt">
        <Paragraph.Text typography="t6">미사용 연차수당 추정</Paragraph.Text>
        <Spacing size={8} />
        <Paragraph.Text typography="t7" color="var(--adaptiveGrey600)">
          일 통상임금을 입력하면 연차수당을 추정해요
        </Paragraph.Text>
        <Spacing size={12} />
        <Button variant="weak" size="large" display="block" onClick={() => navigate("/")}>
          입력하러 가기
        </Button>
      </Card>
    );
  }

  return (
    <Card testId="allowance-card">
      <Paragraph.Text typography="t6">미사용 연차수당 추정</Paragraph.Text>
      <Spacing size={4} />
      <Amount value={dailyWage * days} unit="원" typography="t2" />
      <Spacing size={4} />
      <Paragraph.Text typography="t6">{`일 통상임금 ${formatWon(dailyWage)} × ${days}일`}</Paragraph.Text>
      <Spacing size={8} />
      <Paragraph.Text typography="t7" color="var(--adaptiveGrey600)">
        추정값이에요. 회사 규정·연차 사용촉진 여부에 따라 달라질 수 있어요 (근로기준법 제60조·제61조)
      </Paragraph.Text>
    </Card>
  );
}
