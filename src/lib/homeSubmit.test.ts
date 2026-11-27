import { describe, it, expect } from "vitest";
import { submitHome } from "@/lib/homeSubmit";

describe("submitHome", () => {
  it("빈 일 통상임금은 null로 저장한다", () => {
    const r = submitHome({ leaveDays: "3", dailyWage: "", deadline: "2026-12-31" });
    expect(r.ok).toBe(true);
    expect(r.input).toEqual({ leaveDays: 3, dailyWage: null, deadline: "2026-12-31" });
    expect(JSON.parse(localStorage.getItem("lbp:input") ?? "null").version).toBe(1);
  });
  it("에러면 저장하지 않는다", () => {
    const r = submitHome({ leaveDays: "31", dailyWage: "", deadline: "2026-12-31" });
    expect(r.ok).toBe(false);
    expect(localStorage.getItem("lbp:input")).toBeNull();
  });
});
