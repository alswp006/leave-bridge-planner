import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HOL_B } from "@/test/fixtures";
import { MyPlans } from "@/components/MyPlans";

mockAll();

function seed(plans: Array<{ id: string; name: string; leaveDates: string[] }>) {
  localStorage.setItem(
    "lbp:plans",
    JSON.stringify({ version: 1, plans: plans.map((p, i) => ({ ...p, createdAt: 1000 + i })) }),
  );
}

describe("MyPlans", () => {
  it("계획이 정확히 연차와 같으면 남은 연차 0일", () => {
    seed([{ id: "a", name: "여름 휴가", leaveDates: ["2026-09-22", "2026-09-23"] }]);
    renderWithProviders(React.createElement(MyPlans, { leaveDays: 2, holidays: HOL_B }));
    expect(screen.getByText("계획 반영 후 남은 연차 0일")).toBeInTheDocument();
  });

  it("계획 날짜 범위를 보조 줄에 보여준다", () => {
    seed([{ id: "a", name: "추석 연휴", leaveDates: ["2026-09-22", "2026-09-23"] }]);
    renderWithProviders(React.createElement(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    expect(screen.getByTestId("plan-row").textContent).toContain("9/22(화) ~ 9/23(수)");
  });

  it("계획이 없으면 아무것도 그리지 않는다", () => {
    renderWithProviders(React.createElement(MyPlans, { leaveDays: 5, holidays: HOL_B }));
    expect(screen.queryByTestId("my-plans")).toBeNull();
  });
});
