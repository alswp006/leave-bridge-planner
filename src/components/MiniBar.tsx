/**
 * 미니 진행바 — 0..1 비율을 한 줄로 시각화(상환 진행률, 비중 등). 정보 밀도용.
 *
 * Pre-built (재구현 금지): 카드/행 안에서 숫자에 맥락을 더할 때. 색은 adaptive 토큰만(다크모드 자동).
 * 막대 너비 % = data-value(소수 2자리 비율)다.
 */
export function MiniBar({
  ratio,
  height = 8,
  testId,
}: {
  /** 0..1 (범위 밖은 클램프) */
  ratio: number;
  height?: number;
  testId?: string;
}) {
  const clamped = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
  const pct = clamped * 100;
  return (
    <div
      data-testid={testId}
      data-value={clamped.toFixed(2)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{
        display: "flex",
        width: "100%",
        height,
        borderRadius: height,
        backgroundColor: "var(--adaptiveGrey100)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: "100%",
          borderRadius: height,
          backgroundColor: "var(--adaptiveBlue500)",
        }}
      />
    </div>
  );
}
