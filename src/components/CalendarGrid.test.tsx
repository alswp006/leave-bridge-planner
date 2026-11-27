import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { mockAll } from "@/__tests__/__helpers__/mocks";
import { HOL_B } from "@/test/fixtures";
import { CalendarGrid } from "@/components/CalendarGrid";

mockAll();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-21T09:00:00+09:00"));
});

describe("CalendarGrid", () => {
  it("첫 주 앞 빈칸과 요일 헤더를 그린다(2026-09-01은 화요일)", () => {
    render(<CalendarGrid month="2026-09" selected={[]} holidays={HOL_B} onToggle={vi.fn()} onMonthChange={vi.fn()} />);
    ["일", "월", "화", "수", "목", "금", "토"].forEach((d) => expect(screen.getByText(d)).toBeInTheDocument());
    expect(screen.getAllByTestId(/^day-2026-09-/)).toHaveLength(30);
  });

  it("쉬는 날 셀도 onToggle을 부른다(판정은 부모 몫)", () => {
    const onToggle = vi.fn();
    render(<CalendarGrid month="2026-09" selected={[]} holidays={HOL_B} onToggle={onToggle} onMonthChange={vi.fn()} />);
    fireEvent.click(screen.getByTestId("day-2026-09-26"));
    expect(onToggle).toHaveBeenCalledWith("2026-09-26");
  });

  it("연말에서 다음 달은 다음 해 1월로 넘어간다", () => {
    const onMonthChange = vi.fn();
    render(<CalendarGrid month="2026-12" selected={[]} onToggle={vi.fn()} onMonthChange={onMonthChange} />);
    fireEvent.click(screen.getByRole("button", { name: "다음 달" }));
    expect(onMonthChange).toHaveBeenCalledWith("2027-01");
  });
});
