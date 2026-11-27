/**
 * 패킷 0006 — 징검다리 조합 계산 엔진(planBridges).
 *
 * 순수 로직 테스트다. 렌더하지 않으므로 TDS·react-router·AppState 목은 걸지 않는다.
 * 오늘 날짜는 인자로 주입하므로(today) 시계를 고정하지 않는다.
 * 픽스처: TODAY_FIX = 2026-09-21(월), HOL_A = 9/24~9/26, HOL_B = HOL_A ∪ {10/05, 10/09} (src/test/fixtures.ts).
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/lib/planner/planBridges.ts
 *      planBridges(input: { leaveDays: number; deadline: ISODate }, today: ISODate, holidays: Record<ISODate, string>)
 *        : PlanResult
 *      PlanResult = { ok: true; bridges: BridgeBlock[]; byLeaveCount: LeaveCountRow[] }
 *                 | { ok: false; error: 'invalid_leave_days' | 'invalid_deadline' | 'no_holiday_data'; missingYears?: number[] }
 *  - src/lib/planner/candidates.ts (findCandidates)는 이 패킷의 AC가 직접 요구하지 않으므로 여기서 테스트하지 않는다.
 */
import { describe, it, expect } from "vitest";
import { planBridges } from "@/lib/planner/planBridges";
import { addDays, isWeekend } from "@/lib/date";
import { TODAY_FIX, HOL_A, HOL_B } from "@/test/fixtures";

/** 결정적 난수(mulberry32). 시드가 같으면 입력 100건이 매번 같다. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("징검다리 조합 계산 엔진(planBridges)", () => {
  it("AC-1[P0]: HOL_A·deadline 9/30에서 leaveDays=1이면 bridges 1개(9/23~9/27, 연차 1일, 효율 5.0)이고, leaveDays=2이면 9/22~9/27(6일, 효율 3.0)이다", () => {
    const one = planBridges({ leaveDays: 1, deadline: "2026-09-30" }, TODAY_FIX, HOL_A);
    expect(one.ok).toBe(true);
    if (!one.ok) return;
    expect(one.bridges).toHaveLength(1);
    expect(one.bridges[0]).toMatchObject({
      startDate: "2026-09-23",
      endDate: "2026-09-27",
      totalDays: 5,
      leaveCount: 1,
      leaveDates: ["2026-09-23"],
      efficiency: 5.0,
    });

    const two = planBridges({ leaveDays: 2, deadline: "2026-09-30" }, TODAY_FIX, HOL_A);
    expect(two.ok).toBe(true);
    if (!two.ok) return;
    expect(two.bridges).toHaveLength(1);
    expect(two.bridges[0]).toMatchObject({
      startDate: "2026-09-22",
      endDate: "2026-09-27",
      totalDays: 6,
      leaveCount: 2,
      leaveDates: ["2026-09-22", "2026-09-23"],
      efficiency: 3.0,
    });
  });

  it("AC-2[P0]: HOL_B·deadline 10/16·leaveDays=2이면 bridges 3개가 순서대로 나오고 byLeaveCount는 1일·2일 최선 구간이다. deadline 10/31·leaveDays=1이면 bridges 5개다", () => {
    const r = planBridges({ leaveDays: 2, deadline: "2026-10-16" }, TODAY_FIX, HOL_B);
    expect(r.ok).toBe(true);
    if (!r.ok) return;

    expect(r.bridges).toHaveLength(3);
    expect(
      r.bridges.map((b) => [b.startDate, b.endDate, b.totalDays, b.leaveDates]),
    ).toEqual([
      ["2026-09-22", "2026-09-27", 6, ["2026-09-22", "2026-09-23"]],
      ["2026-10-01", "2026-10-05", 5, ["2026-10-01", "2026-10-02"]],
      ["2026-10-07", "2026-10-11", 5, ["2026-10-07", "2026-10-08"]],
    ]);

    expect(r.byLeaveCount).toHaveLength(2);
    expect(r.byLeaveCount[0]).toMatchObject({
      leaveCount: 1,
      block: { startDate: "2026-09-23", endDate: "2026-09-27", totalDays: 5, efficiency: 5.0 },
    });
    expect(r.byLeaveCount[1]).toMatchObject({
      leaveCount: 2,
      block: { startDate: "2026-09-22", endDate: "2026-09-27", totalDays: 6, efficiency: 3.0 },
    });

    const full = planBridges({ leaveDays: 1, deadline: "2026-10-31" }, TODAY_FIX, HOL_B);
    expect(full.ok).toBe(true);
    if (!full.ok) return;
    expect(full.bridges).toHaveLength(5);
    expect(full.bridges.map((b) => [b.startDate, b.endDate, b.totalDays])).toEqual([
      ["2026-09-23", "2026-09-27", 5],
      ["2026-10-02", "2026-10-05", 4],
      ["2026-10-08", "2026-10-11", 4],
      ["2026-10-16", "2026-10-18", 3],
      ["2026-10-23", "2026-10-25", 3],
    ]);
  });

  it("AC-3[P0]: 고정 난수 입력 100건에서 겹침 0, leaveCount ≤ leaveDays, totalDays ≥ 3이고 > leaveCount, leaveDates는 창 안 근무일, startDate ≥ today+1, endDate ≤ deadline, bridges ≤ 20이다", () => {
    const rand = prng(20260921);
    const earliest = addDays(TODAY_FIX, 1);
    const violations: string[] = [];
    let okCount = 0;

    for (let i = 0; i < 100; i++) {
      const leaveDays = 1 + Math.floor(rand() * 30);
      const windowLen = 1 + Math.floor(rand() * 365);
      const holidays: Record<string, string> = rand() < 0.5 ? HOL_B : {};
      const deadline = addDays(TODAY_FIX, windowLen);
      const tag = `#${i} leaveDays=${leaveDays} deadline=${deadline} holidays=${Object.keys(holidays).length}`;

      const res = planBridges({ leaveDays, deadline }, TODAY_FIX, holidays);
      if (!res.ok) {
        violations.push(`${tag}: ok=false (${res.error})`);
        continue;
      }
      okCount++;

      const isWorkday = (d: string) => !isWeekend(d) && !Object.prototype.hasOwnProperty.call(holidays, d);
      const bridges = res.bridges;
      if (bridges.length > 20) violations.push(`${tag}: bridges.length=${bridges.length}`);

      for (const b of bridges) {
        const id = `${tag} [${b.startDate}~${b.endDate}]`;
        if (b.leaveCount > leaveDays) violations.push(`${id}: leaveCount ${b.leaveCount} > leaveDays`);
        if (!(b.totalDays >= 3 && b.totalDays > b.leaveCount)) {
          violations.push(`${id}: totalDays=${b.totalDays} leaveCount=${b.leaveCount}`);
        }
        if (b.startDate < earliest || b.endDate > deadline) violations.push(`${id}: outside window`);
        if (b.leaveDates.length !== b.leaveCount) violations.push(`${id}: leaveDates.length != leaveCount`);
        for (const d of b.leaveDates) {
          if (d < b.startDate || d > b.endDate || d < earliest || d > deadline) {
            violations.push(`${id}: leaveDate ${d} outside window or block`);
          } else if (!isWorkday(d)) {
            violations.push(`${id}: leaveDate ${d} is not a workday`);
          }
        }
        if (b.efficiency !== Math.round((b.totalDays / b.leaveCount) * 10) / 10) {
          violations.push(`${id}: efficiency ${b.efficiency}`);
        }
      }

      // 겹침 0: 시작일 순으로 정렬했을 때 앞 구간 끝이 뒤 구간 시작보다 앞서야 한다
      const sorted = [...bridges].sort((x, y) => (x.startDate < y.startDate ? -1 : 1));
      for (let j = 1; j < sorted.length; j++) {
        if (sorted[j].startDate <= sorted[j - 1].endDate) {
          violations.push(`${tag}: overlap ${sorted[j - 1].startDate}~${sorted[j - 1].endDate} vs ${sorted[j].startDate}~${sorted[j].endDate}`);
        }
      }
    }

    expect(okCount).toBe(100);
    expect(violations).toEqual([]);
  });

  it("AC-4[W][P1]: leaveDays 0·31·2.5는 invalid_leave_days, deadline이 오늘이거나 'abc'면 invalid_deadline을 돌려준다", () => {
    expect(planBridges({ leaveDays: 0, deadline: "2026-09-30" }, TODAY_FIX, HOL_A)).toEqual({
      ok: false,
      error: "invalid_leave_days",
    });
    expect(planBridges({ leaveDays: 31, deadline: "2026-09-30" }, TODAY_FIX, HOL_A)).toEqual({
      ok: false,
      error: "invalid_leave_days",
    });
    expect(planBridges({ leaveDays: 2.5, deadline: "2026-09-30" }, TODAY_FIX, HOL_A)).toEqual({
      ok: false,
      error: "invalid_leave_days",
    });

    expect(planBridges({ leaveDays: 1, deadline: TODAY_FIX }, TODAY_FIX, HOL_A)).toEqual({
      ok: false,
      error: "invalid_deadline",
    });
    expect(planBridges({ leaveDays: 1, deadline: "abc" }, TODAY_FIX, HOL_A)).toEqual({
      ok: false,
      error: "invalid_deadline",
    });
  });

  it("AC-4[W][P1]: 오늘 2027-12-20·deadline 2028-01-31이면 번들에 없는 2028년을 missingYears로 돌려주는 no_holiday_data다", () => {
    const r = planBridges({ leaveDays: 2, deadline: "2028-01-31" }, "2027-12-20", HOL_B);
    expect(r).toEqual({ ok: false, error: "no_holiday_data", missingYears: [2028] });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.missingYears).toEqual([2028]);
  });

  it("AC-4[S][P1]: 공휴일이 없고 창 9/22~9/25가 전부 근무일이면 bridges는 빈 배열이고 byLeaveCount 3행 모두 block이 null이다", () => {
    const r = planBridges({ leaveDays: 3, deadline: "2026-09-25" }, TODAY_FIX, {});
    expect(r).toEqual({
      ok: true,
      bridges: [],
      byLeaveCount: [
        { leaveCount: 1, block: null },
        { leaveCount: 2, block: null },
        { leaveCount: 3, block: null },
      ],
    });
  });

  it("AC-5[E][P0]: HOL_A·leaveDays=1에서 deadline 9/26이면 구간은 9/23~9/26(4일, 효율 4.0) 하나뿐이고, today 9/22·deadline 9/30이면 9/23~9/27(5일) 하나뿐이다", () => {
    const endsEarly = planBridges({ leaveDays: 1, deadline: "2026-09-26" }, TODAY_FIX, HOL_A);
    expect(endsEarly.ok).toBe(true);
    if (!endsEarly.ok) return;
    expect(endsEarly.bridges).toHaveLength(1);
    expect(endsEarly.bridges[0]).toMatchObject({
      startDate: "2026-09-23",
      endDate: "2026-09-26",
      totalDays: 4,
      leaveCount: 1,
      efficiency: 4.0,
    });
    expect(endsEarly.bridges.some((b) => b.endDate === "2026-09-27")).toBe(false);

    const startsLate = planBridges({ leaveDays: 1, deadline: "2026-09-30" }, "2026-09-22", HOL_A);
    expect(startsLate.ok).toBe(true);
    if (!startsLate.ok) return;
    expect(startsLate.bridges).toHaveLength(1);
    expect(startsLate.bridges[0]).toMatchObject({
      startDate: "2026-09-23",
      endDate: "2026-09-27",
      totalDays: 5,
      leaveCount: 1,
    });
    expect(startsLate.bridges.some((b) => b.startDate === "2026-09-22")).toBe(false);
  });
});
