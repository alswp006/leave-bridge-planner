import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ResultLockedSection } from "@/components/ResultLockedSection";
import type { BridgeBlock } from "@/lib/types";

mockAll();

const block: BridgeBlock = {
  startDate: "2026-09-22",
  endDate: "2026-09-27",
  totalDays: 6,
  leaveCount: 2,
  leaveDates: ["2026-09-22", "2026-09-23"],
  efficiency: 3,
  holidayNames: [],
};

afterEach(() => vi.unstubAllEnvs());

describe("ResultLockedSection", () => {
  it("잠금 층(locked-tier)을 그린다 — 게이트 목은 children을 바로 보인다", () => {
    renderWithProviders(
      React.createElement(ResultLockedSection, {
        bridges: [block],
        byLeaveCount: [{ leaveCount: 2, block }],
      }),
    );
    expect(screen.getByTestId("locked-tier")).toBeInTheDocument();
  });

  it("배너 광고 그룹 ID가 없으면 result-ad 영역을 그리지 않는다", () => {
    vi.stubEnv("VITE_TOSS_AD_GROUP_ID", "");
    renderWithProviders(
      React.createElement(ResultLockedSection, { bridges: [block], byLeaveCount: [{ leaveCount: 2, block }] }),
    );
    expect(screen.queryByTestId("result-ad")).toBeNull();
  });
});
