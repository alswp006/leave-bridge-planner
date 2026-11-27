import { useState, useEffect, useRef } from "react";
import {
  loadFullScreenAd,
  showFullScreenAd,
} from "@apps-in-toss/web-framework";
import "@/styles/reward-ad.css";

/**
 * 게이트가 열린 이유 — `onRewarded`가 받는다.
 * **보상형 광고에 묶인 지급(포인트 등)은 `"earned"`일 때만 한다.** 나머지는 보상 획득 없이 연 것이다
 * (광고를 띄우지 못했거나 보상 없이 두 번 닫혔다 — fail-open).
 */
export type RewardGateUnlockReason =
  /** 보상 획득 이벤트(`userEarnedReward`) — 사용자가 광고를 끝까지 봤다 */
  | "earned"
  /** 광고 ID가 없다(콘솔 발급 전) — SDK를 부르지 않았다 */
  | "no_slot"
  /** 광고를 불러오지 못했다 — 로드 오류·SDK 예외(토스 앱 밖에서는 SDK가 동기 throw한다) */
  | "load_failed"
  /** 로드 응답이 `timeoutMs` 안에 오지 않았다 */
  | "load_timeout"
  /** 광고를 띄우지 못했다 — `failedToShow`·재생 오류·SDK 예외 */
  | "show_failed"
  /** 탭 뒤 광고가 뜨지 않았거나, 뜬 뒤 끝났다는 소식(보상·닫힘)이 끝내 오지 않았다 */
  | "show_timeout"
  /** 보상 없이 두 번 닫혔다 — 보상형이 아닌 광고 ID일 수 있어 잠근 채로 두지 않는다 */
  | "retry_exhausted";

interface TossRewardAdProps {
  /** 광고 그룹 ID(앱인토스 콘솔 발급 · 보상형). SDK에는 `options.adGroupId`로 넘어간다 */
  slotId: string;
  /** 게이트가 열린 뒤 보여줄 콘텐츠(더 깊은 층) */
  children: React.ReactNode;
  /** 광고 시청 전 표시할 안내 문구 */
  description?: string;
  /** 광고 버튼 텍스트 */
  buttonText?: string;
  /** 보상 없이 광고를 닫은 뒤 표시할 안내 문구 */
  retryDescription?: string;
  /** 보상 없이 광고를 닫은 뒤 버튼 텍스트 */
  retryButtonText?: string;
  /**
   * 게이트가 열릴 때 불린다 — 보상 획득 없이 연 경우(광고를 못 띄움 · 보상 없이 두 번 닫힘)에도 불리는 콘텐츠 게이트
   * 콜백이다. 보상형 광고에 묶인 지급은 `reason === "earned"`일 때만 하라. 보상 없이 이미 연 뒤(표시 타임아웃 · 보상 없이
   * 두 번 닫힘 등) 보상 획득이 늦게 오면 `"earned"`로 **한 번 더** 불린다 — 그 밖에는 한 번이고, `"earned"`는 어떤 경우에도
   * 최대 한 번이다.
   */
  onRewarded?: (reason: RewardGateUnlockReason) => void;
  /** 광고 로드·표시 응답을 기다리는 시간(ms). 넘기면 게이트를 연다 */
  timeoutMs?: number;
}

/** 보상 없이 닫힌 횟수가 이만큼이 되면 연다 — 첫 번째는 '다시 보기'를 한 번 제안한다. */
const UNREWARDED_CLOSE_LIMIT = 2;

/**
 * SDK 이벤트의 `type`을 문자열로 읽는다. 판본마다 이벤트 유니온이 달라도(옛 판본에 없는 type이 있어도)
 * 비교식이 타입 오류가 되지 않게 유니온 리터럴과 직접 비교하지 않는다.
 */
function eventType(event: unknown): string | undefined {
  if (typeof event !== "object" || event === null) return undefined;
  const type = (event as { type?: unknown }).type;
  return typeof type === "string" ? type : undefined;
}

/**
 * 보상형 광고 게이트 컴포넌트.
 * 광고를 끝까지 보면(`userEarnedReward`) children을 보여준다.
 * 광고 ID 미설정 / 로드 실패·타임아웃 / 표시 실패·타임아웃 / 앱인토스 밖 환경(개발 브라우저 등) → 자동으로 연다.
 * **fail-open이 계약이다** — 광고를 띄울 수 없으면 게이트는 열린다. 그러니 핵심 답(무료 층)은
 * 이 컴포넌트 **바깥**에 두고, 안에는 더 깊은 층만 넣어라.
 * 광고가 떴는데 보상 없이 닫히면 잠근 채로 '다시 보기'를 한 번 제안하고, 두 번째도 보상 없이 닫히면 연다
 * (보상형이 아닌 광고 ID가 들어온 앱이 콘텐츠를 영영 못 여는 일을 막는다).
 *
 * SDK는 loadFullScreenAd + showFullScreenAd를 imperative API로 제공하므로
 * 이 컴포넌트가 React 래핑 레이어 역할을 합니다. 광고 ID는 **`options.adGroupId` 자리**다
 * (`.d.ts` — 최상위 `slotId`로 넘기면 SDK가 버리고 네이티브가 에러를 낸다). 호출 객체를 캐스트하지 마라 —
 * 캐스트는 모양이 틀린 호출을 tsc에서 숨긴다.
 *
 * ```tsx
 * // 무료 층(핵심 답) — 게이트 바깥
 * <CoreAnswer data={result} />
 * // 잠금 층(더 깊은 층) — 게이트 안
 * <TossRewardAd slotId={import.meta.env.VITE_TOSS_AD_SLOT_ID}>
 *   <DeepDiveSection data={result} />
 * </TossRewardAd>
 * ```
 */
export function TossRewardAd({
  slotId,
  children,
  description = "광고를 시청하면 결과를 확인할 수 있어요",
  buttonText = "광고 보고 확인하기",
  retryDescription = "광고를 끝까지 보면 열려요. 한 번 더 볼 수 있어요",
  retryButtonText = "광고 다시 보기",
  onRewarded,
  timeoutMs = 15000,
}: TossRewardAdProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [isShowing, setIsShowing] = useState(false);
  const [adLoaded, setAdLoaded] = useState(false);
  const [unrewardedCloses, setUnrewardedCloses] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // setState 업데이터는 순수해야 한다(StrictMode가 두 번 부른다) — 콜백이 읽는 상태는 ref로 둔다.
  const unlockedRef = useRef(false);
  const earnedRef = useRef(false);
  const adLoadedRef = useRef(false);
  const unrewardedRef = useRef(0);
  // SDK 구독 해제 함수 — 언마운트에서 부른다(늦게 온 콜백이 사라진 화면을 건드리지 않게).
  const unsubscribesRef = useRef<Array<() => void>>([]);
  // 콜백·타임아웃은 최신 prop을 읽는다(효과를 prop 정체성 변화마다 다시 돌리지 않는다).
  const onRewardedRef = useRef(onRewarded);
  const timeoutMsRef = useRef(timeoutMs);
  useEffect(() => {
    onRewardedRef.current = onRewarded;
    timeoutMsRef.current = timeoutMs;
  });

  // Load the ad on mount
  useEffect(() => {
    // ── fail-open #1: 슬롯 ID가 없으면 SDK를 부르지 않고 연다 ──
    // 슬롯 ID는 앱인토스 콘솔 발급값이라 **콘솔에서 발급받기 전에 배포되는 앱에는 없다**(.env.example의
    // VITE_TOSS_AD_SLOT_ID는 빈 값). 그때 SDK를 부르면 onError도 throw도 안 나는 환경에서
    // "광고 준비 중..." 비활성 버튼만 영구히 남는다 — 게이트가 fail-CLOSED가 되어 잠금 층이 아무에게도 안 보인다.
    // rules/toss-mini-app.md의 `if (!slotId) return;`과 같은 가드다.
    if (!slotId) {
      unlock("no_slot");
      return;
    }
    // 이미 열린 게이트는 다시 잠그지 않는다(slotId가 바뀌어도) — 광고를 새로 부를 이유가 없다.
    if (unlockedRef.current) return;
    startLoad();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
      for (const off of unsubscribesRef.current.splice(0)) {
        try {
          off();
        } catch {
          // 구독 해제 실패는 화면에 영향이 없다
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotId]);

  /**
   * 게이트는 **한 번만** 열린다 — 늦게 온 콜백이나 두 번째 경로가 onRewarded를 다시 부르지 않는다
   * (예외는 하나: 이미 연 뒤 늦게 온 보상 획득의 "earned" 한 번 — handleEarnedReward).
   */
  function unlock(reason: RewardGateUnlockReason) {
    if (unlockedRef.current) return;
    unlockedRef.current = true;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    setIsShowing(false);
    setUnlocked(true);
    onRewardedRef.current?.(reason);
  }

  /** SDK가 돌려준 구독 해제 함수를 기억한다(판본에 따라 없을 수 있다). */
  function remember(off: unknown) {
    if (typeof off === "function") unsubscribesRef.current.push(off as () => void);
  }

  /**
   * SDK 구독 하나의 생사 — 해제(언마운트·slotId 변경)되면 그 구독의 늦은 콜백은 버린다. 3.x의 해제 함수는 리스너는
   * 떼지만 이미 보낸 구독 요청의 오류 콜백(`__subscribeAppEvent(...).catch(onError)`)까지는 끊지 못한다 — 그 오류가
   * 사라진 화면에서 onRewarded를 부르거나 StrictMode의 두 번째 마운트를 엉뚱하게 열지 않게 한다.
   */
  function subscription(): { live: boolean } {
    const token = { live: true };
    unsubscribesRef.current.push(() => {
      token.live = false;
    });
    return token;
  }

  /** 광고를 (다시) 불러온다. 한 번 띄운 광고는 다시 쓸 수 없어서 '다시 보기'도 여기를 지난다. */
  function startLoad() {
    adLoadedRef.current = false;
    setAdLoaded(false);
    // 광고가 떠 있는 동안 효과가 다시 돌면(slotId 변경) 표시 구독은 이미 해제됐다 — '재생 중'에 묶어 두지 않는다.
    setIsShowing(false);
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);

    // ── fail-open #2: 로드 콜백이 영영 안 오면 연다 ──
    // onEvent/onError/throw 중 아무것도 오지 않는 환경(토스 호스트 밖의 vite preview 등)에서
    // 마운트 타임아웃이 없으면 버튼이 영원히 disabled다. 광고를 **띄울 수 없었던** 것이지
    // 사용자가 안 본 것이 아니므로 콘텐츠를 인질로 잡지 않는다.
    loadTimeoutRef.current = setTimeout(() => {
      if (adLoadedRef.current) return;
      unlock("load_timeout");
    }, timeoutMsRef.current);

    const sub = subscription();
    try {
      remember(
        loadFullScreenAd({
          options: { adGroupId: slotId },
          // 로드 구독의 이벤트는 'loaded' 하나다(.d.ts) — 판본 차이에 묶이지 않게 type을 묻지 않는다.
          onEvent: () => {
            if (!sub.live) return;
            adLoadedRef.current = true;
            if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
            setAdLoaded(true);
          },
          // Load failed (e.g., local browser) — auto-unlock
          onError: () => {
            if (sub.live) unlock("load_failed");
          },
        }),
      );
    } catch {
      // SDK not available (e.g., jsdom) — auto-unlock
      unlock("load_failed");
    }
  }

  /** 광고가 화면에 뜬 뒤 끝났다는 소식이 끝내 안 오면(브릿지 이상) 잠근 채로 두지 않는다 — 넉넉히 기다린 뒤 연다. */
  function armShownBackstop() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => unlock("show_timeout"), Math.max(timeoutMsRef.current * 8, 120_000));
  }

  /** 보상 없이 닫혔다 — 첫 번째는 '다시 보기'(새 광고를 불러온다), 두 번째는 연다. */
  function handleUnrewardedClose() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    unrewardedRef.current += 1;
    setUnrewardedCloses(unrewardedRef.current);
    setIsShowing(false);
    if (unrewardedRef.current >= UNREWARDED_CLOSE_LIMIT) {
      unlock("retry_exhausted");
      return;
    }
    startLoad();
  }

  /**
   * 보상 획득 — 게이트를 연다. 보상형 광고에 묶인 지급의 근거는 이 이벤트 하나다. 보상 없이 이미 연 뒤
   * (표시 타임아웃 · 보상 없이 두 번 닫힘 등) 보상이 늦게 왔으면 onRewarded를 "earned"로 **한 번 더** 부른다 — 끝까지 본
   * 사용자의 지급을 잃지 않게. "earned"는 어떤 경우에도 최대 한 번이다.
   */
  function handleEarnedReward() {
    if (earnedRef.current) return;
    earnedRef.current = true;
    if (!unlockedRef.current) {
      unlock("earned");
      return;
    }
    onRewardedRef.current?.("earned");
  }

  function handleShowEvent(type: string | undefined) {
    // 열린 뒤에도 보상 획득만은 듣는다(위 handleEarnedReward) — 나머지 소식은 게이트를 바꾸지 않는다.
    if (type !== "userEarnedReward" && unlockedRef.current) return;
    switch (type) {
      case "userEarnedReward":
        handleEarnedReward();
        return;
      case "show":
      case "impression":
        // 광고가 화면에 떴다 — '안 뜸' 타이머를 끄고 끝 소식(보상·닫힘)을 기다린다.
        armShownBackstop();
        return;
      case "dismissed":
        // 보상 소식 없이 닫혔다(보상이 먼저 왔으면 위에서 이미 열렸다).
        handleUnrewardedClose();
        return;
      case "failedToShow":
        unlock("show_failed");
        return;
      default:
        // requested·clicked 등 — 진행 소식일 뿐 게이트를 바꾸지 않는다.
        return;
    }
  }

  function handleWatch() {
    if (unlockedRef.current || !adLoadedRef.current) return;
    // 한 번 띄운 광고는 다시 쓸 수 없다 — 다시 보려면 새로 불러야 한다(handleUnrewardedClose).
    adLoadedRef.current = false;
    setIsShowing(true);

    // ── fail-open #3: 탭 뒤 광고가 안 뜨면 연다 ──
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => unlock("show_timeout"), timeoutMsRef.current);

    const sub = subscription();
    try {
      remember(
        showFullScreenAd({
          options: { adGroupId: slotId },
          onEvent: (event) => {
            if (sub.live) handleShowEvent(eventType(event));
          },
          // Playback failed — unlock as fallback
          onError: () => {
            if (sub.live) unlock("show_failed");
          },
        }),
      );
    } catch {
      // SDK call threw — unlock
      unlock("show_failed");
    }
  }

  if (unlocked) {
    return <>{children}</>;
  }

  const retrying = unrewardedCloses > 0;
  const actionText = retrying ? retryButtonText : buttonText;

  return (
    <div className="reward-ad-gate">
      <p className="reward-ad-description">{retrying ? retryDescription : description}</p>
      <button
        type="button"
        className={`reward-ad-button${isShowing ? " reward-ad-button--loading" : ""}`}
        onClick={handleWatch}
        disabled={isShowing || !adLoaded}
        aria-busy={isShowing || !adLoaded}
        aria-label={actionText}
      >
        {isShowing ? "광고 재생 중..." : !adLoaded ? "광고 준비 중..." : actionText}
      </button>
    </div>
  );
}
