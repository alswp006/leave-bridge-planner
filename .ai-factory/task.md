연차징검다리 TASK를 교차 검증 5건에 맞춰 고쳤습니다. 실제 Task 변경으로 풀리는 건과 SPEC·PRD 문서 수정이 필요한 건이 섞여 있습니다.

- **Task 변경으로 해결**:
  - 번들 공휴일 미검증: Task 2.3을 고치고 Task 2.3b를 신설했습니다.
  - 템플릿 export 부재: Task 2.13의 no-op 폴백을 없애고 실패하는 게이트를 넣었습니다.
  - `nextLongWeekend` 창 경계: Task 2.6을 재정의했습니다.
  - `removeItem`: Task 2.10 DoD를 강화했습니다.
- **문서 수정 필요**: PRD 문구, SPEC의 `removeItem` 표현, 창 경계 정의, 새 문구, "오늘 선택 가능" 규칙입니다. TASK에서 문서를 바꿀 수 없어 맨 아래 부록 A에 교체 문안을 정리했습니다.
- **미확인**: 2026·2027 공휴일 값과 템플릿의 `logImpression`·`requestReviewOnce` 존재 여부는 확인하지 못했습니다. 값을 지어내지 않았고, 확인 전에는 해당 Task가 완료되지 않게 막았습니다.

---

# TASK — 연차징검다리 (Leave Bridge Planner)

SPEC의 AC 90개를 43개 Task로 나눴습니다(이전 42개 + 공휴일 데이터 대조 게이트 Task 2.3b). 표기와 전제는 다음과 같습니다.

- Task마다 코딩 세션 1회(10분 이내) 분량이고, 끝나면 `tsc` 컴파일과 해당 테스트가 통과해야 합니다.
- **파일 소유 규칙:** 모든 파일은 정확히 한 Task에서만 생성·수정합니다. 같은 파일을 여러 Task가 건드리던 7곳은 아래처럼 풀었습니다.
  - `plansStorage.ts`는 읽기 `plansRead.ts`(2.8)와 쓰기 `plansWrite.ts`(2.10)로 분리했습니다.
  - `main.tsx`는 `PlansProvider` 래핑까지 4.1에서만 수정합니다.
  - `Home.tsx`는 입력 훅·필드(3.3)와 제출 로직(3.4)을 별도 파일로 만들고, 페이지(3.5)가 조립합니다.
  - `FreeTier.tsx`는 구성 컴포넌트를 3.7~3.9에서 각자 만들고 3.10이 조립합니다.
  - `LockedTier.tsx`는 `CompareCard`(3.11), `BridgeListCard`와 `LockedTier`(3.12), 광고 구간(3.13)으로 나눴습니다.
  - `Result.tsx`는 3.14에서만 만듭니다. 4.2는 광고 검증 테스트만 추가하고 소스는 건드리지 않습니다.
  - `Calendar.tsx`는 그리드(3.15), 선택 훅(3.16), 요약 유틸(3.17), 편집 훅(3.18), 폼(3.19), 목록(3.20)을 먼저 만들고 3.21에서만 만듭니다.
- 페이지 파일(`Home.tsx`, `Result.tsx`, `Calendar.tsx`)은 각각 한 Task가 소유합니다. 페이지가 쓰는 조각은 별도 컴포넌트, 훅, 유틸 Task가 먼저 만듭니다.
- `Covers`는 해당 Task에서 검증하는 AC이고, `(부분)`은 일부만 담당한다는 뜻입니다. 나머지를 담당하는 Task는 맨 아래 AC Coverage 표에 있습니다.
- Toss 로그인, TDS 설정, `AdSlot`·`TossRewardAd`·`TossPurchase` 래퍼는 템플릿 제공이라 Task에 넣지 않았습니다. IAP, `grantPromotionReward`, 서버 코드, 분석 SDK도 쓰지 않습니다.
- `/result`와 `/calendar`는 `location.state`를 받습니다. 두 화면 모두 `?? null`로 먼저 확인하고, state 없이 직접 들어와도 크래시하지 않는 AC를 DoD에 넣었습니다(`/result` F4-AC-8·10, `/calendar` F8-AC-4·11).
- 금지 API는 `.at(`, `structuredClone`, `Object.hasOwn`, `.replaceAll(`, `toISOString` 날짜 변환입니다. 모든 Task에 적용합니다.
- `package.json`은 Task 2.1에서만 수정합니다. 정적 검사는 `node scripts/check-forbidden.mjs`로 직접 실행합니다.
- **SPEC·PRD 문서 정정 부록(A)**: TASK만으로는 닫을 수 없는 문서 쪽 불일치는 맨 아래 부록 A에 교체 문안(E0~E6)으로 정리했습니다. 각 Task는 해당 정정을 `(정정 E#)`로 참조합니다.

## 교차 검증 대응 요약 (이번 수정)

| # | 교차 검증 지적 | 처리 | 변경 위치 |
|---|---|---|---|
| 1 | PRD "일수별 추천 조합 카드"와 SPEC의 잠금 층 배치 불일치 | TASK는 SPEC 배치(일수별 비교 = 잠금 층, 무료 = 상위 3개)를 유지합니다. PRD 문구를 정정합니다. | 부록 E0 |
| 2-a | `removeItem` 예외 AC와 `deletePlan`(setItem만 사용) 불일치 | `deletePlan`이 `removeItem`을 호출하지 않는다는 사실을 DoD로 고정하고, SPEC 문구를 정정합니다. | Task 2.10, 부록 E1 |
| 2-b | `logImpression`·`requestReviewOnce`·`shareApp` 부재 시 no-op 폴백으로 DoD가 통과함 | no-op 폴백을 금지하고, 실제 모듈의 export 존재를 검사하는 실패하는 게이트 테스트를 추가합니다. | Task 2.13, 부록 E6 |
| 2-c | `nextLongWeekend`의 `today−14일` 창이 SPEC에 없음 | 임의 일수 제한을 없애고 "연속 쉬는 날의 최대 구간" 정의로 바꿉니다. 경계를 SPEC에 반영합니다. | Task 2.6, 부록 E2 |
| 2-d | TASK에서 새로 생긴 문구·기본값·"오늘 선택 가능" 규칙이 SPEC에 없음 | 해당 Task에 `[SPEC 미정의]` 태그를 달고, SPEC에 넣을 문안을 부록에 정리합니다. | Task 3.15, 3.17, 부록 E3·E4 |
| 5 | 번들 공휴일이 미검증이어도 Epic 2가 통과함 | 값을 공식 원문에서만 옮기게 하고, 원문 스냅샷과 일치하는지 검사하는 게이트 Task를 신설합니다. 번들 데이터를 쓰는 Task가 이 게이트에 의존합니다. | Task 2.3, **2.3b(신규)**, 2.6, 4.3, 4.4, 부록 E5 |

---

## Epic 1. Types

**Risk Analysis**
- Complexity: Low
- Risk factors: `RouteState`와 저장 형태(`StoredInput`/`StoredPlans`) 정의가 흔들리면 이후 모든 Task가 어긋납니다. 타입이 런타임 코드와 섞이는 문제도 있습니다.
- Mitigation: 타입만 담은 파일을 가장 먼저 만들고 이후 Task는 import만 합니다. 런타임 상수(`STORAGE_VERSION`)는 Epic 2의 저장 모듈에 둡니다.

### Task 1.1 도메인 타입 + RouteState
- Description: SPEC Data Models의 타입을 `src/lib/types.ts`에 순수 타입으로 정의한다. 런타임 코드는 없다.
  - 기본 타입: `ISODate`, `HolidayMap = Record<ISODate,string>`, `PlannerInput`, `Holiday`, `HolidayYearData`.
  - 계산 결과 타입: `BridgeBlock`, `LeaveCountRow`, `PlanError`, `PlanResult`, `NextLongWeekend`.
  - 계획 타입: `LeavePlan`, `LeavePlanDraft`.
  - 저장 형태: `StoredInput`(`PlannerInput & {version:1}`), `StoredPlans`, `PlansReadResult`.
  - 쓰기 결과: `PlanWriteResult = {ok:true; plan:LeavePlan} | {ok:false; error:string}`, `PlanDeleteResult = {ok:true} | {ok:false; error:string}`.
  - 라우트 상태:
    ```ts
    export type RouteState = {
      "/": undefined;
      "/result": { input: PlannerInput } | null;
      "/calendar": { draft: LeavePlanDraft } | null;
    };
    ```
- DoD:
  - `npx tsc --noEmit`이 오류 0건으로 통과한다.
  - `types.ts`에 `export type`/`export interface` 외 런타임 구문(const·function·class)이 0건이다.
  - `RouteState`의 키가 `/`, `/result`, `/calendar` 3개이고, 사용자 분류를 닫힌 유니온으로 만든 타입이 0건이다.
  - `LeavePlan` 필드는 `id, name, leaveDates, createdAt` 4개뿐이다.
- Covers: [없음 — 계약 정의 Task. 이후 모든 Task의 선행]
- Files: [src/lib/types.ts]
- Depends on: none

---

## Epic 2. Data Layer

**Risk Analysis**
- Complexity: High. 조합 엔진(경계 규칙 6개), 저장 스키마의 요소 단위 검증, 날짜 계산이 모두 여기 있습니다.
- Risk factors:
  - 날짜를 UTC로 변환하면 하루가 밀립니다.
  - 창 경계(today+1, deadline)의 연휴 처리가 틀리기 쉽습니다.
  - **번들 공휴일 데이터가 틀리거나 비어 있으면 PRD의 핵심 약속(가장 긴 휴가 조합)과 모든 화면의 결과가 틀립니다.** 값을 기억·추정으로 채우거나 `TODO`로 남긴 채 Epic이 통과할 수 있습니다.
  - 무효 요소 하나가 계획 전체를 지우는 데이터 손실이 날 수 있습니다.
  - localStorage 접근과 쓰기 예외(Quota·Security)가 렌더 밖으로 샐 수 있습니다.
  - **`shareApp`·`logImpression`·`requestReviewOnce`가 템플릿에 실제로 없는데 no-op 폴백으로 DoD가 통과하면, Value AC(F4-AC-1)의 계측이 검증되지 않은 채 출시됩니다.** 네이티브 호출의 실패가 서로를 막는 문제도 있습니다.
- Mitigation:
  - 의존 순서는 날짜 유틸 → 공휴일 → **공휴일 원문 대조 게이트(2.3b)** → 후보 → 엔진 순입니다. 엔진 단계는 고정 픽스처(`TODAY_FIX`, `HOL_A`, `HOL_B`)로 먼저 검증합니다.
  - 번들 데이터는 공식 원문 스냅샷과 정확히 일치해야 하고, 마커(`TODO`·`TBD`·`FIXME`)가 0건이어야 합니다(2.3b). 번들 데이터를 쓰는 Task(2.6, 3.2, 4.4)는 2.3b 뒤에 있어 Epic 2가 미검증 데이터로 닫히지 않습니다. 확인하지 못한 연도가 있으면 Task는 완료가 아니라 블로커입니다.
  - 네이티브 3함수는 no-op 폴백을 금지하고, 실제 모듈의 export 존재를 검사하는 테스트(2.13)가 실패하면 Task를 완료하지 않습니다.
  - 저장은 안전 래퍼 → 읽기 → 검증 → 쓰기 순으로 파일을 나눴습니다. 읽기에서는 `setItem` 0회를 단위 테스트로 못 박고, 삭제가 `removeItem`을 호출하지 않는다는 점도 못 박습니다.
  - 상태관리(Task 2.14, 2.15)는 저장·계산 계층 위에만 얹습니다.
  - 저장 모듈과 네이티브 래퍼는 예외를 삼켜 결과 객체로 돌려줍니다.

### Task 2.1 테스트 환경 + 픽스처
- Description: 테스트 러너가 없으면 `vitest`, `jsdom`, `@testing-library/react`를 devDependency로 설정한다. 템플릿에 이미 있으면 재설정하지 않는다. SPEC 픽스처를 `src/test/fixtures.ts`에 둔다.
  - `TODAY_FIX='2026-09-21'`.
  - `HOL_A`는 9/24·9/25·9/26이고 이름은 모두 '테스트공휴일'이다.
  - `HOL_B = HOL_A ∪ {2026-10-05, 2026-10-09}`.
  - `localStorage` 모킹 헬퍼를 `src/test/setup.ts`에 둔다. getItem·setItem이 던지도록 만드는 스위치와 setItem·removeItem 호출 카운터를 제공한다. `removeItem`이 던지게 만드는 스위치도 둔다.
- DoD:
  - `npm test`가 샘플 테스트 1개로 통과한다.
  - 픽스처 3개를 import해 값이 SPEC과 일치함을 확인하는 테스트 1개가 있다.
  - 모킹 헬퍼로 `setItem`이 `QuotaExceededError`를 던지게 만들 수 있다는 테스트 1개가 있다.
  - `npm run build`가 통과한다.
- Covers: [없음 — 이후 Task의 테스트 기반]
- Files: [package.json, vite.config.ts, src/test/setup.ts, src/test/fixtures.ts, src/test/fixtures.test.ts]
- Depends on: Task 1.1

### Task 2.2 날짜 유틸
- Description: `src/lib/date.ts`를 만든다. 모든 연산은 로컬 날짜 컴포넌트(y, m, d)로 하고 `toISOString`을 쓰지 않는다.
  - `parseISODate(s): ISODate | null`은 `^\d{4}-\d{2}-\d{2}$` 형식이고 왕복 변환이 같아야 유효로 본다.
  - `addDays`, `diffDays`, `weekdayIndex`, `compareISO`도 만든다.
  - `getToday()`는 `__setClock(fn | null)`로 시계를 주입할 수 있다.
- DoD:
  - `parseISODate('2026-02-30')`, `parseISODate('2026-9-1')`, `parseISODate('abc')`가 모두 `null`이고 예외가 없다. (F1-AC-5)
  - 주입 시계가 로컬 2026-11-28 23:30이면 `getToday()`는 `'2026-11-28'`이다. 2026-11-29 00:00이면 `'2026-11-29'`다. (F1-AC-7)
  - `addDays('2026-12-31',1)==='2027-01-01'`이고 `diffDays('2026-09-21','2026-09-24')===3`이다.
  - `weekdayIndex('2026-09-21')===1`(월)이다.
  - `src/lib/date.ts`에 `toISOString`이 0건이다.
- Covers: [F1-AC-5, F1-AC-7]
- Files: [src/lib/date.ts, src/lib/date.test.ts]
- Depends on: Task 1.1, Task 2.1

### Task 2.3 번들 공휴일 데이터 + 조회 **[수정]**
- Description: `src/data/holidays.ts`에 `HolidayYearData[]`(2026, 2027)와 `HOLIDAY_META`를 둔다.
  - 값은 한국천문연구원 특일 정보와 「관공서의 공휴일에 관한 규정」 **원문에서만** 옮긴다(대체공휴일 포함). 기억이나 추정으로 채우지 않는다.
  - 확인하지 못한 항목이 하나라도 있으면 `TODO` 같은 placeholder를 남기지 말고, 이 Task를 완료로 보고하지 않는다. 블로커로 보고하고 Open Question 1로 올린다(데이터를 비워 두거나 추정으로 채우지 않는다).
  - 파일 상단 주석에 출처와 갱신 방법(연 1회, 임시공휴일 지정 시 수정·재배포)을 적는다.
  - `HOLIDAY_META = { sources: ['한국천문연구원 특일 정보', '관공서의 공휴일에 관한 규정'], verifiedAt: ISODate, years: [2026, 2027] }`를 내보낸다. `verifiedAt`은 원문과 대조를 마친 날짜다.
  - `src/lib/holidays.ts`는 `BUNDLED_YEARS`, `HOLIDAY_MAP`, `getHolidays(year)`, `getHolidayName(date, map=HOLIDAY_MAP)`, `isOffDay(date, map=HOLIDAY_MAP)`, `getMissingYears(from, to)`를 낸다.
  - 잘못된 날짜 입력은 예외 대신 안전한 값(`false`, `[]`)을 돌려준다.
  - 이 Task의 DoD는 구조와 조회 동작까지다. 값이 공식 자료와 일치하는지는 Task 2.3b가 검증한다.
- DoD:
  - 빈 맵에서 `isOffDay('2026-09-26')`와 `isOffDay('2026-09-27')`은 `true`이고 `isOffDay('2026-09-28')`은 `false`다. (F1-AC-1)
  - `isOffDay('2026-12-25')`는 `true`이고 `getHolidayName('2026-12-25')`는 `'성탄절'`이다. (F1-AC-2)
  - 번들 연도는 `[2026, 2027]`이다. 각 `date`는 해당 `year`에 속하고 중복 `date`는 0개다. `'2026-01-01'`과 `'2027-01-01'`이 포함된다. (F1-AC-3)
  - `getMissingYears('2027-12-25','2028-01-10')`은 `[2028]`이고 예외가 없다. (F1-AC-4)
  - `getHolidays(2025)`는 `[]`이다. (F1-AC-6)
  - 다음 D-day 시나리오가 데이터와 맞는다. 2026-12-25~27과 2027-01-01~03이 연속 쉬는 날이고, 12/24·12/28·12/31은 근무일이다.
  - `HOLIDAY_META.years`가 `BUNDLED_YEARS`와 같다. `sources`에 두 출처가 모두 있다. `verifiedAt`은 `parseISODate`에 성공한다.
  - `src/data/holidays.ts`에 `TODO`·`TBD`·`FIXME` 마커가 0건이다(2.3b 테스트가 자동 확인한다).
  - 이 Task가 끝나도 Epic 2는 완료가 아니다. Task 2.3b 통과가 Epic 2 완료의 조건이다.
- Covers: [F1-AC-1, F1-AC-2, F1-AC-3, F1-AC-4, F1-AC-6]
- Files: [src/data/holidays.ts, src/lib/holidays.ts, src/lib/holidays.test.ts]
- Depends on: Task 2.2

### Task 2.3b 번들 공휴일 원문 대조 게이트 **[신규]**
- Description: PRD의 핵심 약속(가장 긴 휴가 조합)은 번들 공휴일이 맞아야 성립한다. 번들 데이터가 공식 원문과 일치함을 테스트로 고정하고, 일치하지 않으면 Epic 2를 닫지 못하게 한다. (SPEC Open Question 1의 검증 절차를 이 Task가 구현한다. 정정 E5)
  - `src/data/holidays.source.ts`: 공식 원문(특일 정보 조회 결과, 관공서 공휴일 규정·관련 고시)에서 **직접** 옮긴 대조용 스냅샷이다. `holidays.ts`에서 복사하지 않는다(독립 이중 입력).
    ```ts
    export const HOLIDAY_SOURCE = {
      retrievedAt: 'YYYY-MM-DD',
      sources: ['한국천문연구원 특일 정보', '관공서의 공휴일에 관한 규정'],
      years: { 2026: [{date, name, isSubstitute}], 2027: [{date, name, isSubstitute}] },
    } as const;
    ```
  - `src/data/holidays.verify.test.ts`(파일 첫 줄에 `// @vitest-environment node`)가 아래를 검사한다. 파일 텍스트 검사에는 `node:fs`를 쓴다.
  - 블로커 규칙: 어느 연도든 공식 자료로 확인하지 못하면(예: 해당 연도 공표 전) 이 Task는 완료가 아니다. Open Question 1로 올리고 Epic 2를 닫지 않는다. 추정값으로 채우거나 테스트를 `skip`하지 않는다. 번들 연도를 줄이는 방안은 SPEC 변경(F1-AC-3, F6-AC-5)이 필요해 이 Task 범위 밖이다.
- DoD:
  - 번들 `HolidayYearData`가 스냅샷과 연도별 `(date, name, isSubstitute)` 집합이 정확히 같다. 순서는 무관하고 개수까지 일치하며, 번들에만 있거나 스냅샷에만 있는 항목은 0건이다.
  - 스냅샷의 연도(2026, 2027)별 항목 수가 각각 1건 이상이고 `sources`에 `한국천문연구원 특일 정보`와 `관공서의 공휴일에 관한 규정`이 모두 있다. `retrievedAt`은 `parseISODate`에 성공한다.
  - 각 연도의 번들에 고정일 8개(`01-01`, `03-01`, `05-05`, `06-06`, `08-15`, `10-03`, `10-09`, `12-25`)가 모두 있고 `isSubstitute:false`다. 음력 기준 공휴일(설날·추석·부처님오신날)은 규칙으로 재계산하지 않고 스냅샷 대조로만 검증한다.
  - `isSubstitute:true`인 항목은 모두 월~금(평일)이고, 번들의 모든 날짜는 연도 안에서 중복이 없다.
  - `HOLIDAY_META.sources`와 스냅샷의 `sources`가 같다. `HOLIDAY_META.years`는 `[2026, 2027]`이고 `BUNDLED_YEARS`와 같다.
  - `src/data/holidays.ts`와 `src/data/holidays.source.ts` 텍스트에 `TODO`·`TBD`·`FIXME`가 0건이다.
  - 의도적으로 번들에서 한 항목을 빼거나 이름을 바꾼 복사본을 대조 함수에 주면 테스트가 실패한다(대조 함수 자체의 음성 테스트).
- Covers: [F1-AC-3 (부분: 무결성 강화), 제안 F1-AC-9 (정정 E5가 SPEC에 반영될 때 이 Task가 담당)]
- Files: [src/data/holidays.source.ts, src/data/holidays.verify.test.ts]
- Depends on: Task 2.3

### Task 2.4 후보 구간 열거
- Description: `src/lib/planner/candidates.ts`에 `findCandidates(winStart, winEnd, maxLeave, holidays): BridgeBlock[]`을 만든다. SPEC의 후보 규칙 6개를 모두 적용한다.
  - 1 ≤ k ≤ N이고 L ≥ 3이며 L > k다.
  - s−1과 e+1은 창 안이면 근무일이어야 하고, 창 밖이면 근무일로 간주한다.
  - 구간은 창 안에 있어야 한다.
  - `leaveDates`는 오름차순이다.
  - `efficiency = Math.round(L/k*10)/10`이다.
  - `holidayNames`는 구간 내 공휴일 이름을 날짜순으로 중복 제거한 것이다(주말은 제외).
  - 시작일마다 k > N이 될 때까지만 확장해 최악 창 365일에서도 빠르게 끝나게 한다.
- DoD:
  - HOL_A, 창 9/22~9/30, N=1에서 후보에 `{09-23~09-27, L5, k1, leaveDates:['2026-09-23'], efficiency 5.0}`이 있다.
  - HOL_A, 창 9/22~9/26, N=1(기한이 연휴 중간)에서 `{09-23~09-26, L4}`가 있고 endDate가 `'2026-09-27'`인 후보는 0개다. (F2-AC-9a)
  - HOL_A, 창 9/23~9/30, N=1(today=9/22)에서 `{09-23~09-27, L5}`가 있고 startDate가 `'2026-09-22'`인 후보는 0개다. (F2-AC-9b)
  - 모든 후보에서 `leaveDates`는 근무일이고 창 안에 있으며 L ≥ 3, L > k, k ≤ N이다.
  - 창 길이 365일, N=30에서 1초 안에 끝난다.
- Covers: [F2-AC-9 (후보 수준)]
- Files: [src/lib/planner/candidates.ts, src/lib/planner/candidates.test.ts]
- Depends on: Task 2.2, Task 2.3

### Task 2.5 planBridges 엔진
- Description: `src/lib/planner/planBridges.ts`에 `planBridges(input:{leaveDays; deadline}, today, holidays): PlanResult`를 만든다.
  - 검증 순서는 다음과 같다.
    - leaveDays가 1~30 정수가 아니면 `invalid_leave_days`.
    - deadline이 `parseISODate` 실패이거나 `deadline ≤ today`면 `invalid_deadline`.
    - `getMissingYears(today+1, deadline)`가 비어 있지 않으면 `{ok:false,error:'no_holiday_data',missingYears}`.
  - 정렬은 L 내림차순 → k 오름차순 → 시작일 오름차순이다.
  - `bridges`는 겹치지 않는 greedy 결과이며 최대 20개다.
  - `byLeaveCount`는 k=1..N 각각에 대해 k가 정확히 일치하는 모든 후보 중 L 내림차순 → 시작일 오름차순 1개이고, 없으면 `block:null`이다.
- DoD:
  - HOL_A, deadline 9/30에서 leaveDays=1이면 bridges는 1개 `{09-23~09-27, 5, k1, ['2026-09-23'], 5.0}`이다. leaveDays=2이면 1개 `{09-22~09-27, 6, ['2026-09-22','2026-09-23'], 3.0}`이다. (F2-AC-1)
  - HOL_B, deadline 10/16, leaveDays=2에서 bridges 3개가 순서대로 (09-22~09-27, 6), (10-01~10-05, 5, [10-01,10-02]), (10-07~10-11, 5, [10-07,10-08])이다. (F2-AC-2)
  - HOL_B, deadline 10/31, leaveDays=1에서 bridges 5개가 (09-23~09-27, 5), (10-02~10-05, 4), (10-08~10-11, 4), (10-16~10-18, 3), (10-23~10-25, 3)이다. (F2-AC-3)
  - 시드 고정 난수 입력 100건(leaveDays 1~30, 창 1~365일, HOL_B 또는 빈 맵)에서 겹침 0건, `leaveCount ≤ leaveDays`, `L ≥ 3 && L > k`, 모든 `leaveDates`는 근무일이면서 창 안, `startDate ≥ today+1`, `endDate ≤ deadline`, `bridges.length ≤ 20`이다. (F2-AC-4)
  - HOL_B, deadline 10/16, leaveDays=2에서 `byLeaveCount`가 `[{1, 09-23~09-27, 5, 5.0}, {2, 09-22~09-27, 6, 3.0}]`이다. (F2-AC-5)
  - leaveDays 0·31·2.5는 `invalid_leave_days`이고, deadline `'2026-09-21'`(오늘)·`'abc'`는 `invalid_deadline`이다. (F2-AC-6)
  - today `'2027-12-20'`, deadline `'2028-01-31'`이면 `{ok:false, error:'no_holiday_data', missingYears:[2028]}`이다. (F2-AC-7)
  - holidays `{}`, deadline 9/25, leaveDays=3이면 `{ok:true, bridges:[], byLeaveCount: block:null 3행}`이다. (F2-AC-8)
  - F2-AC-9의 (a)(b) 시나리오가 `planBridges` 수준에서 통과한다.
- Covers: [F2-AC-1, F2-AC-2, F2-AC-3, F2-AC-4, F2-AC-5, F2-AC-6, F2-AC-7, F2-AC-8, F2-AC-9]
- Files: [src/lib/planner/planBridges.ts, src/lib/planner/planBridges.test.ts]
- Depends on: Task 2.4

### Task 2.6 다음 연휴(nextLongWeekend) **[수정]**
- Description: `src/lib/longWeekend.ts`에 `nextLongWeekend(today, holidays=HOLIDAY_MAP): NextLongWeekend | null`을 만든다. SPEC 정의(연속 쉬는 날 ≥ 3일이면서 공휴일 1일 이상 포함)를 그대로 구현하고, 임의의 탐색 일수 제한(이전 판의 `today−14일`)은 쓰지 않는다. 경계는 아래로 정하며 SPEC에는 정정 E2로 반영한다.
  - 연휴는 연속으로 쉬는 날(주말+공휴일)의 **최대 구간** 중 길이 ≥ 3이고 공휴일을 1일 이상 포함하는 것이다.
  - 오늘이 쉬는 날이면 오늘에서 과거로 근무일을 만날 때까지 거슬러 올라가 구간의 시작일을 찾는다. 루프 안전 상한은 60일이다. 실제 데이터에서는 닿지 않는 값이고 사양이 아니다.
  - 새 연휴의 시작일 탐색은 오늘부터 번들 마지막 연도 12/31까지다. 구간의 끝은 `isOffDay`로 이어지는 만큼 확장한다.
  - 오늘이 구간 안이면 `inProgress:true`, `dday:null`이다. 아니면 `dday = start − today`다.
- DoD:
  - 맵 `{'2026-10-05'}`, today 9/28이면 `{startDate:'2026-10-03', endDate:'2026-10-05', days:3, dday:5}`이다. 10/10~10/11(주말 2일)은 후보가 아니다. (F6-AC-4)
  - 번들 데이터에서 today 2026-11-28이면 12/25~12/27, `dday` 27이다.
  - today 2026-11-29이면 `dday` 26이다.
  - today 2026-12-28이면 2027-01-01~2027-01-03, `dday` 4다.
  - today 2026-12-26이면 `inProgress:true`, `endDate:'2026-12-27'`, `dday:null`이다.
  - today 2027-12-30이면 `null`이고 예외가 없다.
  - **창 경계 비의존 검증**: 2026-10-01~2026-10-20 20일이 모두 공휴일인 합성 맵에서 today 2026-10-19이면 `{startDate:'2026-10-01', endDate:'2026-10-20', days:20, inProgress:true, dday:null}`이다. 오늘이 시작일보다 14일을 넘게 지난 경우에도 시작일이 잘리지 않는다.
  - 같은 합성 맵에서 today 2026-10-21이면 구간 밖이므로 `inProgress:false`이거나 다음 연휴(없으면 `null`)이며, 지난 구간을 돌려주지 않는다.
  - 번들 데이터를 쓰는 위 3개 시나리오(11/28, 12/26, 12/28)는 Task 2.3b가 통과한 데이터에서만 유효하다(이 Task가 2.3b에 의존하는 이유).
- Covers: [F6-AC-4]
- Files: [src/lib/longWeekend.ts, src/lib/longWeekend.test.ts]
- Depends on: Task 2.3, Task 2.3b

### Task 2.7 안전 저장 래퍼 + 입력 저장(lbp:input)
- Description: 템플릿 localStorage 헬퍼는 수정하지 않고, 이 앱 전용 `src/lib/storage/safeStorage.ts`를 만든다.
  - 상수 `STORAGE_VERSION=1`과 키 `lbp:input`, `lbp:plans`를 둔다.
  - `safeGet(key): string | null`은 `window.localStorage` 접근과 `getItem`을 모두 try/catch로 감싸고 실패하면 `null`을 돌려준다.
  - `safeSet(key, value): {ok:true} | {ok:false, reason:'quota'|'unavailable'}`는 예외 이름과 코드(`QuotaExceededError`, 22, 1014)로 `quota`를 구분한다.
  - `src/lib/storage/inputStorage.ts`에는 `parsePlannerInput`, `parseStoredInput`, `loadInput`, `saveInput`을 둔다.
  - 규칙은 다음과 같다.
    - `parsePlannerInput`은 leaveDays 정수 1~30, dailyWage `null` 또는 정수 1~1,000,000, deadline `parseISODate` 성공, 추가 키 무시다.
    - `parseStoredInput`은 `version===1`이거나 `version` 키가 없는 v0일 때만 `parsePlannerInput`을 호출하고, 그 외는 `null`이다.
    - `loadInput`은 version을 뺀 `PlannerInput | null`을 돌려주며 읽기에서 `setItem`·`removeItem`을 호출하지 않는다.
    - `saveInput`은 `{version:1, leaveDays, dailyWage, deadline}`만 쓰고 실패를 삼킨다.
- DoD:
  - `'{broken'`, `[]`, `5`, `null`, `{version:2,...}`, `{version:'1',...}`, `{version:null,...}`, leaveDays 99·2.5·`'5'`, dailyWage 0, deadline `'abc'`, 필드 누락에서 `loadInput()`이 `null`이다. 읽기 중 `setItem`·`removeItem` 호출 0회, `console.error` 0건이다. (F3-AC-9 저장 계층)
  - `{leaveDays:7,dailyWage:90000,deadline:'2026-12-31'}`(version 없음)과 `{version:1,...}`은 각각 `{7, 90000, '2026-12-31'}`로 읽힌다. (F3-AC-15 저장 계층)
  - `window.localStorage` 접근과 `getItem`이 던지는 모킹에서 `loadInput()`은 `null`이고 예외가 없다.
  - `saveInput`이 `setItem` 예외를 던지는 모킹에서도 예외가 새지 않는다.
  - `saveInput`의 저장 값은 `{version:1, leaveDays, dailyWage, deadline}` 4필드뿐이다.
- Covers: [F3-AC-9 (부분), F3-AC-15 (부분)]
- Files: [src/lib/storage/safeStorage.ts, src/lib/storage/inputStorage.ts, src/lib/storage/inputStorage.test.ts]
- Depends on: Task 1.1, Task 2.2

### Task 2.8 계획 읽기(parseLeavePlan / readPlans / loadPlans)
- Description: `src/lib/storage/plansRead.ts`에 읽기 계층만 만든다(쓰기는 Task 2.10의 별도 파일).
  - `parseLeavePlan(raw): LeavePlan | null`은 SPEC 요소 규칙을 따른다.
    - 요소는 null이 아닌 객체이고 배열이 아니다.
    - `id`는 길이 ≥ 1인 문자열이다.
    - `name`은 `trim()` 후 길이 ≥ 1이고 `.length ≤ 20`이다. 반환값의 `name`은 원문을 유지한다.
    - `leaveDates`는 길이 ≥ 1이고 모든 요소가 `parseISODate` 성공이다.
    - `createdAt`은 `Number.isFinite`를 만족한다.
    - 추가 키는 무시한다.
    - 통과하면 `leaveDates`를 중복 제거·오름차순으로 정리해 돌려준다.
  - `readPlans(): PlansReadResult`
    - 후보 목록은 최상위 배열(v0)이거나 `version===1 && Array.isArray(plans)`인 래퍼에서 얻는다.
    - 그 외, 파싱 불가, 접근 불가는 `{plans:[], skippedCount:0}`이다.
    - 후보를 순서대로 훑으며 무효, 중복 id(먼저 나온 것을 유지), 21번째 이후 요소를 건너뛰고 `skippedCount`를 올린다.
  - `loadPlans() = readPlans().plans`다.
  - 읽기 함수는 쓰기를 하지 않는다. `safeGet`만 사용한다.
- DoD:
  - 요소 `[A,B,C,D,E,F]`(D는 name 21자, E는 A와 같은 id, F는 leaveDates에 `'abc'`)에서 `readPlans()`가 `{plans:[A,B,C], skippedCount:3}`이다. `setItem`·`removeItem` 0회, `console.error` 0건이다. (F7-AC-13)
  - 공백뿐인 name, 빈 `leaveDates`, `createdAt`이 문자열·NaN, 빈 문자열 id, 객체가 아닌 요소(`5`, `null`, 배열)가 각각 1씩 skipped로 집계된다.
  - 유효 요소 22개이면 앞의 20개만 반환하고 skipped는 2다.
  - 키가 없거나 `'{broken'`이면 `loadPlans()`는 `[]`이고 `readPlans().skippedCount`는 0이다. (F7-AC-7)
  - 래퍼 없는 v0 배열 `[P1,P2]`는 `[P1,P2]`로 읽히고 `setItem` 0회다. (F7-AC-14 읽기 부분)
  - 계획 X(leaveDates `['2026-09-26']`), Y1·Y2(같은 날짜), Z(`['2026-09-23','2026-09-22','2026-09-22']`)가 모두 반환되고 Z는 `['2026-09-22','2026-09-23']`로 정리된다. skipped는 0이다. (F7-AC-16 읽기 부분)
  - `{}`, `5`, `null`, `"abc"`, `{"version":1}`, `{"version":1,"plans":{}}`, `{"version":2,"plans":[…]}`, `{"version":"1","plans":[…]}`, `{"plans":[…]}`는 모두 `{plans:[], skippedCount:0}`이다. (F7-AC-9 읽기 부분)
  - `getItem`이 던지는 모킹에서도 `[]`을 반환한다.
- Covers: [F7-AC-7, F7-AC-13, F7-AC-9 (부분), F7-AC-14 (부분), F7-AC-16 (부분)]
- Files: [src/lib/storage/plansRead.ts, src/lib/storage/plansRead.test.ts]
- Depends on: Task 2.7

### Task 2.9 계획 검증 + 날짜 충돌 + countPlannedLeave
- Description: `src/lib/storage/planValidation.ts`를 만든다. 저장소를 직접 읽지 않고 계획 목록을 인자로 받는다.
  - `validateDraft(draft, existingPlans, {mode:'add'|'update', excludeId?})`는 `{ok:true, normalized}` 또는 `{ok:false, error}`를 돌려준다.
  - 검사 순서는 name 공백 → name `trim()` 21자 이상 → leaveDates 빈 배열 → 날짜 형식 → 날짜 충돌 → (add일 때) 20개 상한이다.
  - 정규화는 `name.trim()`, leaveDates 중복 제거·오름차순이다.
  - `findConflict(date, plans, excludeId?)`는 목록 순서상 첫 번째로 해당 날짜를 가진 계획을 돌려준다. 달력 선택 훅(Task 3.16)도 이 함수를 재사용한다.
  - `countPlannedLeave(plans, holidays)`는 날짜를 합집합으로 모으고 쉬는 날은 제외한다.
  - 오류 문구:
    - `계획 이름을 입력해주세요`
    - `계획 이름은 20자 이내로 입력해주세요`
    - `연차 사용일을 1일 이상 선택해주세요`
    - `연차 사용일 형식이 올바르지 않아요`
    - `이미 '{name}' 계획에 포함된 날이에요`
    - `계획은 최대 20개까지 저장할 수 있어요`
- DoD:
  - name `'   '`, 21자, leaveDates `[]`, leaveDates에 `'abc'`·`'2026-02-30'`이 하나라도 있는 경우가 각각 위 문구의 `{ok:false}`다. (F7-AC-3)
  - name `' 가을 휴가 '`, leaveDates `['2026-09-23','2026-09-22','2026-09-22']`는 `'가을 휴가'`, `['2026-09-22','2026-09-23']`로 정규화된다. (F7-AC-3)
  - `'추석 연휴'`가 9/22를 포함할 때 다른 계획 add는 `이미 '추석 연휴' 계획에 포함된 날이에요`다. `'추석 연휴'` 자신을 `excludeId`로 update 검증하면 `ok:true`다. 같은 날짜를 가진 계획이 둘이면 목록상 첫 계획 이름을 쓴다. (F7-AC-4)
  - 유효 계획 20개에서 add 검증은 상한 문구다. (F7-AC-5)
  - `countPlannedLeave(['2026-09-22','2026-09-26']와 ['2026-10-01'], HOL_B) === 2`다. (F7-AC-8)
  - X(9/26 토), Y1·Y2(9/22 중복), Z가 있을 때 `countPlannedLeave(..., HOL_B) === 2`이다(9/26 제외, 9/22·9/23은 1회씩). (F7-AC-16)
- Covers: [F7-AC-3, F7-AC-4, F7-AC-5, F7-AC-8, F7-AC-16]
- Files: [src/lib/storage/planValidation.ts, src/lib/storage/planValidation.test.ts]
- Depends on: Task 1.1, Task 2.2, Task 2.3

### Task 2.10 계획 쓰기(addPlan / updatePlan / deletePlan) **[수정: removeItem 관련 DoD 강화]**
- Description: `src/lib/storage/plansWrite.ts`에 쓰기 함수를 만든다. `plansRead.ts`의 `readPlans`, `safeStorage.ts`의 `safeSet`, `planValidation.ts`의 `validateDraft`를 import해서 쓴다(`plansRead.ts`는 수정하지 않는다).
  - 공통 흐름은 `readPlans().plans`에 변경을 적용한 뒤 `{version:1, plans}` 전체를 `safeSet`으로 쓰는 것이다. 읽을 수 없던 요소는 첫 성공한 쓰기에서 빠진다.
  - id는 `Date.now().toString(36)+Math.random().toString(36).slice(2,8)`로 만든다.
  - `addPlan`은 `validateDraft(mode:'add')`를 거친다.
  - `updatePlan`은 id가 없으면 `존재하지 않는 계획이에요`를 돌려주고 쓰기를 하지 않는다. 있으면 `id`와 `createdAt`을 유지한다.
  - `deletePlan`도 id가 없으면 같은 문구를 돌려주고 쓰기를 하지 않는다.
  - **`deletePlan`은 새 목록을 `setItem`으로 쓰며 `removeItem`은 어떤 경우에도 호출하지 않는다.** 마지막 계획을 지워도 `{version:1, plans:[]}`를 쓴다. SPEC F7-AC-11·F8-AC-10의 "setItem 또는 removeItem" 문구는 정정 E1로 "setItem"으로 맞춘다.
  - 쓰기 실패 문구는 다음과 같다.
    - add·update가 quota 오류면 `저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요`.
    - 그 외 오류는 `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`.
    - delete는 예외 종류와 무관하게 후자다.
  - 모든 함수는 예외를 던지지 않고 `console.error`를 쓰지 않는다. 실패하면 저장소는 호출 전 그대로다.
- DoD:
  - 빈 저장소에서 `addPlan({name:'추석 연휴', leaveDates:['2026-09-22','2026-09-23']})`는 `{ok:true}`이고 저장 값은 `{version:1, plans:[1개]}`다. id는 빈 문자열이 아니고 createdAt은 number다. (F7-AC-1)
  - P1·P2 저장 후 `updatePlan(P1.id, {name:'가을 휴가', leaveDates:['2026-09-22']})`와 `deletePlan(P2.id)`를 거치면 `loadPlans()`가 `[{id:P1.id, name:'가을 휴가', leaveDates:['2026-09-22'], createdAt:P1.createdAt}]`이고 저장 `version`은 1이다. (F7-AC-2)
  - `setItem`이 `QuotaExceededError`를 던지면 add·update는 용량 문구를 돌려주고 이후 `loadPlans()`는 호출 전과 같다. (F7-AC-6)
  - `{}`, `5`, `{version:2,…}` 등 요소를 얻을 수 없는 저장값에서 `addPlan`은 `{ok:true}`이고 `{version:1, plans:[1개]}`로 저장된다. (F7-AC-9 쓰기 부분)
  - 존재하지 않는 id의 update·delete는 `존재하지 않는 계획이에요`이고 `setItem` 0회, 예외 없음이다. (F7-AC-10)
  - `setItem`이 `SecurityError`를 던지면 add·update·delete가 모두 `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`이고 `console.error` 0건이다. 이후 `loadPlans()`는 호출 전과 같다. (F7-AC-11)
  - **`removeItem` 호출 카운터는 add·update·delete의 성공·실패 모든 경우에서 0이다.** `setItem`과 `removeItem`이 모두 던지는 모킹에서도 add·update·delete가 위 `저장소를 사용할 수 없어요…` 문구의 `{ok:false}`이고 저장소는 호출 전과 같다. (F7-AC-11, F8-AC-10 — 정정 E1 기준)
  - `removeItem`만 던지는 모킹에서 `deletePlan`은 `{ok:true}`이고 계획이 지워진다. 삭제가 `removeItem`을 쓰지 않는 설계의 결과이며, 이 동작을 테스트 이름에 명시한다(정정 E1이 SPEC에 반영되면 이 케이스는 AC 조건 밖이 된다).
  - `localStorage` 접근과 `getItem`이 던지는 모킹에서 `loadPlans()`는 `[]`이고, 이어서 `addPlan`은 위 `저장소를 사용할 수 없어요…` 문구의 `{ok:false}`다. (F7-AC-12)
  - v0 배열 `[P1,P2]`에서 `addPlan` 성공 후 저장 값은 `{version:1, plans:[P1,P2,새 계획]}`이다. 최상위 배열이 아니다. (F7-AC-14)
  - `{version:1, plans:[A,B,C,D]}`(D는 name 21자)에서 `addPlan(N)` 성공 시 `{version:1, plans:[A,B,C,N]}`이고 A·B·C의 필드는 그대로다. `updatePlan(B.id, …)`과 `deletePlan(C.id)`도 D만 제외한다. 쓰기 실패 시 D가 남은 채 저장소가 그대로다. 유효 계획 20개와 무효 1개가 있을 때 add는 상한 에러다. (F7-AC-15)
- Covers: [F7-AC-1, F7-AC-2, F7-AC-6, F7-AC-9, F7-AC-10, F7-AC-11 (정정 E1 기준), F7-AC-12, F7-AC-14, F7-AC-15]
- Files: [src/lib/storage/plansWrite.ts, src/lib/storage/plansWrite.test.ts]
- Depends on: Task 2.7, Task 2.8, Task 2.9

### Task 2.11 표시·변환 유틸(format)
- Description: `src/lib/format.ts`를 만든다. 요일 표기는 `일월화수목금토`다.
  - `formatMD(date)`는 `9/22`, `formatMDW(date)`는 `9/22(화)`를 돌려준다.
  - `bridgeCardLabel(block)`은 `9/22(화)~9/27(일) · 총 6일 · 연차 2일`을 돌려준다.
  - `compareRowLabel(row)`는 `연차 1일 · 9/23(수)~9/27(일) · 5일 · 효율 5.0배`를 돌려준다.
  - `listRowLabel(block)`은 `10/16(금)~10/18(일) · 3일 · 연차 1일`을 돌려준다.
  - `compareBarValue(block, maxTotal)`는 `toFixed(2)` 문자열을 돌려준다.
  - `buildDraft(block): LeavePlanDraft`는 `name = 'M/D~M/D 휴가'`(요일 없음), `leaveDates = block.leaveDates`다.
  - `calcAllowance(leaveDays, dailyWage)`와 `formatWon(n)`(문자열 기반 콤마, `500,000원`)도 만든다.
- DoD:
  - `buildDraft`(09-22~09-27, [09-22,09-23])는 `{name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23']}`다. 10/7~10/11 블록은 `{name:'10/7~10/11 휴가', leaveDates:['2026-10-07','2026-10-08']}`다. (F4-AC-9의 값 부분)
  - `bridgeCardLabel`은 SPEC 예시 3개 문자열과 정확히 일치한다. (F4-AC-1 문자열)
  - `compareRowLabel`은 `연차 1일 · 9/23(수)~9/27(일) · 5일 · 효율 5.0배`, `연차 2일 · 9/22(화)~9/27(일) · 6일 · 효율 3.0배`다. `compareBarValue`는 5/6 → `'0.83'`, 6/6 → `'1.00'`이다. (F5-AC-3 문자열)
  - `listRowLabel`은 `10/16(금)~10/18(일) · 3일 · 연차 1일`, `10/23(금)~10/25(일) · 3일 · 연차 1일`이다. (F5-AC-4 문자열)
  - `calcAllowance(5,100000)`은 500000이고 `formatWon`은 `'500,000원'`이다.
  - 파일에 `Number#toLocaleString`·`Intl` 의존이 없다(기기별 차이 방지).
- Covers: [F4-AC-9 (부분: draft 값)]
- Files: [src/lib/format.ts, src/lib/format.test.ts]
- Depends on: Task 1.1, Task 2.2

### Task 2.12 홈 폼 로직(입력 필터·검증·기한 Chip)
- Description: `src/lib/inputForm.ts`를 만든다. 순수 함수만 둔다.
  - `filterNumericInput(s)`는 `0-9`, `.`, `-`만 남긴다.
  - `formatWageDisplay(filtered)`는 숫자만 있을 때만 문자열 기준 천 단위 콤마를 넣고, `.`이나 `-`가 있으면 그대로 돌려준다. `Number` 변환 값으로 다시 그리지 않는다.
  - `validateLeaveDays(filtered)`는 SPEC 순서 ①숫자 0개 R1, ②`.` I1, ③`-` R1, ④`Number` 1~30 정수 아님 R1로 검사한다.
  - `validateDailyWage(filtered)`는 ⓪빈 문자열 `null`, ①숫자 0개이면서 `.`·`-` R2, ②`.` I2, ③`-` R2, ④1~1,000,000 정수 아님 R2로 검사한다.
  - `getDeadlineChips(today)`는 `{thisYear:{date:'YYYY-12-31', disabled: today가 그 날짜}, nextYear:{date:'YYYY+1-12-31'}}`를 돌려준다.
  - `resolveInitialChip(saved | null, today)`는 기본값을 `thisYear`로 하되 disabled면 `nextYear`로 한다. 저장된 deadline이 활성 Chip 날짜와 같을 때만 그 Chip이고, 그 외는 모두 기본값이다.
  - 문구는 R1 `남은 연차는 1~30일 사이로 입력해주세요`, I1 `남은 연차는 정수로 입력해주세요`, R2 `일 통상임금은 1원~1,000,000원 사이로 입력해주세요`, I2 `일 통상임금은 정수로 입력해주세요`다.
- DoD:
  - 연차 `'1a2'` → 필터 후 `'12'`, `'@#!'` → `''`이다. (F3-AC-6, F3-AC-13b)
  - 연차 `''`, `'0'`, `'31'`은 R1이고 `'2.5'`, `'5.0'`, `'5.'`, `'-2.5'`는 I1이다. `'-5'`, `'5-3'`, `'.'`, `'99999999999'`는 R1이다. (F3-AC-2, F3-AC-11, F3-AC-12, F3-AC-13a)
  - 임금 `''`은 `null`(에러 없음), `'0'`, `'1000001'`, `'-100'`, `'-'`, `'99999999999'`, `'9'`×400은 R2이고 `'1000.5'`는 I2다. (F3-AC-3, F3-AC-11, F3-AC-12, F3-AC-13c·d·e)
  - `'100000'` → 표시 `'100,000'`, `'1000.5'` → `'1000.5'`다. `'9'`×400은 값이 변하지 않고 콤마만 삽입되며 예외가 없다. (F3-AC-6, F3-AC-13d)
  - 오늘 2026-11-28에서 저장 deadline `'2026-12-31'`은 `thisYear`, `'2027-12-31'`은 `nextYear`다. `'2026-10-15'`, `'2028-12-31'`, `'2026-11-27'`은 기본(`thisYear`)이다. (F3-AC-4)
  - 오늘 2026-12-31에서 `thisYear`는 disabled이고 기본은 `nextYear`다. 저장 `'2026-12-31'`이어도 `thisYear`는 선택되지 않는다. (F3-AC-7)
- Covers: [F3-AC-2 (부분), F3-AC-3 (부분), F3-AC-4 (부분), F3-AC-6 (부분), F3-AC-7 (부분), F3-AC-11 (부분), F3-AC-12 (부분), F3-AC-13 (부분)]
- Files: [src/lib/inputForm.ts, src/lib/inputForm.test.ts]
- Depends on: Task 1.1, Task 2.2

### Task 2.13 네이티브 호출 안전 래퍼 + 템플릿 export 존재 게이트 **[수정]**
- Description: `src/lib/native.ts`를 만든다. 템플릿·SDK에 있는 `shareApp`, `logImpression`, `requestReviewOnce`를 import해 감싼다.
  - **Step 0 (존재 확인)**: 템플릿에서 세 함수의 export 경로를 찾아 `native.ts` 상단 주석에 기록한다. 하나라도 없으면 이 Task는 실패로 보고하고 중단한다. no-op 대체 구현, 새 구현 추가, SDK 이름 추측은 하지 않는다(Value AC F4-AC-1의 `logImpression`, F4-AC-4의 `requestReviewOnce`, F4-AC-5·11의 `shareApp`을 검증할 수 없게 되기 때문이다). 확인 결과(경로·시그니처·사용자 취소 시 resolve/reject 여부)는 PR 설명에 적고 SPEC Open Questions 7·8·12 갱신을 요청한다(정정 E6).
  - `safeLogImpression(name)`, `safeRequestReviewOnce()`, `safeShare()`는 각각 독립 try/catch로 감싼다. 동기 예외와 rejected Promise를 모두 잡아 `Promise<boolean>`(성공 여부)을 돌려준다.
  - `console.error`를 쓰지 않고 재시도하지 않는다.
  - 호출은 동기적으로 시작된다(앞의 호출이 뒤의 호출을 기다리지 않는다).
  - `src/lib/native.exports.test.ts`(모킹 없음)는 실제 모듈을 평가해 세 함수가 `typeof === 'function'`인지 확인한다. 함수는 호출하지 않는다. 테스트 환경에서 SDK 평가 자체가 불가능하면 템플릿 소스·SDK 선언 파일의 export 문자열 존재를 정적으로 검사한다. 어느 쪽이든 "없으면 실패"를 유지한다.
- DoD:
  - `native.exports.test.ts`가 통과한다. 세 함수 중 하나라도 실제 모듈에 없으면 이 테스트가 실패하고 Task는 미완료다. 이 테스트 파일에는 `vi.mock`이 0건이다(정적 검사 대체 경로 제외).
  - `native.ts`에 no-op 폴백(`() => {}`·`noop`·빈 함수로 대체하는 `??`·`||` 분기)이 0건이다.
  - 모킹 `logImpression`이 동기 throw 또는 reject하는 경우, 래퍼는 `false`를 돌려주고 unhandledRejection 0건이다.
  - `safeLogImpression`과 `safeRequestReviewOnce`를 연속 호출하면 앞의 것이 실패해도 뒤의 것이 1회 호출된다. 반대 순서도 같다. (F4-AC-12 부분)
  - `safeShare`가 throw 또는 reject하면 `false`를 돌려주고, 성공하면 `true`다. 호출 횟수는 탭 1회당 `shareApp` 1회다. (F4-AC-11 부분)
  - `window.open`을 참조하는 코드가 0건이다.
- Covers: [F4-AC-11 (부분), F4-AC-12 (부분), F4-AC-1·F4-AC-4 (부분: `logImpression`·`requestReviewOnce` 실제 존재 보장)]
- Files: [src/lib/native.ts, src/lib/native.test.ts, src/lib/native.exports.test.ts]
- Depends on: Task 1.1, Task 2.1

### Task 2.14 상태관리 — PlansContext + 테스트 렌더 헬퍼
- Description: `src/state/PlansContext.tsx`에 `PlansProvider`와 `usePlans()`를 만든다. 앱 루트에 감싸는 일은 하지 않는다(Task 4.1이 `main.tsx`에서 한다).
  - 반환값은 `{ status:'loading'|'ready', plans, skippedCount, reload(): PlansReadResult, add(draft), update(id,draft), remove(id) }`다.
  - 마운트 후 effect에서 `readPlans()`로 읽어 `ready`가 된다.
  - `add/update/remove`는 `plansWrite.ts`의 함수를 호출하고, 성공하면 `readPlans()`로 상태를 갱신하며 결과 객체를 그대로 돌려준다. 실패하면 상태를 바꾸지 않는다.
  - `reload()`는 `readPlans()`로 상태를 갱신하고 결과를 돌려준다. 읽기만 하고 저장소에 쓰지 않는다.
  - 이후 페이지·컴포넌트 테스트가 재사용할 `src/test/renderWithProviders.tsx`도 만든다. `MemoryRouter`(`initialEntries`에 pathname과 state 지정) + `PlansProvider`로 감싸고, 현재 location을 읽는 `LocationProbe`를 제공한다.
- DoD:
  - 훅 테스트에서 초기 `status`는 `loading`이고 effect 후 `ready`다. `plans`는 저장 목록과 같다.
  - `add` 성공 후 `plans`에 새 계획이 포함된다. 저장소 `setItem`이 던지면 `plans`가 변하지 않고 결과는 `{ok:false}`다.
  - `reload()`는 호출 중 `setItem`·`removeItem` 0회다. 무효 요소가 2개인 저장소에서 `skippedCount`는 2다.
  - `PlansProvider` 밖에서 `usePlans`를 호출하면 개발 빌드에서만 명확한 메시지로 throw한다(프로덕션 크래시 아님).
  - `renderWithProviders`로 `{pathname:'/calendar', state:{draft:…}}`를 지정해 렌더하면 `useLocation().state`로 draft가 보인다.
  - `npm run build`가 통과한다.
- Covers: [F8-AC-12 (부분: reload·skippedCount 공급)]
- Files: [src/state/PlansContext.tsx, src/state/PlansContext.test.tsx, src/test/renderWithProviders.tsx]
- Depends on: Task 2.1, Task 2.8, Task 2.10

### Task 2.15 상태관리 — useBridgePlan
- Description: `src/state/useBridgePlan.ts`에 `useBridgePlan(input: PlannerInput | null, holidays = HOLIDAY_MAP)`을 만든다.
  - input이 null이면 `{status:'idle'}`을 돌려준다.
  - 그 외에는 `getToday()`와 `holidays`로 `planBridges`를 `useMemo` 계산해 `{status:'ready', result: PlanResult}`를 돌려준다.
  - 같은 input에서 재렌더 시 재계산하지 않는다.
- DoD:
  - input `{leaveDays:2, dailyWage:null, deadline:'2026-10-16'}`, 주입 시계 `2026-09-21`, `holidays=HOL_B`에서 `result.ok`가 true이고 `bridges[0]`이 `09-22~09-27`이다.
  - 같은 input 참조로 5회 재렌더해도 `planBridges` 호출이 1회다(스파이).
  - `deadline` 오늘 이전 input은 `{ok:false, error:'invalid_deadline'}`을 돌려준다.
  - input이 `null`이면 `planBridges`를 호출하지 않는다.
- Covers: [F4-AC-7 (부분: 계산 상태 공급)]
- Files: [src/state/useBridgePlan.ts, src/state/useBridgePlan.test.tsx]
- Depends on: Task 2.3, Task 2.5

---

## Epic 3. Core UI Pages

**Risk Analysis**
- Complexity: High. 화면 3개에 AC가 60개 이상이고, `location.state` 의존과 저장소 실패 경로가 많습니다.
- Risk factors:
  - state 없이 `/result`·`/calendar`에 직접 진입하면 크래시할 수 있습니다.
  - TDS 컴포넌트의 내장 여백을 인라인 스타일로 덮어 검수에서 반려될 수 있습니다.
  - 한 화면에 책임이 몰려 Task가 10분을 넘길 수 있습니다.
  - 같은 파일을 여러 Task가 수정하면 병합 충돌이 납니다.
  - 광고 게이트 닫힘 상태에서 앱이 임의 UI를 추가할 수 있습니다.
  - 저장 실패 시 폼 상태가 날아갈 수 있습니다.
  - SPEC에 없는 문구·기본값이 TASK에서 새로 생겨 카피 검토에서 빠질 수 있습니다.
- Mitigation:
  - 각 화면을 "조각(훅·컴포넌트) Task들 → 조립하는 페이지 Task" 순서로 쌓았습니다. 홈은 3.3~3.5, 결과는 3.6~3.14, 달력은 3.15~3.22입니다. 한 파일은 한 Task만 소유합니다.
  - 조각 Task는 props로 데이터를 받아 테스트합니다(HOL_B 같은 픽스처를 직접 주입).
  - state 수신 화면에는 "state 없이 직접 진입" DoD를 넣었습니다.
  - 공통 레이아웃(Task 3.1)을 먼저 만들어 TDS 규칙을 한 곳에서 지킵니다.
  - 데이터·검증은 Epic 2에 이미 있어 페이지는 연결만 합니다.
  - SPEC에 없는 문구·규칙은 해당 Task에 `[SPEC 미정의]`로 표시하고 부록 A(E3·E4)에 SPEC 반영 문안을 두었습니다.

### Task 3.1 공통 UI 골격
- Description: 템플릿에 같은 이름이 있으면 재사용하고, 없는 것만 만든다. TDS 컴포넌트와 `Spacing`만 쓰고 padding·margin을 덮어쓰지 않는다. 커스텀 CSS는 flex·grid 레이아웃에만 쓴다.
  - `ScreenScaffold`: TDS `Top`(title `연차징검다리`)과 본문. 하단 `FloatingTabBar`는 App 레벨(Task 4.1)에서 붙이므로 여기서는 하단 여백 영역만 확보한다.
  - `SubmitFooter`: 하단 고정 TDS `Button`(display block, 높이 ≥ 44px).
  - `LoadingState`: 중앙 로딩 표시.
  - `EmptyState`: `Asset.ContentIcon`과 문구를 받는다.
- DoD:
  - 각 컴포넌트를 렌더하는 DOM 테스트가 통과한다. `ScreenScaffold`는 `연차징검다리` 제목을 렌더한다.
  - `SubmitFooter` 버튼의 렌더 높이는 ≥ 44px이다(TDS 기본 크기 확인).
  - 파일에 `#RRGGBB` 리터럴 0건, `padding`·`margin` 인라인 스타일 0건이다.
  - shadcn/MUI/Ant/Chakra import 0건이다.
- Covers: [없음 — 화면 Task의 공통 기반]
- Files: [src/components/ScreenScaffold.tsx, src/components/SubmitFooter.tsx, src/components/LoadingState.tsx, src/components/EmptyState.tsx, src/components/common.test.tsx]
- Depends on: Task 1.1

### Task 3.2 다음 연휴 D-day 카드
- Description: `src/components/DdayCard.tsx`를 만든다. `getToday()`와 `nextLongWeekend()`로 매 렌더마다 계산한다. Card 컴포넌트는 TDS(또는 템플릿)의 것을 쓰고 `data-testid="dday-card"`를 단다. D-day 값은 `t3` 타이포의 `Paragraph.Text`로 쓴다.
  - 진행 중 연휴이면 `연휴 중` Badge와 `{M/D(요일)}까지`를 보여주고 `D-`로 시작하는 문구는 없다.
  - 연휴 정보가 없으면 `다음 연휴 정보가 아직 없어요`를 보여준다.
- DoD:
  - 오늘 2026-11-28이면 `다음 연휴 D-27`과 `12/25(금)~12/27(일) · 3일`이 표시된다. (F6-AC-1)
  - 오늘 2026-12-28이면 `D-4`와 `1/1(금)~1/3(일) · 3일`이 표시된다. (F6-AC-2)
  - 오늘 2026-12-26이면 `연휴 중`(Badge)과 `12/27(일)까지`가 표시되고 `D-`로 시작하는 문구는 없다. (F6-AC-3)
  - 오늘 2027-12-30이면 `다음 연휴 정보가 아직 없어요`가 표시되고 D-day 숫자는 없다. (F6-AC-5)
  - 시계를 2026-11-28 23:59에서 2026-11-29 00:00으로 바꿔 각각 렌더하면 `D-27`에서 `D-26`으로 바뀐다. (F6-AC-6)
  - `dday-card`는 Card 컴포넌트이고 D-day 값 요소의 typography는 `t3`이다. (F6-AC-7)
- Covers: [F6-AC-1, F6-AC-2, F6-AC-3, F6-AC-5, F6-AC-6, F6-AC-7]
- Files: [src/components/DdayCard.tsx, src/components/DdayCard.test.tsx]
- Depends on: Task 2.6, Task 2.11, Task 3.1

### Task 3.3 홈 입력 훅 + 입력 필드 컴포넌트
- Description: 홈 화면의 입력 영역을 페이지와 분리해 만든다(페이지 `Home.tsx`는 Task 3.5가 소유).
  - `src/state/useHomeForm.ts`는 다음을 담당한다.
    - 마운트 effect에서 `loadInput()`을 읽는 동안 `status:'loading'`이고, 읽은 뒤 `'ready'`가 된다. 홈 진입 중 `setItem`·`removeItem`은 호출하지 않는다.
    - 연차·임금 텍스트 상태. `onLeaveDaysChange`는 `filterNumericInput`, `onWageChange`는 `filterNumericInput` 후 `formatWageDisplay`를 거친다.
    - Chip 상태. `getDeadlineChips(getToday())`와 `resolveInitialChip(saved, today)`로 정하고, `deadline`(선택 Chip의 날짜)과 `chips`를 노출한다.
    - `errors: {leaveDays: string|null, wage: string|null}`와 `setErrors`.
  - `src/components/HomeInputFields.tsx`는 `{form, onEnter}`를 props로 받는다. 구성은 섹션 `연차 입력` → TDS `TextField` 남은 연차 → `TextField` 일 통상임금 → `Chip`+`ChipItem` `올해 말`·`내년 말` 순이다.
    - 남은 연차는 placeholder `예: 5`, `inputMode="numeric"`이다.
    - 일 통상임금은 placeholder `예: 100,000`, `inputMode="numeric"`, `enterKeyHint="done"`, 도움말 `모르면 비워도 돼요 (연차수당 추정에만 쓰여요)`이고, Enter 시 `onEnter`를 호출한다.
    - 에러는 해당 TextField 아래(`hasError`와 `help`)에 표시한다.
    - 두 필드는 포커스 시 `scrollIntoView({block:'center'})`를 호출한다.
    - `status:'loading'`이면 `LoadingState`를 보여준다. 오늘이 12/31이면 `올해 말` ChipItem은 disabled다.
- DoD:
  - `lbp:input={version:1, leaveDays:7, dailyWage:90000, deadline:'2026-12-31'}`, 오늘 2026-11-28이면 연차 `'7'`, 임금 `'90,000'`, `올해 말` 선택이다. (F3-AC-4)
  - 저장값이 없거나 `'{broken'`이면 placeholder `예: 5`, `예: 100,000`, `올해 말` 선택, 에러 문구 0건, `console.error` 0건이다. (F3-AC-5)
  - 오늘 2026-12-31이면 `올해 말`은 disabled이고 `내년 말`이 기본 선택이다. (F3-AC-7)
  - 형태·범위·버전이 잘못된 저장값에서는 위 기본값이 표시되고 에러 문구 0건, 진입 중 `setItem`·`removeItem` 0회다. (F3-AC-9)
  - 버전 없는 `{leaveDays:7,dailyWage:90000,deadline:'2026-12-31'}`는 복원되고, `{version:2,...}`는 기본값이다. 두 경우 모두 진입 중 `setItem` 0회다. (F3-AC-15 복원 부분)
  - 연차 필드에 `'1a2'`를 입력하면 값이 `'12'`이고 `inputMode="numeric"`이다. 임금에 `'100000'`을 입력하면 `'100,000'`이다. `.`·`-`가 있으면 콤마 없이 입력한 그대로 보인다. 임금 Enter 시 `onEnter`가 1회 호출된다. (F3-AC-6 부분)
  - `localStorage` 접근·`getItem`이 SecurityError를 던져도 기본값으로 렌더되고 Toast·에러 문구·`console.error`가 0건이다. (F3-AC-14 렌더 부분)
  - 테스트는 파일 내 하네스 컴포넌트(`useHomeForm` + `HomeInputFields`)로 한다.
- Covers: [F3-AC-4, F3-AC-5, F3-AC-7, F3-AC-9, F3-AC-6 (부분), F3-AC-14 (부분), F3-AC-15 (부분)]
- Files: [src/state/useHomeForm.ts, src/components/HomeInputFields.tsx, src/components/HomeInputFields.test.tsx]
- Depends on: Task 2.7, Task 2.12, Task 3.1

### Task 3.4 홈 제출 로직(homeSubmit)
- Description: `src/lib/homeSubmit.ts`에 `submitHome({leaveDaysText, wageText, deadline})`을 만든다. 화면 없이 순수 로직과 저장만 담당한다.
  - 입력 텍스트에 `filterNumericInput`(쉼표 제거 포함)을 다시 적용한 뒤 `validateLeaveDays`와 `validateDailyWage`를 둘 다 실행한다.
  - 하나라도 에러면 `{ok:false, errors:{leaveDays, wage}}`를 돌려준다. 이때 저장소 쓰기는 0회다.
  - 에러가 없으면 `input = {leaveDays, dailyWage, deadline}`을 만들어 `saveInput(input)`을 호출한다. 저장 예외는 삼키고 `{ok:true, input}`을 돌려준다. `input`에는 version이 없다.
- DoD:
  - 연차 `'5'`, 임금 `'100,000'`, deadline `'2026-12-31'`이면 `{ok:true, input:{leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}}`이고 `lbp:input`이 `{version:1, leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}`로 저장된다. (F3-AC-1)
  - 연차 `''`, `'0'`, `'31'`은 R1이고 저장 0회다. (F3-AC-2)
  - 연차 `'5'`에서 임금 `'0'`, `'1000001'`은 R2다. 임금이 빈 값이면 에러 없이 `dailyWage:null`로 저장된다. (F3-AC-3)
  - `setItem`이 QuotaExceededError·SecurityError를 던져도 `{ok:true, input}`이고 예외·`console.error`가 없다. (F3-AC-10)
  - 연차 `'2.5'`, `'5.0'`, `'5.'`, `'-2.5'`는 I1이고 저장 0회다. 연차 `'5'`에 임금 `'1000.5'`는 I2다. 연차 `'.'`은 R1이다. (F3-AC-11)
  - 연차 `'-5'`, `'5-3'`은 R1이다. 연차 `'5'`에 임금 `'-100'`, `'-'`는 R2이고 저장 0회다. (F3-AC-12)
  - 극단값 (a)~(e)가 SPEC대로다. (a) 연차 `'99999999999'`는 R1, (b) 연차 `'@#!'`은 필터 후 `''`이라 R1, (c) 임금 `'99999999999'`와 (d) 임금 `'9'`×400은 R2(예외 없음), (e) 임금 `'@#!'`은 필터 후 `''`이라 `dailyWage:null`로 저장된다. (a)~(d)는 저장 0회이고 `console.error` 0건이다. (F3-AC-13)
  - 저장값이 v0 `{leaveDays:7,dailyWage:90000,deadline:'2026-12-31'}`일 때 같은 값으로 제출하면 `lbp:input`이 `{version:1, leaveDays:7, dailyWage:90000, deadline:'2026-12-31'}`이다. `{version:2,…}`가 있을 때 연차 `'5'`로 제출하면 `{version:1, leaveDays:5, dailyWage:null, deadline:'2026-12-31'}`로 덮인다. (F3-AC-15 쓰기 부분)
- Covers: [F3-AC-1 (부분), F3-AC-2 (부분), F3-AC-3 (부분), F3-AC-10 (부분), F3-AC-11, F3-AC-12, F3-AC-13, F3-AC-15 (부분)]
- Files: [src/lib/homeSubmit.ts, src/lib/homeSubmit.test.ts]
- Depends on: Task 2.7, Task 2.12

### Task 3.5 홈 화면 — Home.tsx 조립
- Description: `src/pages/Home.tsx`를 만든다. 홈은 `location.state`를 읽지 않으며 탭 이동으로 state 없이 진입한다.
  - 구성은 `ScreenScaffold` → `DdayCard` → `HomeInputFields`(`useHomeForm`) → `SubmitFooter` `추천 조합 보기`다.
  - "추천 조합 보기" 탭과 임금 필드의 Enter(`onEnter`)가 같은 제출 함수를 실행한다. 이 함수는 `submitHome`을 호출한다.
    - `ok:false`면 `form.setErrors`로 에러를 표시한다. navigate는 하지 않는다.
    - `ok:true`면 `navigate('/result', { state: { input } as RouteState["/result"] })`를 호출한다.
  - 홈에는 `AdSlot`을 두지 않는다.
- DoD:
  - 연차 `'5'`, 임금 `'100000'`, `올해 말`(오늘 2026-11-28)에서 제출하면 `lbp:input`이 `{version:1, leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}`로 저장되고 `navigate('/result', {state:{input:{leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}}})`가 1회 호출된다. (F3-AC-1)
  - 연차 `''`, `'0'`, `'31'`이면 연차 TextField 아래 `남은 연차는 1~30일 사이로 입력해주세요`가 보이고 navigate 0회다. 두 필드가 모두 무효이면 두 에러가 함께 보인다. (F3-AC-2)
  - 연차 `'5'`에서 임금 `'0'`, `'1000001'`이면 임금 에러(R2)이고 navigate 0회다. 임금이 빈 값이면 에러 없이 `/result`로 이동한다. (F3-AC-3)
  - 임금 필드에서 Enter를 누르면 제출 동작이 실행된다. (F3-AC-6)
  - 홈 렌더와 잘못된 제출 실행 중 `console.error`가 0건이다. (F3-AC-8 화면 부분)
  - `setItem`이 QuotaExceededError를 던져도 에러 문구·Toast가 0건이고 `navigate('/result', {state:{input}})`가 정상 호출된다. (F3-AC-10)
  - `localStorage` 접근·`getItem`이 SecurityError를 던지는 상태에서 홈이 기본값으로 렌더되고 `dday-card`가 표시된다. 연차 `'5'` 제출 시 `navigate('/result', {state:{input}})`가 1회 호출된다. (F3-AC-14)
  - 저장값 v0 상태에서 값을 바꾸지 않고 제출하면 `lbp:input`이 v1 형태로 저장되고, `{version:2,…}` 상태에서 연차 `'5'`로 제출하면 `{version:1, leaveDays:5, dailyWage:null, deadline:'2026-12-31'}`로 덮인다. (F3-AC-15)
  - 홈에 `AdSlot`이 0개이고 `location.state` 접근이 없다.
- Covers: [F3-AC-1, F3-AC-2, F3-AC-3, F3-AC-6, F3-AC-8 (화면 부분), F3-AC-10, F3-AC-14, F3-AC-15]
- Files: [src/pages/Home.tsx, src/pages/Home.test.tsx]
- Depends on: Task 3.2, Task 3.3, Task 3.4

### Task 3.6 결과 입력 복원 훅(useResultInput)
- Description: `src/state/useResultInput.ts`를 만든다. `/result`의 state 수신과 복원·리다이렉트를 한 곳에서 처리한다.
  ```ts
  const state = (useLocation().state as RouteState["/result"]) ?? null;
  ```
  - `state?.input`이 있으면 `{status:'ready', input}`을 즉시 돌려준다.
  - 없으면 첫 렌더는 `{status:'loading', input:null}`이고, effect에서 `loadInput()`으로 복원한다. 복원 성공이면 `{status:'ready', input}`이다.
  - `loadInput()`이 `null`이면 `navigate('/', { replace:true })`를 정확히 1회 호출하고(StrictMode에서도 1회, ref 가드) `{status:'redirected', input:null}`을 돌려준다. 안내 문구·Toast는 없다.
  - 복원은 `lbp:input`을 쓰거나 지우지 않는다.
  - `state`가 객체이지만 `input`이 없거나 `undefined`여도 크래시 없이 복원 경로로 간다.
- DoD:
  - state 없이 진입하고 `lbp:input`이 유효 v1 또는 v0이면 `loading` 다음 `ready`이고 그 입력이 반환된다. `lbp:input`은 변하지 않는다. (F4-AC-8)
  - state 없음 + (a) `'{broken'`, (b) leaveDays 99, (c) leaveDays 문자열·`null`·`[]`·`{version:2,…}`·`{version:"1",…}`, (d) `getItem` SecurityError는 모두 `navigate('/', {replace:true})` 1회, `console.error` 0건, `setItem`·`removeItem` 0회이고 `status`는 `redirected`다. (F4-AC-10 a~d)
  - `location.state`가 `undefined`·`null`·`{}`일 때 예외가 없다.
  - state에 input이 있으면 `loadInput`을 호출하지 않는다.
- Covers: [F4-AC-8 (부분), F4-AC-10 (부분)]
- Files: [src/state/useResultInput.ts, src/state/useResultInput.test.tsx]
- Depends on: Task 2.7, Task 2.14

### Task 3.7 결과 컴포넌트 — SummaryHero + BridgeCards + 노출 로깅
- Description: `src/components/SummaryHero.tsx`와 `src/components/BridgeCards.tsx`를 만든다. 둘 다 props로 데이터를 받는다.
  - `SummaryHero({days})`는 `data-testid="summary-hero"`를 달고 `data-value`에 `days`를 처음부터 넣는다. CountUp 애니메이션이 끝난 뒤 `최대 {N}일 연속 휴가`를 표시한다.
  - `BridgeCards({bridges})`는 `bridges.slice(0,3)`을 TDS Card 기반 `data-testid="bridge-card"`로 렌더한다. 카드마다 `추천 1/2/3` Badge, `bridgeCardLabel`, 하단 `달력에 담기` Button(높이 ≥ 44px)이 있다.
  - 버튼 탭 시 `navigate('/calendar', { state: { draft: buildDraft(block) } as RouteState["/calendar"] })`를 호출한다.
  - `bridges.length ≥ 1`로 렌더되는 effect에서 `safeLogImpression('bridge_top3_result')`를 호출하고, 같은 effect 안에서 직후 `safeRequestReviewOnce()`를 호출한다. 두 호출은 독립이며 재렌더·재시도 시 다시 호출하지 않는다(ref 가드). 두 함수의 실제 존재는 Task 2.13 게이트가 보장한다.
- DoD:
  - HOL_B로 계산한 bridges(오늘 2026-09-21, `{leaveDays:2, deadline:'2026-10-16'}`)를 주면 `bridge-card` 3개가 `9/22(화)~9/27(일) · 총 6일 · 연차 2일`, `10/1(목)~10/5(월) · 총 5일 · 연차 2일`, `10/7(수)~10/11(일) · 총 5일 · 연차 2일` 순으로 표시되고, `SummaryHero(days=6)`는 `최대 6일 연속 휴가`다. `safeLogImpression('bridge_top3_result')`가 1회 호출된다. (F4-AC-1)
  - 카드마다 `추천 1/2/3` Badge가 있고 `bridge-card`는 최대 3개다. (F4-AC-3 부분)
  - 같은 effect 안에서 `safeLogImpression` 직후 `safeRequestReviewOnce`가 1회 호출된다. (F4-AC-4)
  - 1번째 카드의 `달력에 담기`는 `navigate('/calendar', {state:{draft:{name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23']}}})`를 호출한다. 3번째 카드는 `{name:'10/7~10/11 휴가', leaveDates:['2026-10-07','2026-10-08']}`다. (F4-AC-9)
  - `logImpression`이 throw하면 `requestReviewOnce`는 여전히 1회 호출된다. `requestReviewOnce`가 reject하면 `logImpression`은 1회 호출된다. 두 경우 모두 카드 3개 유지, Toast 0건, `console.error` 0건, unhandledRejection 0건이다. 재렌더 후 재호출 0회다. (F4-AC-12)
  - `bridges=[]`로 렌더하면 카드 0개이고 `safeLogImpression`·`safeRequestReviewOnce` 호출 0회다.
- Covers: [F4-AC-1, F4-AC-3 (부분), F4-AC-4, F4-AC-9, F4-AC-12]
- Files: [src/components/SummaryHero.tsx, src/components/BridgeCards.tsx, src/components/BridgeCards.test.tsx]
- Depends on: Task 2.11, Task 2.13, Task 3.1

### Task 3.8 결과 컴포넌트 — AllowanceCard + ResultActions
- Description: `src/components/AllowanceCard.tsx`와 `src/components/ResultActions.tsx`를 만든다.
  - `AllowanceCard({input})`: `dailyWage`가 있으면 `data-testid="allowance-card"`에 `{formatWon(합계)}`와 `일 통상임금 {formatWon(wage)} × {leaveDays}일`, 안내 `추정값이에요. 회사 규정·연차 사용촉진 여부에 따라 달라질 수 있어요 (근로기준법 제60조·제61조)`를 보여준다. `dailyWage`가 null이면 `allowance-card` 대신 `일 통상임금을 입력하면 연차수당을 추정해요`와 `입력하러 가기` Button을 보여준다. 탭하면 `navigate('/')`다.
  - `ResultActions`: `다시 입력`은 `navigate('/')`다. `공유하기`는 `safeShare()`를 호출한다. 실패(`false`)이면 Toast `공유를 열지 못했어요. 잠시 후 다시 시도해주세요`를 1회 보여준다. 버튼은 항상 활성이다.
- DoD:
  - `{leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}`에서 `allowance-card`에 `500,000원`, `일 통상임금 100,000원 × 5일`, 안내 문구 전문이 표시된다. (F4-AC-2)
  - `dailyWage:null`이면 `allowance-card`가 0개이고 안내 문구와 `입력하러 가기`가 표시되며 탭하면 `navigate('/')`다. (F4-AC-6)
  - `공유하기` 1회 탭에 `shareApp`이 1회 호출되고 `window.open` 호출 0회, Toast 0건이다. (F4-AC-5)
  - `shareApp`이 (a) 동기 throw, (b) reject이면 Toast `공유를 열지 못했어요. 잠시 후 다시 시도해주세요` 1회, 화면 내용 불변, navigate 0회, `window.open` 0회, `console.error` 0건, unhandledRejection 0건이다. 버튼은 disabled가 아니고 다시 탭하면 `shareApp` 2번째 호출이다. (F4-AC-11)
  - `다시 입력` 탭은 `navigate('/')`를 호출한다.
- Covers: [F4-AC-2, F4-AC-5, F4-AC-6, F4-AC-11]
- Files: [src/components/AllowanceCard.tsx, src/components/ResultActions.tsx, src/components/AllowanceCard.test.tsx, src/components/ResultActions.test.tsx]
- Depends on: Task 2.11, Task 2.13, Task 3.1

### Task 3.9 결과 컴포넌트 — "내 계획" 요약(MyPlans)
- Description: `src/components/MyPlans.tsx`를 만든다. props는 `{leaveDays, holidays = HOLIDAY_MAP}`다.
  - `usePlans().plans`를 쓴다. 건너뛴 요소 안내 Toast는 띄우지 않는다.
  - 계획이 0개이면 섹션 자체를 렌더하지 않는다.
  - 각 계획은 `data-testid="plan-row"`인 `ListRow`로 `{name} · 연차 {countPlannedLeave([plan], holidays)}일`을 보여준다.
  - 요약 줄은 `총 반영 = countPlannedLeave(plans, holidays)`로 계산한다. `총 반영 ≤ leaveDays`이면 `계획 반영 후 남은 연차 {leaveDays − 총 반영}일`, 초과하면 `남은 연차 {leaveDays}일보다 {총 반영 − leaveDays}일 많아요`다.
- DoD:
  - 계획 `'추석 연휴'`(연차 2일 포함), `leaveDays=5`이면 `plan-row` `추석 연휴 · 연차 2일`과 `계획 반영 후 남은 연차 3일`이 표시된다. (F8-AC-7)
  - 계획이 7일, `leaveDays=5`이면 `남은 연차 5일보다 2일 많아요`가 표시된다. (F8-AC-7)
  - `lbp:plans`가 비어 있으면(없음·`[]`) `내 계획` 섹션이 DOM에 없다. (F8-AC-8 결과 부분)
  - 건너뛸 요소가 섞인 저장소에서도 유효 계획만 표시되고 Toast 0건이다.
  - 계획 `ListRow`의 높이 ≥ 44px이고 `plan-row` testid가 DOM에 존재한다.
- Covers: [F8-AC-7, F8-AC-8 (부분)]
- Files: [src/components/MyPlans.tsx, src/components/MyPlans.test.tsx]
- Depends on: Task 2.3, Task 2.9, Task 2.14, Task 3.1

### Task 3.10 결과 컴포넌트 — FreeTier 조립
- Description: `src/components/FreeTier.tsx`를 만든다. props는 `{input, bridges, emptyMessage?}`다. 최상위 컨테이너에 `data-testid="free-tier"`를 단다. 잠금 층은 포함하지 않는다.
  - `bridges.length ≥ 1`이면 `SummaryHero(days=bridges[0].totalDays)` → `BridgeCards(bridges)` 순이다.
  - `bridges`가 비어 있으면 `EmptyState`로 `emptyMessage ?? '붙여 쓸 수 있는 연휴가 없어요'`를 보여주고 히어로·카드는 렌더하지 않는다.
  - 그다음 `AllowanceCard(input)` → `MyPlans(leaveDays=input.leaveDays)` → `ResultActions` 순이다.
  - 광고 코드는 없다.
- DoD:
  - 성공 입력(`dailyWage:100000`)에서 `free-tier` 안에 `summary-hero` 1개, `bridge-card` 최대 3개, `allowance-card` 1개가 이 순서로 있고, `locked-tier`는 `free-tier`의 자손이 아니다. (F4-AC-3)
  - `bridges=[]`이고 `dailyWage`가 있으면 `Asset.ContentIcon`과 `붙여 쓸 수 있는 연휴가 없어요`가 표시되고 `bridge-card` 0개, `allowance-card`는 표시된다. `emptyMessage='공휴일 데이터가 아직 갱신되지 않았어요'`를 주면 그 문구가 표시된다. 두 경우 모두 `safeLogImpression`·`safeRequestReviewOnce` 호출 0회다. (F4-AC-7 (a)(b))
  - `free-tier` 안에 `AdSlot`이 0개다.
  - `free-tier` 안에 `compare-row`가 0개다(일수별 비교는 잠금 층 소속 — 정정 E0 기준).
- Covers: [F4-AC-3, F4-AC-7 (부분)]
- Files: [src/components/FreeTier.tsx, src/components/FreeTier.test.tsx]
- Depends on: Task 3.7, Task 3.8, Task 3.9

### Task 3.11 잠금 층 컴포넌트 — CompareCard + MiniBar
- Description: `src/components/MiniBar.tsx`와 `src/components/CompareCard.tsx`를 만든다.
  - `MiniBar({value})`는 `data-testid="compare-bar"`와 `data-value`(문자열)를 갖는 막대다. 색은 `var(--adaptive*)`만 쓴다.
  - `CompareCard({rows: LeaveCountRow[]})`는 Card `연차 일수별 비교` 1개다. 행은 `data-testid="compare-row"`이며 `rows.length`개다. 각 행은 `compareRowLabel(row)`와 `MiniBar(compareBarValue(block, maxTotal))`을 보여준다. `maxTotal`은 null이 아닌 행 중 최대 `totalDays`다. `block`이 null이면 `해당하는 조합이 없어요`를 표시한다.
- DoD:
  - HOL_B 기준 `{leaveDays:2, deadline:'2026-10-16'}`의 `byLeaveCount`를 주면 `compare-row` 2개가 `연차 1일 · 9/23(수)~9/27(일) · 5일 · 효율 5.0배`, `연차 2일 · 9/22(화)~9/27(일) · 6일 · 효율 3.0배`이고 `compare-bar`의 `data-value`는 `"0.83"`, `"1.00"`이다. (F5-AC-3)
  - `compare-row` 수는 `rows.length`와 같고 `block:null` 행은 `해당하는 조합이 없어요`를 표시한다. Card는 `연차 일수별 비교` 1개다. (F5-AC-8 부분)
  - 30행을 줘도 일반 렌더로 모두 표시된다. 모든 행이 null이어도 예외가 없다.
- Covers: [F5-AC-3, F5-AC-8 (부분)]
- Files: [src/components/MiniBar.tsx, src/components/CompareCard.tsx, src/components/CompareCard.test.tsx]
- Depends on: Task 2.11, Task 3.1

### Task 3.12 잠금 층 컴포넌트 — BridgeListCard + LockedTier
- Description: `src/components/BridgeListCard.tsx`와 `src/components/LockedTier.tsx`를 만든다.
  - `BridgeListCard({bridges})`는 Card `전체 조합 목록` 1개다. `bridges.slice(3)`을 `data-testid="bridge-list-row"`로 렌더하고 `listRowLabel`을 쓴다. 행마다 `달력에 담기` Button(높이 ≥ 44px)이 있고, 탭하면 `navigate('/calendar', { state: { draft: buildDraft(block) } })`다. 4번째 이후가 없으면 `더 찾은 조합이 없어요`를 보여준다.
  - `LockedTier({bridges, byLeaveCount})`는 `data-testid="locked-tier"` 컨테이너 안에 `CompareCard`와 `BridgeListCard`를 이 순서로 둔다. 광고 코드는 없다.
- DoD:
  - 오늘 2026-09-21, HOL_B, `{leaveDays:1, deadline:'2026-10-31'}`의 결과를 주면 `bridge-list-row` 2개가 `10/16(금)~10/18(일) · 3일 · 연차 1일`, `10/23(금)~10/25(일) · 3일 · 연차 1일` 순이다. (F5-AC-4)
  - 첫 행의 `달력에 담기`는 `navigate('/calendar', {state:{draft:{name:'10/16~10/18 휴가', leaveDates:['2026-10-16']}}})`를 호출한다. (F5-AC-4)
  - 픽스처 B(`leaveDays=2`, bridges 3개)에서 `전체 조합 목록` 영역은 `더 찾은 조합이 없어요`이고 `bridge-list-row` 0개, `compare-row` 2개다. (F5-AC-5)
  - `locked-tier`는 `연차 일수별 비교` Card 1개와 `전체 조합 목록` Card 1개로 구성된다. (F5-AC-8)
  - bridges 20개에서 가상 스크롤 없이 `bridge-list-row` 17개가 렌더된다.
- Covers: [F5-AC-4, F5-AC-5, F5-AC-8]
- Files: [src/components/BridgeListCard.tsx, src/components/LockedTier.tsx, src/components/LockedTier.test.tsx]
- Depends on: Task 3.11, Task 2.11

### Task 3.13 잠금 층 게이트 + 배너 — ResultLockedSection
- Description: `src/components/ResultLockedSection.tsx`를 만든다. props는 `{bridges, byLeaveCount}`다. 구조는 다음과 같다.
  ```tsx
  <>
    <TossRewardAd slotId={import.meta.env.VITE_TOSS_AD_SLOT_ID}>
      <LockedTier bridges={bridges} byLeaveCount={byLeaveCount} />
    </TossRewardAd>
    <div data-testid="result-ad">
      <AdSlot adGroupId={import.meta.env.VITE_TOSS_AD_GROUP_ID} />
    </div>
  </>
  ```
  - `TossRewardAd`의 자식은 `LockedTier` 하나뿐이다. 게이트 상태를 감지해 앱이 UI(문구·버튼·스피너·Toast)를 그리는 코드는 없다.
  - `result-ad` 래퍼에는 `min-height`·`padding`·`border`·`background` 등 앱이 지정한 스타일이 없다.
  - 광고 SDK(`TossAds`, `loadFullScreenAd`/`showFullScreenAd`)를 모킹해 테스트한다. 전면 광고, `grantPromotionReward`, `TossPurchase`는 쓰지 않는다.
- DoD:
  - 슬롯 ID 미설정(`undefined`)이거나 광고 로드 실패·타임아웃인 환경에서 `locked-tier`가 자동으로 열리고 `compare-row`가 표시된다. (F5-AC-2)
  - 광고 로드 실패 또는 보상 없이 두 번 닫힘이면 `locked-tier`가 열리고 Toast 0건, `console.error` 0건, `grantPromotionReward` 호출 0회다. (F5-AC-6 부분)
  - 슬롯 ID가 있고 (a) 로드 대기, (b) 로드 완료·미시청, (c) 보상 없이 1회 닫힘 상태에서는 `compare-row`·`bridge-list-row`가 보이지 않는다. (c)는 두 번째 보상 없는 닫힘에서 열린다. `console.error` 0건, Toast 0건이다. (F5-AC-9 부분)
  - 소스에서 `TossRewardAd`의 자식 JSX가 `LockedTier` 하나뿐이고 게이트 상태를 감지해 UI를 그리는 코드가 0건이다. (F5-AC-9 부분)
  - `result-ad` 안에 `AdSlot`이 1개이고 DOM에서 `locked-tier` 뒤에 있다. (F5-AC-7 부분)
  - 배너 로드 실패 모킹에서 `result-ad`에 앱이 추가한 문구·Toast·에러 표시가 0건이고 래퍼에 앱 지정 스타일이 없다. `locked-tier` 내용은 광고 성공 때와 같고 `console.error` 0건이다. (F5-AC-10 부분)
- Covers: [F5-AC-2, F5-AC-6 (부분), F5-AC-7 (부분), F5-AC-9 (부분), F5-AC-10 (부분)]
- Files: [src/components/ResultLockedSection.tsx, src/components/ResultLockedSection.test.tsx]
- Depends on: Task 3.12

### Task 3.14 결과 화면 — Result.tsx 조립
- Description: `src/pages/Result.tsx`를 만든다. 조각을 조립하는 얇은 페이지다. 새 로직은 상태 분기뿐이다.
  - `useResultInput()`(Task 3.6)으로 입력을 얻는다. `loading`이면 `LoadingState`(광고 없음), `redirected`이면 아무것도 그리지 않는다.
  - `useBridgePlan(input)`(Task 2.15)으로 계산한다. 결과별 처리는 다음과 같다.
    - `invalid_*`는 effect에서 `navigate('/', {replace:true})`를 1회 호출하고(ref 가드) 아무것도 그리지 않는다. 문구·Toast는 없다.
    - `no_holiday_data`는 `FreeTier`에 `bridges=[]`, `emptyMessage='공휴일 데이터가 아직 갱신되지 않았어요'`를 준다. 잠금 층·배너는 렌더하지 않는다.
    - `ok`이고 `bridges=[]`이면 `FreeTier`의 기본 빈 상태다. 잠금 층·배너는 렌더하지 않는다.
    - `ok`이고 `bridges ≥ 1`이면 `FreeTier`와 그 바깥 아래에 `ResultLockedSection`을 렌더한다. 무료 층은 `TossRewardAd` 바깥이다.
  - 모든 화면을 `ScreenScaffold`로 감싼다. 하단 탭은 4.1의 App에서 붙는다.
  - 테스트에서 번들 데이터 대신 HOL_B를 쓰려면 `vi.mock('../lib/holidays')`로 `HOLIDAY_MAP`을 교체한다.
- DoD:
  - 오늘 2026-09-21, HOL_B, `state.input={leaveDays:2, dailyWage:null, deadline:'2026-10-16'}`로 진입하면 `bridge-card` 3개가 F4-AC-1 문자열로 표시되고 히어로는 `최대 6일 연속 휴가`다. (F4-AC-1)
  - 광고가 한 번도 뜨지 않는 환경(슬롯 ID 미설정·로드 실패)에서도 `free-tier`에 `최대 6일 연속 휴가`와 `bridge-card` 3개가 표시된다. (F5-AC-1)
  - state 없이 진입하고 `lbp:input`이 유효 v1 또는 v0이면 `LoadingState` 후 결과가 렌더된다. `lbp:input`은 변하지 않는다. (F4-AC-8)
  - state 없음 + (a) `'{broken'`, (b) leaveDays 99, (c) 타입 불일치·`null`·`[]`·`{version:2,…}`·`{version:"1",…}`, (d) `getItem` SecurityError는 `navigate('/', {replace:true})` 1회, 안내 문구·Toast 0건, `console.error` 0건, `bridge-card` 0개, `setItem`·`removeItem` 0회다. (F4-AC-10 a~d)
  - state 없음 + 오늘 2026-11-28, `{"version":1,…,"deadline":"2026-10-15"}`는 `invalid_deadline`으로 같은 replace 이동이고 문구·Toast 0건이다. (F4-AC-10 e)
  - `location.state`가 `undefined`일 때 렌더가 예외를 던지지 않는다.
  - 조합이 없는 입력에서 `붙여 쓸 수 있는 연휴가 없어요`와 `Asset.ContentIcon`이 표시되고, 오늘 2027-12-20 · deadline `'2028-01-31'`이면 `공휴일 데이터가 아직 갱신되지 않았어요`가 표시된다. 두 경우 모두 `bridge-card` 0개, `dailyWage`가 있으면 `allowance-card` 표시, `safeLogImpression`·`safeRequestReviewOnce` 0회, `AdSlot` 0개다. (F4-AC-7)
  - 성공 상태 DOM에서 `result-ad` 안의 `AdSlot`이 1개이고 `locked-tier` 뒤에 있다. `free-tier`·`LoadingState`·빈 상태·오류 상태에는 `AdSlot` 0개다. (F5-AC-7)
- Covers: [F4-AC-1 (부분), F4-AC-7, F4-AC-8, F4-AC-10, F5-AC-1, F5-AC-7]
- Files: [src/pages/Result.tsx, src/pages/Result.test.tsx]
- Depends on: Task 2.15, Task 3.6, Task 3.10, Task 3.13

### Task 3.15 계획 달력 컴포넌트 — CalendarGrid
- Description: `src/components/CalendarGrid.tsx`를 만든다. 선택 규칙은 모르고 표시와 탭 이벤트만 담당한다. props는 `{viewMonth:{year,month}, onMonthChange, selected: ISODate[], today, holidays = HOLIDAY_MAP, onDateTap(date)}`다.
  - 상단에 월 라벨(`2026년 9월`)과 이전·다음 TDS Button이 있다. 이전 버튼은 현재 월(today의 월)에서, 다음 버튼은 2027년 12월에서 disabled다. 한 번에 한 달만 렌더한다.
  - `data-testid="calendar-grid"`는 7열 grid이고 요일 헤더(`일월화수목금토`)가 있다. 날짜 셀은 button이며 높이 ≥ 44px이다. 쉬는 날과 선택일은 `var(--adaptive*)` 색을 쓴다. 날짜 아래에 공휴일 이름을 보여준다.
  - 셀 `aria-pressed`로 선택 상태를 나타낸다. `date < today`인 셀은 disabled다. **[SPEC 미정의 — 정정 E4]** 오늘 당일 셀은 선택 가능(활성)이다. SPEC F8-AC-2는 과거 날짜(9/20)의 disabled만 규정한다.
  - 쉬는 날 셀도 탭 이벤트는 전달한다(Toast 판단은 상위가 한다).
- DoD:
  - `calendar-grid`는 `display:grid`와 7열 템플릿이다. 날짜 셀 높이 ≥ 44px이다. 월 라벨 `2026년 9월`과 이전·다음 Button이 있다. 이전은 현재 월에서, 다음은 2027년 12월에서 disabled다. HOL_B에서 9/24~9/26에 공휴일 이름이 표시된다. (F8-AC-6)
  - `selected=['2026-09-22','2026-09-23']`이면 두 셀의 `aria-pressed`가 true이고 나머지는 false다.
  - 오늘 2026-09-21에서 9/20 셀은 disabled라 탭해도 `onDateTap이 호출되지 않는다. 9/21 셀은 활성이다. 9/26(토) 탭은 `onDateTap('2026-09-26')`을 호출한다.
  - 다음 버튼을 누르면 `onMonthChange`가 다음 달로 호출된다.
  - 소스에 `#RRGGBB` 리터럴 0건, padding·margin 인라인 스타일 0건이다.
- Covers: [F8-AC-6]
- Files: [src/components/CalendarGrid.tsx, src/components/CalendarGrid.test.tsx]
- Depends on: Task 2.2, Task 2.3, Task 3.1

### Task 3.16 계획 달력 훅 — useDateSelection
- Description: `src/state/useDateSelection.ts`를 만든다. 인자는 `{plans, editingId, today, holidays = HOLIDAY_MAP}`다.
  - 반환값은 `{selected: ISODate[](오름차순), toggle(date): {ok:true} | {ok:false, message}, setSelected(dates), clear()}`다.
  - `toggle` 규칙은 다음과 같다.
    - 쉬는 날이면 `{ok:false, message:'쉬는 날에는 연차를 쓸 수 없어요'}`이고 선택은 변하지 않는다.
    - `findConflict(date, plans, editingId)`가 계획을 찾으면 `{ok:false, message:"이미 '{계획명}' 계획에 포함된 날이에요"}`이고 선택은 변하지 않는다.
    - 그 외는 선택을 토글하고 `{ok:true}`다.
  - `date < today`는 호출되지 않는 것이 정상이지만 호출되더라도 선택하지 않고 `{ok:false, message:''}`를 돌려준다(방어). `date === today`는 일반 날짜와 같이 처리한다(정정 E4).
- DoD:
  - 오늘 2026-09-21, HOL_B, 선택 0일에서 9/22, 9/23을 차례로 토글하면 `selected`가 `['2026-09-22','2026-09-23']`이고, 9/22를 다시 토글하면 `['2026-09-23']`이다. (F8-AC-1)
  - 다른 계획 `'추석 연휴'`가 9/22를 포함할 때 9/26(토) 토글은 `쉬는 날에는 연차를 쓸 수 없어요`, 9/22 토글은 `이미 '추석 연휴' 계획에 포함된 날이에요`를 돌려주고 두 날짜 모두 선택되지 않는다. 9/20은 선택되지 않는다. (F8-AC-2 로직)
  - `editingId`가 `'추석 연휴'`의 id이면 9/22는 충돌이 아니라 선택된다.
  - 오늘 2026-09-21에서 9/21(근무일) 토글은 `{ok:true}`로 선택된다. (정정 E4)
  - `setSelected`와 `clear`가 동작하고 `selected`는 항상 중복 없는 오름차순이다.
- Covers: [F8-AC-1, F8-AC-2 (부분: 로직)]
- Files: [src/state/useDateSelection.ts, src/state/useDateSelection.test.tsx]
- Depends on: Task 2.3, Task 2.9

### Task 3.17 계획 달력 유틸 — calendarSummary
- Description: `src/lib/calendarSummary.ts`에 순수 함수를 만든다. 아래 `[SPEC 미정의]` 문구·기본값은 부록 A의 정정 E3에서 SPEC과 카피 검토 대상에 올린다.
  - `buildSummary({selectedCount, otherPlannedCount, leaveDays: number|null})`는 다음 문구를 돌려준다.
    - `leaveDays`가 null이면 `선택 {N}일 · 남은 연차는 홈에서 입력하면 비교해 드려요`. (`남은 연차는 홈에서 입력하면 비교해 드려요`는 SPEC F8-AC-8 문구, 앞의 `선택 {N}일 · `은 `[SPEC 미정의]`.)
    - 남은 연차 `M = leaveDays − selectedCount − otherPlannedCount`가 0 이상이면 `선택 {N}일 · 남은 연차 {M}일`. (SPEC 화면 정의의 "선택 N일 · 남은 연차 M일")
    - M이 음수이면 `선택 {N}일 · 남은 연차보다 {−M}일 많아요`. `[SPEC 미정의]` F8-AC-7의 어조를 따라 새로 만든 문구다.
  - `draftToForm(draft, today)`는 `{name, selected, viewMonth}`를 돌려준다. 날짜는 `parseISODate`에 성공한 것만 중복 없이 오름차순으로 쓴다. `viewMonth`는 첫 선택일의 달이고, 지원 범위(today의 월 ~ 2027년 12월)로 clamp한다. 선택일이 없으면 today의 월이다.
  - `defaultPlanName(count)`는 `내 휴가 {count+1}`을 돌려준다. `[SPEC 미정의]` SPEC F8-AC-3은 기본값 `내 휴가 1`만 예시로 든다. `{n}`은 저장된 계획 수 + 1로 정한다.
- DoD:
  - `buildSummary({selectedCount:2, otherPlannedCount:1, leaveDays:5})`는 `선택 2일 · 남은 연차 2일`이다. `leaveDays:2`이면 `선택 2일 · 남은 연차보다 1일 많아요`다. `leaveDays:null`이면 `…남은 연차는 홈에서 입력하면 비교해 드려요`가 포함된다. (F8-AC-8 요약, F8-AC-11 요약)
  - `draftToForm({name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23']}, '2026-09-21')`은 `viewMonth {2026, 9}`, 이름 `'9/22~9/27 휴가'`, 선택 2일이다. (F8-AC-4)
  - `leaveDates`에 `'abc'`가 섞이면 그 값은 무시된다. 첫 선택일이 지원 범위 밖(`'2028-01-05'`)이면 `viewMonth`가 `{2027, 12}`로 clamp된다. 빈 `leaveDates`이면 today의 월이다.
  - `defaultPlanName(0)`은 `내 휴가 1`, `defaultPlanName(3)`은 `내 휴가 4`다. (F8-AC-3 기본 이름)
- Covers: [F8-AC-4 (부분), F8-AC-8 (부분), F8-AC-3 (부분), F8-AC-11 (부분)]
- Files: [src/lib/calendarSummary.ts, src/lib/calendarSummary.test.ts]
- Depends on: Task 2.2

### Task 3.18 계획 달력 훅 — usePlanEditor
- Description: `src/state/usePlanEditor.ts`를 만든다. 달력 화면의 폼 상태와 저장·삭제 동작을 한 곳에 모은다. `usePlans`, `useDateSelection`, `calendarSummary`, `loadInput`을 조합한다.
  - 상태: `name`, `editingId`, `viewMonth`, `selection`(useDateSelection 반환).
  - `applyDraft(draft)`는 `draftToForm`으로 이름·선택일·표시 월을 채운다.
  - `startEdit(plan)`은 이름·선택일·표시 월(첫 선택일의 달)·`editingId`를 채운다. `resetForm()`은 모두 비운다.
  - `save()`는 이름이 비면 `defaultPlanName(plans.length)`로 채우고 `editingId`가 있으면 `update`, 없으면 `add`를 호출한다.
    - 성공하면 폼을 비우고 `{ok:true, message:'계획을 저장했어요'}`를 돌려준다.
    - 실패하면 `{ok:false, message: result.error}`를 돌려주며 이름·선택일·표시 월·`editingId`를 바꾸지 않는다. `result.error`가 `존재하지 않는 계획이에요`이면 `reload()`로 목록을 다시 읽는다.
  - `remove()`는 `editingId`로 `remove(id)`를 호출한다. 성공하면 폼을 비우고 `{ok:true, message:'삭제했어요'}`, 실패하면 `{ok:false, message:error}`이며 폼·목록을 그대로 둔다. `존재하지 않는 계획이에요`이면 `reload()`도 한다.
  - `summary`는 `buildSummary`로 만든다. `leaveDays`는 마운트 시 `loadInput()?.leaveDays ?? null`이고, `otherPlannedCount`는 `editingId` 계획을 제외한 저장 계획의 `countPlannedLeave`다.
- DoD:
  - 이름 `'추석 연휴'`, 선택일 9/22·9/23에서 `save()`는 `{ok:true, message:'계획을 저장했어요'}`이고 `lbp:plans`에 저장되며 폼이 비워진다. 이름이 빈 채 저장하면 이름이 `내 휴가 1`이 된다. (F8-AC-3)
  - `startEdit` 후 이름을 `'가을 휴가'`로 바꿔 `save()`하면 `update`가 호출되어 이름이 바뀐다. `remove()`는 성공 시 `{ok:true, message:'삭제했어요'}`이고 목록에서 사라진다. (F8-AC-5)
  - 이름 `'추석 연휴'`, 선택일 2일, 표시 월 2026년 9월에서 (a) `setItem` QuotaExceededError → `저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요`, (b) SecurityError → `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`, (c) 이름 21자 → `계획 이름은 20자 이내로 입력해주세요`를 `message`로 돌려준다. 세 경우 모두 이름·선택 2일·표시 월·`editingId`가 그대로이고 `console.error` 0건이다. 저장소가 정상으로 돌아온 뒤 다시 `save()`하면 성공한다. (F8-AC-9)
  - 편집 중 `setItem`이 예외를 던지는 상태에서 `remove()`는 `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`를 돌려주고 목록과 폼이 유지된다. (F8-AC-10, 정정 E1 기준: 삭제는 `setItem`만 쓴다)
  - 편집 중 계획이 다른 곳에서 지워져 `update`가 `존재하지 않는 계획이에요`를 돌려주면 그 문구를 `message`로 돌려주고 `reload()` 후 목록이 다시 계산된다. (F7-AC-10 화면 부분)
  - `applyDraft`로 이름 `'9/22~9/27 휴가'`, 선택 2일, `viewMonth {2026, 9}`가 된다. (F8-AC-4)
  - `lbp:input`이 없거나 읽을 수 없으면 `summary`에 `남은 연차는 홈에서 입력하면 비교해 드려요`가 포함된다. (F8-AC-8, F8-AC-11)
- Covers: [F8-AC-3 (부분), F8-AC-4 (부분), F8-AC-5 (부분), F8-AC-8 (부분), F8-AC-9 (부분), F8-AC-10 (부분), F8-AC-11 (부분), F7-AC-10 (화면 부분)]
- Files: [src/state/usePlanEditor.ts, src/state/usePlanEditor.test.tsx]
- Depends on: Task 2.7, Task 2.14, Task 3.16, Task 3.17

### Task 3.19 계획 달력 컴포넌트 — PlanForm
- Description: `src/components/PlanForm.tsx`를 만든다. props는 `{name, onNameChange, summary, isEditing, planName, onSave, onDelete}`다. 상태는 갖지 않고 표시와 이벤트만 담당한다.
  - 선택 요약 `summary` 텍스트를 보여준다.
  - TDS `TextField` 계획 이름은 `maxLength`를 걸지 않는다. 21자 입력을 F7 검증으로 거르기 위해서다. 포커스 시 `scrollIntoView({block:'center'})`를 호출한다.
  - `SubmitFooter` `저장하기`는 항상 다시 탭할 수 있고(disabled 아님) 키보드에 가려지지 않는다.
  - `isEditing`일 때만 `삭제` Button이 보인다. 탭하면 AlertDialog(`'{planName}' 계획을 삭제할까요?`)를 연다. 확인하면 `onDelete`를 호출하고 다이얼로그를 닫는다. 취소하면 닫기만 한다.
- DoD:
  - 이름 필드에 입력하면 `onNameChange`가 호출되고, 22자 입력도 값이 잘리지 않는다. 포커스 시 `scrollIntoView`가 `{block:'center'}`로 호출된다.
  - `저장하기` 탭 시 `onSave`가 호출된다. 여러 번 탭해도 버튼은 disabled가 되지 않는다.
  - `isEditing=false`이면 `삭제` 버튼이 DOM에 없다. `true`이면 보이고 탭하면 AlertDialog `'가을 휴가' 계획을 삭제할까요?`가 열린다. 확인 시 `onDelete` 1회, 취소 시 0회다. (F8-AC-5 다이얼로그)
  - `summary` 문자열이 그대로 표시된다.
  - 컴포넌트 안에 `AdSlot`이 0개다(AlertDialog 포함).
- Covers: [F8-AC-5 (부분)]
- Files: [src/components/PlanForm.tsx, src/components/PlanForm.test.tsx]
- Depends on: Task 3.1

### Task 3.20 계획 달력 컴포넌트 — PlanList
- Description: `src/components/PlanList.tsx`를 만든다. props는 `{plans, onSelect(plan), holidays = HOLIDAY_MAP}`다.
  - 저장된 계획을 TDS `ListRow`(`data-testid="plan-row"`)로 보여준다. 제목은 이름, 보조 텍스트는 `{M/D(첫 날짜)}~{M/D(마지막 날짜)} · 연차 {countPlannedLeave([plan], holidays)}일`이다(요일 없음).
  - 행을 탭하면 `onSelect(plan)`을 호출한다.
  - 목록이 비어 있으면 `EmptyState`로 `저장된 계획이 없어요`를 보여준다.
- DoD:
  - 계획 `'추석 연휴'`(9/22·9/23)를 주면 `plan-row`가 `추석 연휴`/`9/22~9/23 · 연차 2일`로 표시된다.
  - 행을 탭하면 `onSelect`가 해당 계획으로 1회 호출된다.
  - `plans=[]`이면 `Asset.ContentIcon`과 `저장된 계획이 없어요`가 표시되고 `plan-row`는 0개다. (F8-AC-8 목록 부분)
  - 쉬는 날만 가진 계획(예: 9/26만)은 `연차 0일`로 표시되며 행이 사라지지 않는다.
  - 계획 20개를 일반 렌더로 모두 보여주고 행 높이 ≥ 44px이다.
- Covers: [F8-AC-8 (부분)]
- Files: [src/components/PlanList.tsx, src/components/PlanList.test.tsx]
- Depends on: Task 2.9, Task 3.1

### Task 3.21 계획 달력 화면 — Calendar.tsx 조립
- Description: `src/pages/Calendar.tsx`를 만든다. 조각을 조립하는 페이지다.
  - state 수신은 다음 패턴이다.
    ```ts
    const state = (useLocation().state as RouteState["/calendar"]) ?? null;
    ```
  - 구성은 `ScreenScaffold` → `CalendarGrid` → `PlanForm` → `PlanList` 순이다. `usePlanEditor`(Task 3.18)가 상태를 쥐고 `CalendarGrid`의 `onDateTap`은 `selection.toggle`을 호출한다. 결과가 `{ok:false}`이고 `message`가 비어 있지 않으면 Toast로 보여준다.
  - 마운트 effect에서 `state?.draft`가 있으면 `applyDraft(state.draft)`를 호출하고, 직후 `navigate(location.pathname, { replace:true, state:null })`로 state를 비운다(ref 가드로 1회). state가 null이면 빈 폼이다.
  - 마운트 effect에서 `reload()`를 1회 호출한다(ref 가드로 StrictMode에서도 1회). `status:'loading'`이면 `LoadingState`를 보여준다. 반환된 `skippedCount ≥ 1`이면 Toast `저장된 계획 중 {N}개를 불러오지 못해 제외했어요`를 진입 1회당 1회 보인다.
  - `PlanForm`의 `onSave`·`onDelete`는 `editor.save()`·`editor.remove()`를 호출하고, 반환 `message`를 Toast로 보인다(성공·실패 모두).
  - `PlanList`의 `onSelect`는 `editor.startEdit`이다.
  - 광고 코드는 없다.
- DoD:
  - `navigate('/calendar', {state:{draft:{name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23']}}})`로 진입하면 `2026년 9월`, 이름 `'9/22~9/27 휴가'`, `선택 2일`이다. 이후 `navigate(path, {replace:true, state:null})`가 1회 호출되어 새로고침 상태(state 없음)에서는 재적용되지 않는다. (F8-AC-4)
  - state 없이 `/calendar`에 직접 진입해도 크래시 없이 현재 달과 빈 폼이 표시된다.
  - `{version:1, plans:[A,B,C,D,E]}`(D는 name 21자, E는 A와 같은 id)로 진입하면 `plan-row` 3개(A,B,C)가 저장 순서대로 표시되고 Toast `저장된 계획 중 2개를 불러오지 못해 제외했어요`가 1회 표시된다. 진입 중 `setItem`·`removeItem` 0회, `console.error` 0건이다. (F8-AC-12)
  - 이어서 `저장하기`가 성공하면 저장 값에는 A·B·C와 새 계획 4개뿐이다. `/calendar` 재진입 시 Toast가 표시되지 않는다. 건너뛴 요소가 없거나(skipped 0) 저장소 접근 불가·파싱 불가·알 수 없는 버전이면 이 Toast는 표시되지 않는다. 유효 계획 20개와 무효 요소가 있을 때 20개 모두 표시된다. (F8-AC-12)
  - 페이지 안에 `AdSlot`이 0개다.
- Covers: [F8-AC-4, F8-AC-12]
- Files: [src/pages/Calendar.tsx, src/pages/Calendar.test.tsx]
- Depends on: Task 3.15, Task 3.18, Task 3.19, Task 3.20

### Task 3.22 계획 달력 화면 — 통합 시나리오 테스트
- Description: `/calendar` 화면의 사용자 시나리오를 테스트로 검증한다. 새 구현 코드는 없다. 결함이 나오면 해당 조각 Task의 파일을 고친다. `renderWithProviders`와 주입 시계(2026-09-21), HOL_B(`HOLIDAY_MAP` 모킹)를 쓴다.
- DoD:
  - 9/26(토) 탭은 Toast `쉬는 날에는 연차를 쓸 수 없어요`, 9/20 셀은 disabled라 반응 없음, 다른 계획 `'추석 연휴'`가 포함한 9/22 탭은 Toast `이미 '추석 연휴' 계획에 포함된 날이에요`이며 세 날짜 모두 `aria-pressed=false`다. (F8-AC-2)
  - 이름 `'추석 연휴'`, 선택일 9/22·9/23에서 `저장하기`를 탭하면 `lbp:plans`에 저장되고 Toast `계획을 저장했어요`가 표시되며 `plan-row` `추석 연휴`/`9/22~9/23 · 연차 2일`이 추가된다. 이름이 비면 `내 휴가 1`이 채워진다. (F8-AC-3)
  - `plan-row` 탭 → 이름을 `'가을 휴가'`로 바꿔 저장하면 이름이 바뀐다. 다시 탭 → `삭제` → AlertDialog `'가을 휴가' 계획을 삭제할까요?` → 확인하면 목록에서 사라지고 Toast `삭제했어요`다. 취소하면 목록이 유지된다. (F8-AC-5)
  - `lbp:plans`가 비어 있고(없음·`[]`) `lbp:input`이 없으면 `Asset.ContentIcon`과 `저장된 계획이 없어요`, 요약의 `남은 연차는 홈에서 입력하면 비교해 드려요`가 표시된다. (F8-AC-8)
  - 저장 실패 (a) QuotaExceededError, (b) SecurityError, (c) 이름 21자에서 Toast가 각각 `저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요`, `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`, `계획 이름은 20자 이내로 입력해주세요`로 1회 표시된다. 이름·선택 2일(`aria-pressed`)·표시 월·편집 대상이 그대로이고, `계획을 저장했어요` Toast 0건, navigate 0회, `console.error` 0건이다. 저장소가 정상으로 돌아온 뒤 다시 탭하면 저장된다. (F8-AC-9)
  - 편집 중 `setItem`이 예외를 던지는 상태에서 `삭제` → 확인하면 AlertDialog가 닫히고 Toast `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`가 1회 표시된다. `plan-row` `추석 연휴`가 남고 `삭제했어요` Toast 0건, 이름·선택일 유지, `console.error` 0건이다. (F8-AC-10, 정정 E1 기준)
  - `localStorage` 접근·`getItem`이 SecurityError를 던지고 `state.draft={name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23']}`일 때 목록은 빈 상태이고 Toast·에러·`console.error` 0건이다. draft는 정상 적용된다. `저장하기` 탭 시 Toast `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요`가 표시되고 폼 상태가 유지된다. 요약에는 `남은 연차는 홈에서 입력하면 비교해 드려요`가 표시된다. (F8-AC-11)
- Covers: [F8-AC-2, F8-AC-3, F8-AC-5, F8-AC-8, F8-AC-9, F8-AC-10 (정정 E1 기준), F8-AC-11]
- Files: [src/pages/Calendar.flow.test.tsx]
- Depends on: Task 3.21

---

## Epic 4. Integration + Polish

**Risk Analysis**
- Complexity: Medium
- Risk factors:
  - 라우팅·탭 활성 상태가 어긋날 수 있습니다(`/result`에서 홈 탭 활성).
  - 광고가 성공 상태 외의 화면에 새어 들어갈 수 있습니다.
  - 검수 금지 패턴(외부 URL, HEX, 금지 API)과 데이터 파일의 미완성 마커(`TODO`)가 소스에 남을 수 있습니다.
  - 화면을 가로지르는 흐름은 개별 Task 테스트로는 놓칠 수 있습니다.
  - 번들 공휴일 검증(2.3b)과 네이티브 export 게이트(2.13)가 통합 단계에서 빠진 채 출시될 수 있습니다.
- Mitigation:
  - 화면이 모두 만들어진 뒤 배선(4.1)만 `App.tsx`와 `main.tsx`를 수정합니다.
  - 광고 배치는 이미 3.13·3.14에 구현되어 있어 4.2는 검증 테스트만 추가합니다.
  - 정적 검사를 스크립트로 자동화하고 `src/data`의 미완성 마커도 함께 검사합니다(4.3).
  - 마지막에 홈 → 결과 → 달력 전체 흐름과 state 없이 직접 진입하는 경로를 통합 테스트로 확인하고, 최종 Task(4.4)가 2.3b에 명시적으로 의존해 `npm test`에 공휴일 대조·export 게이트가 포함되게 합니다.

### Task 4.1 라우팅 배선 + 탭바 + Provider
- Description: `src/App.tsx`와 `src/main.tsx`에서만 라우트와 Provider를 연결한다.
  - `App.tsx`: `/`는 `Home`, `/result`는 `Result`, `/calendar`는 `Calendar`다. 그 외 모든 경로는 `<Navigate to="/" replace />`다. 템플릿 `FloatingTabBar`를 홈(`/`)과 계획(`/calendar`) 두 탭으로 쓴다. 활성 탭은 `pathname`이 `/` 또는 `/result`이면 홈, `/calendar`이면 계획이다. 탭 이동은 state 없이 한다.
  - `main.tsx`: 앱 루트에 `PlansProvider`를 감싼다(Router는 템플릿 구성을 유지한다).
  - 모든 화면의 Top title은 `연차징검다리`다.
- DoD:
  - `/foo`, `/result/x`, `/calendar/1` 직접 진입이 모두 `/`로 replace 이동한다. 뒤로 가기로 무효 경로로 돌아오지 않는다.
  - `/result`에서 홈 탭이 활성이고 `/calendar`에서 계획 탭이 활성이다.
  - 홈에서 연차 `'5'`를 입력해 제출하면 `/result`로 이동하고 결과가 렌더된다.
  - 3개 화면 모두 Top title이 `연차징검다리`다.
  - `usePlans`를 쓰는 `/result`(MyPlans)와 `/calendar`가 `PlansProvider` 안에서 렌더된다.
  - `npm run build`가 통과한다.
- Covers: [Common Principles 라우트·앱 제목 (AC 없음)]
- Files: [src/App.tsx, src/main.tsx]
- Depends on: Task 3.5, Task 3.14, Task 3.21

### Task 4.2 광고 배치 검증 테스트
- Description: 광고 구성(`TossRewardAd`가 잠금 층만 감싸고, `AdSlot` 배너는 `/result` 성공 상태의 잠금 층 아래 한 곳)이 앱 전체에서 SPEC과 맞는지 `App` 수준에서 검증한다. 광고 SDK를 모킹한다. 새 구현 코드는 없고, 결함이 나오면 3.13 또는 3.14의 파일을 고친다.
- DoD:
  - 광고가 한 번도 뜨지 않는 환경(슬롯 ID 미설정·로드 실패·타임아웃)에서 `free-tier`에 `최대 6일 연속 휴가`와 `bridge-card` 3개가 표시된다. (F5-AC-1)
  - 광고 로드 실패 또는 보상 없이 두 번 닫힘이면 `locked-tier`가 열려 표시되고 에러 Toast 0건, `console.error` 0건, `grantPromotionReward` 호출 0회다. (F5-AC-6)
  - 성공 상태 DOM에서 `result-ad` 안의 `AdSlot`이 1개이고 `locked-tier` 뒤에 있다. `free-tier`·`LoadingState`·빈 상태·오류 상태에는 `AdSlot` 0개이고 홈(`/`), `/calendar`에도 0개다. AlertDialog 안에도 0개다. (F5-AC-7)
  - 슬롯 ID가 있고 (a) 로드 대기, (b) 로드 완료·미시청, (c) 보상 없이 1회 닫힘의 세 상태에서 `summary-hero`(`최대 6일 연속 휴가`)와 `bridge-card` 3개가 표시된다. 이때 `compare-row`·`bridge-list-row`는 보이지 않고 `console.error` 0건, Toast 0건, `grantPromotionReward` 0회다. (c)에서는 1회 닫힘만으로 게이트가 열리지 않고 두 번째 보상 없는 닫힘에서 열린다. (F5-AC-9)
  - `TossRewardAd`의 자식은 `locked-tier` 하나뿐이고 소스에 게이트 상태를 감지해 UI를 그리는 코드가 0건이다. (F5-AC-9)
  - `AdSlot` 배너 로드 실패 모킹에서 `result-ad` 래퍼에 앱이 추가한 문구·Toast·에러 표시가 0건이고 래퍼에 앱 지정 `min-height`·`padding`·`border`·`background`가 없다. `free-tier`·`locked-tier`의 내용·순서는 광고 성공 때와 같고 `console.error` 0건이다. (F5-AC-10)
- Covers: [F5-AC-1, F5-AC-6, F5-AC-7, F5-AC-9, F5-AC-10]
- Files: [src/pages/Result.ads.test.tsx]
- Depends on: Task 4.1

### Task 4.3 정적 검수 자동 검사 **[수정: 데이터 미완성 마커 검사 추가]**
- Description: `scripts/check-forbidden.mjs`를 만든다. `package.json`은 수정하지 않고 `node scripts/check-forbidden.mjs`로 직접 실행한다. 앱 코드(`src/pages`, 이 앱이 만든 `src/components`, `src/lib`, `src/state`, `src/data`)만 검사한다. 템플릿 소유 파일과 `*.test.*`는 제외한다.
  - 소스 검사:
    - 금지 API: `.at(`, `structuredClone`, `Object.hasOwn`, `.replaceAll(`, `toISOString`.
    - 앱 코드의 `fetch(`/`XMLHttpRequest`.
    - `#RRGGBB` HEX 색상 리터럴.
    - 외부 URL로 가는 `window.open`/`window.location.href`.
    - 문구 `앱을 설치하세요`, `다운로드`.
    - shadcn/MUI/Ant/Chakra import.
    - **`src/data/**`의 `TODO`·`TBD`·`FIXME` 마커(번들 공휴일 데이터 미완성 방지, 정정 E5).**
  - `package.json`의 의존성에 Google Analytics·Amplitude 등 외부 분석 패키지가 없는지 읽기만 해서 검사한다.
  - 런타임 검사 테스트(`src/test/forbidden.test.tsx`): 3개 화면(`/`, `/result`, `/calendar`)을 순회 렌더하면서 `fetch`·`XMLHttpRequest`·`console.error`를 스파이한다.
- DoD:
  - `node scripts/check-forbidden.mjs`가 위반 0건으로 종료 코드 0이다. 의도적으로 `.at(`을 넣은 임시 파일에서는 종료 코드 1이다. 의도적으로 `// TODO`를 넣은 임시 `src/data` 파일에서도 종료 코드 1이다(스크립트 자체 테스트).
  - 3개 화면 순회에서 앱 코드가 보내는 `fetch`/`XMLHttpRequest` 0건, `console.error` 0건이다. (F1-AC-8)
  - 홈 렌더와 잘못된 제출 실행 중 `console.error` 0건이고, 소스에 `.at(`·`structuredClone`·`Object.hasOwn`·`.replaceAll(` 0건이다. `package.json`에 외부 분석 패키지 0개다. (F3-AC-8)
  - 소스에 외부 URL 이동(`window.open`, `window.location.href`) 0건, `앱을 설치하세요`·`다운로드` 문구 0건, `#RRGGBB` 리터럴 0건이다. (F6-AC-8)
  - `src/data/**`에 `TODO`·`TBD`·`FIXME` 0건이다.
- Covers: [F1-AC-8, F3-AC-8, F6-AC-8]
- Files: [scripts/check-forbidden.mjs, src/test/forbidden.test.tsx]
- Depends on: Task 4.1

### Task 4.4 화면 간 통합 흐름 테스트 **[수정: 2.3b 의존 추가]**
- Description: 전체 앱을 `MemoryRouter` + `PlansProvider` + `App`으로 렌더하는 통합 테스트를 `src/test/flows.test.tsx`에 만든다. 시계는 2026-09-21로 주입하고 번들 데이터를 쓴다(번들 데이터와 맞지 않는 값이 있으면 기대값을 번들 기준으로 계산한다). 새 구현 코드는 없고, 흐름에서 결함이 나오면 해당 Task의 파일을 고친다. 이 Task는 번들 공휴일 대조(2.3b)와 네이티브 export 게이트(2.13)를 포함한 전체 `npm test`가 통과해야 닫힌다.
  - 흐름 1: 홈에서 연차·임금 입력 → 제출 → `/result`에서 `bridge-card` 확인 → 첫 카드의 `달력에 담기` → `/calendar`에 draft가 반영됨 → `저장하기` → 목록에 추가 → 탭바로 홈 이동 → 다시 `/result` 진입 시 `내 계획` 표시.
  - 흐름 2: state 없이 `/result`와 `/calendar` 직접 진입. 유효 `lbp:input`이면 결과가 렌더되고 무효이면 `/`로 replace 이동한다. `/calendar`는 빈 폼으로 렌더된다.
  - 흐름 3: 알 수 없는 경로 → `/`.
- DoD:
  - 흐름 1이 끝까지 통과하고 `lbp:plans`에 `{version:1, plans:[1개]}`가 저장된다. `/result`의 `bridge-card`, `plan-row`, `allowance-card`가 모두 표시된다. (Value AC F4-AC-1 end-to-end)
  - 흐름 2에서 state 없는 `/result`는 유효 입력이면 결과를 렌더하고 무효이면 `/`로 이동하며, `/calendar`는 빈 폼이다. 어떤 경우도 예외·`console.error`가 0건이다. (F4-AC-8, F4-AC-10, F8-AC-4 end-to-end)
  - 흐름 3이 `/`로 replace 이동한다. 이때 뒤로 가기로 무효 경로에 돌아오지 않는다.
  - 3개 흐름 전체에서 `console.error` 0건, 처리되지 않은 Promise rejection 0건이다.
  - `npm run build`, `npm test`, `node scripts/check-forbidden.mjs`가 모두 통과한다. `npm test`에는 `holidays.verify.test.ts`(2.3b)와 `native.exports.test.ts`(2.13)가 포함되며 둘 다 skip 없이 통과한다.
- Covers: [F4-AC-1 (end-to-end), F4-AC-8 (end-to-end), F4-AC-10 (end-to-end), F8-AC-4 (end-to-end)]
- Files: [src/test/flows.test.tsx]
- Depends on: Task 2.3b, Task 4.1, Task 4.2, Task 4.3, Task 3.22

---

## 구현 중 가정 (SPEC에 없어 정한 것)

구현 중 SPEC에 없어 임시로 정한 값입니다. 카피·정책 검토 때 부록 A의 정정 항목으로 SPEC에 반영합니다.

1. 달력에서 오늘 당일은 선택 가능으로 둡니다. `date < today`만 disabled입니다(Task 3.15, 3.16). → 정정 E4
2. 이름을 비우고 저장할 때의 기본 이름은 `내 휴가 {저장된 계획 수 + 1}`입니다. SPEC 예시는 `내 휴가 1`뿐입니다(Task 3.17, 3.18). → 정정 E3
3. 달력 요약의 "남은 연차 M일"은 `홈 입력 연차 − (현재 선택일 + 다른 저장 계획의 반영일)`로 계산합니다. 음수이면 `선택 N일 · 남은 연차보다 {n}일 많아요`로 표시하며, 이 문구와 `선택 N일 · ` 접두는 새로 만든 것입니다(Task 3.17). → 정정 E3
4. 계획 `name`의 읽기 검증은 원문 `.length ≤ 20`이고, 쓰기 때는 `trim()`한 값을 저장합니다(Task 2.8, 2.10).
5. `deletePlan`은 `setItem`만 사용하고 `removeItem`은 호출하지 않습니다. 이를 DoD로 고정했고, SPEC의 "removeItem 예외" 문구는 정정합니다(Task 2.10). → 정정 E1
6. `shareApp`·`logImpression`·`requestReviewOnce`는 템플릿에 실제로 있어야 합니다. 없으면 no-op로 대체하지 않고 Task 2.13이 실패합니다(Task 2.13). → 정정 E6
7. 번들 공휴일 값은 공식 원문에서만 옮기고, 2.3b의 원문 스냅샷 대조 통과가 Epic 2 완료 조건입니다. 확인하지 못한 연도가 있으면 블로커입니다(Task 2.3, 2.3b). → 정정 E5
8. `PlansProvider`는 `main.tsx`에서만 감쌉니다(Task 4.1). 그 전까지 `usePlans`를 쓰는 컴포넌트와 페이지 테스트는 `renderWithProviders`(Task 2.14)로 감싸서 검증합니다.
9. `nextLongWeekend`는 임의 일수 창 없이 "연속 쉬는 날의 최대 구간"으로 판정하고, 새 연휴 시작일 탐색은 번들 마지막 연도 12/31까지입니다(Task 2.6). → 정정 E2

---

## 파일 소유권 요약 (충돌 해소 결과)

| 이전 충돌 파일 | 해소 방법 | 소유 Task |
|---|---|---|
| `src/lib/storage/plansStorage.ts` | 읽기·쓰기 파일 분리 | 읽기 `plansRead.ts` → 2.8, 쓰기 `plansWrite.ts` → 2.10 |
| `src/main.tsx` | Provider 래핑을 4.1로 이동 | 4.1 |
| `src/pages/Home.tsx` | 훅·필드(3.3), 제출 로직(3.4)을 별도 파일로 분리 | 3.5 |
| `src/pages/Result.tsx` | 광고 구간·상태 분기를 컴포넌트로 분리, 4.2는 테스트만 | 3.14 |
| `src/pages/FreeTier.tsx` | `src/components/FreeTier.tsx`로 이동, 조각을 각자 파일로 분리 | 3.10 |
| `src/components/LockedTier.tsx` | `CompareCard`(3.11), `BridgeListCard`와 `LockedTier`(3.12), 게이트(3.13)로 분리 | 3.12 |
| `src/pages/Calendar.tsx` | 그리드·훅·유틸·폼·목록을 별도 파일로 분리 | 3.21 |

이번 수정에서 새로 생긴 파일의 소유자는 다음과 같으며 기존 파일과 겹치지 않습니다.

| 새 파일 | 소유 Task |
|---|---|
| `src/data/holidays.source.ts`, `src/data/holidays.verify.test.ts` | 2.3b |
| `src/lib/native.exports.test.ts` | 2.13 |

모든 Task의 `Files`는 서로 겹치지 않습니다. `package.json`은 2.1만 수정하고, 4.3은 읽기만 합니다.

---

## AC Coverage

- Total ACs in SPEC: 90 (F1: 8, F2: 9, F3: 15, F4: 12, F5: 10, F6: 8, F7: 16, F8: 12)
- Covered by tasks: 90
- Uncovered: 0
- 조건부 커버(문서 정정 전제): F7-AC-11, F8-AC-10은 정정 E1이 SPEC에 반영될 때 문구 그대로 전부 검증됩니다. 미반영이면 "`removeItem`만 예외를 던지는" 시나리오는 설계상 검증 대상이 아닙니다(삭제가 `removeItem`을 쓰지 않음, Task 2.10 DoD에 명시).

| Feature | AC | 담당 Task (전체 검증) | 부분 기여 Task |
|---|---|---|---|
| F1 | AC-1, 2, 4, 6 | 2.3 | |
| F1 | AC-3 | 2.3 | 2.3b (원문 대조로 무결성 강화) |
| F1 | AC-5, 7 | 2.2 | |
| F1 | AC-8 | 4.3 | |
| F2 | AC-1 ~ AC-8 | 2.5 | |
| F2 | AC-9 | 2.5 | 2.4 |
| F3 | AC-1 | 3.5 | 3.4 |
| F3 | AC-2 | 3.5 | 3.4, 2.12 |
| F3 | AC-3 | 3.5 | 3.4, 2.12 |
| F3 | AC-4 | 3.3 | 2.12 |
| F3 | AC-5 | 3.3 | |
| F3 | AC-6 | 3.5 | 3.3, 2.12 |
| F3 | AC-7 | 3.3 | 2.12 |
| F3 | AC-8 | 4.3 | 3.5 |
| F3 | AC-9 | 3.3 | 2.7 |
| F3 | AC-10 | 3.5 | 3.4 |
| F3 | AC-11, 12, 13 | 3.4 | 2.12 |
| F3 | AC-14 | 3.5 | 3.3 |
| F3 | AC-15 | 3.5 | 3.3, 3.4, 2.7 |
| F4 | AC-1 | 3.7 | 3.14, 4.4, 2.13 (`logImpression` 실제 존재 게이트) |
| F4 | AC-2 | 3.8 | |
| F4 | AC-3 | 3.10 | 3.7 |
| F4 | AC-4 | 3.7 | 2.13 (`requestReviewOnce` 실제 존재 게이트) |
| F4 | AC-5, 6 | 3.8 | 2.13 (AC-5: `shareApp` 실제 존재 게이트) |
| F4 | AC-7 | 3.14 | 3.10, 2.15 |
| F4 | AC-8 | 3.14 | 3.6, 4.4 |
| F4 | AC-9 | 3.7 | 2.11 |
| F4 | AC-10 | 3.14 | 3.6, 4.4 |
| F4 | AC-11 | 3.8 | 2.13 |
| F4 | AC-12 | 3.7 | 2.13 |
| F5 | AC-1 | 3.14 | 4.2 |
| F5 | AC-2 | 3.13 | |
| F5 | AC-3 | 3.11 | 2.11 |
| F5 | AC-4 | 3.12 | 2.11 |
| F5 | AC-5 | 3.12 | |
| F5 | AC-6 | 4.2 | 3.13 |
| F5 | AC-7 | 3.14 | 3.13, 4.2 |
| F5 | AC-8 | 3.12 | 3.11 |
| F5 | AC-9 | 4.2 | 3.13 |
| F5 | AC-10 | 4.2 | 3.13 |
| F6 | AC-1, 2, 3, 5, 6, 7 | 3.2 | 2.6, 2.3b (번들 데이터 검증) |
| F6 | AC-4 | 2.6 | |
| F6 | AC-8 | 4.3 | |
| F7 | AC-1, 2 | 2.10 | |
| F7 | AC-3, 4, 5 | 2.9 | |
| F7 | AC-6 | 2.10 | |
| F7 | AC-7 | 2.8 | |
| F7 | AC-8 | 2.9 | |
| F7 | AC-9 | 2.10 | 2.8 |
| F7 | AC-10 | 2.10 | 3.18 (화면 부분) |
| F7 | AC-11 † | 2.10 | |
| F7 | AC-12 | 2.10 | |
| F7 | AC-13 | 2.8 | |
| F7 | AC-14, 15 | 2.10 | 2.8 |
| F7 | AC-16 | 2.9 | 2.8 |
| F8 | AC-1 | 3.16 | |
| F8 | AC-2 ‡ | 3.22 | 3.16, 3.15 |
| F8 | AC-3 ‡ | 3.22 | 3.17, 3.18 |
| F8 | AC-4 | 3.21 | 3.17, 3.18, 4.4 |
| F8 | AC-5 | 3.22 | 3.18, 3.19 |
| F8 | AC-6 | 3.15 | |
| F8 | AC-7 | 3.9 | |
| F8 | AC-8 | 3.22 | 3.9, 3.17, 3.18, 3.20 |
| F8 | AC-9 | 3.22 | 3.18 |
| F8 | AC-10 † | 3.22 | 3.18 |
| F8 | AC-11 | 3.22 | 3.17, 3.18 |
| F8 | AC-12 | 3.21 | 2.14 |

† 정정 E1 전제. ‡ 기본 이름·"오늘 선택 가능" 규칙은 정정 E3·E4 전제.

Task 1.1, 2.1, 3.1, 4.1은 AC를 직접 담당하지 않는 기반 Task입니다. 각각 타입 계약, 테스트 환경, 공통 UI, 라우팅·Provider 배선을 맡습니다. Task 2.3b는 F1-AC-3을 강화하는 게이트이며, 정정 E5가 SPEC에 반영되면 제안 AC F1-AC-9를 단독 담당합니다.

---

## 부록 A. SPEC·PRD 문서 정정 요청

TASK에서 문서를 직접 고칠 수 없는 불일치입니다. 각 항목은 교체 문안을 포함하고, 해당 Task는 이 정정을 기준으로 DoD를 정했습니다. 반영 책임은 SPEC·PRD 작성자에게 있고, 출시 전 게이트는 아래 체크리스트입니다.

### E0. PRD "User Payoff" 문구 (교차 검증 1번)
- 사유: SPEC은 일수별 비교를 잠금 층(보상 광고 뒤)에 두고, 무료 층에는 상위 3개 조합만 둡니다. "핵심 답은 무료, 더 깊은 층만 잠금"이라는 설계 원칙과 SPEC 다수 AC(F4-AC-3, F5-AC-1·2·8)가 이 배치를 전제하므로, SPEC 배치를 바꾸지 않고 PRD를 정정합니다.
- 현재: "연차 일수별 추천 휴가 조합과 총 쉬는 일수 카드"
- 교체: "추천 휴가 조합 상위 3개 카드(기간·총 쉬는 일수·사용 연차일)와 미사용 연차수당 추정액. 연차 일수별 비교와 4번째 이후 전체 조합 목록은 같은 화면의 잠금 층에 있고, 보상 광고를 본 뒤(또는 광고를 띄울 수 없으면 자동으로) 열린다."

### E1. `removeItem` 표현 (교차 검증 2-a)
- 사유: 삭제는 새 목록을 `setItem`으로 쓰므로 `removeItem`을 호출하지 않습니다. (SPEC 쓰기 규칙: `{ version:1, plans }` 전체를 쓴다)
- F7-AC-11 Given 교체: "`lbp:plans`에 계획 P1이 저장되어 있고, localStorage.setItem이 SecurityError 등 QuotaExceededError가 아닌 예외를 던지도록 모킹"
- F7-AC-11 Then에 추가: "deletePlan은 새 목록을 setItem으로 쓰며 removeItem을 호출하지 않는다(호출 0회)."
- F8-AC-10 Given 교체: "저장된 계획 '추석 연휴'를 편집 중이고 setItem이 예외를 던지도록 모킹"

### E2. 다음 연휴의 구간 경계 (교차 검증 2-c)
- 사유: Task 2.6의 이전 판이 SPEC에 없는 `today−14일` 창을 썼습니다. 임의 일수 제한을 없앴고, 아래 정의를 SPEC에 명시합니다.
- F6 Description / `NextLongWeekend` 주석에 추가: "연휴는 연속으로 쉬는 날(주말·공휴일)의 최대 구간이다. 오늘이 구간 안이면 오늘 이전 날짜도 구간에 포함한다(과거 탐색 일수 제한 없음). 새 연휴의 시작일 탐색은 번들 마지막 연도 12/31까지다."

### E3. 새 문구·기본값 (교차 검증 2-d)
Open Question 13의 카피 검토 대상에 추가하고 F8에 반영합니다.
- 달력 요약 `선택 {N}일 · 남은 연차보다 {M}일 많아요`
- 달력 요약(입력 없음) `선택 {N}일 · 남은 연차는 홈에서 입력하면 비교해 드려요` (F8-AC-8의 `남은 연차는 홈에서 입력하면 비교해 드려요`를 포함)
- 이름이 비었을 때의 기본 이름 `내 휴가 {저장된 계획 수 + 1}` (F8-AC-3의 `내 휴가 1`을 일반화)

### E4. 오늘 당일 선택 (교차 검증 2-d)
- F8-AC-2 또는 화면 정의에 추가: "달력에서 오늘 당일 셀은 선택할 수 있고, 오늘보다 이전 날짜 셀만 disabled이다."

### E5. 번들 공휴일 검증 (교차 검증 5번)
- Open Question 1에 답으로 추가: "검증 절차는 공식 원문 스냅샷과 번들의 일치 검사(Task 2.3b)다. 어느 연도든 공식 자료로 확인하지 못하면 출시를 막는다(번들 연도를 줄이는 방안은 F1-AC-3, F6-AC-5 변경이 필요하므로 별도 결정)."
- F1에 AC 추가 제안: "AC-9 [U][P0]: Scenario: 번들 공휴일이 공식 원문과 일치 / Given 번들 HolidayYearData(2026, 2027)와 공식 원문 스냅샷 / When 연도별 (date, name, isSubstitute) 집합을 비교 / Then 두 집합이 정확히 같고, 연도별 고정일 8개(01-01, 03-01, 05-05, 06-06, 08-15, 10-03, 10-09, 12-25)가 있으며, 번들 소스에 TODO·TBD·FIXME 마커가 0건이다." 이 AC가 반영되면 AC 총수는 91개이고 Task 2.3b가 단독 담당합니다.

### E6. 네이티브 호출 확인 (교차 검증 2-b)
- Open Questions 7·8·12에 추가: "`shareApp`·`logImpression`·`requestReviewOnce`의 템플릿 export 경로와 시그니처, 사용자가 공유 시트를 닫았을 때의 resolve/reject 동작을 Task 2.13 결과로 기록한다. 템플릿에 없는 함수가 있으면 앱 내 래퍼를 새로 만들지(SDK 직접 사용 포함) 여부를 먼저 결정하고, 그 전까지 F4-AC-1·4·5·11 관련 Task는 진행하지 않는다."

### 출시 전 문서 게이트 (사람 확인)
- [ ] E0 PRD 문구 정정
- [ ] E1~E4 SPEC 반영
- [ ] E5 SPEC 반영, 2.3b 통과, Open Question 1 담당자 사인오프(2026·2027 값의 원문 대조 완료일 = `HOLIDAY_META.verifiedAt`)
- [ ] E6 확인 결과 기록, Open Questions 7·8·12 갱신