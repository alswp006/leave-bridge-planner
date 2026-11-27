import { describe, it, expect } from "vitest";
import { parsePlannerInput, parseStoredInput, loadInput, saveInput } from "@/lib/storage/inputStorage";

describe("inputStorage", () => {
  it("범위를 벗어난 입력은 null이다", () => {
    expect(parsePlannerInput({ leaveDays: 0, dailyWage: null, deadline: "2026-12-31" })).toBeNull();
    expect(parsePlannerInput({ leaveDays: 3, dailyWage: 1000001, deadline: "2026-12-31" })).toBeNull();
    expect(parsePlannerInput({ leaveDays: 3, dailyWage: 1.5, deadline: "2026-12-31" })).toBeNull();
    expect(parsePlannerInput({ leaveDays: 3, dailyWage: null, deadline: "2026-02-30" })).toBeNull();
  });

  it("version이 1이 아니면 null이다", () => {
    expect(parseStoredInput({ version: 2, leaveDays: 3, dailyWage: null, deadline: "2026-12-31" })).toBeNull();
  });

  it("저장 후 읽으면 같은 값이다", () => {
    const input = { leaveDays: 4, dailyWage: 85000, deadline: "2026-12-31" };
    saveInput(input);
    expect(loadInput()).toEqual(input);
  });
});
