import type { ReactNode } from "react";
import { Spacing, Top } from "@toss/tds-mobile";
import { PageShell } from "./PageShell";

/**
 * 골든 화면 골격 — PageShell + Top('연차징검다리') + 본문(좌우 20px 패딩) + (선택)하단 슬롯.
 *
 * Pre-built (재구현 금지): 새 페이지는 이 골격으로 시작하라.
 *   <ScreenScaffold bottom={<SubmitFooter label="연휴 찾기" onClick={...} />}>
 *     ...본문...
 *   </ScreenScaffold>
 *
 * - 상단 제목은 항상 앱 이름이다. 화면마다 다른 헤더가 필요할 때만 top으로 바꿔 끼운다
 *   (뒤로가기·닫기 버튼은 토스 내비게이션 바가 제공하므로 넣지 않는다).
 * - 본문 아래에 하단 탭·SubmitFooter에 가려지지 않는 여유를 둔다.
 */
export function ScreenScaffold({
  top,
  children,
  bottom,
}: {
  top?: ReactNode;
  children?: ReactNode;
  bottom?: ReactNode;
}) {
  return (
    <PageShell style={{ paddingTop: 0 }}>
      {top ?? <Top title={<Top.TitleParagraph>연차징검다리</Top.TitleParagraph>} />}
      <div style={{ padding: "16px 20px 0" }}>
        {children}
        <Spacing size={112} />
      </div>
      {bottom}
    </PageShell>
  );
}
