/**
 * 패킷 0010 — 공통 UI 골격(ScreenScaffold · SubmitFooter · LoadingState · EmptyState).
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/components/ScreenScaffold.tsx : export { ScreenScaffold }({ children, bottom? })
 *      Top.TitleParagraph "연차징검다리"를 항상 렌더. 하단 탭 여유(padding-bottom)는 스타일로 둔다.
 *  - src/components/SubmitFooter.tsx   : export { SubmitFooter }({ label, onClick, disabled? })
 *      탭 시 generateHapticFeedback({type:"success"}) 후 onClick. 높이 ≥ 44px, 하단 padding은 calc(Npx + env(safe-area-inset-bottom)).
 *  - src/components/LoadingState.tsx   : export { LoadingState }({ rows? }) — TDS Skeleton.
 *  - src/components/EmptyState.tsx     : export { EmptyState }({ icon, text, ctaLabel?, onCtaClick? })
 *      icon은 ReactNode(Asset.ContentIcon), text는 문구, ctaLabel이 있으면 TDS Button 하나.
 *  - 위 파일 어디에도 AdSlot 없음, #RRGGBB 없음, padding/margin 인라인으로 TDS 컴포넌트를 덮지 않음(Spacing size만).
 *    (SubmitFooter 고정 영역 자체의 safe-area padding과 ScreenScaffold 본문 래퍼는 예외 — TDS 컴포넌트 style이 아님)
 */
import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
// mocks.ts를 SDK·TDS import보다 먼저 — vi.mock은 그 뒤에 import되는 모듈부터 적용된다(testing.md).
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { generateHapticFeedback } from "@apps-in-toss/web-framework";
import { Asset } from "@toss/tds-mobile";

import { ScreenScaffold } from "@/components/ScreenScaffold";
import { SubmitFooter } from "@/components/SubmitFooter";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";

mockAll();

const h = React.createElement;
const wrap = (ui: React.ReactElement) => render(h(MemoryRouter, null, ui));
const src = (name: string) =>
  readFileSync(resolve(__dirname, "../components", name), "utf8");
const FILES = ["ScreenScaffold.tsx", "SubmitFooter.tsx", "LoadingState.tsx", "EmptyState.tsx"];

describe("공통 UI 골격(ScreenScaffold·SubmitFooter·LoadingState·EmptyState)", () => {
  it("AC-1[P0]: ScreenScaffold renders 연차징검다리 title and children", () => {
    wrap(h(ScreenScaffold, null, h("p", null, "본문 내용")));
    expect(screen.getByRole("heading", { name: "연차징검다리" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { name: "연차징검다리" })).toHaveLength(1);
    expect(screen.getByText("본문 내용")).toBeInTheDocument();
  });

  it("AC-1[P0]: ScreenScaffold shows title even with empty children and renders bottom slot", () => {
    wrap(h(ScreenScaffold, { bottom: h("span", null, "하단 슬롯") }, null));
    expect(screen.getByText("연차징검다리")).toBeInTheDocument();
    expect(screen.getByText("하단 슬롯")).toBeInTheDocument();
  });

  it("AC-2[P0]: SubmitFooter shows label and fires success haptic then onClick on tap", () => {
    const onClick = vi.fn();
    wrap(h(SubmitFooter, { label: "연휴 찾기", onClick }));
    const btn = screen.getByRole("button", { name: "연휴 찾기" });
    fireEvent.click(btn);
    expect(generateHapticFeedback).toHaveBeenCalledWith({ type: "success" });
    expect(generateHapticFeedback).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("AC-2[P0]: SubmitFooter does not call onClick or haptic when disabled", () => {
    const onClick = vi.fn();
    vi.mocked(generateHapticFeedback).mockClear();
    wrap(h(SubmitFooter, { label: "연휴 찾기", onClick, disabled: true }));
    const btn = screen.getByRole("button", { name: "연휴 찾기" });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
    expect(generateHapticFeedback).not.toHaveBeenCalled();
  });

  it("AC-2[P0]: SubmitFooter style sets height >= 44px and calc(Npx + env(safe-area-inset-bottom)) bottom padding", () => {
    const code = src("SubmitFooter.tsx");
    expect(code).toMatch(/calc\(\s*\d+px\s*\+\s*env\(safe-area-inset-bottom\)\s*\)/);
    const m = code.match(/(?:minHeight|height)\s*:\s*["']?(\d+)/);
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(44);
  });

  it("AC-3[P0]: LoadingState renders skeleton rows and no ad slot", () => {
    const { container } = wrap(h(LoadingState, { rows: 4 }));
    expect(container.querySelectorAll('[data-skeleton="true"]')).toHaveLength(4);
    expect(container.querySelectorAll('[data-testid="ad-slot"], [data-ad-slot]')).toHaveLength(0);
    expect(src("LoadingState.tsx")).not.toMatch(/AdSlot|TossRewardAd/);
  });

  it("AC-3[P0]: EmptyState renders icon, text and a Button CTA that fires onCtaClick", () => {
    const onCtaClick = vi.fn();
    const { container } = wrap(
      h(EmptyState, {
        icon: h(Asset.ContentIcon, { name: "icon-calendar-check-mono", alt: "빈 일정" } as any),
        text: "저장한 계획이 아직 없어요",
        ctaLabel: "연휴 찾으러 가기",
        onCtaClick,
      }),
    );
    expect(screen.getByRole("img", { name: "빈 일정" })).toBeInTheDocument();
    expect(screen.getByText("저장한 계획이 아직 없어요")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "연휴 찾으러 가기" }));
    expect(onCtaClick).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('[data-testid="ad-slot"], [data-ad-slot]')).toHaveLength(0);
    expect(src("EmptyState.tsx")).not.toMatch(/AdSlot|TossRewardAd/);
  });

  it("AC-3[P0]: EmptyState without CTA renders no button", () => {
    wrap(h(EmptyState, { icon: h("span", null, "아이콘"), text: "비어 있어요" }));
    expect(screen.getByText("비어 있어요")).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("AC-4[P0]: sources have zero #RRGGBB literals and use Spacing instead of margin/padding overrides", () => {
    for (const f of FILES) {
      const code = src(f);
      expect(code, f).not.toMatch(/#[0-9a-fA-F]{6}\b/);
      expect(code, f).not.toMatch(/\bmargin\w*\s*:/);
    }
    // 빈/로딩 상태는 간격을 Spacing(size)으로만 만든다 — padding 인라인 금지
    expect(src("EmptyState.tsx")).toMatch(/<Spacing size=\{\d+\}/);
    expect(src("EmptyState.tsx")).not.toMatch(/\bpadding\w*\s*:/);
    expect(src("LoadingState.tsx")).not.toMatch(/\bpadding\w*\s*:/);
  });
});
