import React from "react";
import { readFileSync } from "node:fs";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, within, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { InitialEntry } from "react-router-dom";
import { mockTds, mockAppsInToss, mockAnalytics, mockOpenToast } from "@/__tests__/__helpers__/mocks";
import * as sdk from "@apps-in-toss/web-framework";
import { __setClock } from "@/lib/date";
import { HOL_B } from "@/test/fixtures";

// TDS·SDK·계측만 목한다. 라우터는 실물(MemoryRouter + location.state)을 쓰고 useNavigate만 가로챈다.
// TossRewardAd는 실물 게이트다(SDK 목으로 광고 상태를 만든다).
mockTds();
mockAppsInToss();
mockAnalytics();

const { mockNavigate, holState } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  holState: { map: {} as Record<string, string> },
}));

// mocks.ts의 vi.mock(라우터·게이트)은 import 순간 호이스팅 등록돼 뒤에 import되는 화면에 걸린다 —
// doMock(호이스팅 안 됨)으로 mocks.ts 뒤에 다시 덮어 실물 location.state·실물 게이트를 쓴다.
vi.doMock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => mockNavigate };
});

// 공휴일 맵만 픽스처로 바꾼다(번들 연도 데이터·getMissingYears는 실물 그대로).
vi.mock("@/lib/holidays", async () => {
  const actual = await vi.importActual<typeof import("@/lib/holidays")>("@/lib/holidays");
  return {
    ...actual,
    get HOLIDAY_MAP() {
      return holState.map;
    },
  };
});

vi.doMock("@/components/TossRewardAd", () => vi.importActual("@/components/TossRewardAd"));
vi.doMock("@/components/AdSlot", () => {
  const AdSlot = () => React.createElement("div", { "data-testid": "ad-slot-stub" });
  return { AdSlot, default: AdSlot };
});

const { default: Result } = await import("@/pages/Result");

const TODAY = new Date(2026, 8, 21, 9, 0, 0);
const INPUT = { leaveDays: 2, dailyWage: null, deadline: "2026-10-16" };

let errorSpy: ReturnType<typeof vi.spyOn>;
let setSpy: ReturnType<typeof vi.spyOn>;
let removeSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("VITE_TOSS_AD_SLOT_ID", "slot-reward-1");
  vi.stubEnv("VITE_TOSS_AD_GROUP_ID", "group-banner-1");
  __setClock(() => TODAY);
  holState.map = HOL_B;
  mockNavigate.mockClear();
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  __setClock(null);
  errorSpy.mockRestore();
  setSpy?.mockRestore();
  removeSpy?.mockRestore();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function renderResult(entry: InitialEntry = "/result") {
  return render(
    React.createElement(MemoryRouter, { initialEntries: [entry] }, React.createElement(Result)),
  );
}
const withState = (input: unknown): InitialEntry => ({ pathname: "/result", state: { input } });

function seed(raw: string) {
  localStorage.setItem("lbp:input", raw);
  setSpy = vi.spyOn(Storage.prototype, "setItem");
  removeSpy = vi.spyOn(Storage.prototype, "removeItem");
}

/** 광고 로드는 끝났지만 표시 이벤트는 내지 않는 상태 */
function loadedOnly() {
  (sdk.loadFullScreenAd as any).mockImplementation((opts: any) => {
    setTimeout(() => opts.onEvent?.({ type: "loaded" }), 0);
    return () => {};
  });
  (sdk.showFullScreenAd as any).mockImplementation(() => () => {});
}

describe("결과 화면 — useResultInput + Result.tsx 조립", () => {
  it("AC-1[P0]: state 입력이면 free-tier에 '최대 6일 연속 휴가'와 bridge-card 3개가 보이고, state가 저장값보다 우선한다", async () => {
    seed(JSON.stringify({ version: 1, leaveDays: 1, dailyWage: null, deadline: "2026-09-30" }));
    renderResult(withState(INPUT));
    const free = await screen.findByTestId("free-tier");
    await waitFor(() => {
      expect((within(free).getByTestId("summary-hero").textContent ?? "").replace(/\s/g, "")).toContain("최대6일연속휴가");
    });
    expect(within(free).getAllByTestId("bridge-card")).toHaveLength(3);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
  });

  it("AC-2[P0]: state 없이 유효한 lbp:input(v1·v0)이면 그 입력으로 렌더한다", async () => {
    for (const stored of [
      { version: 1, ...INPUT },
      { ...INPUT },
    ]) {
      localStorage.clear();
      seed(JSON.stringify(stored));
      const { unmount } = renderResult();
      const cards = await screen.findAllByTestId("bridge-card");
      expect(cards).toHaveLength(3);
      expect(screen.getByTestId("free-tier")).toBeInTheDocument();
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(setSpy).not.toHaveBeenCalled();
      expect(removeSpy).not.toHaveBeenCalled();
      unmount();
      setSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });

  it.each([
    ["깨진 JSON", "{broken"],
    ["범위 밖 leaveDays", JSON.stringify({ version: 1, leaveDays: 31, dailyWage: null, deadline: "2026-10-16" })],
    ["타입 불일치", JSON.stringify({ version: 1, leaveDays: "2", dailyWage: null, deadline: "2026-10-16" })],
    ["null", "null"],
    ["배열", "[]"],
    ["version 2", JSON.stringify({ version: 2, ...INPUT })],
    ["version '1'", JSON.stringify({ version: "1", ...INPUT })],
    ["오늘 이전 deadline", JSON.stringify({ version: 1, leaveDays: 2, dailyWage: null, deadline: "2026-09-20" })],
  ])("AC-2[P0]: 저장값이 %s이면 홈으로 replace 이동하고 아무것도 쓰지 않는다", async (_label, raw) => {
    seed(raw);
    renderResult();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
    expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    expect(screen.queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(mockOpenToast).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
  });

  it("AC-2[P0]: 저장소 getItem이 예외를 던지고 state도 없으면 홈으로 replace 이동한다", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    renderResult();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
    expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    expect(screen.queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("AC-3[P0]: 붙여 쓸 수 있는 연휴가 없으면 빈 상태만 보이고 광고·카드는 없다", async () => {
    holState.map = {};
    renderResult(withState({ leaveDays: 3, dailyWage: null, deadline: "2026-09-25" }));
    expect(await screen.findByText("붙여 쓸 수 있는 연휴가 없어요")).toBeInTheDocument();
    expect(screen.queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(screen.queryByTestId("ad-slot-stub")).toBeNull();
    expect(screen.queryByTestId("result-ad")).toBeNull();
    expect(screen.queryByTestId("locked-tier")).toBeNull();
  });

  it("AC-3[P0]: no_holiday_data면 갱신 안내만 보이고 광고·카드는 0개다", async () => {
    __setClock(() => new Date(2027, 11, 20, 9, 0, 0));
    renderResult(withState({ leaveDays: 1, dailyWage: null, deadline: "2028-01-31" }));
    expect(await screen.findByText("공휴일 데이터가 아직 갱신되지 않았어요")).toBeInTheDocument();
    expect(screen.queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(screen.queryByTestId("ad-slot-stub")).toBeNull();
    expect(screen.queryByTestId("result-ad")).toBeNull();
  });

  it("AC-4[P0]: 광고 로드 대기·로드 완료 미시청 상태에서도 free-tier는 보이고 잠금 행은 없다", async () => {
    // 로드 응답이 오지 않는 대기
    (sdk.loadFullScreenAd as any).mockImplementation(() => () => {});
    const first = renderResult(withState(INPUT));
    expect(await screen.findByTestId("free-tier")).toBeInTheDocument();
    expect(screen.getAllByTestId("bridge-card")).toHaveLength(3);
    expect(screen.queryAllByTestId("compare-row")).toHaveLength(0);
    expect(screen.queryAllByTestId("bridge-list-row")).toHaveLength(0);
    first.unmount();

    // 로드는 끝났으나 보지 않음
    loadedOnly();
    renderResult(withState(INPUT));
    await screen.findByRole("button", { name: "광고 보고 확인하기" });
    expect(screen.getByTestId("free-tier")).toBeInTheDocument();
    expect(screen.queryAllByTestId("compare-row")).toHaveLength(0);
    expect(screen.queryAllByTestId("bridge-list-row")).toHaveLength(0);
    expect(mockOpenToast).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(sdk.grantPromotionReward).not.toHaveBeenCalled();
  });

  it("AC-4[P0]: 보상 없이 1회 닫혀도 free-tier는 남고 잠금 행은 안 보이며 토스트·지급이 없다", async () => {
    loadedOnly();
    (sdk.showFullScreenAd as any).mockImplementation((opts: any) => {
      setTimeout(() => {
        opts.onEvent?.({ type: "show" });
        opts.onEvent?.({ type: "dismissed" });
      }, 0);
      return () => {};
    });
    renderResult(withState(INPUT));
    const btn = await screen.findByRole("button", { name: "광고 보고 확인하기" });
    // 이름(aria-label)은 로드 전에도 붙어 있다 — 로드가 끝나 버튼이 켜진 뒤에 눌러야 한다(안 그러면 경합)
    await waitFor(() => expect(btn).toBeEnabled());
    await act(async () => {
      fireEvent.click(btn);
    });
    await screen.findByRole("button", { name: "광고 다시 보기" });
    expect(screen.getByTestId("free-tier")).toBeInTheDocument();
    expect(screen.getAllByTestId("bridge-card")).toHaveLength(3);
    expect(screen.queryAllByTestId("compare-row")).toHaveLength(0);
    expect(screen.queryAllByTestId("bridge-list-row")).toHaveLength(0);
    expect(mockOpenToast).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(sdk.grantPromotionReward).not.toHaveBeenCalled();
  });

  it("AC-4[P1]: 복원 전 첫 렌더에는 AdSlot이 0개이고, 광고를 끝까지 보면 잠금 층이 열린다", async () => {
    seed(JSON.stringify({ version: 1, ...INPUT }));
    renderResult();
    // 첫 렌더 직후(저장값 복원 전)에는 광고 배너가 없다
    expect(screen.queryByTestId("ad-slot-stub")).toBeNull();
    await screen.findAllByTestId("bridge-card");
    // 기본 SDK 목은 보상까지 낸다 — 버튼을 누르면 열린다
    const btn = await screen.findByRole("button", { name: "광고 보고 확인하기" });
    // 이름(aria-label)은 로드 전에도 붙어 있다 — 로드가 끝나 버튼이 켜진 뒤에 눌러야 한다(안 그러면 경합)
    await waitFor(() => expect(btn).toBeEnabled());
    await act(async () => {
      fireEvent.click(btn);
    });
    await waitFor(() => expect(screen.getAllByTestId("compare-row").length).toBeGreaterThan(0));
    // HOL_B·연차 2일은 겹치지 않는 조합이 정확히 3개라 4번째 이후 목록은 비어 있다(SPEC F5 AC-4 빈 목록 시나리오)
    expect(screen.getByTestId("bridge-list-card")).toHaveTextContent("더 찾은 조합이 없어요");
    expect(screen.getByTestId("free-tier")).toBeInTheDocument();
  });

  it("AC-5[P0]: 잠금 층은 ResultLockedSection 하나뿐이고 free-tier는 TossRewardAd 바깥이다", () => {
    const src = readFileSync("src/pages/Result.tsx", "utf8");
    expect(src).not.toContain("@ai-factory:placeholder");
    expect(src.match(/<ResultLockedSection/g) ?? []).toHaveLength(1);
    expect(src.match(/<FreeTier/g) ?? []).toHaveLength(1);
    expect(src).not.toMatch(/<LockedTier/);
    expect(src).not.toMatch(/<TossRewardAd/);
    expect(src.indexOf("<FreeTier")).toBeLessThan(src.indexOf("<ResultLockedSection"));
  });

  it("AC-5[P0]: 렌더 결과에서 free-tier가 광고 게이트 안에 들어 있지 않다", async () => {
    loadedOnly();
    renderResult(withState(INPUT));
    const gate = (await screen.findByRole("button", { name: "광고 보고 확인하기" })).closest(".reward-ad-gate");
    expect(gate).not.toBeNull();
    expect(gate!.contains(screen.getByTestId("free-tier"))).toBe(false);
    expect(screen.getByTestId("free-tier").contains(gate)).toBe(false);
  });
});
