import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDateSelection } from "@/state/useDateSelection";
import { HOLIDAY_MAP } from "@/lib/holidays";
import type { LeavePlan } from "@/lib/types";

const TODAY = "2026-09-21";
const base = { today: TODAY, holidays: HOLIDAY_MAP };

function plan(id: string, name: string, leaveDates: string[]): LeavePlan {
  return { id, name, leaveDates, createdAt: 1 };
}

describe("useDateSelection", () => {
  it("연달아 토글해도 오름차순으로 쌓이고 다시 토글하면 해제된다", () => {
    const { result } = renderHook(() => useDateSelection({ ...base, plans: [] }));
    act(() => {
      expect(result.current.toggle("2026-09-23")).toBeNull();
      expect(result.current.toggle("2026-09-22")).toBeNull();
    });
    expect(result.current.selected).toEqual(["2026-09-22", "2026-09-23"]);
    act(() => {
      result.current.toggle("2026-09-23");
    });
    expect(result.current.selected).toEqual(["2026-09-22"]);
  });

  it("주말·공휴일은 문구를 돌려주고 선택하지 않는다", () => {
    const { result } = renderHook(() => useDateSelection({ ...base, plans: [] }));
    let weekend: string | null = null;
    let holiday: string | null = null;
    act(() => {
      weekend = result.current.toggle("2026-09-26");
      holiday = result.current.toggle("2026-10-09"); // 한글날(금)
    });
    expect(weekend).toBe("쉬는 날에는 연차를 쓸 수 없어요");
    expect(holiday).toBe("쉬는 날에는 연차를 쓸 수 없어요");
    expect(result.current.selected).toEqual([]);
  });

  it("다른 계획에 든 날은 계획 이름을 담은 문구를 주고, excludeId인 계획의 날은 고를 수 있다", () => {
    const other = plan("x", "추석 연휴", ["2026-09-22"]);
    const blocked = renderHook(() => useDateSelection({ ...base, plans: [other] }));
    let message: string | null = null;
    act(() => {
      message = blocked.result.current.toggle("2026-09-22");
    });
    expect(message).toBe("이미 '추석 연휴' 계획에 포함된 날이에요");
    expect(blocked.result.current.selected).toEqual([]);

    const editing = renderHook(() => useDateSelection({ ...base, plans: [other], excludeId: "x" }));
    act(() => {
      editing.result.current.toggle("2026-09-22");
    });
    expect(editing.result.current.selected).toEqual(["2026-09-22"]);
  });

  it("오늘보다 앞선 날은 조용히 무시한다", () => {
    const { result } = renderHook(() => useDateSelection({ ...base, plans: [] }));
    let message: string | null = "x";
    act(() => {
      message = result.current.toggle("2026-09-18");
    });
    expect(message).toBeNull();
    expect(result.current.selected).toEqual([]);
  });

  it("initial과 replace는 중복을 없애고 오름차순으로 정리한다", () => {
    const { result } = renderHook(() =>
      useDateSelection({ ...base, plans: [], initial: ["2026-09-23", "2026-09-22", "2026-09-23"] }),
    );
    expect(result.current.selected).toEqual(["2026-09-22", "2026-09-23"]);
    act(() => result.current.replace(["2026-10-02", "2026-09-30"]));
    expect(result.current.selected).toEqual(["2026-09-30", "2026-10-02"]);
    act(() => result.current.replace([]));
    expect(result.current.selected).toEqual([]);
  });
});
