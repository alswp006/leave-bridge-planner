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
import { __setClock } from "@/lib/date";
import { installLocalStorageMock } from "@/test/setup";
import type { LocalStorageMock } from "@/test/setup";
import type { LeavePlan } from "@/lib/types";

mockTds();
mockRouter();

let ls: LocalStorageMock;
let errorSpy: ReturnType<typeof vi.spyOn>;

function setLocationState(state: unknown) {
  (mockLocation as { state: unknown }).state = state;
}

function seedPlans(plans: LeavePlan[]) {
  window.localStorage.setItem("lbp:plans", JSON.stringify({ version: 1, plans }));
  ls.reset();
}

function wrapper({ children }: { children: ReactNode }) {
  return React.createElement(MemoryRouter, null, React.createElement(PlansProvider, null, children));
}

function renderEditor() {
  return renderHook(() => ({ editor: usePlanEditor(), plansCtx: usePlans() }), { wrapper });
}

const autumn: LeavePlan = { id: "p1", name: "가을 휴가", leaveDates: ["2026-10-12", "2026-10-13"], createdAt: 1 };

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

describe("usePlanEditor", () => {
  it("state 없이 들어오면 빈 폼, 이번 달 달력이고 navigate를 부르지 않는다", () => {
    const { result } = renderEditor();
    expect(result.current.editor.name).toBe("");
    expect(result.current.editor.selection.selected).toEqual([]);
    expect(result.current.editor.viewMonth).toBe("2026-09");
    expect(result.current.editor.editingId).toBeNull();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("모양이 틀린 draft는 무시하고 state만 비운다", () => {
    setLocationState({ draft: { name: 7, leaveDates: ["2026-09-22", "아무 글자", 3] } });
    const { result } = renderEditor();
    expect(result.current.editor.name).toBe("");
    expect(result.current.editor.selection.selected).toEqual(["2026-09-22"]);
    expect(mockNavigate).toHaveBeenCalledWith(expect.any(String), { replace: true, state: null });
  });

  it("draft의 첫 날이 있는 달로 달력을 연다", () => {
    setLocationState({ draft: { name: "추석", leaveDates: ["2026-11-02"] } });
    const { result } = renderEditor();
    expect(result.current.editor.viewMonth).toBe("2026-11");
  });

  it("편집 중 저장하면 새 계획을 만들지 않고 그 계획을 고친다", () => {
    seedPlans([autumn]);
    const { result } = renderEditor();
    act(() => result.current.editor.startEdit(autumn));
    expect(result.current.editor.viewMonth).toBe("2026-10");
    act(() => result.current.editor.setName("겨울 휴가"));
    act(() => result.current.editor.save());

    expect(mockOpenToast).toHaveBeenCalledWith("계획을 저장했어요");
    expect(result.current.plansCtx.plans).toHaveLength(1);
    expect(result.current.plansCtx.plans[0]).toMatchObject({ id: "p1", name: "겨울 휴가" });
    expect(result.current.editor.editingId).toBeNull();
  });

  it("편집 중인 계획의 날짜는 다시 고를 수 있다", () => {
    seedPlans([autumn]);
    const { result } = renderEditor();
    act(() => result.current.editor.startEdit(autumn));
    act(() => result.current.editor.toggleDate("2026-10-13"));
    expect(result.current.editor.selection.selected).toEqual(["2026-10-12"]);
    expect(mockOpenToast).not.toHaveBeenCalled();
  });

  it("toggleDate는 고를 수 없는 날이면 이유를 Toast로 보여준다", () => {
    seedPlans([autumn]);
    const { result } = renderEditor();
    act(() => result.current.editor.toggleDate("2026-10-12"));
    expect(mockOpenToast).toHaveBeenCalledWith("이미 '가을 휴가' 계획에 포함된 날이에요");
    expect(result.current.editor.selection.selected).toEqual([]);
  });

  it("선택일이 없으면 저장하지 않고 검증 문구를 그대로 보여준다", () => {
    const { result } = renderEditor();
    act(() => result.current.editor.save());
    expect(mockOpenToast).toHaveBeenCalledTimes(1);
    expect(mockOpenToast).toHaveBeenCalledWith("연차 사용일을 1일 이상 선택해주세요");
    expect(result.current.plansCtx.plans).toEqual([]);
  });

  it("편집 중이 아니면 삭제 확인을 열지 않는다", async () => {
    const { result } = renderEditor();
    await act(async () => {
      await result.current.editor.confirmRemove();
    });
    expect(mockDialog.openConfirm).not.toHaveBeenCalled();
    expect(mockOpenToast).not.toHaveBeenCalled();
  });

  it("삭제 확인 창의 왼쪽 버튼은 '닫기'다", async () => {
    seedPlans([autumn]);
    const { result } = renderEditor();
    act(() => result.current.editor.startEdit(autumn));
    await act(async () => {
      await result.current.editor.confirmRemove();
    });
    expect(mockDialog.openConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: "'가을 휴가' 계획을 삭제할까요?", cancelButton: "닫기" }),
    );
  });
});
