/**
 * 패킷 0008 — 홈 폼 로직(입력 필터·검증·기한 Chip) + 제출 로직.
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/lib/inputForm.ts
 *      filterNumericInput(raw: string): string
 *          → 0-9 . - 만 남긴다.
 *      formatThousands(raw: string): string
 *          → 순수 digit 문자열에만 천 단위 콤마를 문자열로 삽입한다('100000' → '100,000').
 *            '.' 또는 '-' 포함 값은 콤마 없이 그대로 돌려준다. Number로 다시 그리지 않는다.
 *      type FormError = { field: "leaveDays" | "dailyWage"; code: "R1" | "I1" | "R2" | "I2"; message: string }
 *      validateHomeForm(form: { leaveDays: string; dailyWage: string }): FormError[]
 *          → 검증 순서 R1(남은 연차) → I1 → R2(일 통상임금) → I2. 둘 다 무효면 둘 다 담는다.
 *            남은 연차: '.' 포함 → I1, 그 외 1~30 정수 아님(빈 값·'-' 포함 포함) → R1.
 *            일 통상임금: 빈 값 → 에러 없음(null 취급), '.' 포함 → I2, 그 외 1~1,000,000 정수 아님 → R2.
 *            validateHomeForm은 필터된 값을 받는다(필터는 호출 측 책임).
 *      deriveDeadlineChips(today: ISODate, storedDeadline: ISODate | null):
 *          { chips: { label: "올해 말" | "내년 말"; deadline: ISODate; disabled: boolean }[]; selected: ISODate }
 *          → '올해 말' = 오늘 연도 12-31, '내년 말' = 다음 해 12-31.
 *            오늘이 12-31이면 '올해 말'은 disabled. 저장값이 칩 중 하나가 아니면 기본 칩(= 선택 가능한 올해 말)을 고른다.
 *  - src/lib/homeSubmit.ts
 *      submitHome(form: { leaveDays: string; dailyWage: string; deadline: ISODate }):
 *          | { ok: true; input: PlannerInput; errors: [] }
 *          | { ok: false; input: null; errors: FormError[] }
 *          → 검증 후 성공하면 saveInput을 예외 삼킴으로 호출한다(setItem이 던져도 ok:true).
 *            에러면 saveInput을 부르지 않는다.
 *
 * 순수 로직 테스트다. 렌더하지 않으므로 TDS·react-router 목은 걸지 않는다.
 * 저장은 실제 lbp:input(localStorage)에 쓰여야 하므로 inputStorage의 saveInput은 원본을 감싼 spy로 둔다.
 * 오늘 날짜는 인자로 받으므로 시계를 고정하지 않는다.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { filterNumericInput, formatThousands, validateHomeForm, deriveDeadlineChips } from "@/lib/inputForm";
import { submitHome } from "@/lib/homeSubmit";
import { saveInput } from "@/lib/storage/inputStorage";

// saveInput은 원본을 그대로 돌리되 호출 횟수를 센다(lbp:input에 실제로 쓰이는지도 본다).
vi.mock("@/lib/storage/inputStorage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage/inputStorage")>();
  return { ...actual, saveInput: vi.fn(actual.saveInput) };
});

const INPUT_KEY = "lbp:input";

beforeEach(() => {
  vi.mocked(saveInput).mockClear();
});

describe("홈 폼 로직(입력 필터·검증·기한 Chip) + 제출 로직", () => {
  it("AC-1[P0]: 남은 연차 — 숫자 없음·'.'·'-'·범위 밖은 R1/I1로 걸리고 1·30 정수는 통과한다", () => {
    // 필터 후 빈 값(@#! → '')도 R1
    expect(filterNumericInput("@#!")).toBe("");
    const leaveCode = (leaveDays: string) =>
      validateHomeForm({ leaveDays, dailyWage: "" }).find((e) => e.field === "leaveDays")?.code ?? null;

    // R1: 빈 값, 0, 31, 음수, '5-3', 범위 밖 큰 수, 필터 후 빈 값
    for (const v of ["", "0", "31", "-5", "5-3", "99999999999", filterNumericInput("@#!")]) {
      expect(leaveCode(v)).toBe("R1");
    }
    // I1: '.' 포함 (정수가 아님)
    for (const v of ["2.5", "5.0", "5.", "-2.5"]) {
      expect(leaveCode(v)).toBe("I1");
    }
    // 경계 정상값은 에러가 없다
    expect(leaveCode("1")).toBeNull();
    expect(leaveCode("30")).toBeNull();

    // 메시지는 원인+해결 문장 그대로
    const r1 = validateHomeForm({ leaveDays: "", dailyWage: "" })[0];
    expect(r1.message).toBe("남은 연차는 1~30일 사이로 입력해주세요");
    const i1 = validateHomeForm({ leaveDays: "2.5", dailyWage: "" })[0];
    expect(i1.message).toBe("남은 연차는 정수로 입력해주세요");
  });

  it("AC-2[P0]: 일 통상임금 — 빈 값은 에러 없음, 범위 밖은 R2, '.' 포함은 I2, 둘 다 무효면 errors에 둘 다 담긴다", () => {
    const wageCode = (dailyWage: string) =>
      validateHomeForm({ leaveDays: "5", dailyWage }).find((e) => e.field === "dailyWage")?.code ?? null;

    // 빈 값은 null(에러 없음)
    expect(wageCode("")).toBeNull();
    // R2: 0, 1,000,001, 99999999999, 9가 400자
    expect(wageCode("0")).toBe("R2");
    expect(wageCode("1000001")).toBe("R2");
    expect(wageCode("99999999999")).toBe("R2");
    expect(wageCode("9".repeat(400))).toBe("R2");
    expect(validateHomeForm({ leaveDays: "5", dailyWage: "0" })[0].message).toBe(
      "일 통상임금은 1원~1,000,000원 사이로 입력해주세요",
    );
    // I2: '.' 포함
    expect(wageCode("1000.5")).toBe("I2");

    // 두 필드 모두 무효 → R1 다음 R2, 두 건이 모두 담긴다
    const both = validateHomeForm({ leaveDays: "", dailyWage: "0" });
    expect(both.map((e) => e.code)).toEqual(["R1", "R2"]);
    expect(both.map((e) => e.field)).toEqual(["leaveDays", "dailyWage"]);
  });

  it("AC-3[P1]: '100000'은 '100,000'으로 표시되고, '.'·'-' 포함 값은 콤마 없이 그대로다", () => {
    expect(formatThousands("100000")).toBe("100,000");
    expect(formatThousands("1000000")).toBe("1,000,000");
    expect(formatThousands("1.5")).toBe("1.5");
    expect(formatThousands("-5")).toBe("-5");
    // 콤마는 문자열 삽입이다 — 큰 값도 정밀도를 잃지 않는다
    expect(formatThousands("12345678901234567890")).toBe("12,345,678,901,234,567,890");
  });

  it("AC-4[P0]: 오늘 2026-11-28 — '올해 말'=2026-12-31, '내년 말'=2027-12-31이고 저장값이 없으면 올해 말이 선택된다", () => {
    const { chips, selected } = deriveDeadlineChips("2026-11-28", null);

    expect(chips).toEqual([
      { label: "올해 말", deadline: "2026-12-31", disabled: false },
      { label: "내년 말", deadline: "2027-12-31", disabled: false },
    ]);
    expect(selected).toBe("2026-12-31");
  });

  it("AC-4[P0]: 저장 deadline이 칩에 없는 2026-10-15·2028-12-31이면 기본 칩을 고르고, 오늘이 2026-12-31이면 '올해 말'은 disabled이고 기본은 '내년 말'이다", () => {
    // 칩 밖의 저장값 → 기본 칩(올해 말)
    expect(deriveDeadlineChips("2026-11-28", "2026-10-15").selected).toBe("2026-12-31");
    expect(deriveDeadlineChips("2026-11-28", "2028-12-31").selected).toBe("2026-12-31");

    // 오늘이 연말 당일 → 올해 말 disabled, 기본은 내년 말
    const lastDay = deriveDeadlineChips("2026-12-31", null);
    expect(lastDay.chips.find((c) => c.label === "올해 말")?.disabled).toBe(true);
    expect(lastDay.chips.find((c) => c.label === "내년 말")?.disabled).toBe(false);
    expect(lastDay.selected).toBe("2027-12-31");
  });

  it("AC-5[P0]: submitHome 성공 시 lbp:input에 {version:1,leaveDays:5,dailyWage:100000,deadline:'2026-12-31'}을 쓰고 ok:true를 돌려준다", () => {
    const result = submitHome({ leaveDays: "5", dailyWage: "100000", deadline: "2026-12-31" });

    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.input).toEqual({ leaveDays: 5, dailyWage: 100000, deadline: "2026-12-31" });
    expect(saveInput).toHaveBeenCalledTimes(1);

    const stored = JSON.parse(localStorage.getItem(INPUT_KEY) ?? "null");
    expect(stored).toEqual({ version: 1, leaveDays: 5, dailyWage: 100000, deadline: "2026-12-31" });
  });

  it("AC-5[P0]: setItem이 예외를 던져도 submitHome은 던지지 않고 ok:true와 version 없는 input을 돌려준다", () => {
    const setSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    let result: ReturnType<typeof submitHome> | undefined;
    expect(() => {
      result = submitHome({ leaveDays: "5", dailyWage: "100000", deadline: "2026-12-31" });
    }).not.toThrow();
    setSpy.mockRestore();

    expect(result?.ok).toBe(true);
    expect(result?.input).toEqual({ leaveDays: 5, dailyWage: 100000, deadline: "2026-12-31" });
    expect(result?.input).not.toHaveProperty("version");
    expect(saveInput).toHaveBeenCalledTimes(1);
  });

  it("AC-5[P0]: 검증 에러면 ok:false·errors를 돌려주고 saveInput은 0회 호출, lbp:input도 건드리지 않는다", () => {
    const result = submitHome({ leaveDays: "", dailyWage: "0", deadline: "2026-12-31" });

    expect(result.ok).toBe(false);
    expect(result.errors.map((e) => e.code)).toEqual(["R1", "R2"]);
    expect(saveInput).toHaveBeenCalledTimes(0);
    expect(localStorage.getItem(INPUT_KEY)).toBeNull();
  });
});
