import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { HOL_B } from "@/test/fixtures";
import type { LeavePlan } from "@/lib/types";
import { CalendarGrid } from "@/components/CalendarGrid";
import { useDateSelection } from "@/state/useDateSelection";
import {
  summarizePlan,
  defaultPlanName,
  summarizeSelection,
  draftStartMonth,
} from "@/lib/calendarSummary";

mockAll();

// 오늘 2026-09-21(월), 공휴일 HOL_B 고정
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-21T09:00:00+09:00"));
});

const CHUSEOK: LeavePlan = {
  id: "p1",
  name: "추석 연휴",
  leaveDates: ["2026-09-22"],
  createdAt: 1000,
};

function renderGrid(props: Partial<React.ComponentProps<typeof CalendarGrid>> = {}) {
  const onToggle = vi.fn();
  const onMonthChange = vi.fn();
  const utils = render(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(CalendarGrid, {
        month: "2026-09",
        selected: [],
        holidays: HOL_B,
        onToggle,
        onMonthChange,
        ...props,
      }),
    ),
  );
  return { ...utils, onToggle, onMonthChange };
}

const cell = (iso: string) => screen.getByTestId(`day-${iso}`);

describe("계획 달력 컴포넌트·로직 — CalendarGrid·useDateSelection·calendarSummary", () => {
  it("AC-1[P0]: 7열 grid, 셀 높이 ≥ 44px, 월 라벨, 공휴일 이름, adaptive 색상", () => {
    renderGrid({ selected: ["2026-09-22"] });
    const grid = screen.getByTestId("calendar-grid");
    expect(grid.style.display).toBe("grid");
    expect(grid.style.gridTemplateColumns).toContain("repeat(7");
    const c = cell("2026-09-23");
    const h = parseInt(c.style.height || c.style.minHeight, 10);
    expect(h).toBeGreaterThanOrEqual(44);
    expect(screen.getByText("2026년 9월")).toBeInTheDocument();
    // 9/24~9/26 세 날 아래에 공휴일 이름
    expect(screen.getAllByText("테스트공휴일")).toHaveLength(3);
    expect(cell("2026-09-22").getAttribute("style")).toContain("var(--adaptive");
    expect(cell("2026-09-26").getAttribute("style")).toContain("var(--adaptive");
  });

  it("AC-1[P0]: 이전은 현재 월에서, 다음은 2027년 12월에서 disabled", () => {
    const first = renderGrid({ month: "2026-09" });
    expect(screen.getByRole("button", { name: "이전 달" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "다음 달" })).not.toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "다음 달" }));
    expect(first.onMonthChange).toHaveBeenCalledWith("2026-10");
    first.unmount();

    const last = renderGrid({ month: "2027-12" });
    expect(screen.getByText("2027년 12월")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음 달" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "이전 달" })).not.toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "이전 달" }));
    expect(last.onMonthChange).toHaveBeenCalledWith("2027-11");
  });

  it("AC-2[P0]: 9/22·9/23 탭 → 선택 2일, 9/22 다시 탭 → 선택 1일", () => {
    const { result } = renderHook(() =>
      useDateSelection({ today: "2026-09-21", holidays: HOL_B, plans: [] }),
    );
    expect(result.current.selected).toEqual([]);
    act(() => {
      expect(result.current.toggle("2026-09-22")).toBeNull();
    });
    act(() => {
      expect(result.current.toggle("2026-09-23")).toBeNull();
    });
    expect(result.current.selected).toEqual(["2026-09-22", "2026-09-23"]);

    // 그리드에는 aria-pressed로 반영
    const g = renderGrid({ selected: result.current.selected });
    expect(cell("2026-09-22")).toHaveAttribute("aria-pressed", "true");
    expect(cell("2026-09-23")).toHaveAttribute("aria-pressed", "true");
    expect(summarizeSelection({ selectedCount: 2, remainingLeave: 3 })).toBe("선택 2일 · 남은 연차 3일");
    g.unmount();

    act(() => {
      result.current.toggle("2026-09-22");
    });
    expect(result.current.selected).toEqual(["2026-09-23"]);
    renderGrid({ selected: result.current.selected });
    expect(cell("2026-09-22")).toHaveAttribute("aria-pressed", "false");
    expect(summarizeSelection({ selectedCount: 1, remainingLeave: 4 })).toBe("선택 1일 · 남은 연차 4일");
  });

  it("AC-2[P0]: 셀을 탭하면 onToggle(date)가 호출된다", () => {
    const { onToggle } = renderGrid();
    fireEvent.click(cell("2026-09-22"));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith("2026-09-22");
  });

  it("AC-3[P1]: 쉬는 날·다른 계획 날짜는 메시지를 반환하고 선택되지 않는다", () => {
    const { result } = renderHook(() =>
      useDateSelection({ today: "2026-09-21", holidays: HOL_B, plans: [CHUSEOK] }),
    );
    let weekend: string | null = null;
    let conflict: string | null = null;
    act(() => {
      weekend = result.current.toggle("2026-09-26"); // 토요일(공휴일 겸)
    });
    act(() => {
      conflict = result.current.toggle("2026-09-22");
    });
    expect(weekend).toBe("쉬는 날에는 연차를 쓸 수 없어요");
    expect(conflict).toBe("이미 '추석 연휴' 계획에 포함된 날이에요");
    expect(result.current.selected).toEqual([]);
  });

  it("AC-3[P1]: 과거 날짜 셀은 disabled라 탭해도 반응이 없다", () => {
    const { onToggle } = renderGrid();
    const past = cell("2026-09-20");
    expect(past).toBeDisabled();
    fireEvent.click(past);
    expect(onToggle).not.toHaveBeenCalled();
    expect(cell("2026-09-21")).not.toBeDisabled();
  });

  it("AC-4[P0]: summarizePlan·기본 이름·draft 시작 월", () => {
    expect(summarizePlan(["2026-09-22", "2026-09-23"])).toBe("9/22~9/23 · 연차 2일");
    expect(defaultPlanName([])).toBe("내 휴가 1");
    expect(defaultPlanName([{ ...CHUSEOK, name: "내 휴가 1" }])).toBe("내 휴가 2");
    expect(draftStartMonth({ name: "x", leaveDates: ["2026-11-02", "2026-11-03"] }, "2026-09-21")).toBe("2026-11");
    expect(draftStartMonth(undefined, "2026-09-21")).toBe("2026-09");
  });

  it("AC-5[P0]: 남은 연차 입력이 없으면 홈 입력 안내 문구", () => {
    expect(summarizeSelection({ selectedCount: 2, remainingLeave: null })).toBe(
      "남은 연차는 홈에서 입력하면 비교해 드려요",
    );
    expect(summarizeSelection({ selectedCount: 0, remainingLeave: null })).toBe(
      "남은 연차는 홈에서 입력하면 비교해 드려요",
    );
  });
});
