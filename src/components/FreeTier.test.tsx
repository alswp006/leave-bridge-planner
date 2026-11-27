import React from "react";
import { describe, it, expect } from "vitest";
import { screen, within } from "@testing-library/react";
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { FreeTier } from "@/components/FreeTier";
import type { BridgeBlock, PlannerInput } from "@/lib/types";

mockAll();

const input: PlannerInput = { leaveDays: 2, dailyWage: 100000, deadline: "2026-10-16" };
const block: BridgeBlock = {
  startDate: "2026-09-22",
  endDate: "2026-09-27",
  totalDays: 6,
  leaveCount: 2,
  leaveDates: ["2026-09-22", "2026-09-23"],
  efficiency: 3,
  holidayNames: ["추석"],
};

describe("FreeTier", () => {
  it("광고·잠금 층 없이 히어로·카드·수당·액션을 한 래퍼에 담는다", () => {
    renderWithProviders(React.createElement(FreeTier, { input, bridges: [block] }));
    const root = screen.getByTestId("free-tier");
    expect(within(root).getByTestId("summary-hero")).toBeInTheDocument();
    expect(within(root).getAllByTestId("bridge-card")).toHaveLength(1);
    expect(within(root).getByTestId("allowance-card")).toBeInTheDocument();
    expect(within(root).queryByTestId("locked-tier")).toBeNull();
    expect(within(root).queryByTestId("ad-slot")).toBeNull();
  });

  it("계획이 없으면 내 계획 섹션이 없다", () => {
    renderWithProviders(React.createElement(FreeTier, { input, bridges: [block] }));
    expect(screen.queryByText("내 계획")).toBeNull();
  });
});
