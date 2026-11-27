import { describe, it, expect, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useBridgePlan } from "@/state/useBridgePlan";
import { __setClock } from "@/lib/date";
import { HOL_B } from "@/test/fixtures";

afterEach(() => __setClock(null));

describe("useBridgePlan", () => {
  it("입력이 null이면 null이다", () => {
    const { result } = renderHook(() => useBridgePlan(null, HOL_B));
    expect(result.current).toBeNull();
  });

  it("주입한 오늘 기준으로 계산한다", () => {
    __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
    const { result } = renderHook(() => useBridgePlan({ leaveDays: 2, deadline: "2026-10-16" }, HOL_B));
    expect(result.current?.ok).toBe(true);
  });
});
