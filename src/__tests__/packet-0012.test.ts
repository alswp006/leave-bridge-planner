/**
 * 패킷 0012 — 결과 무료 층 컴포넌트.
 *
 * 구현 쪽 이름(코더가 맞출 것, 모두 named export):
 *  - SummaryHero({ maxDays: number })            testId "summary-hero" → '최대 6일 연속 휴가'
 *  - BridgeCards({ bridges: BridgeBlock[] })     상위 3개만, Card testId "bridge-card", Badge '추천 N',
 *      '달력에 담기' → navigate('/calendar', { state: { draft: makeDraft(block) } }),
 *      마운트 effect 1회: logImpression('bridge_top3_result') 다음 requestReviewOnce (각각 독립 try/catch)
 *  - AllowanceCard({ dailyWage: number | null, days: number })   testId "allowance-card"
 *  - ResultActions()                             '다시 입력'·'공유하기' 버튼. 공유는 safeShare(@/lib/native) 1회,
 *      false면 useToast().openToast('공유를 열지 못했어요. 잠시 후 다시 시도해주세요'), 버튼은 disabled 안 됨
 */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll, mockNavigate, mockOpenToast } from "@/__tests__/__helpers__/mocks";

vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  logImpression: vi.fn(),
}));
vi.mock("@/lib/review", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/review")>()),
  requestReviewOnce: vi.fn(),
}));
vi.mock("@/lib/native", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/native")>()),
  safeShare: vi.fn(),
}));

import { logImpression } from "@/lib/analytics";
import { requestReviewOnce } from "@/lib/review";
import { safeShare } from "@/lib/native";
import { planBridges } from "@/lib/planner/planBridges";
import { HOL_B, TODAY_FIX } from "@/test/fixtures";
import type { BridgeBlock } from "@/lib/types";

import { SummaryHero } from "@/components/SummaryHero";
import { BridgeCards } from "@/components/BridgeCards";
import { AllowanceCard } from "@/components/AllowanceCard";
import { ResultActions } from "@/components/ResultActions";

mockAll();

const h = React.createElement;
const wrap = (ui: React.ReactElement) => render(h(MemoryRouter, null, ui));
const squash = (s: string | null) => (s ?? "").replace(/\s+/g, "");

function getBridges(): BridgeBlock[] {
  const r = planBridges({ leaveDays: 2, deadline: "2026-10-16" }, TODAY_FIX, HOL_B);
  if (!r.ok) throw new Error("plan failed");
  return r.bridges;
}

describe("결과 무료 층 컴포넌트 — SummaryHero·BridgeCards·AllowanceCard·ResultActions", () => {
  it("AC-1[P0]: BridgeCards shows 3 cards with range·총 N일·연차 N일 and 추천 1/2/3 badges", () => {
    wrap(h(BridgeCards, { bridges: getBridges() }));
    const cards = screen.getAllByTestId("bridge-card");
    expect(cards).toHaveLength(3);
    const expected = [
      "9/22(화)~9/27(일)·총6일·연차2일",
      "10/1(목)~10/5(월)·총5일·연차2일",
      "10/7(수)~10/11(일)·총5일·연차2일",
    ];
    cards.forEach((card, i) => {
      expect(squash(card.textContent)).toContain(expected[i]);
      expect(within(card).getByText(`추천 ${i + 1}`)).toBeInTheDocument();
    });
  });

  it("AC-1[P0]: BridgeCards renders at most 3 cards and no card for empty list", () => {
    const b = getBridges();
    const { unmount } = wrap(h(BridgeCards, { bridges: [b[0], b[1], b[2], b[0], b[1]] }));
    expect(screen.getAllByTestId("bridge-card")).toHaveLength(3);
    unmount();
    wrap(h(BridgeCards, { bridges: [] }));
    expect(screen.queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(screen.queryByText("추천 1")).toBeNull();
  });

  it("AC-1[P0]: SummaryHero shows 최대 6일 연속 휴가", () => {
    wrap(h(SummaryHero, { maxDays: 6 }));
    const hero = screen.getByTestId("summary-hero");
    expect(squash(hero.textContent)).toContain("최대6일연속휴가");
    expect(squash(hero.textContent)).not.toContain("최대5일");
  });

  it("AC-2[P0]: 달력에 담기 navigates to /calendar with draft of that card", () => {
    wrap(h(BridgeCards, { bridges: getBridges() }));
    const cards = screen.getAllByTestId("bridge-card");
    fireEvent.click(within(cards[0]).getByRole("button", { name: "달력에 담기" }));
    expect(mockNavigate).toHaveBeenLastCalledWith("/calendar", {
      state: { draft: { name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"] } },
    });
    fireEvent.click(within(cards[2]).getByRole("button", { name: "달력에 담기" }));
    expect(mockNavigate).toHaveBeenLastCalledWith("/calendar", {
      state: { draft: { name: "10/7~10/11 휴가", leaveDates: ["2026-10-07", "2026-10-08"] } },
    });
    expect(mockNavigate).toHaveBeenCalledTimes(2);
  });

  it("AC-3[P0]: AllowanceCard shows 500,000원, formula and disclaimer for dailyWage 100000 × 5일", () => {
    wrap(h(AllowanceCard, { dailyWage: 100000, days: 5 }));
    const card = screen.getByTestId("allowance-card");
    const text = squash(card.textContent);
    expect(text).toContain("500,000원");
    expect(text).toContain(squash("일 통상임금 100,000원 × 5일"));
    expect(text).toContain(
      squash("추정값이에요. 회사 규정·연차 사용촉진 여부에 따라 달라질 수 있어요 (근로기준법 제60조·제61조)"),
    );
  });

  it("AC-3[P0]: AllowanceCard with null dailyWage prompts input and 입력하러 가기 navigates to /", () => {
    wrap(h(AllowanceCard, { dailyWage: null, days: 5 }));
    const card = screen.getByTestId("allowance-prompt");
    expect(squash(card.textContent)).toContain(squash("일 통상임금을 입력하면 연차수당을 추정해요"));
    expect(squash(card.textContent)).not.toContain("원");
    mockNavigate.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "입력하러 가기" }));
    expect(mockNavigate).toHaveBeenCalledWith("/");
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it("AC-4[P0]: mount logs impression then requests review once each, not again on rerender", () => {
    const order: string[] = [];
    vi.mocked(logImpression).mockImplementation(() => void order.push("log"));
    vi.mocked(requestReviewOnce).mockImplementation(() => void order.push("review"));
    const bridges = getBridges();
    const { rerender } = wrap(h(BridgeCards, { bridges }));
    expect(logImpression).toHaveBeenCalledTimes(1);
    expect(logImpression).toHaveBeenCalledWith("bridge_top3_result");
    expect(requestReviewOnce).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["log", "review"]);
    rerender(h(MemoryRouter, null, h(BridgeCards, { bridges: [...bridges] })));
    expect(logImpression).toHaveBeenCalledTimes(1);
    expect(requestReviewOnce).toHaveBeenCalledTimes(1);
  });

  it("AC-4[P0]: review is still requested when logImpression throws, and vice versa", () => {
    vi.mocked(logImpression).mockImplementationOnce(() => {
      throw new Error("log fail");
    });
    const first = wrap(h(BridgeCards, { bridges: getBridges() }));
    expect(logImpression).toHaveBeenCalledTimes(1);
    expect(requestReviewOnce).toHaveBeenCalledTimes(1);
    first.unmount();
    vi.mocked(requestReviewOnce).mockImplementationOnce(() => {
      throw new Error("review fail");
    });
    wrap(h(BridgeCards, { bridges: getBridges() }));
    expect(logImpression).toHaveBeenCalledTimes(2);
    expect(requestReviewOnce).toHaveBeenCalledTimes(2);
  });

  it("AC-5[P0]: 공유하기 calls safeShare once, never window.open, and no toast on success", async () => {
    vi.mocked(safeShare).mockResolvedValue(true);
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    wrap(h(ResultActions));
    expect(screen.getByRole("button", { name: "다시 입력" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "공유하기" }));
    await waitFor(() => expect(safeShare).toHaveBeenCalledTimes(1));
    expect(openSpy).not.toHaveBeenCalled();
    expect(mockOpenToast).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it("AC-5[P0]: share failure shows toast once and the button stays enabled for retry", async () => {
    vi.mocked(safeShare).mockResolvedValue(false);
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    wrap(h(ResultActions));
    const btn = screen.getByRole("button", { name: "공유하기" });
    fireEvent.click(btn);
    await waitFor(() => expect(mockOpenToast).toHaveBeenCalledTimes(1));
    expect(mockOpenToast).toHaveBeenCalledWith("공유를 열지 못했어요. 잠시 후 다시 시도해주세요");
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    await waitFor(() => expect(safeShare).toHaveBeenCalledTimes(2));
    expect(openSpy).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });
});
