/**
 * 통합 검증 — 홈 → 결과 → 달력에 담기 → 저장 여정과 광고 배치.
 *
 * 실제 라우팅(App + MemoryRouter)으로 돌리고 DOM testid·localStorage로 단언한다.
 * __helpers__/mocks.ts는 TDS 목만 쓴다 — 그 파일은 import되는 순간 라우터·보상 광고·계측 목도 걸기 때문에
 * 아래 beforeAll이 그 목을 풀고 모듈을 새로 불러 실물 라우터·게이트로 돌린다.
 */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { mockTds, mockOpenToast } from "@/__tests__/__helpers__/mocks";

mockTds();

const sdk = vi.hoisted(() => ({
  grantPromotionReward: vi.fn(),
  iapOneTime: vi.fn(),
  iapSubscription: vi.fn(),
}));

const TODAY = "2026-09-21T09:00:00+09:00";

let App: React.ComponentType;
let MemoryRouter: typeof import("react-router-dom").MemoryRouter;
let setClock: (fn: (() => Date) | null) => void;
let fetchSpy: ReturnType<typeof vi.fn>;
let xhrOpenSpy: ReturnType<typeof vi.fn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  // mocks.ts가 건 라우터·게이트·계측 목을 풀고, SDK는 호출 여부를 셀 수 있는 목으로 바꿔 새로 불러온다.
  vi.doUnmock("react-router-dom");
  vi.doUnmock("@/components/TossRewardAd");
  vi.doUnmock("@/lib/analytics");
  vi.doUnmock("@/lib/review");
  vi.doUnmock("@/lib/share");
  vi.doMock("@apps-in-toss/web-framework", () => {
    const supported = <T extends (...a: never[]) => unknown>(fn: T) => Object.assign(fn, { isSupported: () => false });
    return {
      Storage: { setItem: vi.fn(), getItem: vi.fn(), removeItem: vi.fn() },
      Analytics: { screen: vi.fn(), click: vi.fn(), impression: vi.fn() },
      generateHapticFeedback: vi.fn(),
      requestReview: vi.fn(),
      share: vi.fn(),
      getTossShareLink: vi.fn(async (p: string) => `https://toss.im/mock${p}`),
      loadFullScreenAd: supported(() => () => {}),
      showFullScreenAd: supported(() => () => {}),
      TossAds: {
        initialize: supported(() => {}),
        attachBanner: supported(() => ({ destroy: () => {} })),
      },
      grantPromotionReward: sdk.grantPromotionReward,
      IAP: { createOneTimePurchaseOrder: sdk.iapOneTime, createSubscriptionPurchaseOrder: sdk.iapSubscription },
    };
  });
  vi.resetModules();
  App = (await import("@/App")).default;
  MemoryRouter = (await import("react-router-dom")).MemoryRouter;
  setClock = (await import("@/lib/date")).__setClock;
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(TODAY));
  setClock(() => new Date(2026, 8, 21, 9, 0, 0));
  vi.stubEnv("VITE_TOSS_AD_SLOT_ID", "");
  vi.stubEnv("VITE_TOSS_AD_GROUP_ID", "banner-group-1");
  fetchSpy = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetchSpy);
  xhrOpenSpy = vi.fn();
  vi.stubGlobal(
    "XMLHttpRequest",
    class {
      open = xhrOpenSpy;
      send = vi.fn();
    },
  );
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  setClock(null);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  errorSpy.mockRestore();
});

function renderApp(entry: string | { pathname: string; state?: unknown } = "/") {
  return render(React.createElement(MemoryRouter, { initialEntries: [entry] }, React.createElement(App)));
}

const adSlots = (root: ParentNode = document) => root.querySelectorAll("[data-ad-group-id]");

async function submitHome(leaveDays: string) {
  fireEvent.change(screen.getByLabelText(/남은 연차/), { target: { value: leaveDays } });
  fireEvent.click(screen.getByRole("button", { name: "추천 조합 보기" }));
  return screen.findAllByTestId("bridge-card");
}

function seedInput(input: { leaveDays: number; deadline: string }) {
  localStorage.setItem("lbp:input", JSON.stringify({ version: 1, dailyWage: null, ...input }));
}

describe("통합 검증 + 광고 배치·최종 UX 폴리시", () => {
  it("AC-1[P0]: 홈 leaveDays 2 제출 → 결과 bridge-card → 첫 카드 '달력에 담기' → 달력에 '9/22~9/27 휴가'와 선택 2일", async () => {
    renderApp("/");
    expect(adSlots()).toHaveLength(0);

    const cards = await submitHome("2");
    expect(cards.length).toBeGreaterThanOrEqual(1);
    expect(cards.length).toBeLessThanOrEqual(3);
    expect(within(cards[0]).getByText(/9\/22\(화\) ~ 9\/27\(일\)/)).toBeInTheDocument();

    fireEvent.click(within(cards[0]).getByRole("button", { name: "달력에 담기" }));

    expect(await screen.findByTestId("calendar-grid")).toBeInTheDocument();
    expect(screen.getByLabelText("계획 이름")).toHaveValue("9/22~9/27 휴가");
    const selectedDays = screen
      .getAllByTestId(/^day-/)
      .filter((el) => el.getAttribute("aria-pressed") === "true")
      .map((el) => el.getAttribute("data-testid"));
    expect(selectedDays).toEqual(["day-2026-09-22", "day-2026-09-23"]);
    expect(screen.getByTestId("selection-summary")).toHaveTextContent("2일");
  });

  it("AC-1[P0]: 저장하면 '9/22~9/27 휴가'가 lbp:plans에 연차 2일로 남고 목록에 보인다", async () => {
    renderApp("/");
    const cards = await submitHome("2");
    fireEvent.click(within(cards[0]).getByRole("button", { name: "달력에 담기" }));
    await screen.findByTestId("calendar-grid");

    fireEvent.click(screen.getByRole("button", { name: "저장하기" }));

    await waitFor(() => expect(screen.getAllByTestId("plan-row")).toHaveLength(1));
    const stored = JSON.parse(localStorage.getItem("lbp:plans") ?? "null");
    const plans = Array.isArray(stored) ? stored : stored?.plans;
    expect(plans).toHaveLength(1);
    expect(plans[0].name).toBe("9/22~9/27 휴가");
    expect(plans[0].leaveDates).toEqual(["2026-09-22", "2026-09-23"]);
  });

  it("AC-2[P0]: AdSlot은 /result 성공 상태의 result-ad 안에 1개뿐이다", async () => {
    seedInput({ leaveDays: 2, deadline: "2026-12-31" });
    renderApp("/result");
    await screen.findAllByTestId("bridge-card");

    const wrapper = screen.getByTestId("result-ad");
    expect(adSlots(wrapper)).toHaveLength(1);
    expect(adSlots(wrapper)[0].getAttribute("data-ad-group-id")).toBe("banner-group-1");
    expect(adSlots()).toHaveLength(1);
  });

  it("AC-2[P0]: 홈(/)과 /calendar에는 AdSlot이 0개다", async () => {
    seedInput({ leaveDays: 2, deadline: "2026-12-31" });
    const home = renderApp("/");
    expect(screen.getByTestId("dday-card")).toBeInTheDocument();
    expect(adSlots()).toHaveLength(0);
    home.unmount();

    renderApp("/calendar");
    expect(await screen.findByTestId("calendar-grid")).toBeInTheDocument();
    expect(adSlots()).toHaveLength(0);
    expect(screen.queryByTestId("result-ad")).toBeNull();
  });

  it("AC-2[P0]: LoadingState·빈 상태·오류 상태에는 AdSlot이 0개다", async () => {
    // 로딩 — 저장값 복원 전 첫 렌더
    seedInput({ leaveDays: 2, deadline: "2026-12-31" });
    renderApp("/result");
    expect(screen.getByTestId("loading-state")).toBeInTheDocument();
    expect(adSlots()).toHaveLength(0);
    await screen.findAllByTestId("bridge-card");
    cleanup();
    localStorage.clear();

    // 빈 상태 — 마감이 내일이라 붙여 쓸 연휴가 없다
    seedInput({ leaveDays: 1, deadline: "2026-09-22" });
    renderApp("/result");
    expect(await screen.findByTestId("empty-state")).toBeInTheDocument();
    expect(screen.queryAllByTestId("bridge-card")).toHaveLength(0);
    expect(adSlots()).toHaveLength(0);
    expect(screen.queryByTestId("locked-tier")).toBeNull();
    cleanup();
    localStorage.clear();

    // 오류 상태 — 번들에 없는 연도(공휴일 데이터 없음)
    setClock(() => new Date(2040, 0, 4, 9, 0, 0));
    vi.setSystemTime(new Date("2040-01-04T09:00:00+09:00"));
    seedInput({ leaveDays: 2, deadline: "2040-03-01" });
    renderApp("/result");
    expect(await screen.findByText("공휴일 데이터가 아직 갱신되지 않았어요")).toBeInTheDocument();
    expect(adSlots()).toHaveLength(0);
    expect(screen.queryByTestId("result-ad")).toBeNull();
  });

  it("AC-2[P0]: 슬롯 ID가 없어도 locked-tier가 열려 compare-row가 보이고 에러 Toast·console.error는 0건이다", async () => {
    seedInput({ leaveDays: 2, deadline: "2026-12-31" });
    renderApp("/result");

    const locked = await screen.findByTestId("locked-tier");
    expect(within(locked).getAllByTestId("compare-row").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole("button", { name: /광고 보고/ })).toBeNull();
    expect(mockOpenToast).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("AC-2[P0]: 광고 그룹 ID가 없으면 result-ad 자체를 그리지 않고 결과는 그대로 열린다", async () => {
    vi.stubEnv("VITE_TOSS_AD_GROUP_ID", "");
    seedInput({ leaveDays: 2, deadline: "2026-12-31" });
    renderApp("/result");

    expect(await screen.findByTestId("locked-tier")).toBeInTheDocument();
    expect(screen.queryByTestId("result-ad")).toBeNull();
    expect(adSlots()).toHaveLength(0);
    expect(screen.getAllByTestId("compare-row").length).toBeGreaterThanOrEqual(1);
  });

  it("AC-4[P0]: 홈→결과→달력→저장 여정 동안 fetch·XMLHttpRequest·grantPromotionReward·IAP 호출이 0건이다", async () => {
    renderApp("/");
    const cards = await submitHome("2");
    fireEvent.click(within(cards[0]).getByRole("button", { name: "달력에 담기" }));
    await screen.findByTestId("calendar-grid");
    fireEvent.click(screen.getByRole("button", { name: "저장하기" }));
    await waitFor(() => expect(screen.getAllByTestId("plan-row")).toHaveLength(1));
    await act(async () => {
      await Promise.resolve();
    });

    expect(fetchSpy).toHaveBeenCalledTimes(0);
    expect(xhrOpenSpy).toHaveBeenCalledTimes(0);
    expect(sdk.grantPromotionReward).toHaveBeenCalledTimes(0);
    expect(sdk.iapOneTime).toHaveBeenCalledTimes(0);
    expect(sdk.iapSubscription).toHaveBeenCalledTimes(0);
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
