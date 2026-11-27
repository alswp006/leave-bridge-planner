/**
 * 패킷 0002 — 날짜 유틸(date.ts) + 표시 포맷(format.ts).
 *
 * 순수 함수 테스트다. 렌더하지 않으므로 TDS·react-router·AppState 목은 걸지 않는다.
 * 오늘 날짜는 `__setClock`으로 시계를 주입해 검증한다(로컬 날짜 컴포넌트 기준).
 */
import { describe, it, expect, afterEach } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseISODate, getToday, __setClock, addDays, diffDays, weekdayIndex } from "@/lib/date";
import { formatMD, makeDraft } from "@/lib/format";
import type { BridgeBlock } from "@/lib/types";

afterEach(() => {
  __setClock(null);
});

const sampleBlock: BridgeBlock = {
  startDate: "2026-09-22",
  endDate: "2026-09-27",
  totalDays: 6,
  leaveCount: 2,
  leaveDates: ["2026-09-23", "2026-09-24"],
  efficiency: 3,
  holidayNames: ["추석"],
};

describe("날짜 유틸 + 표시 포맷(date.ts, format.ts)", () => {
  it("AC-1: parseISODate는 존재하지 않는 날짜·자리수 어긋남·문자열을 예외 없이 null로 돌려준다", () => {
    const invalid = ["2026-02-30", "2026-9-1", "abc"];
    for (const raw of invalid) {
      expect(() => parseISODate(raw)).not.toThrow();
      expect(parseISODate(raw)).toBeNull();
    }
    // 대조군: 정상 입력은 그대로 돌려준다
    expect(parseISODate("2026-09-22")).toBe("2026-09-22");
    expect(parseISODate("2028-02-29")).toBe("2028-02-29");
  });

  it("AC-2: getToday는 주입된 로컬 시계의 날짜 컴포넌트로 YYYY-MM-DD를 만든다", () => {
    // 2026-11-28 23:30 로컬 → 같은 날
    __setClock(() => new Date(2026, 10, 28, 23, 30));
    expect(getToday()).toBe("2026-11-28");

    // 2026-11-29 00:00 로컬 → 다음 날(UTC 변환으로 하루 밀리면 안 된다)
    __setClock(() => new Date(2026, 10, 29, 0, 0));
    expect(getToday()).toBe("2026-11-29");
  });

  it("AC-3: formatMD는 M/D(요일) 표기를 돌려주고 요일은 일월화수목금토 순서다", () => {
    expect(formatMD("2026-09-22")).toBe("9/22(화)");
    // 요일 순서 대조: 월요일 · 토요일 · 일요일
    expect(formatMD("2026-09-21")).toBe("9/21(월)");
    expect(formatMD("2026-09-26")).toBe("9/26(토)");
    expect(formatMD("2026-09-27")).toBe("9/27(일)");
  });

  it("AC-4: makeDraft는 이름 'M/D~M/D 휴가'(요일 없음)와 block.leaveDates를 그대로 담는다", () => {
    const draft = makeDraft(sampleBlock);
    expect(draft.name).toBe("9/22~9/27 휴가");
    expect(draft.leaveDates).toEqual(["2026-09-23", "2026-09-24"]);
    // 요일 문자열이 이름에 섞이지 않는다
    expect(draft.name).not.toContain("(");
    expect(Object.keys(draft).sort()).toEqual(["leaveDates", "name"]);
  });

  it("AC-extra: addDays·diffDays·weekdayIndex는 달·연도 경계와 요일을 바르게 계산한다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(diffDays("2026-09-21", "2026-09-24")).toBe(3);
    // 2026-09-21은 월요일(1). 일요일은 0.
    expect(weekdayIndex("2026-09-21")).toBe(1);
    expect(weekdayIndex("2026-09-27")).toBe(0);
  });

  it("AC-5: src 안에 .at( · structuredClone · Object.hasOwn · .replaceAll( 사용이 0건이다", () => {
    const srcRoot = fileURLToPath(new URL("../", import.meta.url));
    const selfName = "packet-0002.test.ts";
    const banned = [".at(", "structuredClone", "Object.hasOwn", ".replaceAll("];

    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = `${dir}${name}`;
        if (statSync(full).isDirectory()) {
          walk(`${full}/`);
        } else if (/\.(ts|tsx)$/.test(name) && name !== selfName) {
          files.push(full);
        }
      }
    };
    walk(srcRoot);
    expect(files.length).toBeGreaterThan(0);

    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const token of banned) {
        if (text.includes(token)) hits.push(`${file}: ${token}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
