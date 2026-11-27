# Shared Context (auto-generated — do NOT modify)


## 패킷 간 계약 (src/lib/contract.ts — 자동 생성, 수정 금지)
여기 선언된 이름·인자·반환 타입은 확정이다. 기반 패킷은 이대로 구현하고,
화면 패킷은 이대로 호출하라. 다르게 만들지 마라.

```typescript
/**
 * 패킷 간 인터페이스 계약 — 자동 생성. **수정하지 마라.**
 *
 * 기반 패킷은 여기 선언된 모양 그대로 구현하고, 화면 패킷은 여기 적힌 이름·인자·반환
 * 타입을 그대로 가정해도 된다. 추측이 어긋나 병합에서 무너지는 것을 막기 위한 파일이다.
 */

/** YYYY-MM-DD 문자열. 패킷 설명에 타입 이름만 있고 형태가 명시되지 않아 가장 단순한 형태로 둠. 0001 구현 시 브랜드 타입 등으로 바꾸면 이 계약도 함께 갱신. (구현: 패킷 0001) */
export type ISODate = string;

/** 0004·0015 예시(leaveDays, dailyWage, deadline 키와 dailyWage null 허용)에서 추론. 필드 추가 여부는 전체 패킷 본문 확인 후 확정. (구현: 패킷 0001) */
export type PlannerInput = { leaveDays: number; dailyWage: number | null; deadline: ISODate };

```

## Shared Types Contract (IMPORT these, do NOT redefine)
```typescript
// Domain types — 순수 타입 모듈(런타임 문장 없음). STORAGE_VERSION 같은 상수는 저장 모듈에 둔다.

/** YYYY-MM-DD 문자열 */
export type ISODate = string;

/** 플래너 입력. dailyWage가 null이면 금액 환산을 하지 않는다. */
export type PlannerInput = { leaveDays: number; dailyWage: number | null; deadline: ISODate };

/** 공휴일 한 건 */
export type Holiday = { date: ISODate; name: string; isSubstitute: boolean };

/** 한 해 분량의 공휴일 데이터 */
export type HolidayYearData = { year: number; holidays: Holiday[] };

/** 연차를 붙여 만든 연속 휴무 구간 */
export type BridgeBlock = {
  startDate: ISODate;
  endDate: ISODate;
  /** 구간 전체 일수(주말·공휴일 포함) */
  totalDays: number;
  /** 사용하는 연차 일수 */
  leaveCount: number;
  leaveDates: ISODate[];
  /** 연차 1일당 쉬는 일수 */
  efficiency: number;
  holidayNames: string[];
};

/** 연차 N일일 때의 최적 구간. 그 일수로 만들 수 있는 구간이 없으면 block은 null */
export type LeaveCountRow = { leaveCount: number; block: BridgeBlock | null };

export type PlanError = "invalid_leave_days" | "invalid_deadline" | "no_holiday_data";

export type PlanResult =
  | { ok: true; bridges: BridgeBlock[]; byLeaveCount: LeaveCountRow[] }
  | { ok: false; error: PlanError; missingYears?: number[] };

/** 다가오는 연휴 */
export type NextLongWeekend = {
  startDate: ISODate;
  endDate: ISODate;
  days: number;
  inProgress: boolean;
  dday: number;
};

/** 저장된 휴가 계획 */
export type LeavePlan = { id: string; name: string; leaveDates: ISODate[]; createdAt: number };

/** 아직 저장 전인 휴가 계획 초안 */
export type LeavePlanDraft = { name: string; leaveDates: ISODate[] };

/** localStorage 'lbp:input' */
export type StoredInput = PlannerInput & { version: 1 };

/** localStorage 'lbp:plans' */
export type StoredPlans = { version: 1; plans: LeavePlan[] };

/** 저장된 계획 읽기 결과. 깨진 항목은 건너뛰고 개수만 센다. */
export type PlansReadResult = { plans: LeavePlan[]; skippedCount: number };

/** navigate state 계약 */
export type ResultRouteState = { input: PlannerInput };
export type CalendarRouteState = { draft?: LeavePlanDraft };

```

## Existing Codebase (import and use these — do NOT recreate)
### File Tree (src/)
  App.tsx
  components/
    AdSlot.tsx
    AllowanceCard.tsx
    Amount.tsx
    BottomCTA.tsx
    BridgeCards.test.tsx
    BridgeCards.tsx
    BridgeListCard.tsx
    CalendarGrid.test.tsx
    CalendarGrid.tsx
    Card.tsx
    CompareCard.tsx
    CountUp.tsx
    DdayCard.tsx
    EmptyState.tsx
    FloatingTabBar.tsx
    FreeTier.test.tsx
    FreeTier.tsx
    HomeInputFields.tsx
    LoadingState.tsx
    LockedTier.test.tsx
    LockedTier.tsx
    MiniBar.tsx
    MyPlans.test.tsx
    MyPlans.tsx
    PageShell.tsx
    ResultActions.tsx
    ResultLockedSection.test.tsx
    ResultLockedSection.tsx
    ScreenScaffold.tsx
    Sparkline.tsx
    StateView.tsx
    SubmitFooter.tsx
    SummaryHero.tsx
    TossPurchase.tsx
    TossRewardAd.tsx
  data/
    holidays.source.ts
    holidays.ts
    holidays.verify.test.ts
  hooks/
  lib/
    analytics.ts
    calendarSummary.test.ts
    calendarSummary.ts
    contract.ts
    date.test.ts
    date.ts
    format.test.ts
    format.ts
    holidays.test.ts
    holidays.ts
    homeSubmit.test.ts
    homeSubmit.ts
    inputForm.test.ts
    inputForm.ts
    longWeekend.test.ts
    longWeekend.ts
    native.test.ts
    native.ts
    planner/
    review.ts
    share.ts
    storage/
    storage.ts
    types.ts
    utils.ts
  main.tsx
  pages/
    Calendar.test.tsx
    Calendar.tsx
    Home.test.tsx
    Home.tsx
    Result.test.tsx
    Result.tsx
    __TdsGallery.tsx
  state/
    PlansContext.test.tsx
    PlansContext.tsx
    useBridgePlan.test.tsx
    useBridgePlan.ts
    useDateSelection.test.tsx
    useDateSelection.ts
    useHomeForm.ts
    usePlanEditor.test.tsx
    usePlanEditor.ts
    useResultInput.ts
  styles/
    globals.css
    reward-ad.css
  test/
    fixtures.ts
    renderWithProviders.tsx
    setup.ts
  types/
  vite-env.d.ts

### Exports (src/lib/)
- analytics.ts: export type LogFields = Record<string, string | number | boolean | null>; export const DWELL_MS = 3000; export function fireAndForget(call: () => unknown): void; export function logScreen(page: string, extra?: LogFields): void; export function logClick(name: string, extra?: LogFields): void; export function logImpression(name: string, extra?: LogFields): void; export function useScreenLog(page: string): void
- calendarSummary.ts: export type MonthKey = string; export const MAX_MONTH: MonthKey = "2027-12"; export function monthOf(iso: ISODate): MonthKey; export function summarizePlan(leaveDates: ISODate[]): string; export function defaultPlanName(plans: LeavePlan[]): string; export function summarizeSelection(args:; export function draftStartMonth(draft: LeavePlanDraft | undefined, today: ISODate): MonthKey
- contract.ts: export type ISODate = string; export type PlannerInput =
- date.ts: export function __setClock(fn: (() => Date) | null): void; export function parseISODate(raw: unknown): ISODate | null; export function getToday(): ISODate; export function addDays(iso: ISODate, n: number): ISODate; export function diffDays(from: ISODate, to: ISODate): number; export function weekdayIndex(iso: ISODate): number; export function isWeekend(iso: ISODate): boolean
- format.ts: export function formatMD(iso: ISODate): string; export function formatRange(startDate: ISODate, endDate: ISODate): string; export function formatWon(amount: number): string; export function makeDraft(block: BridgeBlock): LeavePlanDraft
- holidays.ts: export const HOLIDAY_MAP: Record<ISODate, string> = Object.fromEntries( HOLIDAY_DATA.flatMap((y) => y.holidays.map((h) =; export function getHolidays(year: number): Holiday[]; export function getHolidayName(date: ISODate): string | undefined; export function isOffDay(date: ISODate, map: Record<ISODate, string> = HOLIDAY_MAP): boolean; export function getMissingYears(start: ISODate, end: ISODate): number[]
- homeSubmit.ts: export type HomeSubmitResult = |; export function submitHome(form:
- inputForm.ts: export type FormError =; export type DeadlineChip =; export function filterNumericInput(raw: string): string; export function formatThousands(raw: string): string; export function validateHomeForm(form:; export function deriveDeadlineChips( today: ISODate, storedDeadline: ISODate | null, ):
- longWeekend.ts: export type NextLongWeekendResult = Omit<NextLongWeekend, "dday"> &; export function nextLongWeekend( today: ISODate, holidays: Holidays = HOLIDAY_MAP, ): NextLongWeekendResult | null
- native.ts: export async function safeShare(opts: ShareAppOptions): Promise<boolean>; export function safeLogImpression(name: string): void; export function safeRequestReviewOnce(): void
- planner/candidates.ts: export function findCandidates( leaveDays: number, today: ISODate, deadline: ISODate, holidays: Record<ISODate, string>,
- planner/planBridges.ts: export function planBridges( input:
- review.ts: export function requestReviewOnce(key: string = REVIEW_REQUESTED_KEY): void
- share.ts: export interface ShareAppOptions; export...
CRITICAL: Before creating any new function, type, or component, check the list above. If something similar exists, import and use it.

## Already Implemented (do NOT duplicate or overwrite)
- 0001: 도메인 타입 + RouteState + 테스트 환경·픽스처 (files: src/lib/types.ts, package.json, vite.config.ts, src/test/setup.ts, src/test/fixtures.ts)
- 0002: 날짜 유틸 + 표시 포맷(date.ts, format.ts) (files: src/lib/date.ts, src/lib/format.ts, src/lib/date.test.ts, src/lib/format.test.ts)
- 0003: 번들 공휴일 데이터 + 조회 + 원문 대조 게이트 (files: src/data/holidays.ts, src/lib/holidays.ts, src/lib/holidays.test.ts, src/data/holidays.source.ts, src/data/holidays.verify.test.ts)
- 0004: 저장소 읽기 계층(safeStorage·lbp:input·plans 읽기) (files: src/lib/storage/safeStorage.ts, src/lib/storage/inputStorage.ts, src/lib/storage/plansRead.ts, src/lib/storage/inputStorage.test.ts, src/lib/storage/plansRead.test.ts)
- 0005: 계획 검증·날짜 충돌 + 쓰기(add/update/delete) (files: src/lib/storage/planValidation.ts, src/lib/storage/plansWrite.ts, src/lib/storage/planValidation.test.ts, src/lib/storage/plansWrite.test.ts)
- 0006: 징검다리 조합 계산 엔진(planBridges) (files: src/lib/planner/candidates.ts, src/lib/planner/planBridges.ts, src/lib/planner/candidates.test.ts, src/lib/planner/planBridges.test.ts)
- 0007: 다음 연휴 계산(nextLongWeekend) + 네이티브 호출 안전 래퍼 (files: src/lib/longWeekend.ts, src/lib/longWeekend.test.ts, src/lib/native.ts, src/lib/native.test.ts)
- 0008: 홈 폼 로직(입력 필터·검증·기한 Chip) + 제출 로직 (files: src/lib/inputForm.ts, src/lib/inputForm.test.ts, src/lib/homeSubmit.ts, src/lib/homeSubmit.test.ts)
- 0009: 상태관리 — PlansContext + useBridgePlan + 테스트 렌더 헬퍼 (files: src/state/PlansContext.tsx, src/state/useBridgePlan.ts, src/test/renderWithProviders.tsx, src/state/PlansContext.test.tsx, src/state/useBridgePlan.test.tsx)
- 0010: 공통 UI 골격(ScreenScaffold·SubmitFooter·LoadingState·EmptyState) (files: src/components/ScreenScaffold.tsx, src/components/SubmitFooter.tsx, src/components/LoadingState.tsx, src/components/EmptyState.tsx, src/components/common.test.tsx)
- 0012: 결과 무료 층 컴포넌트 — SummaryHero·BridgeCards·AllowanceCard·ResultActions (files: src/components/SummaryHero.tsx, src/components/BridgeCards.tsx, src/components/AllowanceCard.tsx, src/components/ResultActions.tsx, src/components/BridgeCards.test.tsx)
- 0013: 결과 무료 층 조립 — MyPlans + FreeTier (files: src/components/MyPlans.tsx, src/components/FreeTier.tsx, src/components/MyPlans.test.tsx, src/components/FreeTier.test.tsx)
- 0014: 결과 잠금 층 컴포넌트 — CompareCard·BridgeListCard·LockedTier·ResultLockedSection (files: src/components/MiniBar.tsx, src/components/CompareCard.tsx, src/components/BridgeListCard.tsx, src/components/LockedTier.tsx, src/components/ResultLockedSection.tsx)
- 0016: 계획 달력 컴포넌트·로직 — CalendarGrid·useDateSelection·calendarSummary (files: src/components/CalendarGrid.tsx, src/state/useDateSelection.ts, src/lib/calendarSummary.ts, src/components/CalendarGrid.test.tsx, src/lib/calendarSummary.test.ts)
- 0017: 계획 편집 상태 훅 — usePlanEditor (files: src/state/usePlanEditor.ts, src/state/usePlanEditor.test.tsx, src/state/useDateSelection.test.tsx)
- 0011: 홈 화면 — D-day 카드 + 입력 폼 + Home.tsx (files: src/components/DdayCard.tsx, src/components/HomeInputFields.tsx, src/state/useHomeForm.ts, src/pages/Home.tsx, src/pages/Home.test.tsx)
- 0015: 결과 화면 — useResultInput + Result.tsx 조립 (files: src/state/useResultInput.ts, src/pages/Result.tsx, src/pages/Result.test.tsx, src/components/ResultLockedSection.test.tsx, src/components/LockedTier.test.tsx)
- 0018: 계획 달력 화면 — Calendar.tsx 조립 (files: src/pages/Calendar.tsx, src/pages/Calendar.test.tsx)
- 0019: 라우팅 연결 + 전역 Provider 배선(App.tsx) (files: src/App.tsx)

## TDD 상태
⚠️ TDD 테스트 파일 자동 작성에 실패했습니다. 소스 코드를 작성하기 전에 `src/__tests__/packet-XXXX.test.ts` 파일에 AC 기반 테스트를 먼저 작성하세요 (TDD red phase). 테스트 작성 후 구현하세요.

## Available exports from existing files
// src/App.tsx
export default function App() {

// src/components/AdSlot.tsx
export function AdSlot({ adGroupId, className, variant, theme }: AdSlotProps) {

// src/components/AllowanceCard.tsx
export function AllowanceCard({ dailyWage, days }: { dailyWage: number | null; days: number }) {

// src/components/Amount.tsx
export function Amount({

// src/components/BottomCTA.tsx
export function SubmitFooter({
export function ButtonStack({

// src/components/BridgeCards.tsx
export function BridgeCards({ bridges }: { bridges: BridgeBlock[] }) {

// src/components/BridgeListCard.tsx
export function BridgeListCard({ bridges }: { bridges: BridgeBlock[] }) {

// src/components/CalendarGrid.tsx
export type CalendarGridProps = {
export function CalendarGrid({

// src/components/Card.tsx
export function Card({

// src/components/CompareCard.tsx
export function CompareCard({ rows }: { rows: LeaveCountRow[] }) {

// src/components/CountUp.tsx
export function CountUp({

// src/components/DdayCard.tsx
export function DdayCard() {

// src/components/EmptyState.tsx
export function EmptyState({

// src/components/FloatingTabBar.tsx
export type TabItem = {
export function FloatingTabBar({ items }: { items: TabItem[] }) {

// src/components/FreeTier.tsx
export function FreeTier({

// src/components/HomeInputFields.tsx
export type HomeInputFieldsProps = {
export function HomeInputFields({

// src/components/LoadingState.tsx
export function LoadingState({ rows = 3 }: { rows?: number }) {

// src/components/LockedTier.tsx
export function LockedTier({

// src/components/MiniBar.tsx
export function MiniBar({

// src/components/MyPlans.tsx
export function MyPlans({

// src/components/PageShell.tsx
export function PageShell({

// src/components/ResultActions.tsx
export function ResultActions() {

// src/components/ResultLockedSection.tsx
export function ResultLockedSection({

// src/components/ScreenScaffold.tsx
export function ScreenScaffold({

// src/components/Sparkline.tsx
export function 