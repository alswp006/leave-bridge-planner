import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { PlansProvider, usePlans } from "@/state/PlansContext";
import { installLocalStorageMock } from "@/test/setup";
import type { LocalStorageMock } from "@/test/setup";

let mock: LocalStorageMock;
beforeEach(() => {
  mock = installLocalStorageMock();
});
afterEach(() => mock.restore());

describe("PlansProvider", () => {
  it("저장된 계획이 없으면 빈 목록을 공급한다", () => {
    const { result } = renderHook(() => usePlans(), { wrapper: PlansProvider });
    expect(result.current.plans).toEqual([]);
    expect(result.current.skippedCount).toBe(0);
  });

  it("add 성공 시 목록이 갱신되고 reload도 같은 목록을 읽는다", () => {
    const { result } = renderHook(() => usePlans(), { wrapper: PlansProvider });
    act(() => {
      expect(result.current.add({ name: "가을 휴가", leaveDates: ["2026-10-05"] }).ok).toBe(true);
    });
    expect(result.current.plans.map((p) => p.name)).toEqual(["가을 휴가"]);
    act(() => result.current.reload());
    expect(result.current.plans).toHaveLength(1);
  });

  it("Provider 밖에서 usePlans를 쓰면 던진다", () => {
    expect(() => renderHook(() => usePlans())).toThrow();
  });
});
