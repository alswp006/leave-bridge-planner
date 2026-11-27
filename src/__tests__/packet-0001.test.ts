/**
 * 패킷 0001 — 도메인 타입 + RouteState + 테스트 환경·픽스처.
 *
 * 이 패킷은 화면이 없다(순수 타입 + 픽스처 + 테스트 환경). 그래서 TDS·react-router·AppState 목은 걸지 않는다 —
 * 렌더하지 않는 테스트에 목을 걸면 검증하는 것이 없어진다. 타입의 "모양"은 tsc --noEmit이 진짜 게이트이고,
 * 이 파일은 (1) 런타임 export가 0개인지, (2) 타입 이름이 실제로 export되는지, (3) 타입 계약을 값으로 찍어
 * tsc가 잡는지, (4) 픽스처 값이 SPEC과 같은지를 vitest로 확인한다.
 */
import { describe, it, expect, expectTypeOf } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as RuntimeTypes from "@/lib/types";
import type {
  ISODate,
  PlannerInput,
  Holiday,
  HolidayYearData,
  BridgeBlock,
  LeaveCountRow,
  PlanError,
  PlanResult,
  NextLongWeekend,
  LeavePlan,
  LeavePlanDraft,
  StoredInput,
  StoredPlans,
  PlansReadResult,
  ResultRouteState,
  CalendarRouteState,
} from "@/lib/types";
import { TODAY_FIX, HOL_A, HOL_B } from "@/test/fixtures";

const TYPES_SOURCE = readFileSync(fileURLToPath(new URL("../lib/types.ts", import.meta.url)), "utf8");

describe("도메인 타입 + RouteState + 테스트 환경·픽스처", () => {
  it("AC-1: types.ts는 런타임 export가 하나도 없다(순수 타입 모듈)", () => {
    // const·function·class 같은 값 export가 하나라도 있으면 여기서 이름이 드러난다.
    expect(Object.keys(RuntimeTypes)).toEqual([]);
    expect(Object.keys(RuntimeTypes).length).toBe(0);
  });

  it("AC-1: 14개 도메인 타입을 type/interface로 export하고, 소스에 런타임 선언(const·let·var·function·class·enum)이 없다", () => {
    const names: string[] = [
      "ISODate",
      "PlannerInput",
      "Holiday",
      "HolidayYearData",
      "BridgeBlock",
      "LeaveCountRow",
      "PlanError",
      "PlanResult",
      "NextLongWeekend",
      "LeavePlan",
      "LeavePlanDraft",
      "StoredInput",
      "StoredPlans",
      "PlansReadResult",
    ];
    const missing = names.filter(
      (name) => !new RegExp(`^export\\s+(type|interface)\\s+${name}\\b`, "m").test(TYPES_SOURCE),
    );
    expect(missing).toEqual([]);
    expect(names.length).toBe(14);

    // STORAGE_VERSION 같은 상수는 저장 모듈에 둔다 — types.ts 줄 시작에 런타임 선언이 있으면 실패.
    const runtimeLines = TYPES_SOURCE.split("\n").filter((line) =>
      /^\s*(export\s+)?(const|let|var|function|class|enum)\b/.test(line),
    );
    expect(runtimeLines).toEqual([]);
  });

  it("AC-1: 도메인 값이 SPEC 모양대로 대입되고 PlanError·StoredInput·PlanResult의 타입 계약이 맞다", () => {
    const iso: ISODate = "2026-09-22";
    const input: PlannerInput = { leaveDays: 2, dailyWage: null, deadline: "2026-10-16" };
    const holiday: Holiday = { date: "2026-09-24", name: "테스트공휴일", isSubstitute: false };
    const yearData: HolidayYearData = { year: 2026, holidays: [holiday] };
    const block: BridgeBlock = {
      startDate: "2026-09-22",
      endDate: "2026-09-27",
      totalDays: 6,
      leaveCount: 2,
      leaveDates: ["2026-09-22", "2026-09-23"],
      efficiency: 3,
      holidayNames: ["테스트공휴일"],
    };
    const row: LeaveCountRow = { leaveCount: 2, block };
    const okResult: PlanResult = { ok: true, bridges: [block], byLeaveCount: [row] };
    const errResult: PlanResult = { ok: false, error: "no_holiday_data", missingYears: [2028] };
    const weekend: NextLongWeekend = { startDate: "2026-09-24", endDate: "2026-09-27", days: 4, inProgress: false, dday: 3 };
    const plan: LeavePlan = { id: "plan-1", name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"], createdAt: 1789000000000 };
    const draft: LeavePlanDraft = { name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"] };
    const storedInput: StoredInput = { version: 1, leaveDays: 5, dailyWage: 100000, deadline: "2026-12-31" };
    const storedPlans: StoredPlans = { version: 1, plans: [plan] };
    const readResult: PlansReadResult = { plans: [plan], skippedCount: 0 };

    expect(iso).toBe("2026-09-22");
    expect(input.leaveDays).toBe(2);
    expect(yearData.holidays[0].name).toBe("테스트공휴일");
    expect(okResult).toEqual({ ok: true, bridges: [block], byLeaveCount: [row] });
    expect(errResult).toEqual({ ok: false, error: "no_holiday_data", missingYears: [2028] });
    expect(weekend.dday).toBe(3);
    expect(draft.leaveDates).toEqual(["2026-09-22", "2026-09-23"]);
    expect(storedInput.version).toBe(1);
    expect(storedPlans.plans[0].id).toBe("plan-1");
    expect(readResult.skippedCount).toBe(0);

    // 컴파일 타임 계약 — 어긋나면 tsc가 빨개진다.
    expectTypeOf<PlanError>().toEqualTypeOf<"invalid_leave_days" | "invalid_deadline" | "no_holiday_data">();
    expectTypeOf<StoredInput>().toEqualTypeOf<PlannerInput & { version: 1 }>();
    expectTypeOf<StoredPlans["version"]>().toEqualTypeOf<1>();
  });

  it("AC-2: ResultRouteState는 input 하나를 필수로 가진다({input: PlannerInput})", () => {
    const state: ResultRouteState = { input: { leaveDays: 2, dailyWage: null, deadline: "2026-10-16" } };
    expect(state.input.leaveDays).toBe(2);
    expect(state.input.deadline).toBe("2026-10-16");
    expect(Object.keys(state)).toEqual(["input"]);

    // input 없는 state는 컴파일 에러여야 한다.
    // @ts-expect-error input은 필수다
    const noInput: ResultRouteState = {};
    expect(Object.keys(noInput)).toEqual([]);
  });

  it("AC-2: CalendarRouteState는 draft를 선택 필드로 가진다({draft?: LeavePlanDraft})", () => {
    const withDraft: CalendarRouteState = {
      draft: { name: "9/22~9/27 휴가", leaveDates: ["2026-09-22", "2026-09-23"] },
    };
    const withoutDraft: CalendarRouteState = {};
    expect(withDraft.draft?.name).toBe("9/22~9/27 휴가");
    expect(withDraft.draft?.leaveDates).toEqual(["2026-09-22", "2026-09-23"]);
    expect(withoutDraft.draft).toBeUndefined();

    expectTypeOf<CalendarRouteState>().toEqualTypeOf<{ draft?: LeavePlanDraft }>();
  });

  it("AC-3: TODAY_FIX는 '2026-09-21'이고 HOL_A는 2026-09-24·25·26 세 건(모두 '테스트공휴일')이다", () => {
    expect(TODAY_FIX).toBe("2026-09-21");
    expect(Object.keys(HOL_A).sort()).toEqual(["2026-09-24", "2026-09-25", "2026-09-26"]);
    expect(Object.keys(HOL_A).length).toBe(3);
    expect(new Set(Object.values(HOL_A))).toEqual(new Set(["테스트공휴일"]));
  });

  it("AC-3: HOL_B는 HOL_A 세 건 + 2026-10-05·2026-10-09 = 다섯 건이고 이름은 모두 '테스트공휴일'이다", () => {
    const keys = Object.keys(HOL_B).sort();
    expect(keys).toEqual(["2026-09-24", "2026-09-25", "2026-09-26", "2026-10-05", "2026-10-09"]);
    expect(keys.length).toBe(5);
    // HOL_A의 모든 건이 HOL_B에 같은 이름으로 들어 있어야 한다(HOL_B = HOL_A ∪ {…}).
    for (const [date, name] of Object.entries(HOL_A)) {
      expect(HOL_B[date]).toBe(name);
    }
    expect(new Set(Object.values(HOL_B))).toEqual(new Set(["테스트공휴일"]));
  });

  it("AC-4: 테스트 환경은 vitest + jsdom이며 DOM 전역이 살아 있다", () => {
    // jsdom의 userAgent에는 'jsdom'이 들어간다. node 환경이면 여기서 빨개진다.
    expect(navigator.userAgent).toContain("jsdom");
    expect(document.body.tagName).toBe("BODY");
  });
});
