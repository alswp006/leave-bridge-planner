import { describe, it, expect } from "vitest";
import { filterNumericInput, formatThousands, validateHomeForm, deriveDeadlineChips } from "@/lib/inputForm";

describe("inputForm", () => {
  it("필터는 0-9 . - 만 남긴다", () => {
    expect(filterNumericInput("a1,2.3-@")).toBe("12.3-");
  });
  it("천 단위 콤마는 순수 숫자에만", () => {
    expect(formatThousands("100000")).toBe("100,000");
    expect(formatThousands("1.5")).toBe("1.5");
  });
  it("검증 순서와 코드", () => {
    expect(validateHomeForm({ leaveDays: "2.5", dailyWage: "1.5" }).map((e) => e.code)).toEqual(["I1", "I2"]);
    expect(validateHomeForm({ leaveDays: "5", dailyWage: "" })).toEqual([]);
  });
  it("연말 당일엔 올해 말이 disabled", () => {
    const r = deriveDeadlineChips("2026-12-31", "2026-12-31");
    expect(r.chips[0].disabled).toBe(true);
    expect(r.selected).toBe("2027-12-31");
  });
});
