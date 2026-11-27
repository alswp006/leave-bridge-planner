import { Skeleton, Spacing } from "@toss/tds-mobile";

/**
 * 로딩 자리표시자 — TDS Skeleton 블록 n개. 광고는 두지 않는다(로딩 화면은 광고 금지).
 * 블록 사이 간격은 Spacing으로만 만든다.
 */
export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" data-testid="loading-state">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i}>
          {i > 0 ? <Spacing size={12} /> : null}
          <div style={{ height: 56 }}>
            <Skeleton />
          </div>
        </div>
      ))}
    </div>
  );
}
