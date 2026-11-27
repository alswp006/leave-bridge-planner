import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll, mockNavigate, mockLocation } from "@/__tests__/__helpers__/mocks";
import { __setClock } from "@/lib/date";
import Result from "@/pages/Result";

mockAll();

beforeEach(() => {
  __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
  mockNavigate.mockClear();
});
afterEach(() => __setClock(null));

describe("Result 화면 (라우터 목)", () => {
  it("state도 저장값도 없으면 로딩 뒤 홈으로 replace 이동한다", async () => {
    mockLocation.state = null as never;
    render(React.createElement(MemoryRouter, null, React.createElement(Result)));
    expect(screen.getByTestId("loading-state")).toBeInTheDocument();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true }));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it("저장된 입력이 있으면 무료 층을 보인다", async () => {
    localStorage.setItem("lbp:input", JSON.stringify({ version: 1, leaveDays: 2, dailyWage: null, deadline: "2026-10-16" }));
    render(React.createElement(MemoryRouter, null, React.createElement(Result)));
    expect(await screen.findByTestId("free-tier")).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
