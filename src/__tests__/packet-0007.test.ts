/**
 * 패킷 0007 — 다음 연휴 계산(nextLongWeekend) + 네이티브 호출 안전 래퍼.
 *
 * 구현 쪽 이름(코더가 맞출 것):
 *  - src/lib/longWeekend.ts → export function nextLongWeekend(today: ISODate, holidays = HOLIDAY_MAP)
 *      반환: { startDate, endDate, days, dday: number | null, inProgress: boolean } | null
 *      연속 쉬는 날 ≥3일이면서 공휴일 1일 이상 포함한 구간. 오늘이 구간 안이면 inProgress=true, dday=null.
 *  - src/lib/native.ts → export async function safeShare(opts): Promise<boolean>   (shareApp 래퍼)
 *                         export function safeLogImpression(name: string): void     (logImpression 래퍼)
 *                         export function safeRequestReviewOnce(): void            (requestReviewOnce 래퍼)
 *
 * 순수 로직 + 래퍼 테스트다. 렌더 대상이 없으므로 TDS·react-router·AppState 목은 걸지 않는다.
 * 오늘 날짜는 인자로 받으므로 시계를 고정하지 않는다.
 * 기대 요일: 2026-09-28 월, 10-03 토, 10-05 월, 12-25 금, 12-26 토, 12-27 일, 12-28 월, 2027-01-01 금.
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { nextLongWeekend } from "@/lib/longWeekend";
import { safeShare, safeLogImpression, safeRequestReviewOnce } from "@/lib/native";
import { shareApp } from "@/lib/share";
import { logImpression } from "@/lib/analytics";
import { requestReviewOnce } from "@/lib/review";

// 실제 SDK 브릿지 없이 래퍼만 검증한다 — 계측·리뷰·공유 함수는 호출 횟수·실패 주입만 본다.
vi.mock("@/lib/share", () => ({
  shareApp: vi.fn(),
}));

vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  logImpression: vi.fn(),
}));

vi.mock("@/lib/review", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/review")>()),
  requestReviewOnce: vi.fn(),
}));

describe("다음 연휴 계산(nextLongWeekend) + 네이티브 호출 안전 래퍼", () => {
  it("AC-1[P0]: 공휴일 10/05 하나면 10/03~10/05(3일, dday 5)를 고르고, 주말뿐인 10/10~10/11은 후보가 아니다", () => {
    const holidays = { "2026-10-05": "개천절" };

    const result = nextLongWeekend("2026-09-28", holidays);
    expect(result).toMatchObject({
      startDate: "2026-10-03",
      endDate: "2026-10-05",
      days: 3,
      dday: 5,
    });

    // 10/06 이후에는 공휴일이 없어 주말(10/10~10/11, 2일)만 남는다 → 후보 없음
    expect(nextLongWeekend("2026-10-06", holidays)).toBeNull();
  });

  it("AC-2[P0]: 오늘 2026-11-28이면 12/25(성탄절)~12/27, days 3, dday 27이다", () => {
    const result = nextLongWeekend("2026-11-28");

    expect(result).toMatchObject({
      startDate: "2026-12-25",
      endDate: "2026-12-27",
      days: 3,
      dday: 27,
      inProgress: false,
    });
  });

  it("AC-2[P0]: 오늘 2026-12-28이면 2027-01-01~01-03 dday 4, 오늘 2026-12-26이면 inProgress true·dday null·endDate 2026-12-27이다", () => {
    const next = nextLongWeekend("2026-12-28");
    expect(next).toMatchObject({
      startDate: "2027-01-01",
      endDate: "2027-01-03",
      days: 3,
      dday: 4,
    });

    const inProgress = nextLongWeekend("2026-12-26");
    expect(inProgress).toMatchObject({
      startDate: "2026-12-25",
      endDate: "2026-12-27",
      inProgress: true,
    });
    expect(inProgress?.dday).toBeNull();
  });

  it("AC-2[P0]: 오늘 2027-12-30이면 후보가 없어 null이다", () => {
    // 번들 공휴일은 2026·2027년뿐이라 2028년 연휴는 찾지 못한다
    expect(nextLongWeekend("2027-12-30")).toBeNull();
    // 공휴일이 하나도 없으면 주말 2일뿐이라 후보가 없다
    expect(nextLongWeekend("2027-12-30", {})).toBeNull();
  });

  it("AC-3[P0]: safeShare는 shareApp이 동기 예외를 던지거나 거부(rejected)해도 reject 없이 false를 반환한다", async () => {
    vi.mocked(shareApp).mockImplementationOnce(() => {
      throw new Error("bridge missing");
    });
    await expect(safeShare({ message: "내 결과를 확인해보세요" })).resolves.toBe(false);

    vi.mocked(shareApp).mockRejectedValueOnce(new Error("share cancelled"));
    await expect(safeShare({ message: "내 결과를 확인해보세요" })).resolves.toBe(false);
  });

  it("AC-3[P0]: shareApp이 정상 완료하면 safeShare는 true를 반환하고 메시지를 그대로 넘긴다", async () => {
    vi.mocked(shareApp).mockResolvedValueOnce(undefined);

    await expect(safeShare({ message: "내 결과를 확인해보세요", path: "/result" })).resolves.toBe(true);
    expect(shareApp).toHaveBeenCalledTimes(1);
    expect(shareApp).toHaveBeenCalledWith(
      expect.objectContaining({ message: "내 결과를 확인해보세요", path: "/result" }),
    );
  });

  it("AC-4[P0]: safeLogImpression과 safeRequestReviewOnce는 각각 독립 try/catch라 한쪽이 throw해도 다른 쪽 호출을 막지 않고, 재시도 없이 1회만 호출된다", () => {
    // 계측 쪽이 실패해도 리뷰 요청은 그대로 나가야 한다
    vi.mocked(logImpression).mockImplementationOnce(() => {
      throw new Error("analytics bridge missing");
    });
    expect(() => safeLogImpression("result_card")).not.toThrow();
    safeRequestReviewOnce();
    expect(logImpression).toHaveBeenCalledTimes(1);
    expect(requestReviewOnce).toHaveBeenCalledTimes(1);

    // 리뷰 쪽이 실패해도 계측 호출은 막히지 않고, 실패한 쪽을 다시 부르지 않는다
    vi.mocked(requestReviewOnce).mockImplementationOnce(() => {
      throw new Error("review bridge missing");
    });
    expect(() => safeRequestReviewOnce()).not.toThrow();
    safeLogImpression("result_card");
    expect(logImpression).toHaveBeenCalledTimes(2);
    expect(requestReviewOnce).toHaveBeenCalledTimes(2);
    expect(vi.mocked(logImpression).mock.calls[1]).toEqual(["result_card"]);
  });

  it("AC-5[P1]: native.ts는 window.open을 호출하지 않고, 실패 경로에서도 console.error를 0건 남긴다", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    vi.mocked(shareApp).mockImplementationOnce(() => {
      throw new Error("bridge missing");
    });
    vi.mocked(logImpression).mockImplementationOnce(() => {
      throw new Error("bridge missing");
    });
    vi.mocked(requestReviewOnce).mockImplementationOnce(() => {
      throw new Error("bridge missing");
    });

    await safeShare({ message: "공유" });
    safeLogImpression("result_card");
    safeRequestReviewOnce();

    expect(openSpy).toHaveBeenCalledTimes(0);
    expect(errorSpy).toHaveBeenCalledTimes(0);

    // 소스에도 window.open·console.error 호출이 없어야 한다(정적 확인)
    const src = readFileSync(new URL("../lib/native.ts", import.meta.url), "utf8");
    expect(src).not.toContain("window.open");
    expect(src).not.toContain("console.error");

    openSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
