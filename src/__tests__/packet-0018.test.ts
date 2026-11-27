import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, screen, within, waitFor } from "@testing-library/react";
import { mockTds, mockRouter, mockAppsInToss, mockOpenToast, mockDialog, mockNavigate, mockLocation } from "@/__tests__/__helpers__/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { installLocalStorageMock } from "@/test/setup";
import type { LocalStorageMock } from "@/test/setup";
import { __setClock } from "@/lib/date";
import Calendar from "@/pages/Calendar";

mockTds();
mockAppsInToss();
mockRouter();

let ls: LocalStorageMock;
let errorSpy: ReturnType<typeof vi.spyOn>;

const plan = (id: string, name: string, leaveDates: string[]) => ({ id, name, leaveDates, createdAt: 1 });

function seedPlans(plans: ReturnType<typeof plan>[]) {
  window.localStorage.setItem("lbp:plans", JSON.stringify({ version: 1, plans }));
  ls.reset();
}

function seedInput() {
  window.localStorage.setItem(
    "lbp:input",
    JSON.stringify({ version: 1, leaveDays: 5, dailyWage: null, deadline: "2026-12-31" }),
  );
  ls.reset();
}

function renderCalendar() {
  return renderWithProviders(React.createElement(Calendar), { initialEntries: ["/calendar"] });
}

function pickDay(iso: string) {
  fireEvent.click(screen.getByTestId(`day-${iso}`));
}

function rows() {
  return screen.queryAllByTestId("plan-row");
}

/** 요소 자신과 가까운 조상 3단계의 height/minHeight(px) 중 가장 큰 값 */
function boxHeight(el: HTMLElement): number {
  let best = 0;
  let cur: HTMLElement | null = el;
  for (let i = 0; i < 4 && cur; i++) {
    for (const v of [cur.style.height, cur.style.minHeight]) {
      const n = parseFloat(v);
      if (!Number.isNaN(n) && v.endsWith("px")) best = Math.max(best, n);
      else if (!Number.isNaN(n) && /^\d+(\.\d+)?$/.test(v)) best = Math.max(best, n);
    }
    cur = cur.parentElement;
  }
  return best;
}

beforeEach(() => {
  __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
  ls = installLocalStorageMock();
  (mockLocation as { state: unknown }).state = null;
  mockNavigate.mockClear();
  mockOpenToast.mockClear();
  mockDialog.openConfirm.mockClear();
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  __setClock(null);
  ls.restore();
  errorSpy.mockRestore();
});

describe("계획 달력 화면 — Calendar.tsx 조립", () => {
  it("AC-1[P0]: 이름 '추석 연휴' + 9/22·9/23 선택 후 '저장하기'를 탭하면 Toast와 plan-row가 생긴다", () => {
    renderCalendar();
    expect(rows()).toHaveLength(0);

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "추석 연휴" } });
    pickDay("2026-09-22");
    pickDay("2026-09-23");
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }));

    expect(mockOpenToast).toHaveBeenCalledWith("계획을 저장했어요");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("추석 연휴");
    expect(rows()[0].textContent).toContain("9/22~9/23 · 연차 2일");
    const stored = JSON.parse(window.localStorage.getItem("lbp:plans") ?? "{}");
    expect(stored.plans[0]).toMatchObject({ name: "추석 연휴", leaveDates: ["2026-09-22", "2026-09-23"] });
  });

  it("AC-1[P0]: 날짜를 하나도 고르지 않고 저장하면 목록이 늘지 않는다", () => {
    renderCalendar();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "빈 계획" } });
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }));

    expect(rows()).toHaveLength(0);
    expect(mockOpenToast).not.toHaveBeenCalledWith("계획을 저장했어요");
  });

  it("AC-2[P0]: plan-row를 탭해 이름을 '가을 휴가'로 고치고 저장하면 이름이 바뀐다", () => {
    seedPlans([plan("p1", "추석 연휴", ["2026-09-22", "2026-09-23"])]);
    renderCalendar();

    fireEvent.click(rows()[0]);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("추석 연휴");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "가을 휴가" } });
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }));

    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("가을 휴가");
    expect(rows()[0].textContent).not.toContain("추석 연휴");
    expect(mockOpenToast).toHaveBeenCalledWith("계획을 저장했어요");
  });

  it("AC-2[P0]: '삭제' → 확인 창(제목·왼쪽 '닫기') 확인 시 목록에서 사라지고 Toast '삭제했어요'", async () => {
    seedPlans([plan("p1", "가을 휴가", ["2026-09-22", "2026-09-23"])]);
    renderCalendar();

    expect(screen.queryByRole("button", { name: "삭제" })).toBeNull(); // 새 계획 작성 중엔 삭제가 없다
    fireEvent.click(rows()[0]);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(rows()).toHaveLength(0));
    expect(mockDialog.openConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: "'가을 휴가' 계획을 삭제할까요?", cancelButton: "닫기" }),
    );
    expect(mockOpenToast).toHaveBeenCalledWith("삭제했어요");
    expect(JSON.parse(window.localStorage.getItem("lbp:plans") ?? "{}").plans).toEqual([]);
  });

  it("AC-2[P0]: 확인 창에서 '닫기'를 고르면 목록이 유지된다", async () => {
    seedPlans([plan("p1", "가을 휴가", ["2026-09-22", "2026-09-23"])]);
    mockDialog.openConfirm.mockResolvedValueOnce(false);
    renderCalendar();

    fireEvent.click(rows()[0]);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(mockDialog.openConfirm).toHaveBeenCalledTimes(1));
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("가을 휴가");
    expect(mockOpenToast).not.toHaveBeenCalledWith("삭제했어요");
  });

  it("AC-3[P1]: 계획이 없으면 아이콘과 '저장된 계획이 없어요'가 보이고, 입력이 없으면 홈 안내가 뜬다", () => {
    const { container } = renderCalendar();

    expect(screen.getByText("저장된 계획이 없어요")).toBeInTheDocument();
    expect(container.querySelector("[data-content-icon]")).not.toBeNull();
    expect(screen.getByText("남은 연차는 홈에서 입력하면 비교해 드려요")).toBeInTheDocument();
    expect(rows()).toHaveLength(0);
  });

  it("AC-3[P1]: 계획이 있으면 빈 상태가 사라지고, 입력이 있으면 홈 안내 대신 남은 연차를 보여준다", () => {
    seedPlans([plan("p1", "추석 연휴", ["2026-09-22", "2026-09-23"])]);
    seedInput();
    renderCalendar();

    expect(screen.queryByText("저장된 계획이 없어요")).toBeNull();
    expect(screen.queryByText("남은 연차는 홈에서 입력하면 비교해 드려요")).toBeNull();
    expect(screen.getByText(/선택 0일/)).toBeInTheDocument();
    expect(screen.getByText(/남은 연차/)).toBeInTheDocument();
  });

  it("AC-4[P1]: 선택 요약은 '선택 N일'이고 저장 버튼·목록·월 이동 버튼 높이가 44px 이상이다", () => {
    seedPlans([plan("p1", "추석 연휴", ["2026-09-28", "2026-09-29"])]);
    seedInput();
    renderCalendar();

    pickDay("2026-09-22");
    pickDay("2026-09-23");
    expect(screen.getByText(/선택 2일/)).toBeInTheDocument();

    expect(boxHeight(screen.getByRole("button", { name: "저장하기" }))).toBeGreaterThanOrEqual(44);
    expect(boxHeight(rows()[0])).toBeGreaterThanOrEqual(44);
    expect(boxHeight(screen.getByRole("button", { name: "다음 달" }))).toBeGreaterThanOrEqual(44);
    expect(boxHeight(screen.getByRole("button", { name: "이전 달" }))).toBeGreaterThanOrEqual(44);
  });

  it("AC-5[P1]: AdSlot·TossRewardAd가 없고 console.error가 0건이다", () => {
    seedPlans([plan("p1", "추석 연휴", ["2026-09-22", "2026-09-23"])]);
    const { container } = renderCalendar();
    fireEvent.click(rows()[0]);

    expect(container.querySelector("[data-testid='ad-slot-stub'], [data-testid='reward-gate'], [data-ad]")).toBeNull();
    expect(within(container).queryByText(/광고/)).toBeNull();
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
