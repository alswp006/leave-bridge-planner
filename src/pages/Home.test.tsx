import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll, mockNavigate } from "@/__tests__/__helpers__/mocks";
import Home from "@/pages/Home";

mockAll();

function renderHome() {
  return render(React.createElement(MemoryRouter, { initialEntries: ["/"] }, React.createElement(Home)));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-28T09:00:00+09:00"));
  mockNavigate.mockClear();
});

describe("Home", () => {
  it("골격: dday-card와 전체폭 제출 푸터를 렌더한다", () => {
    renderHome();
    expect(screen.getAllByTestId("dday-card")).toHaveLength(1);
    expect(screen.getAllByTestId("submit-footer")).toHaveLength(1);
  });

  it("빈 입력으로 제출하면 연차 에러만 보이고 이동하지 않는다", () => {
    renderHome();
    fireEvent.click(screen.getByRole("button", { name: "추천 조합 보기" }));
    expect(screen.getByText("남은 연차는 1~30일 사이로 입력해주세요")).toBeInTheDocument();
    expect(screen.queryByText(/일 통상임금은/)).toBeNull();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("값을 넣은 칸의 에러는 제출 전에도 바로 보이고, 건드리지 않은 칸은 조용하다", () => {
    renderHome();
    fireEvent.change(screen.getByLabelText(/남은 연차/), { target: { value: "0" } });
    expect(screen.getByText("남은 연차는 1~30일 사이로 입력해주세요")).toBeInTheDocument();
    expect(screen.queryByText(/일 통상임금은/)).toBeNull();
  });
});
