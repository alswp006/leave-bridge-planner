/**
 * 패킷 0013 — 결과 무료 층 조립 (MyPlans + FreeTier).
 *
 * 구현 쪽 이름(코더가 맞출 것, named export):
 *  - MyPlans({ leaveDays: number, holidays?: Record<ISODate,string> })  — usePlans().plans 사용, 기본 holidays = HOLIDAY_MAP
 *      계획 0개면 아무것도 렌더하지 않음. 계획마다 ListRow testId "plan-row" → "{name} · 연차 N일"
 *      요약: 총 반영 ≤ leaveDays → "계획 반영 후 남은 연차 N일", 초과 → "남은 연차 L일보다 K일 많아요"
 *  - FreeTier({ input, bridges, emptyMessage? })  — 최상위 testId "free-tier", locked-tier 미포함
 *      bridges 있음: SummaryHero → BridgeCards → AllowanceCard → MyPlans → ResultActions
 *      bridges 없음: EmptyState(Asset.ContentIcon + emptyMessage ?? '붙여 쓸 수 있는 연휴가 없어요')
 */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { mockAll } from "@/__tests__/__helpers__/mocks";

vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  logImpression: vi.fn(),
}));
vi.mock("@/lib/review", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/review")>()),
  requestReviewOnce: vi.fn(),
}));

import { logImpression } from "@/lib/analytics";
import { requestReviewOnce } from "@/lib/review";
import { planBridges } from "@/lib/planner/planBridges";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HOL_B, TODAY_FIX } from "@/test/fixtures";
import type { BridgeBlock, PlannerInput } from "@/lib/types";

import { MyPlans } from "@/components/MyPlans";
import { FreeTier } from "@/components/FreeTier";

mockAll();

const h = React.createElement;
const squash = (s: string | null) => (s ?? "").replace(/\s+/g, "");

function seedPlans(plans: Array<{ id: string; name: string; leaveDates: string[] }>) {
  localStorage.setItem(
    "lbp:plans",
    JSON.stringify({ version: 1, plans: plans.map((p, i) => ({ ...p, createdAt: 1000 + i })) }),
  );
}

const input: PlannerInput = { leaveDays: 2, dailyWage: 100000, deadline: "2026-10-16" };

function getBridges(): BridgeBlock[] {
  const r = planBridges(input, TODAY_FIX, HOL_B);
  if (!r.ok) throw new Error("plan failed");
  return r.bridges;
}

describe("결과 무료 층 조립 — MyPlans + FreeTier", () => {
  it("AC-1[P0]: 계획 '추석 연휴'(연차 2일), leaveDays 5면 plan-row와 '계획 반영 후 남은 연차 3일'", () => {
    seedPlans([{ id: "a", name: "추석 연휴", leaveDates: ["2026-09-22", "2026-09-23"] }]);
    renderWithProviders(h(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    const rows = screen.getAllByTestId("plan-row");
    expect(rows).toHaveLength(1);
    expect(squash(rows[0].textContent)).toContain("추석연휴·연차2일");
    expect(screen.getByText("계획 반영 후 남은 연차 3일")).toBeInTheDocument();
    expect(screen.queryByText(/일보다 .*일 많아요/)).toBeNull();
  });

  it("AC-1[P0]: 계획이 7일이고 leaveDays 5면 '남은 연차 5일보다 2일 많아요'", () => {
    seedPlans([
      {
        id: "b",
        name: "긴 휴가",
        leaveDates: [
          "2026-09-28",
          "2026-09-29",
          "2026-09-30",
          "2026-10-01",
          "2026-10-02",
          "2026-10-06",
          "2026-10-07",
        ],
      },
    ]);
    renderWithProviders(h(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    expect(squash(screen.getByTestId("plan-row").textContent)).toContain("긴휴가·연차7일");
    expect(screen.getByText("남은 연차 5일보다 2일 많아요")).toBeInTheDocument();
    expect(screen.queryByText(/계획 반영 후 남은 연차/)).toBeNull();
  });

  it("AC-2[P0]: 계획이 없으면(없음·[]) '내 계획' 섹션이 렌더되지 않는다", () => {
    const { unmount } = renderWithProviders(h(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    expect(screen.queryByText("내 계획")).toBeNull();
    expect(screen.queryAllByTestId("plan-row")).toHaveLength(0);
    unmount();

    seedPlans([]);
    renderWithProviders(h(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    expect(screen.queryByText("내 계획")).toBeNull();
    expect(screen.queryAllByTestId("plan-row")).toHaveLength(0);
    expect(screen.queryByText(/남은 연차/)).toBeNull();
  });

  it("AC-2[P0]: 쉬는 날은 제외하고 중복 날짜는 1회만 센다(countPlannedLeave)", () => {
    // A: 9/22(화)·9/23(수) 평일 + 9/25 공휴일(HOL_B) + 9/26 토 → 연차 2일
    // B: 9/22 중복 + 9/30(수) → 행은 2일, 총 반영은 3일(9/22 한 번만)
    seedPlans([
      { id: "a", name: "가을 휴가", leaveDates: ["2026-09-22", "2026-09-23", "2026-09-25", "2026-09-26"] },
      { id: "b", name: "월말 휴가", leaveDates: ["2026-09-22", "2026-09-30"] },
    ]);
    renderWithProviders(h(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    const rows = screen.getAllByTestId("plan-row");
    expect(rows).toHaveLength(2);
    expect(squash(rows[0].textContent)).toContain("가을휴가·연차2일");
    expect(squash(rows[1].textContent)).toContain("월말휴가·연차2일");
    expect(screen.getByText("계획 반영 후 남은 연차 2일")).toBeInTheDocument();
  });

  it("AC-3[P0]: FreeTier 최상위에 free-tier, 히어로→카드→수당 순이고 locked-tier는 자손이 아니다", () => {
    renderWithProviders(h(FreeTier, { input, bridges: getBridges() }));
    const root = screen.getByTestId("free-tier");
    expect(root.getAttribute("data-testid")).toBe("free-tier");
    expect(within(root).getAllByTestId("summary-hero")).toHaveLength(1);
    expect(within(root).getAllByTestId("bridge-card")).toHaveLength(3);
    expect(within(root).getAllByTestId("allowance-card")).toHaveLength(1);
    expect(within(root).queryByTestId("locked-tier")).toBeNull();
    expect(within(root).queryAllByTestId("compare-row")).toHaveLength(0);

    const hero = within(root).getByTestId("summary-hero");
    const firstCard = within(root).getAllByTestId("bridge-card")[0];
    const allowance = within(root).getByTestId("allowance-card");
    expect(hero.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(firstCard.compareDocumentPosition(allowance) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "공유하기" })).toBeInTheDocument();
  });

  it("AC-3[P0]: FreeTier는 저장된 계획이 있으면 내 계획을 allowance-card 뒤에 보여준다", () => {
    seedPlans([{ id: "a", name: "추석 연휴", leaveDates: ["2026-09-22", "2026-09-23"] }]);
    renderWithProviders(h(FreeTier, { input: { ...input, leaveDays: 5 }, bridges: getBridges() }));
    const root = screen.getByTestId("free-tier");
    const row = within(root).getByTestId("plan-row");
    expect(squash(row.textContent)).toContain("추석연휴·연차2일");
    expect(within(root).getByText("계획 반영 후 남은 연차 3일")).toBeInTheDocument();
    const allowance = within(root).getByTestId("allowance-card");
    expect(allowance.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("AC-4[P0]: bridges []이면 bridge-card 0개, ContentIcon·기본 문구, allowance-card 유지, 로그·리뷰 0회", () => {
    renderWithProviders(h(FreeTier, { input, bridges: [] }));
    const root = screen.getByTestId("free-tier");
    expect(within(root).queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(within(root).queryAllByTestId("summary-hero")).toHaveLength(0);
    expect(root.querySelector("[data-content-icon]")).not.toBeNull();
    expect(within(root).getByText("붙여 쓸 수 있는 연휴가 없어요")).toBeInTheDocument();
    expect(within(root).getAllByTestId("allowance-card")).toHaveLength(1);
    expect(logImpression).toHaveBeenCalledTimes(0);
    expect(requestReviewOnce).toHaveBeenCalledTimes(0);
  });

  it("AC-4[P0]: emptyMessage를 주면 그 문구를 보여주고 로그·리뷰는 여전히 0회", () => {
    renderWithProviders(
      h(FreeTier, { input, bridges: [], emptyMessage: "공휴일 데이터가 아직 갱신되지 않았어요" }),
    );
    const root = screen.getByTestId("free-tier");
    expect(within(root).getByText("공휴일 데이터가 아직 갱신되지 않았어요")).toBeInTheDocument();
    expect(within(root).queryByText("붙여 쓸 수 있는 연휴가 없어요")).toBeNull();
    expect(within(root).queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(logImpression).toHaveBeenCalledTimes(0);
    expect(requestReviewOnce).toHaveBeenCalledTimes(0);
  });

  it("AC-4[P1]: dailyWage가 null이면 빈 상태에서도 allowance-prompt는 입력 유도로 남는다", () => {
    renderWithProviders(h(FreeTier, { input: { ...input, dailyWage: null }, bridges: [] }));
    const root = screen.getByTestId("free-tier");
    expect(within(root).getAllByTestId("allowance-prompt")).toHaveLength(1);
    expect(within(root).getByText("붙여 쓸 수 있는 연휴가 없어요")).toBeInTheDocument();
  });
});
