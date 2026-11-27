/**
 * 패킷 0009 — 상태관리: PlansContext + useBridgePlan + renderWithProviders.
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/state/PlansContext.tsx
 *      PlansProvider({ children }) / usePlans(): {
 *        plans: LeavePlan[]; skippedCount: number; reload(): void;
 *        add(draft): WriteResult; update(id, draft): WriteResult; remove(id): WriteResult }
 *      마운트 시 readPlans()를 1회 호출. 쓰기 함수는 plansWrite(addPlan/updatePlan/deletePlan)의
 *      결과를 그대로 돌려주고, ok:true일 때만 loadPlans()로 목록을 다시 읽는다.
 *  - src/state/useBridgePlan.ts
 *      useBridgePlan(input: { leaveDays; deadline } | null, holidays): PlanResult | null
 *      오늘은 getToday()에서 가져온다(date.ts의 __setClock 주입을 따른다).
 *  - src/test/renderWithProviders.tsx
 *      renderWithProviders(ui, { initialEntries?: InitialEntry[] }) — MemoryRouter + PlansProvider.
 *      initialEntries 항목은 { pathname, state }를 받는다. render 결과를 그대로 돌려준다.
 */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, screen } from "@testing-library/react";
import { useLocation } from "react-router-dom";

import { PlansProvider, usePlans } from "@/state/PlansContext";
import { useBridgePlan } from "@/state/useBridgePlan";
import { renderWithProviders } from "@/test/renderWithProviders";
import { __setClock } from "@/lib/date";
import { HOL_B, TODAY_FIX } from "@/test/fixtures";
import { installLocalStorageMock, type LocalStorageMock } from "@/test/setup";
import type { LeavePlan } from "@/lib/types";

vi.mock("@/lib/storage/plansRead", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage/plansRead")>();
  return { ...actual, readPlans: vi.fn(actual.readPlans) };
});
import { readPlans } from "@/lib/storage/plansRead";

type Ctx = ReturnType<typeof usePlans>;
let ctx: Ctx;
function Probe() {
  ctx = usePlans();
  return React.createElement(
    "div",
    { "data-testid": "names" },
    ctx.plans.map((p) => p.name).join(","),
  );
}

const PLAN_A: LeavePlan = { id: "a1", name: "추석 연휴", leaveDates: ["2026-10-02"], createdAt: 1 };
const BROKEN = { id: "", name: "깨진 계획", leaveDates: ["2026-10-06"], createdAt: 2 };

function seed(storage: Storage) {
  storage.setItem("lbp:plans", JSON.stringify({ version: 1, plans: [PLAN_A, BROKEN] }));
}

let mock: LocalStorageMock;

beforeEach(() => {
  mock = installLocalStorageMock();
  vi.mocked(readPlans).mockClear();
});

afterEach(() => {
  mock.restore();
  __setClock(null);
});

describe("상태관리 — PlansContext + useBridgePlan + 테스트 렌더 헬퍼", () => {
  it("AC-1[P0]: 마운트 시 readPlans를 1회 호출하고 plans·skippedCount를 공급하며 쓰기는 0회다", () => {
    seed(window.localStorage);
    mock.reset();

    renderWithProviders(React.createElement(Probe));

    expect(readPlans).toHaveBeenCalledTimes(1);
    expect(ctx.plans).toEqual([PLAN_A]);
    expect(ctx.skippedCount).toBe(1);
    expect(screen.getByTestId("names").textContent).toBe("추석 연휴");
    expect(mock.setItemCalls).toBe(0);
    expect(mock.removeItemCalls).toBe(0);
  });

  it("AC-1[P0]: 저장된 계획이 없으면 빈 목록과 skippedCount 0을 공급한다", () => {
    renderWithProviders(React.createElement(Probe));

    expect(ctx.plans).toEqual([]);
    expect(ctx.skippedCount).toBe(0);
    expect(mock.setItemCalls).toBe(0);
  });

  it("AC-2[P0]: add·update·remove가 실패하면 {ok:false,error}를 그대로 반환하고 plans는 그대로다", () => {
    seed(window.localStorage);
    renderWithProviders(React.createElement(Probe));
    mock.failSetItem = true;

    let added: ReturnType<Ctx["add"]> | undefined;
    let updated: ReturnType<Ctx["update"]> | undefined;
    let removed: ReturnType<Ctx["remove"]> | undefined;
    act(() => {
      added = ctx.add({ name: "가을 휴가", leaveDates: ["2026-10-05"] });
      updated = ctx.update("a1", { name: "추석 휴가", leaveDates: ["2026-10-02"] });
      removed = ctx.remove("a1");
    });

    expect(added).toEqual({ ok: false, error: "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요" });
    expect(updated).toEqual({ ok: false, error: "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요" });
    expect(removed).toEqual({ ok: false, error: "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요" });
    expect(ctx.plans).toEqual([PLAN_A]);
    expect(screen.getByTestId("names").textContent).toBe("추석 연휴");
  });

  it("AC-2[P0]: 존재하지 않는 id의 remove는 {ok:false,error}를 돌려주고 plans는 그대로다", () => {
    seed(window.localStorage);
    renderWithProviders(React.createElement(Probe));

    let result: ReturnType<Ctx["remove"]> | undefined;
    act(() => {
      result = ctx.remove("nope");
    });

    expect(result).toEqual({ ok: false, error: "존재하지 않는 계획이에요" });
    expect(ctx.plans).toEqual([PLAN_A]);
  });

  it("AC-2[P0]: 쓰기에 성공하면 loadPlans 결과로 목록이 다시 그려진다", () => {
    seed(window.localStorage);
    renderWithProviders(React.createElement(Probe));

    let added: ReturnType<Ctx["add"]> | undefined;
    act(() => {
      added = ctx.add({ name: "가을 휴가", leaveDates: ["2026-10-05"] });
    });
    expect(added?.ok).toBe(true);
    expect(ctx.plans.map((p) => p.name)).toEqual(["추석 연휴", "가을 휴가"]);
    expect(screen.getByTestId("names").textContent).toBe("추석 연휴,가을 휴가");

    act(() => {
      const r = ctx.update("a1", { name: "추석 휴가", leaveDates: ["2026-10-02"] });
      expect(r.ok).toBe(true);
    });
    expect(ctx.plans.map((p) => p.name)).toEqual(["추석 휴가", "가을 휴가"]);

    let removed: ReturnType<Ctx["remove"]> | undefined;
    act(() => {
      removed = ctx.remove("a1");
    });
    expect(removed).toEqual({ ok: true });
    expect(ctx.plans.map((p) => p.name)).toEqual(["가을 휴가"]);
  });

  it("AC-3[P0]: useBridgePlan(null)은 null을 반환한다", () => {
    __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
    const { result } = renderHook(() => useBridgePlan(null, HOL_B));

    expect(result.current).toBeNull();
    expect(result.current === null).toBe(true);
  });

  it("AC-3[P0]: 연차 2일·기한 2026-10-16·오늘 2026-09-21·HOL_B면 ok:true에 bridges 3개다", () => {
    __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
    const { result } = renderHook(() => useBridgePlan({ leaveDays: 2, deadline: "2026-10-16" }, HOL_B));

    expect(TODAY_FIX).toBe("2026-09-21");
    expect(result.current?.ok).toBe(true);
    if (result.current?.ok) {
      expect(result.current.bridges).toHaveLength(3);
    }
  });

  it("AC-3[P0]: 잘못된 입력은 {ok:false,error}를 돌려준다", () => {
    __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
    const { result } = renderHook(() => useBridgePlan({ leaveDays: 0, deadline: "2026-10-16" }, HOL_B));

    expect(result.current).toEqual({ ok: false, error: "invalid_leave_days" });
  });

  it("AC-4[P0]: 주입한 오늘 날짜를 따른다 — 기한이 오늘이면 invalid_deadline, 하루 전 오늘이면 ok", () => {
    __setClock(() => new Date(2026, 9, 16, 9, 0, 0)); // 오늘 = 2026-10-16 = 기한
    const late = renderHook(() => useBridgePlan({ leaveDays: 2, deadline: "2026-10-16" }, HOL_B));
    expect(late.result.current).toEqual({ ok: false, error: "invalid_deadline" });
    late.unmount();

    __setClock(() => new Date(2026, 8, 21, 9, 0, 0));
    const early = renderHook(() => useBridgePlan({ leaveDays: 2, deadline: "2026-10-16" }, HOL_B));
    expect(early.result.current?.ok).toBe(true);
  });

  it("AC-5[P1]: renderWithProviders는 MemoryRouter + PlansProvider로 감싸 initialEntries와 location.state를 전달한다", () => {
    seed(window.localStorage);
    function Where() {
      const loc = useLocation();
      const { plans } = usePlans();
      return React.createElement(
        "div",
        { "data-testid": "where" },
        `${loc.pathname}|${JSON.stringify(loc.state)}|${plans.length}`,
      );
    }

    renderWithProviders(React.createElement(Where), {
      initialEntries: [{ pathname: "/result", state: { input: { leaveDays: 2, dailyWage: null, deadline: "2026-12-31" } } }],
    });

    expect(screen.getByTestId("where").textContent).toBe(
      '/result|{"input":{"leaveDays":2,"dailyWage":null,"deadline":"2026-12-31"}}|1',
    );
  });

  it("AC-5[P1]: PlansProvider를 renderHook wrapper로 단독 사용해도 같은 값을 공급한다", () => {
    seed(window.localStorage);
    const { result } = renderHook(() => usePlans(), { wrapper: PlansProvider });

    expect(result.current.plans).toEqual([PLAN_A]);
    expect(result.current.skippedCount).toBe(1);
  });
});
