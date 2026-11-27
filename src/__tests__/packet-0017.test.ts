import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { act, renderHook } from "@testing-library/react";
import {
  mockTds,
  mockRouter,
  mockNavigate,
  mockLocation,
  mockOpenToast,
  mockDialog,
} from "@/__tests__/__helpers__/mocks";
import { PlansProvider, usePlans } from "@/state/PlansContext";
import { usePlanEditor } from "@/state/usePlanEditor";
import { useDateSelection } from "@/state/useDateSelection";
import { __setClock } from "@/lib/date";
import { HOLIDAY_MAP } from "@/lib/holidays";
import { installLocalStorageMock } from "@/test/setup";
import type { LocalStorageMock } from "@/test/setup";
import type { LeavePlan } from "@/lib/types";

mockTds();
mockRouter();

const ERR_UNAVAILABLE = "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요";
const TODAY = "2026-09-21";

let ls: LocalStorageMock;
let errorSpy: ReturnType<typeof vi.spyOn>;

function setLocationState(state: unknown) {
  (mockLocation as { state: unknown }).state = state;
}

function plan(id: string, name: string, leaveDates: string[]): LeavePlan {
  return { id, name, leaveDates, createdAt: 1 };
}

function seedPlans(plans: unknown[]) {
  window.localStorage.setItem("lbp:plans", JSON.stringify({ version: 1, plans }));
  ls.reset(); // 시드로 쓴 setItem 호출은 세지 않는다
}

function wrapper({ children }: { children: ReactNode }) {
  return React.createElement(MemoryRouter, null, React.createElement(PlansProvider, null, children));
}

/** 편집 훅 + 목록(usePlans)을 함께 돌려준다 */
function renderEditor() {
  return renderHook(() => ({ editor: usePlanEditor(), plansCtx: usePlans() }), { wrapper });
}

beforeEach(() => {
  __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
  ls = installLocalStorageMock();
  setLocationState(null);
  mockNavigate.mockClear();
  mockOpenToast.mockClear();
  mockDialog.openConfirm.mockClear();
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  __setClock(null);
  ls.restore();
  errorSpy.mockRestore();
  setLocationState(null);
});

describe("계획 편집 상태 훅 — usePlanEditor", () => {
  it("AC-1[P0]: draft로 진입하면 이름·선택 2일·viewMonth 2026-09가 채워지고 state를 비운다(재적용 없음)", () => {
    setLocationState({
      draft: { name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"] },
    });
    const { result, rerender } = renderEditor();

    expect(result.current.editor.name).toBe("9/22~9/27 휴가");
    expect(result.current.editor.selection.selected).toEqual(["2026-09-22", "2026-09-23"]);
    expect(result.current.editor.viewMonth).toBe("2026-09");
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(expect.any(String), { replace: true, state: null });

    // 사용자가 수정한 뒤 다시 렌더돼도 draft를 또 적용하지 않는다
    act(() => result.current.editor.setName("내가 바꾼 이름"));
    rerender();
    expect(result.current.editor.name).toBe("내가 바꾼 이름");
    expect(mockNavigate).toHaveBeenCalledTimes(1);
  });

  it("AC-2[P0]: 이름이 비면 '내 휴가 1'로 저장하고 Toast '계획을 저장했어요'를 낸 뒤 폼을 비운다", () => {
    const { result } = renderEditor();
    act(() => result.current.editor.selection.replace(["2026-09-22", "2026-09-23"]));
    act(() => result.current.editor.save());

    expect(mockOpenToast).toHaveBeenCalledWith("계획을 저장했어요");
    expect(result.current.plansCtx.plans.map((p) => p.name)).toEqual(["내 휴가 1"]);
    expect(result.current.editor.name).toBe("");
    expect(result.current.editor.selection.selected).toEqual([]);
  });

  it("AC-2[P0]: 저장 실패 시 error 문구를 그대로 Toast로 보여주고 이름·선택일·viewMonth를 유지한다", () => {
    const { result } = renderEditor();
    act(() => {
      result.current.editor.setName("가".repeat(21));
      result.current.editor.selection.replace(["2026-09-22", "2026-09-23"]);
      result.current.editor.setViewMonth("2026-09");
    });
    act(() => result.current.editor.save());

    expect(mockOpenToast).toHaveBeenCalledTimes(1);
    expect(mockOpenToast).toHaveBeenCalledWith("계획 이름은 20자 이내로 입력해주세요");
    expect(result.current.editor.name).toBe("가".repeat(21));
    expect(result.current.editor.selection.selected).toEqual(["2026-09-22", "2026-09-23"]);
    expect(result.current.editor.viewMonth).toBe("2026-09");
    expect(result.current.plansCtx.plans).toEqual([]);
  });

  it("AC-3[P0]: 삭제는 확인 후 성공하면 Toast '삭제했어요'를 내고 목록에서 사라진다", async () => {
    const target = plan("p1", "가을 휴가", ["2026-10-12", "2026-10-13"]);
    seedPlans([target]);
    const { result } = renderEditor();
    act(() => result.current.editor.startEdit(target));
    expect(result.current.editor.editingId).toBe("p1");

    await act(async () => {
      await result.current.editor.confirmRemove();
    });

    expect(mockDialog.openConfirm).toHaveBeenCalledTimes(1);
    const dialogArg = JSON.stringify(mockDialog.openConfirm.mock.calls[0][0]);
    expect(dialogArg).toContain("'가을 휴가' 계획을 삭제할까요?");
    expect(dialogArg).toContain("닫기");
    expect(mockOpenToast).toHaveBeenCalledWith("삭제했어요");
    expect(result.current.plansCtx.plans).toEqual([]);
    expect(result.current.editor.editingId).toBeNull();
  });

  it("AC-3[P0]: 삭제 실패(setItem·removeItem 예외)면 저장소 문구 Toast, 목록·폼 유지, '삭제했어요' 0건", async () => {
    const target = plan("p1", "가을 휴가", ["2026-10-12", "2026-10-13"]);
    seedPlans([target]);
    const { result } = renderEditor();
    act(() => result.current.editor.startEdit(target));
    ls.failSetItem = true;
    ls.failRemoveItem = true;

    await act(async () => {
      await result.current.editor.confirmRemove();
    });

    expect(mockOpenToast).toHaveBeenCalledWith(ERR_UNAVAILABLE);
    expect(mockOpenToast).not.toHaveBeenCalledWith("삭제했어요");
    expect(result.current.plansCtx.plans.map((p) => p.id)).toEqual(["p1"]);
    expect(result.current.editor.name).toBe("가을 휴가");
    expect(result.current.editor.selection.selected).toEqual(["2026-10-12", "2026-10-13"]);
    expect(result.current.editor.editingId).toBe("p1");
  });

  it("AC-3: 확인 창에서 닫으면 삭제하지 않고 Toast도 없다", async () => {
    const target = plan("p1", "가을 휴가", ["2026-10-12"]);
    seedPlans([target]);
    const { result } = renderEditor();
    act(() => result.current.editor.startEdit(target));
    mockDialog.openConfirm.mockResolvedValueOnce(false);

    await act(async () => {
      await result.current.editor.confirmRemove();
    });

    expect(result.current.plansCtx.plans).toHaveLength(1);
    expect(mockOpenToast).not.toHaveBeenCalled();
  });

  it("AC-4[P0]: 깨진 계획 2개(이름 21자·중복 id)는 진입 시 Toast 1회, 진입 중 쓰기·삭제 0회", () => {
    seedPlans([
      plan("a", "A", ["2026-10-12"]),
      plan("b", "B", ["2026-10-13"]),
      plan("c", "C", ["2026-10-14"]),
      plan("d", "가".repeat(21), ["2026-10-15"]),
      plan("a", "E", ["2026-10-16"]),
    ]);
    const { result, rerender } = renderEditor();
    rerender();

    expect(result.current.plansCtx.plans.map((p) => p.id)).toEqual(["a", "b", "c"]);
    const skipToasts = mockOpenToast.mock.calls.filter(
      (c) => c[0] === "저장된 계획 중 2개를 불러오지 못해 제외했어요",
    );
    expect(skipToasts).toHaveLength(1);
    expect(ls.setItemCalls).toBe(0);
    expect(ls.removeItemCalls).toBe(0);
  });

  it("AC-5[P0]: localStorage 접근이 SecurityError여도 빈 목록·Toast 0건·console.error 0건, draft는 적용된다", () => {
    ls.failGetItem = true;
    setLocationState({
      draft: { name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"] },
    });
    const { result } = renderEditor();

    expect(result.current.plansCtx.plans).toEqual([]);
    expect(mockOpenToast).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(result.current.editor.name).toBe("9/22~9/27 휴가");
    expect(result.current.editor.selection.selected).toEqual(["2026-09-22", "2026-09-23"]);
  });
});

describe("useDateSelection", () => {
  const base = { today: TODAY, holidays: HOLIDAY_MAP };

  it("날짜를 차례로 토글하면 오름차순으로 선택되고 다시 토글하면 해제된다", () => {
    const { result } = renderHook(() => useDateSelection({ ...base, plans: [] }));
    act(() => {
      expect(result.current.toggle("2026-09-23")).toBeNull();
      expect(result.current.toggle("2026-09-22")).toBeNull();
    });
    expect(result.current.selected).toEqual(["2026-09-22", "2026-09-23"]);
    act(() => {
      result.current.toggle("2026-09-22");
    });
    expect(result.current.selected).toEqual(["2026-09-23"]);
  });

  it("쉬는 날·다른 계획에 든 날은 문구를 돌려주고 선택하지 않으며, excludeId면 선택된다", () => {
    const other = plan("x", "추석 연휴", ["2026-09-22"]);
    const { result } = renderHook(() => useDateSelection({ ...base, plans: [other] }));
    let weekend: string | null = null;
    let conflict: string | null = null;
    act(() => {
      weekend = result.current.toggle("2026-09-26");
      conflict = result.current.toggle("2026-09-22");
    });
    expect(weekend).toBe("쉬는 날에는 연차를 쓸 수 없어요");
    expect(conflict).toBe("이미 '추석 연휴' 계획에 포함된 날이에요");
    expect(result.current.selected).toEqual([]);

    const editing = renderHook(() => useDateSelection({ ...base, plans: [other], excludeId: "x" }));
    act(() => {
      editing.result.current.toggle("2026-09-22");
    });
    expect(editing.result.current.selected).toEqual(["2026-09-22"]);
  });
});
