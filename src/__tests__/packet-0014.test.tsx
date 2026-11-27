import React from "react";
import { readFileSync } from "node:fs";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll, mockNavigate, mockOpenToast } from "@/__tests__/__helpers__/mocks";
import { grantPromotionReward } from "@apps-in-toss/web-framework";
import type { BridgeBlock, LeaveCountRow } from "@/lib/types";

mockAll();

// 콘솔 발급값은 렌더 시점에 읽힌다 — 테스트 값으로 고정한다.
beforeEachEnv();
function beforeEachEnv() {
  vi.stubEnv("VITE_TOSS_AD_SLOT_ID", "slot-reward-1");
  vi.stubEnv("VITE_TOSS_AD_GROUP_ID", "group-banner-1");
}

// mocks.ts의 전역 게이트 목 대신, 받은 props를 기록하는 목을 mocks.ts 뒤에 덮어 건다(doMock은 호핑되지 않는다).
const gateProps: Array<Record<string, unknown>> = [];
const adSlotProps: Array<Record<string, unknown>> = [];
vi.doMock("@/components/TossRewardAd", () => {
  const TossRewardAd = (props: { children: React.ReactNode } & Record<string, unknown>) => {
    gateProps.push(props);
    // 광고 실패·보상 없는 종료도 fail-open이라 children이 보인다 — 열린 상태로 그린다.
    return React.createElement("div", { "data-testid": "reward-gate" }, props.children);
  };
  return { TossRewardAd, default: TossRewardAd };
});
vi.doMock("@/components/AdSlot", () => {
  const AdSlot = (props: Record<string, unknown>) => {
    adSlotProps.push(props);
    return React.createElement("div", { "data-testid": "ad-slot-stub" });
  };
  return { AdSlot, default: AdSlot };
});

const { CompareCard } = await import("@/components/CompareCard");
const { BridgeListCard } = await import("@/components/BridgeListCard");
const { LockedTier } = await import("@/components/LockedTier");
const { ResultLockedSection } = await import("@/components/ResultLockedSection");

function mk(start: string, end: string, totalDays: number, leaveDates: string[], efficiency: number): BridgeBlock {
  return {
    startDate: start,
    endDate: end,
    totalDays,
    leaveCount: leaveDates.length,
    leaveDates,
    efficiency,
    holidayNames: [],
  };
}

// HOL_B, 오늘 2026-09-21, leaveDays 2, deadline 10-16 기준 연차 일수별 최적 구간
const rows2: LeaveCountRow[] = [
  { leaveCount: 1, block: mk("2026-09-23", "2026-09-27", 5, ["2026-09-23"], 5) },
  { leaveCount: 2, block: mk("2026-09-22", "2026-09-27", 6, ["2026-09-22", "2026-09-23"], 3) },
];

// leaveDays 1, deadline 10-31 — 추천 상위 3개(생략 대상) + 그 이후 2개
const top3: BridgeBlock[] = [
  mk("2026-09-24", "2026-09-27", 4, ["2026-09-24"], 4),
  mk("2026-10-02", "2026-10-04", 3, ["2026-10-02"], 3),
  mk("2026-10-09", "2026-10-11", 3, ["2026-10-09"], 3),
];
const later: BridgeBlock[] = [
  mk("2026-10-16", "2026-10-18", 3, ["2026-10-16"], 3),
  mk("2026-10-23", "2026-10-25", 3, ["2026-10-23"], 3),
];
const rows1: LeaveCountRow[] = [{ leaveCount: 1, block: top3[0] }];

function renderIn(ui: React.ReactElement) {
  return render(React.createElement(MemoryRouter, null, ui));
}

let errorSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  gateProps.length = 0;
  adSlotProps.length = 0;
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errorSpy.mockRestore();
});

describe("결과 잠금 층 컴포넌트 — CompareCard·BridgeListCard·LockedTier·ResultLockedSection", () => {
  it("AC-1: CompareCard가 연차 일수별 행과 막대 비율을 보여준다", () => {
    renderIn(React.createElement(CompareCard, { rows: rows2 }));
    const items = screen.getAllByTestId("compare-row");
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain("연차 1일 · 9/23(수)~9/27(일) · 5일 · 효율 5.0배");
    expect(items[1].textContent).toContain("연차 2일 · 9/22(화)~9/27(일) · 6일 · 효율 3.0배");
    const bars = screen.getAllByTestId("compare-bar");
    expect(bars.map((b) => b.getAttribute("data-value"))).toEqual(["0.83", "1.00"]);
  });

  it("AC-1: block이 null인 행은 '해당하는 조합이 없어요'를 보이고 막대 값은 0이다", () => {
    const rows: LeaveCountRow[] = [rows2[0], { leaveCount: 2, block: null }];
    renderIn(React.createElement(CompareCard, { rows }));
    const items = screen.getAllByTestId("compare-row");
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain("연차 1일 · 9/23(수)~9/27(일) · 5일 · 효율 5.0배");
    expect(items[1].textContent).toContain("해당하는 조합이 없어요");
    expect(within(items[0]).queryByText("해당하는 조합이 없어요")).toBeNull();
  });

  it("AC-2: BridgeListCard는 4번째 이후 조합만 나열하고 달력에 담기가 초안을 넘긴다", () => {
    renderIn(React.createElement(BridgeListCard, { bridges: [...top3, ...later] }));
    const items = screen.getAllByTestId("bridge-list-row");
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain("10/16(금)~10/18(일) · 3일 · 연차 1일");
    expect(items[1].textContent).toContain("10/23(금)~10/25(일) · 3일 · 연차 1일");
    within(items[0]).getByRole("button", { name: "달력에 담기" }).click();
    expect(mockNavigate).toHaveBeenCalledWith("/calendar", {
      state: { draft: { name: "10/16~10/18 휴가", leaveDates: ["2026-10-16"] } },
    });
  });

  it("AC-3: bridges가 3개 이하면 '더 찾은 조합이 없어요'를 보이고 compare-row는 leaveDays 개수다", () => {
    renderIn(React.createElement(LockedTier, { bridges: top3, byLeaveCount: rows2 }));
    const tier = screen.getByTestId("locked-tier");
    expect(within(tier).getByText("더 찾은 조합이 없어요")).toBeInTheDocument();
    expect(within(tier).queryAllByTestId("bridge-list-row")).toHaveLength(0);
    expect(within(tier).getAllByTestId("compare-row")).toHaveLength(2);
  });

  it("AC-3: 4개 이상이면 안내 문구 없이 목록 행이 나온다", () => {
    renderIn(React.createElement(LockedTier, { bridges: [...top3, ...later], byLeaveCount: rows1 }));
    const tier = screen.getByTestId("locked-tier");
    expect(within(tier).queryByText("더 찾은 조합이 없어요")).toBeNull();
    expect(within(tier).getAllByTestId("bridge-list-row")).toHaveLength(2);
    expect(within(tier).getAllByTestId("compare-row")).toHaveLength(1);
  });

  it("AC-4: 게이트는 LockedTier만 감싸고 result-ad(AdSlot 1개)는 그 뒤에 래퍼 스타일 없이 놓인다", () => {
    renderIn(
      React.createElement(
        "div",
        null,
        React.createElement("div", { "data-testid": "free-tier" }, "무료 층"),
        React.createElement(ResultLockedSection, { bridges: [...top3, ...later], byLeaveCount: rows2 }),
      ),
    );
    const gate = screen.getByTestId("reward-gate");
    expect(within(gate).getByTestId("locked-tier")).toBeInTheDocument();
    expect(within(gate).queryByTestId("free-tier")).toBeNull();
    expect(within(gate).queryByTestId("result-ad")).toBeNull();
    expect(gateProps).toHaveLength(1);
    expect(gateProps[0].slotId).toBe("slot-reward-1");

    const ad = screen.getByTestId("result-ad");
    expect(within(ad).getAllByTestId("ad-slot-stub")).toHaveLength(1);
    expect(adSlotProps).toHaveLength(1);
    expect(adSlotProps[0].adGroupId).toBe("group-banner-1");
    // locked-tier 뒤(문서 순서)
    const tier = screen.getByTestId("locked-tier");
    expect(tier.compareDocumentPosition(ad) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const style = (ad as HTMLElement).style;
    expect(style.minHeight).toBe("");
    expect(style.padding).toBe("");
    expect(style.border).toBe("");
    expect(style.background).toBe("");
    expect(style.backgroundColor).toBe("");
  });

  it("AC-5: grantPromotionReward를 import·호출하지 않고 Toast·console.error도 없다", () => {
    renderIn(React.createElement(ResultLockedSection, { bridges: top3, byLeaveCount: rows2 }));
    expect(screen.getByTestId("locked-tier")).toBeInTheDocument();
    expect(grantPromotionReward).not.toHaveBeenCalled();
    expect(mockOpenToast).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    for (const f of ["CompareCard", "BridgeListCard", "LockedTier", "ResultLockedSection", "MiniBar"]) {
      const src = readFileSync(`src/components/${f}.tsx`, "utf8");
      expect(src).not.toContain("grantPromotionReward");
    }
  });
});
