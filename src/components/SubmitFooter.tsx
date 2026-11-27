import type { ReactNode } from "react";
import { Button } from "@toss/tds-mobile";
import { generateHapticFeedback } from "@apps-in-toss/web-framework";

/** 성공 햅틱 — SDK는 WebView 밖에서 throw하므로 가드한다(흰 화면 방지). */
function fireSuccessHaptic() {
  try {
    Promise.resolve(generateHapticFeedback({ type: "success" })).catch(() => {});
  } catch {
    /* WebView 밖(브라우저·jsdom)에서는 무시 */
  }
}

/**
 * 하단 고정 1차 CTA — 화면 아래에 붙고 전체폭이다.
 * 하단 padding은 기기 safe area를 더해 홈 인디케이터에 가려지지 않는다.
 * 비활성이면 햅틱도 onClick도 일어나지 않는다.
 */
export function SubmitFooter({
  label,
  onClick,
  disabled,
  loading,
}: {
  label: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** 제출 중 표시 — 끝나면 호출부가 false로 되돌린다. */
  loading?: boolean;
}) {
  return (
    <div
      data-testid="submit-footer"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        minHeight: 52,
        padding: "12px 16px calc(12px + env(safe-area-inset-bottom))",
        backgroundColor: "var(--adaptiveBackground)",
      }}
    >
      <Button
        variant="fill"
        size="large"
        display="block"
        disabled={disabled}
        loading={loading}
        onClick={() => {
          if (disabled || loading) return;
          fireSuccessHaptic();
          onClick();
        }}
      >
        {label}
      </Button>
    </div>
  );
}
