import { describe, it, expect } from "vitest";
import { formatMD, formatRange, formatWon, makeDraft } from "@/lib/format";
import type { BridgeBlock } from "@/lib/types";

const block: BridgeBlock = {
  startDate: "2026-09-22",
  endDate: "2026-09-27",
  totalDays: 6,
  leaveCount: 2,
  leaveDates: ["2026-09-23", "2026-09-24"],
  efficiency: 3,
  holidayNames: ["추석"],
};

describe("format", () => {
  it("formatMD·formatRange", () => {
    expect(formatMD("2026-09-22")).toBe("9/22(화)");
    expect(formatMD("2026-01-04")).toBe("1/4(일)");
    expect(formatRange("2026-09-22", "2026-09-27")).toBe("9/22(화) ~ 9/27(일)");
  });

  it("formatWon: 콤마 표기", () => {
    expect(formatWon(1234000)).toBe("1,234,000원");
    expect(formatWon(0)).toBe("0원");
  });

  it("makeDraft: 이름과 leaveDates", () => {
    const d = makeDraft(block);
    expect(d.name).toBe("9/22~9/27 휴가");
    expect(d.leaveDates).toEqual(block.leaveDates);
  });
});
