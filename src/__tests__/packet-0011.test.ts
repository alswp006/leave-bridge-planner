import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll, mockNavigate } from "@/__tests__/__helpers__/mocks";
import { generateHapticFeedback } from "@apps-in-toss/web-framework";
import Home from "@/pages/Home";

vi.mock("@/components/AdSlot", () => ({
  AdSlot: () => React.createElement("div", { "data-testid": "ad-slot" }),
  default: () => React.createElement("div", { "data-testid": "ad-slot" }),
}));

mockAll();

function setToday(iso: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${iso}T09:00:00+09:00`));
}

function renderHome() {
  return render(React.createElement(MemoryRouter, { initialEntries: ["/"] }, React.createElement(Home)));
}

const leaveField = () => screen.getByLabelText(/남은 연차/) as HTMLInputElement;
const wageField = () => screen.getByLabelText(/일 통상임금/) as HTMLInputElement;
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "추천 조합 보기" }));

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  setToday("2026-11-28");
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  mockNavigate.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("홈 화면 — D-day 카드 + 입력 폼 + Home.tsx", () => {
  it("AC-1[P0]: 다음 연휴 D-day와 기간을 dday-card에 표시한다", () => {
    renderHome();
    const card = screen.getByTestId("dday-card");
    expect(card.textContent).toContain("다음 연휴 D-27");
    expect(card.textContent).toContain("12/25(금)~12/27(일) · 3일");
  });

  it("AC-1[P0]: 연휴 중이면 Badge와 종료일만, 정보가 없으면 빈 상태 문구", () => {
    setToday("2026-12-26");
    const first = renderHome();
    let card = screen.getByTestId("dday-card");
    expect(within(card).getByText("연휴 중")).toBeInTheDocument();
    expect(card.textContent).toContain("12/27(일)까지");
    expect(card.textContent).not.toMatch(/D-/);
    first.unmount();

    setToday("2027-12-30");
    renderHome();
    card = screen.getByTestId("dday-card");
    expect(card.textContent).toContain("다음 연휴 정보가 아직 없어요");
    expect(card.textContent).not.toMatch(/D-\d/);
  });

  it("AC-2[P0]: 유효 입력 제출 시 저장·햅틱·navigate 1회(input에 version 없음)", () => {
    renderHome();
    type(leaveField(), "5");
    type(wageField(), "100000");
    fireEvent.click(screen.getByRole("button", { name: "올해 말" }));
    submit();

    expect(JSON.parse(localStorage.getItem("lbp:input") as string)).toEqual({
      version: 1,
      leaveDays: 5,
      dailyWage: 100000,
      deadline: "2026-12-31",
    });
    expect(generateHapticFeedback).toHaveBeenCalledWith({ type: "success" });
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/result", {
      state: { input: { leaveDays: 5, dailyWage: 100000, deadline: "2026-12-31" } },
    });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("AC-2[P0]: setItem이 예외를 던져도 navigate는 호출된다", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    renderHome();
    type(leaveField(), "5");
    submit();
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/result", {
      state: { input: { leaveDays: 5, dailyWage: null, deadline: "2026-12-31" } },
    });
  });

  it("AC-3[P0]: 검증 에러는 필드 아래에 표시되고 navigate·저장 쓰기가 없다", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderHome();
    type(leaveField(), "0");
    type(wageField(), "1000001");
    submit();
    expect(screen.getByText("남은 연차는 1~30일 사이로 입력해주세요")).toBeInTheDocument();
    expect(screen.getByText("일 통상임금은 1원~1,000,000원 사이로 입력해주세요")).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
  });

  it("AC-3[P0]: 소수점 '2.5'는 '25'로 바뀌지 않고 정수 안내를 보인다", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderHome();
    type(leaveField(), "2.5");
    expect(leaveField().value).toBe("2.5");
    type(wageField(), "1000.5");
    expect(wageField().value).toBe("1000.5");
    submit();
    expect(leaveField().value).toBe("2.5");
    expect(screen.getByText("남은 연차는 정수로 입력해주세요")).toBeInTheDocument();
    expect(screen.getByText("일 통상임금은 정수로 입력해주세요")).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
  });

  it("AC-4[P1]: 저장된 입력을 복원한다(version 없는 값도)", () => {
    localStorage.setItem(
      "lbp:input",
      JSON.stringify({ version: 1, leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }),
    );
    const first = renderHome();
    expect(leaveField().value).toBe("7");
    expect(wageField().value).toBe("90,000");
    expect(screen.getByRole("button", { name: "올해 말", pressed: true })).toBeInTheDocument();
    first.unmount();

    localStorage.setItem("lbp:input", JSON.stringify({ leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }));
    renderHome();
    expect(leaveField().value).toBe("7");
    expect(wageField().value).toBe("90,000");
  });

  it("AC-4[P1]: version 2·손상값·읽기 예외면 기본값이고 에러·쓰기가 없다", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const bad = [
      JSON.stringify({ version: 2, leaveDays: 7, dailyWage: 90000, deadline: "2026-12-31" }),
      "{not json",
    ];
    for (const raw of bad) {
      localStorage.setItem("lbp:input", raw);
      setItem.mockClear();
      const view = renderHome();
      expect(leaveField().placeholder).toBe("예: 5");
      expect(wageField().placeholder).toBe("예: 100,000");
      expect(leaveField().value).toBe("");
      expect(screen.getByRole("button", { name: "올해 말", pressed: true })).toBeInTheDocument();
      expect(screen.queryByText(/입력해주세요/)).toBeNull();
      expect(setItem).not.toHaveBeenCalled();
      view.unmount();
    }

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    renderHome();
    expect(leaveField().placeholder).toBe("예: 5");
    expect(screen.getByRole("button", { name: "올해 말", pressed: true })).toBeInTheDocument();
    expect(screen.getByTestId("dday-card").textContent).toContain("D-27");
    expect(setItem).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("AC-5[P1]: 12/31이면 '올해 말'은 disabled이고 '내년 말'이 선택된다", () => {
    setToday("2026-12-31");
    renderHome();
    expect(screen.getByRole("button", { name: "올해 말" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "내년 말", pressed: true })).toBeInTheDocument();
    type(leaveField(), "3");
    submit();
    expect(mockNavigate).toHaveBeenCalledWith("/result", {
      state: { input: { leaveDays: 3, dailyWage: null, deadline: "2027-12-31" } },
    });
  });

  it("AC-5[P1]: inputMode·enterKeyHint·Enter 제출·AdSlot 없음", () => {
    renderHome();
    expect(leaveField().getAttribute("inputmode")).toBe("numeric");
    expect(wageField().getAttribute("inputmode")).toBe("numeric");
    expect(wageField().getAttribute("enterkeyhint")).toBe("done");
    expect(screen.queryAllByTestId("ad-slot")).toHaveLength(0);

    type(leaveField(), "5");
    type(wageField(), "100000");
    expect(wageField().value).toBe("100,000");
    fireEvent.keyDown(wageField(), { key: "Enter", code: "Enter" });
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });
});
