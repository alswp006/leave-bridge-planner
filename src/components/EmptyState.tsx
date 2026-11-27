import type { ReactNode } from "react";
import { Button, Paragraph, Spacing } from "@toss/tds-mobile";

/**
 * 빈 상태 — 아이콘 + 문구 + (선택) 보조 CTA 하나. 광고는 두지 않는다.
 * 위아래 여백은 Spacing으로만 만든다.
 */
export function EmptyState({
  icon,
  text,
  ctaLabel,
  onCtaClick,
}: {
  /** Asset.ContentIcon 등 */
  icon: ReactNode;
  text: ReactNode;
  /** 있으면 weak Button 하나를 그린다 */
  ctaLabel?: string;
  onCtaClick?: () => void;
}) {
  return (
    <div
      data-testid="empty-state"
      style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}
    >
      <Spacing size={48} />
      {icon}
      <Spacing size={12} />
      <Paragraph.Text typography="t5">{text}</Paragraph.Text>
      {ctaLabel ? (
        <>
          <Spacing size={20} />
          <Button variant="weak" size="medium" onClick={onCtaClick}>
            {ctaLabel}
          </Button>
        </>
      ) : null}
      <Spacing size={48} />
    </div>
  );
}
