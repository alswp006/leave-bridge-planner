import React from "react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { mockTds, mockRouter, mockAppsInToss } from "@/__tests__/__helpers__/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { installLocalStorageMock } from "@/test/setup";
import type { LocalStorageMock } from "@/test/setup";
import { __setClock } from "@/lib/date";
import Calendar from "@/pages/Calendar";

mockTds();
mockAppsInToss();
mockRouter();

let ls: LocalStorageMock;

beforeEach(() => {
  __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
  ls = installLocalStorageMock();
});

afterEach(() => {
  __setClock(null);
  ls.restore();
});

describe("Calendar 레이아웃", () => {
  it("달력·이름 칸·하단 저장 버튼 골격이 있고 이름 칸 라벨이 항상 보인다", () => {
    renderWithProviders(React.createElement(Calendar), { initialEntries: ["/calendar"] });

    expect(screen.getByTestId("calendar-grid")).toBeInTheDocument();
    expect(screen.getByTestId("submit-footer")).toBeInTheDocument();
    expect(screen.getByLabelText("계획 이름")).toHaveAttribute("placeholder", "예: 추석 연휴");
    expect(screen.getByText("계획 이름")).toBeVisible();
    expect(screen.getByText("2026년 9월")).toBeInTheDocument();
  });

  it("편집 중이 아니면 삭제 버튼이 없다", () => {
    renderWithProviders(React.createElement(Calendar), { initialEntries: ["/calendar"] });
    expect(screen.queryByRole("button", { name: "삭제" })).toBeNull();
  });
});
