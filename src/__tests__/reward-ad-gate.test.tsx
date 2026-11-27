/**
 * **보상형 광고 게이트의 동작 계약** — 템플릿 `TossRewardAd`가 SDK 이벤트에 어떻게 답하는가.
 *
 * 2026-04~10월의 템플릿 게이트는 광고 ID를 `options` 밖(최상위 `slotId`)에 넘겨 광고를 한 번도 못 띄웠고, 표시 이벤트를
 * type 불문으로 받아 광고가 뜨자마자 열었다. 그때 테스트 목은 SDK에 없는 `'rewarded'`를 냈고 틀린 코드가 초록이었다.
 * 이 파일은 **실물 게이트**를 가짜 SDK 이벤트로 몰아 본다:
 *  - 광고 ID는 `options.adGroupId`로 간다
 *  - 보상 획득(`userEarnedReward`)에서만 보상으로 열린다 — 진행 이벤트(requested·show·impression·clicked)로는 안 열린다
 *  - 광고를 못 띄우면 연다(슬롯 없음·로드 실패·로드 타임아웃·표시 실패·표시 타임아웃)
 *  - 보상 없이 닫히면 '다시 보기'를 한 번 제안하고(새 광고를 불러온다), 두 번째도 보상 없이 닫히면 연다
 *  - `onRewarded`는 열 때 한 번 — 이미 연 뒤 보상이 늦게 오면 `"earned"`로 한 번 더(`"earned"`는 최대 한 번)
 *
 * **`__helpers__/mocks.ts`를 import하지 않는다** — 그 파일의 `vi.mock`은 mocks.ts가 import되는 순간(함수를 부르지
 * 않아도) 등록되고 그 뒤에 import되는 모듈부터 적용된다. mocks.ts를 먼저 import한 테스트에서는
 * `@/components/TossRewardAd`가 목이다(실물 게이트를 테스트하려면 이 파일처럼 SDK만 목하거나
 * `vi.importActual("@/components/TossRewardAd")`로 실물을 가져와라). 아래 `vi.unmock`은 setup 파일이 mocks.ts를
 * 전역으로 불러도 이 파일만은 실물 게이트를 재게 한다. 게이트를 고쳤는데 여기가 빨개지면, 이 동작을
 * 바꾼 이유가 분명할 때만 이 파일을 함께 고쳐라.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent, cleanup } from "@testing-library/react";

type FakeAdOpts = {
  options?: { adGroupId?: string };
  onEvent: (event: unknown) => void;
  onError: (error: Error) => void;
};

const sdk = vi.hoisted(() => ({
  loads: [] as FakeAdOpts[],
  shows: [] as FakeAdOpts[],
  unsubscribed: 0,
  loadThrows: false,
}));

// setup 파일이 mocks.ts를 불러 게이트 목을 전역으로 걸었어도 이 파일은 실물 게이트를 잰다(둘 다 맨 위로 끌어올려진다).
vi.unmock("@/components/TossRewardAd");

vi.mock("@apps-in-toss/web-framework", () => ({
  loadFullScreenAd: (o: FakeAdOpts) => {
    if (sdk.loadThrows) throw new Error("apps-in-toss 웹뷰 환경이 아니에요");
    sdk.loads.push(o);
    return () => { sdk.unsubscribed++; };
  },
  showFullScreenAd: (o: FakeAdOpts) => {
    sdk.shows.push(o);
    return () => { sdk.unsubscribed++; };
  },
}));

import { TossRewardAd } from "@/components/TossRewardAd";

const lastLoad = (): FakeAdOpts => sdk.loads[sdk.loads.length - 1];
const lastShow = (): FakeAdOpts => sdk.shows[sdk.shows.length - 1];
const opened = (): boolean => screen.queryByText("잠금 층") !== null;
const reward = { type: "userEarnedReward", data: { unitType: "reward", unitAmount: 1 } };

function mount(slotId = "ad-group-1") {
  const onRewarded = vi.fn();
  const view = render(
    <TossRewardAd slotId={slotId} timeoutMs={1000} onRewarded={onRewarded}>
      <p>잠금 층</p>
    </TossRewardAd>,
  );
  return { onRewarded, ...view };
}

/** 광고를 불러오고 버튼을 눌러 표시를 시작한다. */
function loadAndTap(): void {
  act(() => lastLoad().onEvent({ type: "loaded" }));
  fireEvent.click(screen.getByRole("button"));
}

beforeEach(() => {
  sdk.loads = [];
  sdk.shows = [];
  sdk.unsubscribed = 0;
  sdk.loadThrows = false;
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("광고 ID는 options.adGroupId로 간다", () => {
  it("로드와 표시 둘 다 options.adGroupId — 최상위 slotId는 없다", () => {
    mount();
    expect(lastLoad().options).toEqual({ adGroupId: "ad-group-1" });
    expect("slotId" in lastLoad()).toBe(false);
    loadAndTap();
    expect(lastShow().options).toEqual({ adGroupId: "ad-group-1" });
    expect("slotId" in lastShow()).toBe(false);
  });
});

describe("보상은 userEarnedReward에서만", () => {
  it("진행 이벤트로는 안 열리고, 보상 획득에서 'earned'로 한 번 열린다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    for (const type of ["requested", "show", "impression", "clicked"]) {
      act(() => lastShow().onEvent({ type }));
      expect(opened(), type).toBe(false);
    }
    act(() => lastShow().onEvent(reward));
    act(() => lastShow().onEvent({ type: "dismissed" }));
    expect(opened()).toBe(true);
    expect(onRewarded.mock.calls).toEqual([["earned"]]);
  });

  it("SDK에 없는 type('rewarded'·'completed')으로는 열리지 않는다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "rewarded" }));
    act(() => lastShow().onEvent({ type: "completed" }));
    expect(opened()).toBe(false);
    expect(onRewarded).not.toHaveBeenCalled();
  });
});

describe("광고를 못 띄우면 연다(fail-open)", () => {
  it("슬롯 ID가 없으면 SDK를 부르지 않고 연다", () => {
    const { onRewarded } = mount("");
    expect(opened()).toBe(true);
    expect(sdk.loads.length).toBe(0);
    expect(onRewarded.mock.calls).toEqual([["no_slot"]]);
  });

  it("로드가 던지면(토스 앱 밖) · 로드 오류면 연다", () => {
    sdk.loadThrows = true;
    const a = mount();
    expect(opened()).toBe(true);
    expect(a.onRewarded.mock.calls).toEqual([["load_failed"]]);
    cleanup();
    sdk.loadThrows = false;
    const b = mount();
    act(() => lastLoad().onError(new Error("no fill")));
    expect(b.onRewarded.mock.calls).toEqual([["load_failed"]]);
  });

  it("로드 응답이 timeoutMs 안에 안 오면 연다", () => {
    const { onRewarded } = mount();
    act(() => { vi.advanceTimersByTime(999); });
    expect(opened()).toBe(false);
    act(() => { vi.advanceTimersByTime(2); });
    expect(onRewarded.mock.calls).toEqual([["load_timeout"]]);
  });

  it("표시 실패(failedToShow · onError)면 연다", () => {
    const a = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "failedToShow" }));
    expect(a.onRewarded.mock.calls).toEqual([["show_failed"]]);
    cleanup();
    const b = mount();
    loadAndTap();
    act(() => lastShow().onError(new Error("playback")));
    expect(b.onRewarded.mock.calls).toEqual([["show_failed"]]);
  });

  it("탭 뒤 광고가 안 뜨면 연다 — 'requested'만으로는 뜬 것으로 치지 않는다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "requested" }));
    act(() => { vi.advanceTimersByTime(1001); });
    expect(onRewarded.mock.calls).toEqual([["show_timeout"]]);
  });

  it("뜬 뒤 끝 소식이 끝내 없으면 넉넉히 기다린 뒤 연다 — 그 전에는 잠겨 있다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "show" }));
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(opened()).toBe(false);
    act(() => { vi.advanceTimersByTime(60_001); });
    expect(onRewarded.mock.calls).toEqual([["show_timeout"]]);
  });
});

describe("보상 없이 닫히면 '다시 보기' 한 번", () => {
  it("첫 번째는 잠근 채 새 광고를 불러오고, 두 번째도 보상 없이 닫히면 연다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "show" }));
    act(() => lastShow().onEvent({ type: "dismissed" }));
    expect(opened()).toBe(false);
    expect(sdk.loads.length).toBe(2);
    act(() => lastLoad().onEvent({ type: "loaded" }));
    fireEvent.click(screen.getByRole("button", { name: "광고 다시 보기" }));
    act(() => lastShow().onEvent({ type: "dismissed" }));
    expect(opened()).toBe(true);
    expect(onRewarded.mock.calls).toEqual([["retry_exhausted"]]);
  });

  it("다시 본 광고에서 보상을 받으면 'earned'로 연다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "dismissed" }));
    loadAndTap();
    act(() => lastShow().onEvent(reward));
    expect(onRewarded.mock.calls).toEqual([["earned"]]);
  });

  it("다시 불러오기가 실패하면 연다(잠긴 채로 두지 않는다)", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => lastShow().onEvent({ type: "dismissed" }));
    act(() => lastLoad().onError(new Error("no fill")));
    expect(onRewarded.mock.calls).toEqual([["load_failed"]]);
  });
});

describe("늦은 보상 — 'earned'는 최대 한 번", () => {
  it("표시 타임아웃으로 연 뒤 보상이 오면 'earned'로 한 번 더 알린다", () => {
    const { onRewarded } = mount();
    loadAndTap();
    act(() => { vi.advanceTimersByTime(1001); });
    act(() => lastShow().onEvent(reward));
    act(() => lastShow().onEvent(reward));
    expect(onRewarded.mock.calls).toEqual([["show_timeout"], ["earned"]]);
  });

  it("닫힘 뒤에 보상이 와도 'earned'로 연다(SDK는 이벤트 순서를 정하지 않는다)", () => {
    const { onRewarded } = mount();
    loadAndTap();
    const first = lastShow();
    act(() => first.onEvent({ type: "dismissed" }));
    act(() => first.onEvent(reward));
    expect(onRewarded.mock.calls).toEqual([["earned"]]);
  });
});

describe("수명", () => {
  it("언마운트하면 구독을 전부 해제하고, 그 뒤 늦게 온 콜백·타이머는 아무것도 하지 않는다", () => {
    const { onRewarded, unmount } = mount();
    loadAndTap();
    const show = lastShow();
    unmount();
    expect(sdk.unsubscribed).toBe(2);
    act(() => show.onError(new Error("late")));
    act(() => show.onEvent(reward));
    act(() => { vi.advanceTimersByTime(200_000); });
    expect(onRewarded).not.toHaveBeenCalled();
  });

  it("버튼은 type=button이라 감싼 form을 제출하지 않는다", () => {
    mount();
    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });
});
