import React from "react";
import { describe, it, expect } from "vitest";
import { screen, within } from "@testing-library/react";
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { LockedTier } from "@/components/LockedTier";
import type { BridgeBlock, LeaveCountRow } from "@/lib/types";

mockAll();

function mk(start: string, end: string, totalDays: number, leave: string[]): BridgeBlock {
  return {
    startDate: start,
    endDate: end,
    totalDays,
    leaveCount: leave.length,
    leaveDates: leave,
    efficiency: totalDays / leave.length,
    holidayNames: [],
  };
}

const b1 = mk("2026-09-22", "2026-09-27", 6, ["2026-09-22", "2026-09-23"]);
const rows: LeaveCountRow[] = [
  { leaveCount: 1, block: mk("2026-09-23", "2026-09-27", 5, ["2026-09-23"]) },
  { leaveCount: 2, block: b1 },
];

describe("LockedTier", () => {
  it("일수별 비교와 전체 조합 목록을 locked-tier 한 래퍼에 담는다", () => {
    const bridges = [b1, b1, b1, mk("2026-10-01", "2026-10-05", 5, ["2026-10-01", "2026-10-02"])];
    renderWithProviders(React.createElement(LockedTier, { bridges, byLeaveCount: rows }));
    const root = screen.getByTestId("locked-tier");
    expect(within(root).getAllByTestId("compare-row")).toHaveLength(2);
    expect(within(root).getAllByTestId("bridge-list-row")).toHaveLength(1);
  });

  it("조합이 3개 이하면 목록 대신 안내 문구를 보인다", () => {
    renderWithProviders(React.createElement(LockedTier, { bridges: [b1], byLeaveCount: rows }));
    expect(screen.getByText("더 찾은 조합이 없어요")).toBeInTheDocument();
    expect(screen.queryAllByTestId("bridge-list-row")).toHaveLength(0);
  });
});
