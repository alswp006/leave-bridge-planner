import { describe, it, expect } from "vitest";
import { findCandidates } from "@/lib/planner/candidates";
import { TODAY_FIX, HOL_A, HOL_B } from "@/test/fixtures";

describe("findCandidates", () => {
  it("L 내림차순 → k 오름차순 → 시작일 오름차순으로 정렬한다", () => {
    const list = findCandidates(2, TODAY_FIX, "2026-10-16", HOL_B);
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1];
      const b = list[i];
      const ordered =
        a.totalDays > b.totalDays ||
        (a.totalDays === b.totalDays &&
          (a.leaveCount < b.leaveCount || (a.leaveCount === b.leaveCount && a.startDate <= b.startDate)));
      expect(ordered).toBe(true);
    }
    expect(list[0]).toMatchObject({ startDate: "2026-09-22", endDate: "2026-09-27", totalDays: 6 });
  });

  it("앞날이 쉬는 날인 시작 구간과 뒷날이 쉬는 날인 끝 구간은 후보가 아니다", () => {
    const list = findCandidates(3, TODAY_FIX, "2026-09-30", HOL_A);
    // 9/24(공휴일) 시작은 앞날 9/23이 근무일이라 가능하지만, 9/25 시작은 앞날이 쉬는 날이라 불가
    expect(list.some((b) => b.startDate === "2026-09-25")).toBe(false);
    expect(list.some((b) => b.endDate === "2026-09-26")).toBe(false);
  });

  it("창 경계의 연휴는 창 안쪽만 후보가 되고 공휴일 이름을 담는다", () => {
    const list = findCandidates(1, TODAY_FIX, "2026-09-26", HOL_A);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ startDate: "2026-09-23", endDate: "2026-09-26", totalDays: 4, efficiency: 4 });
    expect(list[0].holidayNames).toEqual(["테스트공휴일"]);
  });

  it("창이 3일 미만이면 빈 배열이다", () => {
    expect(findCandidates(5, TODAY_FIX, "2026-09-23", {})).toEqual([]);
  });
});
