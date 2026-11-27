# 업데이트 요약

저장소 스키마 검증에서 나온 이슈를 모두 반영했습니다. 바뀐 부분은 본문에서 `[신규]`·`[수정]`으로 표시했습니다.

- **스키마 버전**: `lbp:input`과 `lbp:plans`에 `version: 1`을 넣었습니다.
  - `lbp:input`은 필드 옆에 `version`을 평평하게 둡니다.
  - `lbp:plans`는 배열이라 `{ version: 1, plans: [...] }` 래퍼로 바꿨습니다.
  - 버전 없는 이전 형태(v0)는 읽기만 하고 메모리에서 v1로 취급하며, 다음 쓰기 때 v1로 저장합니다.
  - 알 수 없는 버전은 "없는 것"으로 보고 기본값으로 동작합니다. 읽기만으로는 저장소를 덮어쓰지 않습니다.
- **계획 목록 데이터 손실 방지**:
  - `loadPlans`는 요소 하나가 무효여도 배열 전체를 버리지 않고, 요소 단위로 걸러냅니다.
  - 무효·중복 id·21번째 이후 요소는 건너뛰고 개수를 셉니다.
  - 건너뛴 요소가 있으면 `/calendar`에서 Toast로 알립니다.
  - 다음 쓰기에서는 유효한 계획 전부를 보존하고, 읽을 수 없던 요소만 빠집니다.
- **저장 데이터 규칙**:
  - 중복 `id`는 첫 요소만 남깁니다.
  - 공백뿐인 `name`은 무효입니다.
  - 한 계획 안의 날짜 중복과 순서 어긋남은 메모리에서 정리합니다.
  - 쉬는 날이 저장된 계획은 허용하고, 합산에서만 제외합니다.
  - 계획 간 같은 날짜가 저장돼 있어도 허용하고, 합산은 1회만 셉니다.
  - 새 계획을 저장할 때의 날짜 충돌만 막습니다(F7-AC-4).
- **새 문구 2개**: `저장된 계획 중 N개를 불러오지 못해 제외했어요`와 `연차 사용일 형식이 올바르지 않아요`는 제가 만든 문구라 Open Question 13에서 카피 검토를 받아야 합니다.
- 새 필드나 컬럼(`updatedAt` 등)은 추가하지 않았습니다. `createdAt`은 기존 필드 그대로입니다.

---

# SPEC — Leave Bridge Planner
앱 이름: 연차징검다리 / Leave Bridge Planner

## Common Principles

- **스택**: Vite + React + TypeScript, TDS(@toss/tds-mobile) 전용 UI, react-router-dom, localStorage(키 접두사 `lbp:`). 서버·외부 API·로그인·동의 화면 없음. 간격은 TDS `Spacing`(size 필수)만 쓰고, 커스텀 CSS는 달력 7열 grid 같은 레이아웃에만 쓴다.
- **라우트**: `/`(홈·입력), `/result`(결과), `/calendar`(계획 달력). 그 외 경로는 `/`로 replace 이동한다. 하단 탭은 템플릿 `FloatingTabBar`(홈 `/`, 계획 `/calendar`)이고, `/result`에서는 "홈" 탭이 활성이다.
- **앱 제목**: 모든 화면의 Top title은 "연차징검다리"다. 화면별 섹션 제목도 한국어로 쓴다.
- **색상·다크모드**: HEX 하드코딩은 금지하고 TDS 컴포넌트나 `var(--adaptive*)`만 쓴다.
- **날짜 규칙**: 모든 날짜는 `ISODate`('YYYY-MM-DD') 문자열이고 기기 로컬 날짜(KST 가정) 기준이다. UTC 변환으로 날짜가 하루 밀리면 안 된다. 오늘 날짜는 `getToday()`로만 얻고 테스트에서 주입한다. 요일 표기는 `일월화수목금토`, 날짜 표기는 `M/D(요일)`이다(예: `9/22(화)`).
- **쉬는 날(offDay)**: 토·일 또는 공휴일(대체공휴일 포함) 데이터에 있는 날이다. 그 외는 근무일이고, 근무일에만 연차를 쓸 수 있다. 주 5일 근무자를 가정한다.
- **조합 계산 규칙(F2가 구현, 모든 화면이 공유)**
  - 탐색 창(window)은 `today+1`부터 `deadline`까지(양끝 포함)다.
  - 후보 구간 `[s,e]`는 다음 6개를 모두 만족한다.
    - 구간 내 근무일 수 k(=연차 사용일 수)가 1 ≤ k ≤ 남은 연차 N이다.
    - 구간 길이 L ≥ 3이고 L > k이다.
    - s−1일이 창 안이면 근무일이다.
    - e+1일이 창 안이면 근무일이다.
    - 창 밖 날짜는 근무일로 간주한다.
    - 구간 전체가 창 안에 있다. 즉 s ≥ today+1이고 e ≤ deadline이다. 연휴가 deadline이나 today+1에 걸쳐 있으면 창 안쪽 부분만 후보가 된다(창 밖 날짜는 구간에 포함하지 않고, 위 인접일 검사에서만 근무일로 간주).
  - 정렬은 ① L 내림차순 → ② k 오름차순 → ③ 시작일 오름차순이다.
  - `bridges`는 정렬 순서대로 앞서 채택한 구간과 겹치지 않는 구간만 채택하는 greedy 결과이며 최대 20개다. 상위 3개가 무료 층 추천이고, 4번째 이후가 잠금 층 "전체 조합 목록"이다.
  - `byLeaveCount`는 k=1..N 각각에 대해 k가 정확히 일치하는 후보 중 ①L 내림차순 ②시작일 오름차순 1개이며, 없으면 null이다.
  - `efficiency` = round(L ÷ k, 소수 1자리)이다.
- **"달력에 담기" draft 규칙**: /result의 모든 "달력에 담기" 버튼(F4 bridge-card의 카드 버튼, F5 bridge-list-row의 행 버튼)은 해당 `BridgeBlock`으로 `LeavePlanDraft`를 만든다. `name` = `M/D~M/D 휴가`(startDate~endDate, 요일 없음, 예: `9/22~9/27 휴가`), `leaveDates` = `block.leaveDates`(오름차순 그대로)다. 그 후 `navigate('/calendar', { state: { draft } })`를 호출한다.
- **광고 배치**: `AdSlot` 배너는 `/result`의 잠금 층 아래 한 곳에만 둔다. `/`(진입 화면), 로딩·에러·빈 상태 화면, AlertDialog·BottomSheet 안에는 광고를 넣지 않는다. 전면 광고는 쓰지 않는다. 보상형은 `TossRewardAd`가 잠금 층만 감싼다. `grantPromotionReward`는 이 앱에서 쓰지 않는다(쓰게 되면 amount ≤ 5,000 검증 필수).
- **fail-open**: 슬롯 ID가 없거나 광고 로드 실패·타임아웃이면 게이트가 자동으로 열린다. 광고·결제는 어떤 핵심 경로의 통과 조건도 아니다. IAP(`TossPurchase`)는 쓰지 않는다.
- **생성형 AI**: 사용하지 않는다. 고지 문구·라벨은 필요 없다.
- **터치·키보드**: 모든 탭 대상은 높이 ≥ 44px다. 숫자 입력은 `inputMode="numeric"`을 쓰고, 포커스된 필드는 `scrollIntoView({ block: 'center' })`로 키보드에 가리지 않게 한다.
- **로컬 실패 처리 원칙**: 이 앱의 실패는 모두 기기 안에서 일어난다(저장소·네이티브 브리지·광고 SDK). 외부 서버 호출이 없으므로 HTTP 상태 코드 매핑은 없다.
  - **저장소 접근**: `window.localStorage` 접근 자체와 `getItem`·`setItem`·`removeItem`은 모두 예외를 던질 수 있다(사생활 보호 모드·SecurityError·QuotaExceededError). 저장 모듈(loadInput·saveInput·readPlans·loadPlans·addPlan·updatePlan·deletePlan)이 각 호출을 try/catch로 감싸며, 예외가 React 렌더나 이벤트 핸들러 밖으로 새면 안 된다.
  - **읽기 실패**(접근 불가·JSON 파싱 불가·형태 무효·알 수 없는 버전): 해당 저장값을 "없는 것"으로 보고 기본값·빈 상태로 동작한다. 문구 없음, `console.error` 0건, 읽기만으로는 저장소를 덮어쓰지 않는다. **[수정]** 예외는 하나다. `lbp:plans`가 올바른 래퍼 형태인데 일부 요소만 읽을 수 없으면 그 요소만 건너뛰고, `/calendar`에서 건너뛴 개수를 Toast로 알린다(F7-AC-13, F8-AC-12).
  - **쓰기 실패**: 사용자가 직접 저장을 누른 경로(계획 저장·수정·삭제)는 결과 객체 `{ ok:false, error }`로 돌려주고 화면이 Toast로 보여준다. 입력 저장(F3)은 흐름을 막지 않으므로 삼킨다.
  - **네이티브 브리지·분석**(`shareApp`, `logImpression`, `requestReviewOnce`): 모두 try/catch로 감싸고 서로의 실패가 서로를 막지 않는다. 자동 재시도는 없다.
  - **[수정] 저장 스키마 검증 함수**: 저장소 읽기는 모두 아래 함수를 거친다. 자세한 규칙은 "localStorage (Data Storage)"의 "저장 스키마 규칙"에 있다.
    - `parsePlannerInput(raw: unknown): PlannerInput | null`: 필드 검증만 한다. leaveDays 정수 1~30, dailyWage null 또는 정수 1~1,000,000, deadline은 parseISODate 성공이다.
    - `parseStoredInput(raw: unknown): PlannerInput | null`: `version`을 확인한 뒤 `parsePlannerInput`을 호출한다.
    - `loadInput()`은 `parseStoredInput`을 쓴다. 홈 복원(F3-AC-9)과 `/result` 복원(F4-AC-8, F4-AC-10)이 같은 `loadInput()`을 쓴다.
    - `parseLeavePlan(raw: unknown): LeavePlan | null`: 계획 요소 하나를 검증한다.
    - `readPlans(): { plans: LeavePlan[]; skippedCount: number }`: 요소 단위로 걸러 읽는다. `loadPlans()`는 `readPlans().plans`다.
  - **새 에러 문구 목록**(그 외 문구는 각 AC에 명시)

    | 상황 | 문구 | 표시 위치 |
    |---|---|---|
    | 남은 연차에 `.` 포함 | `남은 연차는 정수로 입력해주세요` | TextField 아래 |
    | 일 통상임금에 `.` 포함 | `일 통상임금은 정수로 입력해주세요` | TextField 아래 |
    | 공유 호출 실패 | `공유를 열지 못했어요. 잠시 후 다시 시도해주세요` | Toast |
    | 저장소 쓰기 불가(용량 초과 외) | `저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요` | Toast |
    | **[신규]** 저장된 계획 일부 읽기 불가 | `저장된 계획 중 {N}개를 불러오지 못해 제외했어요` (N = skippedCount) | Toast(`/calendar`) |
    | **[신규]** 계획 날짜 형식 오류(쓰기) | `연차 사용일 형식이 올바르지 않아요` | Toast(F7 error를 그대로 표시) |

- **테스트 픽스처**(AC에서 참조, 계산 함수는 `holidays: Record<ISODate,string>`을 인자로 받는다)
  - `TODAY_FIX` = '2026-09-21'(월)
  - `HOL_A` = {2026-09-24, 2026-09-25, 2026-09-26}, 이름은 모두 '테스트공휴일'
  - `HOL_B` = HOL_A ∪ {2026-10-05, 2026-10-09}
  - 실제 공휴일 여부와 무관한 테스트 데이터다.

## Value Contract

- 결과: 이 앱을 쓰고 나면 사용자는 남은 연차를 어느 날짜에 붙여 쓸지, 혹은 수당으로 받을지 정한다.
- 바뀌는 행동: 달력을 한 칸씩 대조하는 대신, 추천 구간(예: 9/22~9/27)의 연차 사용일을 계획으로 저장하고 그 날짜로 연차를 올린다.
- 매번 얻는 결과물: 추천 휴가 조합 상위 3개 카드(기간·총 쉬는 일수·사용 연차일)와 미사용 연차수당 추정 금액.
- 앱이 더하는 것: 공휴일·대체공휴일·주말을 반영한 최적 조합 계산. 공휴일 데이터 출처는 「관공서의 공휴일에 관한 규정」과 한국천문연구원 특일 정보(번들, 연 1회 갱신)이다. 연차수당 안내의 근거와 한계는 근로기준법 제60조·제61조로 화면에 명시한다.
- 앱 없이: 달력과 계산기로 공휴일·주말을 대조해 후보 구간을 직접 세면 약 10~20분(작성자 추정)이 걸린다.
- Value AC: F4-AC-1

## Data Models

```ts
type ISODate = string; // 'YYYY-MM-DD'

interface PlannerInput {
  leaveDays: number;          // 정수 1~30
  dailyWage: number | null;   // 정수 1~1,000,000(원), 미입력 null
  deadline: ISODate;          // 연차 사용 기한. 홈 Chip은 '올해 말'/'내년 말'(12/31)만 만들지만 타입은 임의 날짜 허용
}

interface Holiday { date: ISODate; name: string; isSubstitute: boolean; }
interface HolidayYearData { year: number; holidays: Holiday[]; }   // 번들: 2026, 2027

interface BridgeBlock {
  startDate: ISODate; endDate: ISODate;
  totalDays: number;          // L
  leaveCount: number;         // k
  leaveDates: ISODate[];      // 구간 내 근무일, 오름차순
  efficiency: number;         // L/k, 소수 1자리
  holidayNames: string[];     // 구간 내 공휴일 이름(중복 제거, 날짜순)
}
interface LeaveCountRow { leaveCount: number; block: BridgeBlock | null; }

type PlanError = 'invalid_leave_days' | 'invalid_deadline' | 'no_holiday_data';
type PlanResult =
  | { ok: true; bridges: BridgeBlock[]; byLeaveCount: LeaveCountRow[] }
  | { ok: false; error: PlanError; missingYears?: number[] };

interface NextLongWeekend {   // 연휴 = 연속 쉬는 날 ≥ 3일(공휴일 1일 이상 포함)
  startDate: ISODate; endDate: ISODate; days: number;
  inProgress: boolean;        // 오늘이 구간 안
  dday: number | null;        // inProgress면 null, 아니면 start − today(일)
}

interface LeavePlan { id: string; name: string; leaveDates: ISODate[]; createdAt: number; }
interface LeavePlanDraft { name: string; leaveDates: ISODate[]; }   // /result → /calendar 전달용(비저장)

// [신규] 저장 형태(localStorage에만 쓰이며 화면·location.state에는 PlannerInput, LeavePlan[]만 흐른다)
const STORAGE_VERSION = 1;
type StoredInput = PlannerInput & { version: 1 };                    // lbp:input
interface StoredPlans { version: 1; plans: LeavePlan[]; }           // lbp:plans
interface PlansReadResult { plans: LeavePlan[]; skippedCount: number; }  // readPlans() 반환(비저장)
```

### localStorage (Data Storage)

| key | shape | 설명 |
|---|---|---|
| `lbp:input` | `StoredInput` = `{ version: 1, leaveDays, dailyWage, deadline }` | 마지막 입력 1건(홈 제출 시 저장) |
| `lbp:plans` | `StoredPlans` = `{ version: 1, plans: LeavePlan[] }` | 저장된 연차 계획, 최대 20개 |

- **크기 추정**: `lbp:input` ≈ 0.1KB. `lbp:plans`의 최악치는 20개 × (이름 ≤ 20자 + 날짜 ≤ 약 520개 × 13B)이고, 약 140KB이다. 약 520개는 달력이 열리는 2026~2027년의 근무일 상한이다. 일반적으로는 20개 × 날짜 10개 내외라 10KB 미만이다.
- 번들 공휴일 데이터(`src/data/holidays.ts`, 2개 연도 약 40건)는 코드에 포함되며 localStorage를 쓰지 않는다. 갱신은 연 1회 개발자가 수정해 재배포한다.
- 계획 id는 `Date.now().toString(36) + Math.random().toString(36).slice(2, 8)`로 만든다(`crypto.randomUUID` 미사용).
- 사용자 분류는 닫힌 유니온으로 두지 않는다. 계획은 `{id, name}` 목록이고 이름 변경·삭제가 가능하다.
- 새 필드는 `version` 하나뿐이다. `createdAt`은 기존 `LeavePlan` 필드이고 그 외 시각·보조 필드는 추가하지 않는다.

#### [신규] 저장 스키마 규칙

**1. 버전**
- 쓰기는 항상 `version: 1`로 저장한다. `saveInput`은 `{ version:1, leaveDays, dailyWage, deadline }`만 쓰고(알 수 없는 키를 이어 쓰지 않음), 계획 쓰기는 `{ version:1, plans }` 전체를 쓴다.
- 버전 판정과 처리는 아래 표를 따른다.

| 저장값 | `lbp:input` | `lbp:plans` |
|---|---|---|
| `version === 1` | 필드 검증 후 사용 | `plans`가 배열이면 요소 단위 검증 후 사용. 배열이 아니면 없는 것으로 봄 |
| 버전 없음(v0, 이전 형태) | 평평한 객체이고 `parsePlannerInput` 통과면 v1으로 간주해 사용 | 최상위가 배열이면 그 배열을 요소 단위로 검증해 사용 |
| 그 외 `version` 값(`2`, `0`, `'1'`, `null` 등)·객체가 아닌 값·JSON 파싱 불가 | 없는 것으로 봄(기본값) | 없는 것으로 봄(`[]`, skippedCount 0) |

- v0·v1 변환은 메모리에서만 한다. 읽기는 저장소를 쓰지 않고(`setItem`·`removeItem` 0회), 다음 사용자 쓰기(입력 제출, 계획 추가·수정·삭제 성공)에서 v1 형태로 저장된다.
- 이후 스키마가 바뀌면 `version`을 올리고, 읽기 함수에 이전 버전 → 새 버전 변환을 추가하며, 쓰기는 항상 최신 버전으로 한다. 변환 규칙이 없는 버전은 "없는 것"으로 본다.
- `lbp:input`이 "없는 것"이면 마지막 입력 1건이 기본값으로 돌아간다. 다음 제출이 그 값을 새 v1 값으로 덮으며, 이것은 의도된 동작이다. `lbp:plans`는 Open Question 14를 따른다.

**2. `lbp:input` 필드 규칙**: `parsePlannerInput`을 그대로 따르고, 정의되지 않은 추가 키는 무시한다.

**3. `lbp:plans` 요소 규칙** (`parseLeavePlan`, 하나라도 어기면 그 요소가 무효)
- 요소는 null이 아닌 객체이고 배열이 아니다.
- `id`는 길이 ≥ 1인 문자열이다.
- `name`은 문자열이며 `trim()` 후 길이 ≥ 1이고 `.length` ≤ 20이다.
- `leaveDates`는 길이 ≥ 1인 배열이고 모든 요소가 `parseISODate`에 성공한다.
- `createdAt`은 `Number.isFinite`를 만족하는 number다.
- 정의되지 않은 추가 키는 무시하고, 다음 쓰기에서 버려진다.
- 무효로 보지 않는 항목이다.
  - `leaveDates` 안의 중복·오름차순 어긋남은 읽을 때 메모리에서 중복 제거·오름차순 정렬한다.
  - 쉬는 날(주말·공휴일)이 들어 있는 `leaveDates`는 허용한다. 공휴일 데이터가 갱신되면 이전에 근무일이던 날이 쉬는 날이 될 수 있고, 저장소 모듈은 공휴일 데이터를 모르기 때문이다. 쉬는 날은 `countPlannedLeave`가 합산에서 제외한다(F7-AC-8).
  - 서로 다른 계획이 같은 날짜를 가진 경우는 허용한다. 두 계획 모두 남기고, 합산은 같은 날짜를 1회만 센다. 새로 저장할 때의 날짜 충돌은 F7-AC-4가 막는다.

**4. `lbp:plans` 읽기 알고리즘** (`readPlans`)
- ① `getItem` 예외, 값 없음, JSON 파싱 불가 → `{ plans: [], skippedCount: 0 }`.
- ② 최상위가 배열이면(v0) 그 배열이 후보 목록이다. `version === 1`이고 `plans`가 배열인 객체면 `plans`가 후보 목록이다. 그 외는 ①과 같다.
- ③ 후보를 저장 순서대로 훑으며 `parseLeavePlan`이 null이면 건너뛰고 skippedCount를 1 올린다. 앞서 채택한 id와 같은 id가 나오면 뒤의 요소를 건너뛰고 skippedCount를 1 올린다. 이미 20개를 채택한 뒤의 요소도 건너뛰고 skippedCount를 1 올린다.
- ④ 무효 요소 하나가 다른 유효 요소를 숨기지 않는다.

**5. 쓰기 규칙**
- `addPlan`·`updatePlan`·`deletePlan`은 `readPlans().plans`(유효 요소만)에 변경을 적용해 `{ version:1, plans }` 전체를 쓴다.
- 따라서 읽을 수 없던 요소(무효·중복 id·21번째 이후)는 첫 성공한 쓰기에서 저장소에서 사라진다. 유효한 계획은 하나도 사라지지 않는다. 읽기만으로는 아무것도 지워지지 않는다.
- 존재하지 않는 id의 수정·삭제는 쓰기를 하지 않는다(setItem 0회).
- 쓰기 전 검증에서 `name`은 `trim()`한 값을 저장하고, `leaveDates`는 중복 제거·오름차순 정렬해 저장한다.

## Feature List

### F1. 공휴일 데이터·날짜 유틸 (데이터 계층)
- Description: 2026~2027년 공휴일(대체공휴일 포함)을 번들하고, 쉬는 날 판별·요일·날짜 파싱·오늘 날짜(주입 가능)·데이터 커버리지 확인 유틸을 제공한다. 외부 호출 없이 동작한다.
- Data: `HolidayYearData`, `Holiday`
- API: 없음(외부 호출 없음)
- Requirements:
- AC-1 [U][P0]: Scenario: 주말 판별
  Given 공휴일 맵이 비어 있을 때
  When isOffDay('2026-09-26'), isOffDay('2026-09-27'), isOffDay('2026-09-28')을 호출
  Then 결과는 순서대로 true, true, false
- AC-2 [U][P0]: Scenario: 번들 공휴일 판별
  Given 번들 데이터가 로드된 상태에서
  When isOffDay('2026-12-25')와 getHolidayName('2026-12-25')를 호출
  Then true와 '성탄절'을 반환
- AC-3 [U][P0]: Scenario: 번들 데이터 무결성
  Given 번들 HolidayYearData 배열
  When 연도·날짜를 검사
  Then year 값은 [2026, 2027]이고, 각 Holiday.date는 해당 year에 속하며, 중복 date는 0개이고, '2026-01-01'과 '2027-01-01'이 포함됨
- AC-4 [W][P1]: Scenario: 데이터 미커버 연도 감지
  Given 번들 연도가 2026, 2027뿐일 때
  When getMissingYears('2027-12-25', '2028-01-10')을 호출
  Then [2028]을 반환하고 예외를 던지지 않음
- AC-5 [W][P1]: Scenario: 잘못된 날짜 문자열
  Given 입력 '2026-02-30', '2026-9-1', 'abc'
  When parseISODate를 각각 호출
  Then 모두 null을 반환하고 예외를 던지지 않음
- AC-6 [S][P1]: Scenario: 번들에 없는 연도의 빈 목록
  Given 번들에 2025년 데이터가 없을 때
  When getHolidays(2025)를 호출
  Then 빈 배열 []을 반환
- AC-7 [U][P1]: Scenario: 로컬 날짜 기준 오늘
  Given 주입된 시계가 로컬 시각 2026-11-28 23:30일 때
  When getToday()를 호출
  Then '2026-11-28'을 반환하고, 로컬 시각 2026-11-29 00:00에서는 '2026-11-29'를 반환
- AC-8 [U][P1]: Scenario: 외부 요청 없음
  Given 프로덕션 빌드의 모든 화면(/, /result, /calendar)을 순회할 때
  When 네트워크 요청과 콘솔을 확인
  Then 앱 코드가 보내는 fetch/XMLHttpRequest는 0건이고 CORS 에러 0건

### F2. 징검다리 조합 계산 엔진 (순수 로직)
- Description: Common Principles의 조합 계산 규칙으로 추천 구간 목록(`bridges`)과 연차 일수별 최선 구간(`byLeaveCount`)을 계산한다. 입력 검증과 데이터 미커버 오류도 이 함수가 반환한다.
- Data: `PlannerInput`, `BridgeBlock`, `LeaveCountRow`, `PlanResult`
- API: 없음. `planBridges(input: {leaveDays:number; deadline:ISODate}, today: ISODate, holidays: Record<ISODate,string>): PlanResult`
- Requirements:
- AC-1 [U][P0]: Scenario: 단일 연휴 조합(픽스처 A)
  Given today=TODAY_FIX, deadline='2026-09-30', holidays=HOL_A
  When leaveDays=1로 planBridges 호출
  Then bridges는 1개이고 { startDate:'2026-09-23', endDate:'2026-09-27', totalDays:5, leaveCount:1, leaveDates:['2026-09-23'], efficiency:5.0 }
  And leaveDays=2이면 bridges는 1개이고 { startDate:'2026-09-22', endDate:'2026-09-27', totalDays:6, leaveDates:['2026-09-22','2026-09-23'], efficiency:3.0 }
- AC-2 [U][P0]: Scenario: 상위 3개 비중복 추천(픽스처 B)
  Given today=TODAY_FIX, deadline='2026-10-16', holidays=HOL_B
  When leaveDays=2로 planBridges 호출
  Then bridges는 순서대로 3개이고 (start~end, totalDays, leaveDates)는 ('2026-09-22'~'2026-09-27', 6, [09-22, 09-23]), ('2026-10-01'~'2026-10-05', 5, [10-01, 10-02]), ('2026-10-07'~'2026-10-11', 5, [10-07, 10-08])
- AC-3 [U][P0]: Scenario: 전체 목록(픽스처 C)
  Given today=TODAY_FIX, deadline='2026-10-31', holidays=HOL_B
  When leaveDays=1로 planBridges 호출
  Then bridges는 5개이고 (start~end, totalDays)는 순서대로 (09-23~09-27, 5), (10-02~10-05, 4), (10-08~10-11, 4), (10-16~10-18, 3), (10-23~10-25, 3)
- AC-4 [U][P0]: Scenario: 불변식
  Given 임의 입력 100건(leaveDays 1~30, 창 길이 1~365일, HOL_B 또는 빈 맵)
  When planBridges 결과의 bridges를 검사
  Then 구간끼리 겹침 0건, 모든 leaveCount ≤ leaveDays, 모든 totalDays ≥ 3이고 > leaveCount이며, 모든 leaveDates는 근무일이면서 창 안에 있고, 모든 구간의 startDate ≥ today+1이고 endDate ≤ deadline이며, bridges.length ≤ 20
- AC-5 [U][P0]: Scenario: 일수별 비교(픽스처 B)
  Given today=TODAY_FIX, deadline='2026-10-16', holidays=HOL_B
  When leaveDays=2로 planBridges 호출
  Then byLeaveCount는 [ {leaveCount:1, block:{09-23~09-27, totalDays:5, efficiency:5.0}}, {leaveCount:2, block:{09-22~09-27, totalDays:6, efficiency:3.0}} ]
- AC-6 [W][P1]: Scenario: 잘못된 입력
  Given today=TODAY_FIX
  When leaveDays가 0, 31, 2.5 중 하나이면, 또는 deadline이 '2026-09-21'(오늘)이거나 'abc'이면
  Then 앞의 세 경우는 { ok:false, error:'invalid_leave_days' }, 뒤의 두 경우는 { ok:false, error:'invalid_deadline' }를 반환
- AC-7 [W][P1]: Scenario: 공휴일 데이터 미커버
  Given today='2027-12-20', deadline='2028-01-31', 번들 연도 2026·2027
  When planBridges 호출
  Then { ok:false, error:'no_holiday_data', missingYears:[2028] }을 반환
- AC-8 [S][P1]: Scenario: 조합 없음(빈 결과)
  Given today=TODAY_FIX, deadline='2026-09-25', holidays={}(창 9/22~9/25가 전부 근무일)
  When leaveDays=3으로 planBridges 호출
  Then { ok:true, bridges:[], byLeaveCount: 3행 모두 block:null }을 반환
- AC-9 [E][P0]: Scenario: 연휴가 창 경계에 걸친 경우(픽스처 A)
  Given holidays=HOL_A, leaveDays=1
  When (a) today=TODAY_FIX, deadline='2026-09-26'(창 9/22~9/26, 연휴 9/24~9/27 중간에서 기한이 끝남)으로, (b) today='2026-09-22', deadline='2026-09-30'(창 9/23~9/30)으로 각각 planBridges 호출
  Then (a) bridges는 1개이고 { startDate:'2026-09-23', endDate:'2026-09-26', totalDays:4, leaveCount:1, leaveDates:['2026-09-23'], efficiency:4.0 }이며 endDate가 '2026-09-27'인 구간은 없음
  And (b) bridges는 1개이고 { startDate:'2026-09-23', endDate:'2026-09-27', totalDays:5, leaveCount:1 }이며 startDate가 '2026-09-22'인 구간은 없음

### F3. 입력 화면 (홈)
- Description: 남은 연차 일수, 일 통상임금(선택), 연차 사용 기한을 입력받아 저장하고 결과 화면으로 이동한다. 마지막 입력은 복원된다.
- Data: `PlannerInput`, `StoredInput`, `lbp:input`
- API: 없음
- Requirements:
- **입력 필터·검증 규칙** (AC-2, AC-3, AC-6, AC-11~AC-13이 이 규칙을 따른다)
  - **입력 필터**: 두 숫자 필드는 `0-9`, `.`, `-`만 남기고 나머지 문자(문자·공백·특수문자·쉼표)는 입력 즉시 제거한다. `.`과 `-`를 보존하는 이유는 버리면 `2.5`가 `25`로, `-5`가 `5`로 에러 없이 통과하기 때문이다. 보존한 문자는 제출 시 거부한다. 쉼표는 천 단위 표시용이라 제거만 하고 거부하지 않는다.
  - **남은 연차 검증 순서**(제출 시): ① 숫자(0-9)가 0개이면 R1 → ② `.`이 있으면 I1 → ③ `-`가 있으면 R1 → ④ `Number(값)`이 1~30 정수가 아니면 R1 → 통과.
  - **일 통상임금 검증 순서**(제출 시): ⓪ 필터 후 빈 문자열이면 `null`(에러 없음) → ① 숫자가 0개인데 `.`·`-`가 남아 있으면 R2 → ② `.`이 있으면 I2 → ③ `-`가 있으면 R2 → ④ `Number(값)`이 1~1,000,000 정수가 아니면 R2 → 통과.
  - 문구: R1 = "남은 연차는 1~30일 사이로 입력해주세요", I1 = "남은 연차는 정수로 입력해주세요", R2 = "일 통상임금은 1원~1,000,000원 사이로 입력해주세요", I2 = "일 통상임금은 정수로 입력해주세요".
  - 에러는 해당 필드 TextField 아래에 표시하고, 두 필드가 모두 무효면 둘 다 표시한다. 어느 하나라도 에러면 navigate·localStorage 변화가 없다.
  - 자릿수 상한은 두지 않는다. 매우 긴 숫자도 `Number()` 변환 결과(Infinity 포함)가 범위 밖이므로 R1·R2가 된다. 천 단위 콤마는 문자열 기준으로 삽입하고 `Number` 변환 값으로 다시 그리지 않는다(정밀도 손실로 사용자 입력이 바뀌는 것을 막는다).
- AC-1 [E][P0]: Scenario: 유효 입력 제출 **[수정: 저장 형태에 version 포함]**
  Given 홈에서 leaveDays '5', dailyWage '100000', 기한 Chip '올해 말'(오늘 2026-11-28)
  When "추천 조합 보기" 탭
  Then localStorage `lbp:input`에 {version:1, leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}이 저장되고 navigate('/result', { state: { input } })가 호출됨(`input`은 version 없는 PlannerInput {leaveDays:5, dailyWage:100000, deadline:'2026-12-31'})
- AC-2 [W][P1]: Scenario: 남은 연차 검증
  Given 홈이 열려 있을 때
  When leaveDays가 '', '0', '31' 중 하나인 채로 제출
  Then 해당 TextField 아래에 "남은 연차는 1~30일 사이로 입력해주세요" 표시, localStorage·navigate 변화 없음
- AC-3 [W][P1]: Scenario: 일 통상임금 검증
  Given leaveDays '5'일 때
  When dailyWage '0' 또는 '1000001'로 제출하면
  Then "일 통상임금은 1원~1,000,000원 사이로 입력해주세요" 표시, navigate 없음
  And dailyWage가 빈 값이면 에러 없이 dailyWage:null로 저장되고 /result로 이동
- AC-4 [S][P1]: Scenario: 마지막 입력 복원 **[수정: 저장값에 version 포함]**
  Given localStorage `lbp:input`={version:1, leaveDays:7, dailyWage:90000, deadline:'2026-12-31'}, 오늘 2026-11-28
  When 홈 진입
  Then 남은 연차 '7', 일 통상임금 '90,000', Chip '올해 말'이 선택됨(저장된 deadline이 오늘 기준 올해 12/31이면 '올해 말', 내년 12/31이면 '내년 말'이 선택됨)
  And 기본 Chip은 '올해 말'이다. 단 오늘이 12/31이라 '올해 말'이 disabled이면 기본 Chip은 '내년 말'이다(F3-AC-7). 저장된 deadline이 오늘 이전이거나, '올해 말'·'내년 말' 날짜 어느 쪽과도 같지 않거나(예: '2026-10-15', '2028-12-31'), disabled인 '올해 말'과 같은 날짜(오늘 2026-12-31, 저장 '2026-12-31')이면 기본 Chip이 선택되고 disabled Chip은 절대 선택되지 않음. 이 경우에도 leaveDays·dailyWage는 그대로 복원됨
- AC-5 [S][P1]: Scenario: 빈 상태·손상 데이터
  Given `lbp:input`이 없거나 JSON 파싱 불가일 때
  When 홈 진입
  Then 남은 연차 placeholder "예: 5", 일 통상임금 placeholder "예: 100,000", Chip '올해 말' 선택, 에러 문구 없음, console.error 0건
- AC-6 [E][P1]: Scenario: 숫자 입력·키보드
  Given 남은 연차 필드가 포커스되었을 때
  When '1a2'를 입력
  Then 필드 값은 '12'이고 inputMode="numeric"이다(허용 문자는 `0-9`, `.`, `-`뿐이므로 문자 'a'만 제거됨). 일 통상임금에 '100000' 입력 시 '100,000'으로 표시되며(숫자만 있을 때만 천 단위 콤마), 값에 `.`이나 `-`가 있으면 콤마 없이 입력한 그대로 표시된다. 일 통상임금에서 Enter(enterKeyHint="done")를 누르면 제출 동작이 실행됨
- AC-7 [W][P1]: Scenario: 12월 31일 기한 경계
  Given 오늘이 2026-12-31일 때
  When 홈 진입
  Then Chip '올해 말'은 disabled이고 '내년 말'(deadline '2027-12-31')이 기본 선택됨
- AC-8 [U][P1]: Scenario: 콘솔·호환·외부 로깅
  Given 프로덕션 빌드와 소스 트리
  When 홈 렌더 및 잘못된 제출을 실행하고 소스를 검사
  Then console.error 0건, src에 `.at(`·`structuredClone`·`Object.hasOwn`·`.replaceAll(` 사용 0건(Android 7+/iOS 16+), package.json에 Google Analytics·Amplitude 등 외부 분석 패키지 0개
- AC-9 [W][P1]: Scenario: 형태·범위·버전이 잘못된 저장값 **[수정: loadInput·version 기준]**
  Given `lbp:input`이 JSON으로는 유효하지만 `parseStoredInput`(Common Principles)을 통과하지 못할 때 (예: leaveDays 99, leaveDays 2.5, leaveDays '5'(문자열), dailyWage 0, deadline 'abc', 필드 누락, 값이 `[]`·`5`·`null`, `version`이 1이 아닌 값(`2`, `0`, `'1'`, `null`))
  When 홈 진입
  Then 저장값 전체를 없는 것으로 보고 F3-AC-5와 같은 기본값(placeholder, Chip 기본 선택)을 표시하고, 에러 문구 0건, console.error 0건. 홈 진입 중 `setItem`·`removeItem` 호출 0회이며 저장된 값은 사용자가 제출하기 전까지 덮어쓰지 않음. `/result`도 같은 `loadInput()`으로 같은 판정을 한다(F4-AC-10)
- AC-10 [W][P1]: Scenario: 입력 저장 실패
  Given localStorage.setItem이 예외(QuotaExceededError 등)를 던지도록 모킹하고 유효 입력(leaveDays '5')이 채워진 상태
  When "추천 조합 보기" 탭
  Then 예외를 잡아 삼키고 navigate('/result', { state: { input } })는 정상 호출되며, Toast·에러 문구 0건, console.error 0건. /result는 location.state의 input으로 정상 렌더됨
- AC-11 [W][P1]: Scenario: 소수점 입력 거부 (`2.5`가 `25`로 조용히 바뀌지 않음)
  Given 홈이 열려 있고 localStorage `lbp:input`이 비어 있을 때
  When 남은 연차에 '2.5'를 입력해 필드 값을 확인한 뒤 "추천 조합 보기" 탭
  Then 필드 값은 '2.5' 그대로이고('25'로 바뀌지 않음), 남은 연차 TextField 아래에 "남은 연차는 정수로 입력해주세요"가 표시되며, navigate 호출 0회, `lbp:input` 쓰기 0회, console.error 0건
  And '5.0', '5.', '-2.5'도 같은 문구가 표시된다(`.`이 하나라도 있으면 거부)
  And leaveDays '5' + dailyWage '1000.5'로 제출하면 일 통상임금 TextField 아래에 "일 통상임금은 정수로 입력해주세요"가 표시되고 값은 '1000.5' 그대로이며 navigate 0회
  And leaveDays '.'은 숫자가 없으므로 "남은 연차는 1~30일 사이로 입력해주세요"가 표시된다
- AC-12 [W][P1]: Scenario: 음수 입력 거부 (`-5`가 `5`로 조용히 통과하지 않음)
  Given 홈이 열려 있을 때
  When 남은 연차에 '-5'를 입력해 필드 값을 확인한 뒤 제출
  Then 필드 값은 '-5' 그대로이고, 남은 연차 TextField 아래에 "남은 연차는 1~30일 사이로 입력해주세요"가 표시되며, navigate 0회, `lbp:input` 쓰기 0회
  And '5-3'도 같은 문구가 표시된다(`-`가 하나라도 있으면 거부)
  And leaveDays '5' + dailyWage '-100' 또는 '-'만 입력하고 제출하면 "일 통상임금은 1원~1,000,000원 사이로 입력해주세요"가 표시되고 navigate 0회
- AC-13 [W][P1]: Scenario: 극단값·특수문자 입력
  Given 홈이 열려 있을 때
  When (a) 남은 연차 '99999999999', (b) 남은 연차 '@#!', (c) leaveDays '5' + dailyWage '99999999999', (d) leaveDays '5' + dailyWage '9'를 400자, (e) leaveDays '5' + dailyWage '@#!'로 각각 제출
  Then (a) 남은 연차 TextField 아래에 "남은 연차는 1~30일 사이로 입력해주세요"(필드 값은 '99999999999' 그대로)
  And (b) 필드 값이 ''(특수문자가 모두 제거됨)이 되고 같은 문구가 표시됨
  And (c)·(d) "일 통상임금은 1원~1,000,000원 사이로 입력해주세요"가 표시되고, (d)에서도 렌더가 멈추거나 예외가 나지 않으며 필드에 입력한 9가 400자 그대로 보임(콤마만 삽입 가능, 값 변경 없음)
  And (e) 필드 값이 ''이 되고 에러 없이 dailyWage:null로 저장된 뒤 /result로 이동
  And (a)~(e) 모두 console.error 0건. 에러 경우(a)~(d)는 navigate 0회·`lbp:input` 쓰기 0회
- AC-14 [W][P1]: Scenario: 저장소 읽기 불가 상태의 홈
  Given `window.localStorage` 접근 또는 getItem이 SecurityError를 던지도록 모킹
  When 홈 진입 후 leaveDays '5'로 "추천 조합 보기" 탭
  Then 홈은 F3-AC-5와 같은 기본값(placeholder, Chip 기본 선택)으로 렌더되고 에러 문구·Toast 0건, console.error 0건. 제출 시 쓰기 예외도 삼켜지고(F3-AC-10) navigate('/result', { state: { input } })가 1회 호출됨. 다음 연휴 D-day 카드(F6)는 영향 없이 표시됨
- AC-15 [S][P1]: Scenario: **[신규]** 버전 없는 이전 저장값(v0)과 알 수 없는 버전
  Given (a) `lbp:input`={leaveDays:7, dailyWage:90000, deadline:'2026-12-31'}(version 없음), 오늘 2026-11-28, (b) `lbp:input`={version:2, leaveDays:7, dailyWage:90000, deadline:'2026-12-31'}
  When 홈 진입
  Then (a) F3-AC-4와 같이 남은 연차 '7', 일 통상임금 '90,000', Chip '올해 말'이 복원되고, (b) F3-AC-5와 같은 기본값이 표시됨. 두 경우 모두 에러 문구·Toast 0건, console.error 0건, 홈 진입 중 `setItem`·`removeItem` 0회
  And (a)에서 값을 바꾸지 않고 "추천 조합 보기"를 탭하면 `lbp:input`이 {version:1, leaveDays:7, dailyWage:90000, deadline:'2026-12-31'}로 저장됨(v1로 이전). (b)에서 leaveDays '5'로 제출하면 `lbp:input`이 {version:1, leaveDays:5, dailyWage:null, deadline:'2026-12-31'}로 덮임

### F4. 결과 화면 — 무료 층 (추천 조합 + 연차수당)
- Description: 입력으로 계산한 상위 3개 추천 휴가 조합 카드와 최대 연속 휴가 일수 히어로, 미사용 연차수당 추정액을 보여준다. 이 영역만으로 목적이 달성되며, 광고와 무관하게 항상 보인다.
- Data: `PlannerInput`, `PlanResult`, `BridgeBlock`
- API: 없음
- Requirements:
- AC-1 [E][P0]: Scenario: 추천 조합 카드 표시(핵심 결과물)
  Given 오늘 2026-09-21, 홀리데이 HOL_B, location.state.input={leaveDays:2, dailyWage:null, deadline:'2026-10-16'}
  When /result에 진입
  Then data-testid="bridge-card" 3개가 순서대로 "9/22(화)~9/27(일) · 총 6일 · 연차 2일", "10/1(목)~10/5(월) · 총 5일 · 연차 2일", "10/7(수)~10/11(일) · 총 5일 · 연차 2일"을 표시하고, 요약 히어로는 "최대 6일 연속 휴가"
  - 검증: logImpression("bridge_top3_result")
- AC-2 [U][P0]: Scenario: 연차수당 추정
  Given input={leaveDays:5, dailyWage:100000, deadline:'2026-12-31'}
  When /result에 진입
  Then data-testid="allowance-card"에 "500,000원"과 "일 통상임금 100,000원 × 5일"이 표시되고, 안내 문구 "추정값이에요. 회사 규정·연차 사용촉진 여부에 따라 달라질 수 있어요 (근로기준법 제60조·제61조)"가 함께 표시됨
- AC-3 [U][P0]: Scenario: 레이아웃 계약
  Given 조합이 1개 이상인 결과 화면
  When DOM을 검사
  Then data-testid="free-tier" 안에 data-testid="summary-hero"(CountUp 값 = 1위 totalDays) 1개, Card 기반 data-testid="bridge-card" 최대 3개, data-testid="allowance-card" 1개가 있고, data-testid="locked-tier"는 free-tier의 자손이 아님. 카드마다 "추천 1/2/3" Badge가 있음
- AC-4 [E][P1]: Scenario: 결과 노출 직후 리뷰 요청
  Given bridges.length ≥ 1인 성공 경로
  When 결과 카드가 렌더되어 logImpression("bridge_top3_result")를 남기는 effect가 실행
  Then 같은 effect 안에서 그 직후 requestReviewOnce()가 1회 호출됨
- AC-5 [E][P1]: Scenario: 공유
  Given 결과 화면이 표시된 상태에서
  When "공유하기" 버튼 탭
  Then 템플릿 shareApp이 1회 호출되고 window.open 호출은 0회
- AC-6 [S][P1]: Scenario: 일 통상임금 미입력
  Given input.dailyWage=null
  When /result 렌더
  Then allowance-card 대신 "일 통상임금을 입력하면 연차수당을 추정해요"와 "입력하러 가기" 버튼이 표시되고, 버튼 탭 시 navigate('/')
- AC-7 [W][P1]: Scenario: 조합 없음·데이터 미커버
  Given (a) bridges=[]인 입력, (b) error='no_holiday_data'인 입력(오늘 2027-12-20, deadline '2028-01-31')
  When /result 렌더
  Then (a) Asset.ContentIcon과 "붙여 쓸 수 있는 연휴가 없어요" 표시, (b) "공휴일 데이터가 아직 갱신되지 않았어요" 표시. 두 경우 모두 bridge-card 0개이고, 입력에 dailyWage가 있으면 allowance-card는 계속 표시되며, logImpression·requestReviewOnce는 호출되지 않음
- AC-8 [W][P1]: Scenario: 진입 상태 복원 **[수정: loadInput 기준, v0 허용]**
  Given location.state가 없을 때(새로고침 등)
  When /result 진입
  Then `loadInput()`이 값을 돌려주면(`version:1`이거나 version이 없는 v0 값이 필드 검증을 통과) LoadingState 표시 후 그 입력으로 결과를 렌더하고, 없거나 읽을 수 없거나 무효이면 navigate('/', { replace: true })(상세는 F4-AC-10). 복원은 `lbp:input`을 쓰지 않는다
- AC-9 [E][P1]: Scenario: 카드의 "달력에 담기" 이동 값
  Given F4-AC-1과 같은 상태(오늘 2026-09-21, HOL_B, input={leaveDays:2, dailyWage:null, deadline:'2026-10-16'})
  When 1번째 bridge-card의 "달력에 담기" 버튼을 탭하고, 돌아와 3번째 bridge-card의 같은 버튼을 탭
  Then 첫 호출은 navigate('/calendar', { state: { draft: { name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23'] } } }), 두 번째 호출은 navigate('/calendar', { state: { draft: { name:'10/7~10/11 휴가', leaveDates:['2026-10-07','2026-10-08'] } } })
- AC-10 [W][P1]: Scenario: 손상·범위 밖·버전 불일치·읽기 불가 `lbp:input`으로 직접 접근 **[수정: version 케이스 추가]**
  Given location.state가 없고, 다음 중 하나의 상태: (a) `lbp:input`='{broken'(JSON 파싱 불가), (b) `{"version":1,"leaveDays":99,"dailyWage":null,"deadline":"2026-12-31"}`(범위 밖), (c) `{"version":1,"leaveDays":"5",...}`(타입 불일치), 값이 `null`·`[]`, 또는 `{"version":2,"leaveDays":5,"dailyWage":null,"deadline":"2026-12-31"}`·`{"version":"1",...}`(알 수 없는 버전), (d) getItem이 SecurityError를 던짐, (e) 형태는 유효하나 deadline이 오늘 이전인 값(오늘 2026-11-28, `{"version":1,...,"deadline":"2026-10-15"}`)
  When /result에 직접 진입
  Then (a)~(d)는 `loadInput()`이 null이라 `/result`는 결과를 그리지 않고 navigate('/', { replace: true })를 1회 호출하고, (e)는 planBridges가 `invalid_deadline`을 반환해 같은 navigate('/', { replace: true })를 호출함
  And 다섯 경우 모두 화면에 안내 문구·Toast 0건, console.error 0건, bridge-card 0개, `lbp:input` 쓰기·삭제 0회(무효 값은 사용자가 홈에서 제출하기 전까지 덮어쓰지 않음). 홈에는 F3-AC-5(손상·읽기 불가) 또는 F3-AC-9(형태·버전 무효)의 기본값이 표시됨. 뒤로 가기로 무효한 `/result`에 돌아오지 않음(replace)
- AC-11 [W][P1]: Scenario: 공유 실패
  Given 결과 화면이 표시되고 shareApp이 (a) 동기 예외를 던지거나 (b) rejected Promise를 반환하도록 모킹
  When "공유하기" 버튼 탭
  Then Toast "공유를 열지 못했어요. 잠시 후 다시 시도해주세요"가 1회 표시되고, free-tier 화면 내용은 변하지 않으며, navigate 0회, window.open 0회, console.error 0건, 처리되지 않은 Promise rejection 0건
  And "공유하기" 버튼은 즉시 다시 탭할 수 있고(disabled 아님) 다시 탭하면 shareApp이 2번째로 호출됨
  And 공유가 성공하면 Toast는 표시되지 않음(F4-AC-5)
- AC-12 [W][P1]: Scenario: 노출 로깅·리뷰 요청 실패
  Given bridges.length ≥ 1인 성공 경로에서 (a) logImpression이 예외를 던지거나 rejected Promise를 반환, 또는 (b) requestReviewOnce가 예외를 던지거나 rejected Promise를 반환하도록 모킹
  When 결과 카드가 렌더되어 effect가 실행
  Then 두 호출은 각각 독립된 try/catch 안에 있어 (a)에서도 requestReviewOnce는 1회 호출되고 (b)에서도 logImpression은 1회 호출됨
  And bridge-card 3개를 포함한 화면은 정상 유지되고 Toast·에러 문구 0건, console.error 0건, ErrorBoundary 진입 0회, 처리되지 않은 Promise rejection 0건
  And 재렌더나 상태 변화 후에도 logImpression·requestReviewOnce 재호출 0회(자동 재시도 없음)

### F5. 결과 화면 — 잠금 층 (일수별 비교 + 전체 조합 목록)
- Description: 같은 /result 화면 안의 한 블록이다. `TossRewardAd`가 감싸는 잠금 층에 "연차 일수별 비교"와 "전체 조합 목록"(4번째 이후)을 둔다. 슬롯 ID가 없거나 광고를 띄울 수 없으면 게이트가 자동으로 열린다.
- Data: `PlanResult.byLeaveCount`, `PlanResult.bridges`
- API: 없음
- Requirements:
- AC-1 [U][P0]: Scenario: 무료 층은 광고와 무관하게 보인다
  Given 광고가 한 번도 뜨지 않는 환경 (슬롯 ID 미설정·광고 로드 실패·타임아웃 — 템플릿 TossRewardAd는 이때 게이트를 자동으로 연다)
  When 사용자가 /result에 진입 (오늘 2026-09-21, HOL_B, input={leaveDays:2, dailyWage:null, deadline:'2026-10-16'})
  Then data-testid="free-tier" 영역에 "최대 6일 연속 휴가"와 bridge-card 3개가 표시되고 PRD 목표가 달성됨
- AC-2 [E][P1]: Scenario: 더 깊은 층은 게이트 뒤에 있다
  Given /result의 data-testid="locked-tier" 영역이 TossRewardAd의 자식으로 렌더될 때
  When 광고 시청이 완료되거나, 광고를 띄울 수 없어 게이트가 자동으로 열림
  Then data-testid="locked-tier" 영역에 연차 일수별 비교 행(data-testid="compare-row")과 전체 조합 목록이 표시됨
- AC-3 [E][P0]: Scenario: 일수별 비교 행
  Given 게이트가 열렸고 입력이 오늘 2026-09-21, HOL_B, {leaveDays:2, deadline:'2026-10-16'}일 때
  When locked-tier 렌더
  Then compare-row 2개가 "연차 1일 · 9/23(수)~9/27(일) · 5일 · 효율 5.0배", "연차 2일 · 9/22(화)~9/27(일) · 6일 · 효율 3.0배"를 표시하고, 각 행의 data-testid="compare-bar"는 data-value가 각각 "0.83", "1.00"(= totalDays ÷ 행 중 최대 totalDays, 소수 2자리)
- AC-4 [E][P0]: Scenario: 전체 조합 목록(4번째 이후)
  Given 게이트가 열렸고 입력이 오늘 2026-09-21, HOL_B, {leaveDays:1, deadline:'2026-10-31'}일 때
  When locked-tier 렌더
  Then data-testid="bridge-list-row" 2개가 "10/16(금)~10/18(일) · 3일 · 연차 1일", "10/23(금)~10/25(일) · 3일 · 연차 1일"을 순서대로 표시. 각 행에 "달력에 담기" 버튼이 있고 탭 시 navigate('/calendar', { state: { draft: { name: '10/16~10/18 휴가', leaveDates: ['2026-10-16'] } } })
- AC-5 [S][P1]: Scenario: 추가 조합 없음
  Given 게이트가 열렸고 bridges.length ≤ 3인 입력(픽스처 B, leaveDays=2)
  When locked-tier 렌더
  Then 전체 조합 목록 영역에 "더 찾은 조합이 없어요"가 표시되고 bridge-list-row는 0개이며 compare-row는 2개
- AC-6 [W][P1]: Scenario: 광고 실패·보상 없는 종료
  Given 광고 로드 실패 또는 보상 없이 두 번 닫힘
  When 게이트 처리
  Then locked-tier가 열려 표시되고 에러 토스트 0건, console.error 0건, grantPromotionReward 호출 0회
- AC-7 [U][P1]: Scenario: 배너 광고 위치
  Given /result가 결과 상태(성공)로 렌더됨
  When DOM 순서를 검사
  Then data-testid="result-ad" 래퍼 안에 AdSlot 1개가 locked-tier 뒤에 있고, free-tier·LoadingState·빈 상태·오류 상태 화면에는 AdSlot이 0개이며, 홈(/)에도 0개
- AC-8 [U][P1]: Scenario: 잠금 층 레이아웃
  Given 게이트가 열린 locked-tier
  When 구조를 검사
  Then "연차 일수별 비교" Card 1개와 "전체 조합 목록" Card 1개로 구성되고, compare-row 수는 leaveDays와 같으며, 행의 block이 null이면 "해당하는 조합이 없어요"가 표시됨
- AC-9 [W][P1]: Scenario: 게이트가 닫혀 있는 동안의 화면 (대기·미시청·보상 없이 1회 닫힘)
  Given 슬롯 ID가 설정되어 있고 광고 SDK를 모킹해 (a) 광고 로드 대기 중, (b) 로드 완료·미시청, (c) 광고를 보상 없이 1회 닫음 상태를 각각 만들고, 입력은 오늘 2026-09-21, HOL_B, {leaveDays:2, dailyWage:null, deadline:'2026-10-16'}
  When /result를 렌더
  Then 세 상태 모두 free-tier의 summary-hero("최대 6일 연속 휴가")와 bridge-card 3개가 표시되고, compare-row·bridge-list-row는 사용자에게 보이지 않으며(게이트가 열리기 전), console.error 0건, Toast 0건, grantPromotionReward 0회
  And 게이트 닫힘 상태의 안내 문구·CTA 라벨·대기 표시·재시도 버튼은 템플릿 `TossRewardAd`가 그리는 것만 보이고, 앱 코드는 이 영역에 자체 문구·버튼·스피너·Toast를 추가하지 않는다(소스 검토: `TossRewardAd`의 자식은 locked-tier 하나뿐이고 게이트 상태를 감지해 UI를 그리는 코드 0건)
  And (c)에서 게이트는 1회 닫힘만으로 열리지 않고, 두 번째 보상 없는 닫힘에서 열린다(F5-AC-6)
- AC-10 [W][P1]: Scenario: 하단 배너 광고 로드 실패
  Given /result가 성공 상태이고 AdSlot의 배너 로드가 실패(광고 SDK 에러 또는 오프라인)하도록 모킹
  When 화면 렌더
  Then data-testid="result-ad" 래퍼에 앱이 추가한 문구·Toast·에러 표시 0건이고, 래퍼에는 앱이 지정한 min-height·padding·border·background가 없어(빈 박스 자리 확보 없음) 광고가 없을 때 앱 코드가 만드는 높이는 0이다
  And free-tier·locked-tier의 내용과 순서는 광고 성공 때와 같고, console.error 0건, 다른 화면(/, /calendar)에는 영향 없음
  And 이 AC는 `AdSlot` 템플릿 내부 렌더를 바꾸지 않는다(템플릿이 실패 시 자체적으로 접히는지는 Open Question 11)

### F6. 다음 연휴 D-day
- Description: 오늘 이후 첫 연휴(연속 쉬는 날 ≥ 3일)를 찾아 D-day 카드로 홈 상단에 보여준다. 오늘이 연휴 안이면 "연휴 중"으로 표시한다.
- Data: `NextLongWeekend`, 번들 공휴일
- API: 없음
- Requirements:
- AC-1 [U][P0]: Scenario: D-day 계산
  Given 오늘 2026-11-28, 번들 데이터
  When 홈 렌더
  Then data-testid="dday-card"에 "다음 연휴 D-27"과 "12/25(금)~12/27(일) · 3일"이 표시됨
- AC-2 [E][P0]: Scenario: 연말 넘어 다음 연휴
  Given 오늘 2026-12-28, 번들 데이터
  When 홈 렌더
  Then dday-card에 "D-4"와 "1/1(금)~1/3(일) · 3일"이 표시됨
- AC-3 [S][P0]: Scenario: 연휴 중
  Given 오늘 2026-12-26
  When 홈 렌더
  Then dday-card에 "연휴 중"과 "12/27(일)까지"가 표시되고 "D-"로 시작하는 문구는 없음
- AC-4 [U][P1]: Scenario: 3일 이상만 연휴로 인정
  Given 공휴일 맵 {'2026-10-05'}, 오늘 2026-09-28
  When nextLongWeekend 호출
  Then startDate '2026-10-03', endDate '2026-10-05', days 3, dday 5를 반환(주말 2일짜리 10/10~10/11은 후보가 아님)
- AC-5 [S][P1]: Scenario: 다음 연휴 정보 없음(빈 상태)
  Given 오늘 2027-12-30(번들 연도는 2027까지)
  When 홈 렌더
  Then dday-card에 "다음 연휴 정보가 아직 없어요"가 표시되고 D-day 숫자는 없음
- AC-6 [W][P1]: Scenario: 자정 경계
  Given 주입 시계 2026-11-28 23:59 후 2026-11-29 00:00
  When 각각 홈 렌더
  Then D-27 → D-26
- AC-7 [U][P0]: Scenario: 카드 레이아웃
  Given 연휴가 있을 때의 홈
  When DOM 검사
  Then dday-card는 Card 컴포넌트이고 D-day 값은 강조 타이포(t3)이며, "연휴 중"일 때는 Badge "연휴 중"이 표시됨
- AC-8 [W][P1]: Scenario: 검수 금지 패턴
  Given 소스 트리와 렌더된 3개 화면
  When 검사
  Then 외부 URL로 가는 window.open/window.location.href 0건, "앱을 설치하세요"·"다운로드" 문구 0건, 소스의 #RRGGBB HEX 색상 리터럴 0건

### F7. 연차 계획 저장소 (데이터 계층)
- Description: 사용자가 이름을 붙인 연차 사용 계획을 localStorage에 추가·수정·삭제·조회하는 모듈이다. 저장은 `{ version:1, plans }` 형태이고, 읽기는 요소 단위로 검증해 무효 요소 하나가 다른 계획을 숨기지 않는다. 검증 실패와 저장 실패를 결과 객체로 돌려주며 예외로 앱을 멈추지 않는다.
- Data: `LeavePlan`, `StoredPlans`, `PlansReadResult`, `lbp:plans`
- API: 없음. `readPlans()`, `loadPlans()`, `addPlan(draft)`, `updatePlan(id, draft)`, `deletePlan(id)`, `countPlannedLeave(plans, holidays)`
- Requirements:
- AC-1 [E][P0]: Scenario: 계획 추가 **[수정: 저장 형태에 version 포함]**
  Given `lbp:plans`가 비어 있을 때
  When addPlan({ name:'추석 연휴', leaveDates:['2026-09-22','2026-09-23'] })
  Then { ok:true }를 반환하고 `lbp:plans`가 `{ version:1, plans:[계획 1개] }` 형태로 저장되며 id는 비어 있지 않은 문자열, createdAt은 number
- AC-2 [E][P0]: Scenario: 수정·삭제
  Given 계획 P1('추석 연휴'), P2('10월 휴가')가 저장된 상태에서
  When updatePlan(P1.id, { name:'가을 휴가', leaveDates:['2026-09-22'] }) 후 deletePlan(P2.id)
  Then 저장 목록(`loadPlans()`)은 [{id:P1.id, name:'가을 휴가', leaveDates:['2026-09-22'], createdAt:P1.createdAt}] 1개이고 저장 값의 `version`은 1
- AC-3 [W][P1]: Scenario: 입력 검증 **[수정: 날짜 형식·정규화 추가]**
  Given 저장소가 비어 있을 때
  When name이 '   ' 이면 error '계획 이름을 입력해주세요', name이 `trim()` 후 21자이면 '계획 이름은 20자 이내로 입력해주세요', leaveDates가 []이면 '연차 사용일을 1일 이상 선택해주세요', leaveDates에 parseISODate가 null을 돌려주는 값('abc', '2026-02-30')이 하나라도 있으면 '연차 사용일 형식이 올바르지 않아요'
  Then 각각 { ok:false, error: 위 문구 }를 반환하고 저장 목록은 변하지 않음
  And 유효한 입력은 name을 `trim()`한 값으로, leaveDates를 중복 제거·오름차순으로 정렬해 저장함(예: name ' 가을 휴가 ', leaveDates ['2026-09-23','2026-09-22','2026-09-22'] → '가을 휴가', ['2026-09-22','2026-09-23'])
- AC-4 [W][P1]: Scenario: 날짜 중복 방지
  Given 계획 '추석 연휴'가 '2026-09-22'를 포함할 때
  When 다른 계획을 '2026-09-22' 포함으로 addPlan
  Then { ok:false, error:"이미 '추석 연휴' 계획에 포함된 날이에요" }를 반환. '추석 연휴' 자신을 같은 날짜로 updatePlan하는 것은 성공
  And 저장소에 이미 같은 날짜를 가진 계획이 둘 이상 있는 경우(F7-AC-16)에는 목록 순서상 첫 번째 계획의 이름을 쓴다
- AC-5 [W][P1]: Scenario: 개수 상한
  Given 유효한 계획이 20개 저장된 상태에서
  When 21번째 addPlan
  Then { ok:false, error:'계획은 최대 20개까지 저장할 수 있어요' }를 반환하고 목록은 20개 그대로
- AC-6 [W][P1]: Scenario: 저장 공간 부족
  Given localStorage.setItem이 QuotaExceededError를 던지도록 모킹
  When addPlan 또는 updatePlan 호출
  Then { ok:false, error:'저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요' }를 반환하고 이후 loadPlans() 결과는 호출 전과 동일
- AC-7 [S][P1]: Scenario: 빈·손상 저장소
  Given `lbp:plans`가 없거나 '{broken'일 때
  When loadPlans()
  Then []를 반환하고 console.error 0건. readPlans()의 skippedCount는 0
- AC-8 [U][P1]: Scenario: 계획 반영 일수
  Given 계획 leaveDates ['2026-09-22','2026-09-26'](9/26은 토요일)과 ['2026-10-01'], HOL_B
  When countPlannedLeave(plans, holidays)
  Then 2를 반환(쉬는 날은 제외하고 중복 날짜는 1회만 셈)
- AC-9 [W][P1]: Scenario: 전체 형태가 잘못된 저장소·알 수 없는 버전 **[수정: 전체 무효는 요소를 읽을 수 없는 경우로 한정]**
  Given `lbp:plans`가 JSON으로는 유효하지만 요소 목록을 얻을 수 없을 때 (예: `{}`, `5`, `null`, `"abc"`, `{"version":1}`(plans 없음), `{"version":1,"plans":{}}`, `{"version":2,"plans":[유효한 계획]}`, `{"version":"1","plans":[...]}`, `{"plans":[...]}`)
  When loadPlans()와 readPlans() 호출
  Then loadPlans()는 []를, readPlans()는 { plans:[], skippedCount:0 }을 반환하고 console.error 0건, `setItem`·`removeItem` 0회(읽기는 덮어쓰지 않음)
  And 이후 addPlan은 빈 목록 기준으로 동작해 { ok:true }와 `{ version:1, plans:[1개] }` 저장 결과를 낸다(알 수 없는 버전의 값은 이때 덮임, Open Question 14)
  And 개별 요소가 무효인 경우는 이 AC가 아니라 F7-AC-13을 따른다
- AC-10 [W][P1]: Scenario: 존재하지 않는 id
  Given 계획 P1이 저장된 상태에서
  When updatePlan('nonexistent', { name:'가을 휴가', leaveDates:['2026-09-22'] }) 또는 deletePlan('nonexistent')를 호출
  Then 둘 다 { ok:false, error:'존재하지 않는 계획이에요' }를 반환하고 저장 목록은 호출 전과 동일(setItem 호출 0회)하며 예외를 던지지 않음. /calendar에서는 이 error 문구가 Toast로 표시되고 목록이 loadPlans() 결과로 다시 그려짐
- AC-11 [W][P1]: Scenario: 저장소 쓰기 불가(용량 초과 외 예외)
  Given `lbp:plans`에 계획 P1이 저장되어 있고, localStorage.setItem 또는 removeItem이 SecurityError 등 QuotaExceededError가 아닌 예외를 던지도록 모킹
  When addPlan, updatePlan(P1.id, ...), deletePlan(P1.id)를 각각 호출
  Then 셋 모두 { ok:false, error:'저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요' }를 반환하고 예외를 던지지 않으며 console.error 0건
  And 이후 loadPlans() 결과는 호출 전과 동일. deletePlan은 예외 종류와 무관하게 이 문구를 쓴다(삭제에는 용량 문구를 쓰지 않음)
- AC-12 [W][P1]: Scenario: 저장소 읽기 불가
  Given `window.localStorage` 접근 또는 getItem이 SecurityError를 던지도록 모킹
  When loadPlans()를 호출하고 이어서 addPlan을 호출
  Then loadPlans()는 []를 반환하고 예외·console.error 0건. addPlan은 쓰기도 막혀 있으므로 AC-11과 같은 { ok:false, error:'저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요' }를 반환함
- AC-13 [W][P0]: Scenario: **[신규]** 무효 요소 하나가 다른 계획을 숨기지 않음
  Given `lbp:plans`={version:1, plans:[A, B, C, D, E, F]}이고 A·B·C는 유효, D는 name이 21자, E는 id가 A와 같음(중복 id), F는 leaveDates에 'abc' 포함
  When readPlans()와 loadPlans()를 호출
  Then readPlans()는 { plans:[A, B, C], skippedCount:3 }을, loadPlans()는 [A, B, C]를 반환하고 console.error 0건, `setItem`·`removeItem` 0회
  And name이 공백뿐인 요소, leaveDates가 빈 배열인 요소, createdAt이 문자열·NaN인 요소, id가 빈 문자열인 요소, 객체가 아닌 요소(`5`, `null`, 배열)도 각각 건너뛰고 skippedCount를 1씩 올림
  And 유효 요소가 22개이면 앞의 20개만 반환하고 나머지 2개는 skippedCount에 포함됨
  And 중복 id는 저장 순서상 먼저 나온 요소를 남김
- AC-14 [S][P1]: Scenario: **[신규]** 버전 없는 이전 형태(v0) 읽기와 v1로의 이전
  Given `lbp:plans`가 래퍼 없는 배열 [P1, P2](둘 다 유효)
  When loadPlans() 호출
  Then [P1, P2]를 반환하고 읽기 중 `setItem` 0회(저장소는 배열 그대로)
  And 이어서 addPlan(유효한 계획)이 성공하면 저장 값은 `{ version:1, plans:[P1, P2, 새 계획] }`이고 최상위 배열이 아님
  And v0 배열에 무효 요소가 섞여 있으면 F7-AC-13과 같이 요소 단위로 걸러짐
- AC-15 [W][P0]: Scenario: **[신규]** 쓰기는 유효한 계획을 모두 보존하고 읽을 수 없던 요소만 제외
  Given `lbp:plans`={version:1, plans:[A, B, C, D]}이고 A·B·C는 유효, D는 name이 21자
  When addPlan(새 계획 N)이 성공
  Then 저장 값은 {version:1, plans:[A, B, C, N]}이고 A·B·C의 id·name·leaveDates·createdAt은 호출 전과 같으며 D는 없음
  And updatePlan(B.id, ...)과 deletePlan(C.id)도 같은 방식으로 A, B 또는 C 외의 유효한 계획을 그대로 두고 D만 제외함
  And 쓰기가 실패(`{ ok:false }`)하면 저장소는 호출 전 그대로이고 D도 남아 있음
  And 유효 계획이 20개이고 무효 요소 1개가 더 있을 때의 addPlan은 유효 계획 20개 기준으로 상한 에러를 돌려줌(F7-AC-5)
- AC-16 [S][P1]: Scenario: **[신규]** 쉬는 날·계획 간 중복 날짜가 저장돼 있는 경우
  Given `lbp:plans`에 (a) leaveDates가 ['2026-09-26'](토요일)인 계획 X, (b) 둘 다 '2026-09-22'를 가진 계획 Y1·Y2, (c) leaveDates가 ['2026-09-23','2026-09-22','2026-09-22']인 계획 Z가 저장됨
  When loadPlans()와 countPlannedLeave(plans, HOL_B)를 호출
  Then X, Y1, Y2, Z가 모두 반환됨(쉬는 날·계획 간 중복은 무효 요소가 아님). Z의 leaveDates는 ['2026-09-22','2026-09-23']로 정리되어 반환됨
  And countPlannedLeave는 X의 9/26을 제외하고 9/22, 9/23을 1회씩만 세어 2를 반환함. skippedCount는 0

### F8. 계획 달력 UI + 결과 화면 "내 계획" 요약
- Description: `/calendar`에서 월 달력에 연차 사용일을 탭해 선택하고, 이름을 붙여 저장·수정·삭제한다. 결과 화면의 추천 구간에서 "달력에 담기"로 넘어오면 날짜가 미리 선택된다. 저장한 계획은 결과 화면에도 자기 이름으로 한 줄씩 나타난다. 저장된 계획 중 읽을 수 없는 요소가 있으면 건너뛴 개수를 알린다.
- Data: `LeavePlan`, `LeavePlanDraft`, `lbp:plans`, `lbp:input`
- API: 없음
- Requirements:
- AC-1 [E][P0]: Scenario: 날짜 선택 토글
  Given 오늘 2026-09-21, HOL_B, 편집 중 선택이 0일
  When 9/22 셀, 9/23 셀을 차례로 탭한 뒤 9/22 셀을 다시 탭
  Then 두 번 탭 후 "선택 2일"(두 셀 aria-pressed=true), 다시 탭 후 "선택 1일"(9/22 aria-pressed=false)
- AC-2 [W][P1]: Scenario: 선택 불가 날짜
  Given 오늘 2026-09-21, HOL_B, 다른 계획 '추석 연휴'가 9/22를 포함
  When 9/26(토) 탭, 9/20(과거) 탭, 9/22 탭
  Then 9/26은 Toast "쉬는 날에는 연차를 쓸 수 없어요", 9/20 셀은 disabled라 반응 없음, 9/22는 Toast "이미 '추석 연휴' 계획에 포함된 날이에요"이며 세 날짜 모두 선택되지 않음
- AC-3 [E][P0]: Scenario: 계획 저장
  Given 이름 '추석 연휴', 선택일 2026-09-22·2026-09-23
  When SubmitFooter "저장하기" 탭
  Then `lbp:plans`에 저장되고 Toast "계획을 저장했어요" 표시, 목록에 ListRow(data-testid="plan-row") "추석 연휴" / "9/22~9/23 · 연차 2일"이 추가됨. 이름이 비었으면 기본값 "내 휴가 1"이 채워짐
- AC-4 [E][P0]: Scenario: 결과에서 담기
  Given navigate('/calendar', { state: { draft: { name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23'] } } })로 진입
  When /calendar 마운트
  Then 2026년 9월이 표시되고 이름 필드는 '9/22~9/27 휴가', 선택 2일이며, 이후 location.state는 navigate(path, { replace:true, state:null })로 비워져 새로고침 시 재적용되지 않음
- AC-5 [E][P1]: Scenario: 수정·삭제
  Given 저장된 계획 '추석 연휴'가 있을 때
  When 목록의 plan-row 탭 → 이름을 '가을 휴가'로 바꿔 "저장하기" → 다시 탭 후 "삭제" → AlertDialog 확인
  Then 이름이 '가을 휴가'로 바뀌고, AlertDialog 문구는 "'가을 휴가' 계획을 삭제할까요?"이며, 확인 시 목록에서 사라지고 Toast "삭제했어요". 취소 시 목록 유지
- AC-6 [U][P0]: Scenario: 달력 레이아웃 계약
  Given /calendar 렌더
  When DOM 검사
  Then data-testid="calendar-grid"는 7열 grid이고 날짜 셀 높이 ≥ 44px, 상단 월 라벨 "2026년 9월"과 이전/다음 TDS Button이 있음. 이전 버튼은 현재 월에서, 다음 버튼은 2027년 12월에서 disabled. 쉬는 날·선택일은 var(--adaptive*) 색상을 사용하고 날짜 아래에 공휴일 이름이 표시됨
- AC-7 [S][P1]: Scenario: 결과 화면의 내 계획
  Given 계획 '추석 연휴'(연차 2일 포함)가 저장됨, input.leaveDays=5
  When /result 렌더
  Then free-tier 안에 plan-row "추석 연휴 · 연차 2일"과 "계획 반영 후 남은 연차 3일"이 표시되고, 계획이 남은 연차를 넘으면(예: 7일, input 5) "남은 연차 5일보다 2일 많아요"가 표시됨
- AC-8 [S][P1]: Scenario: 계획 없음(빈 상태)·입력 없음
  Given `lbp:plans`가 비어 있고(없음·`[]`) `lbp:input`이 없을 때
  When /calendar 진입
  Then Asset.ContentIcon과 "저장된 계획이 없어요"가 표시되고, 선택 요약에는 "남은 연차는 홈에서 입력하면 비교해 드려요"가 표시되며, 결과 화면에서는 "내 계획" 섹션이 렌더되지 않음
- AC-9 [W][P1]: Scenario: 저장 실패 시 폼 상태 유지
  Given /calendar에서 이름 '추석 연휴', 선택일 2026-09-22·2026-09-23, 표시 월 2026년 9월이고 (a) setItem이 QuotaExceededError를 던짐, (b) setItem이 SecurityError를 던짐, (c) 이름이 21자라 F7 검증이 실패하는 상태 중 하나
  When SubmitFooter "저장하기" 탭
  Then (a) Toast "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요", (b) Toast "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요", (c) Toast "계획 이름은 20자 이내로 입력해주세요"가 1회 표시됨(F7 반환 error를 그대로 표시)
  And 세 경우 모두 이름 필드 값, 선택 2일(9/22·9/23 aria-pressed=true), 표시 월, 편집 중인 plan(수정 중이었다면 그 plan)이 변하지 않고, plan-row 목록은 저장 시도 전과 동일하며, "계획을 저장했어요" Toast 0건, navigate 0회, console.error 0건
  And "저장하기" 버튼은 다시 탭할 수 있고, 저장소가 정상으로 돌아온 뒤 다시 탭하면 Toast "계획을 저장했어요"와 함께 저장됨
- AC-10 [W][P1]: Scenario: 삭제 실패 시 목록 유지
  Given 저장된 계획 '추석 연휴'를 편집 중이고 removeItem 또는 setItem이 예외를 던지도록 모킹
  When "삭제" 탭 → AlertDialog 확인
  Then AlertDialog가 닫히고 Toast "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요"가 1회 표시되며, 목록의 plan-row "추석 연휴"는 그대로 남고 "삭제했어요" Toast 0건, 편집 중 폼 상태(이름·선택일) 유지, console.error 0건
- AC-11 [W][P1]: Scenario: 저장소 읽기 불가 상태의 계획 달력
  Given `window.localStorage` 접근 또는 getItem이 SecurityError를 던지도록 모킹하고 location.state.draft={name:'9/22~9/27 휴가', leaveDates:['2026-09-22','2026-09-23']}
  When /calendar 진입
  Then 계획 목록은 빈 상태(Asset.ContentIcon "저장된 계획이 없어요")로 표시되고 Toast·에러 문구·console.error 0건이며, draft는 location.state에서 오므로 이름 '9/22~9/27 휴가'와 선택 2일이 정상 적용됨
  And 이때 "저장하기"를 탭하면 쓰기도 막혀 있으므로 Toast "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요"가 표시되고 폼 상태가 유지됨(F8-AC-9)
  And 선택 요약의 남은 연차는 `lbp:input`을 읽을 수 없으므로 "남은 연차는 홈에서 입력하면 비교해 드려요"로 표시됨(F8-AC-8)
- AC-12 [W][P0]: Scenario: **[신규]** 일부 계획을 읽을 수 없을 때 나머지는 보이고 개수를 알림
  Given `lbp:plans`={version:1, plans:[A, B, C, D, E]}이고 A·B·C는 유효, D는 name이 21자, E는 id가 A와 같음
  When /calendar 진입
  Then plan-row 3개(A, B, C)가 저장 순서대로 표시되고 Toast "저장된 계획 중 2개를 불러오지 못해 제외했어요"가 진입 1회당 1회 표시되며, console.error 0건, 진입 중 `setItem`·`removeItem` 0회
  And 이어서 "저장하기"가 성공하면 저장 값에는 A·B·C와 새 계획 4개만 있고 D·E는 없으며, 이후 /calendar 재진입 시 이 Toast는 표시되지 않음
  And 읽을 수 없는 요소가 없으면(skippedCount 0) 이 Toast는 표시되지 않음. 저장소 접근 불가·JSON 파싱 불가·알 수 없는 버전·최상위 형태 무효로 요소 목록을 얻지 못한 경우도 skippedCount가 0이라 이 Toast는 표시되지 않음(F7-AC-9)
  And 유효 계획이 20개이고 무효 요소가 있을 때 20개 모두 표시되고, "내 계획" 요약(F8-AC-7)은 같은 유효 목록을 쓰며 이 Toast는 `/calendar`에서만 표시됨

## Screen Definitions

### 홈 — `/`
- 구성: Top(title "연차징검다리"), D-day Card(F6), 섹션 "연차 입력"(TDS TextField 남은 연차(일) / TextField 일 통상임금(원, 선택, 도움말 "모르면 비워도 돼요 (연차수당 추정에만 쓰여요)") / Chip 그룹 + ChipItem "올해 말"·"내년 말"), SubmitFooter(TDS Button "추천 조합 보기", display block), FloatingTabBar.
- 상태: `lbp:input` 읽는 동안 LoadingState, 빈 상태는 기본값(F3-AC-5), 에러는 TextField 아래 문구(F3-AC-2, F3-AC-3, F3-AC-11~13). 저장소 읽기 불가·손상·무효·알 수 없는 버전의 저장값은 모두 기본값으로 표시하고 문구는 없다(F3-AC-9, F3-AC-14, F3-AC-15). 버전 없는 이전 형태는 정상 복원한다(F3-AC-15). 쓰기 불가는 삼키고 /result로 이동한다(F3-AC-10).
- 터치: 모든 TextField·Chip·Button ≥ 44px. 간격은 TDS Spacing. 광고 없음(진입 화면).
- Navigation state contract:
  - Outgoing: "추천 조합 보기 → navigate('/result', { state: { input: PlannerInput } })"
  - Incoming: 없음(탭 이동은 state 없이 진입)
- Layout/Presentation contract: ScreenScaffold 골격, 1차 액션은 SubmitFooter, D-day는 Card(data-testid="dday-card").

### 결과 — `/result`
- 구성: Top("연차징검다리"), 무료 층(`data-testid="free-tier"`): SummaryHero(CountUp, "최대 N일 연속 휴가") → bridge-card Card ×3(Badge "추천 n", 카드 하단 "달력에 담기" 버튼) → allowance-card → "내 계획" ListRow(F8) → "다시 입력"·"공유하기" 버튼. 잠금 층(`data-testid="locked-tier"`)은 `<TossRewardAd slotId={import.meta.env.VITE_TOSS_AD_SLOT_ID}>`의 자식으로만 두는 "연차 일수별 비교"(MiniBar) + "전체 조합 목록". 그 아래 `<AdSlot adGroupId={import.meta.env.VITE_TOSS_AD_GROUP_ID} />`. FloatingTabBar.
- 무료 층: 핵심 답(상위 3개 조합 + 연차수당). 이것만으로 앱의 목적이 달성된다. `data-testid="free-tier"`.
- 잠금 층: 일수별 비교 + 4번째 이후 전체 조합. `data-testid="locked-tier"`.
- 코드 구조 규칙(테스트로는 확인되지 않음, 리뷰가 지킴): 무료 층은 `<TossRewardAd>` 바깥, 잠금 층만 그 자식이다. 화면 전체를 감싸지 않는다. 게이트 닫힘 상태의 문구·버튼·대기 표시는 템플릿이 그리며 앱은 추가하지 않는다(F5-AC-9).
- 상태: 복원 중 LoadingState(광고 없음), 조합 없음·데이터 미커버 빈 상태(F4-AC-7), 잘못된 입력(invalid_*)·무효·손상·알 수 없는 버전·읽기 불가 `lbp:input` 시 문구 없이 navigate('/', { replace:true })(F4-AC-8, F4-AC-10). 공유 실패는 Toast(F4-AC-11). 노출 로깅·리뷰 요청 실패와 배너 로드 실패는 사용자에게 보이지 않는다(F4-AC-12, F5-AC-10). "내 계획"은 `readPlans().plans`를 쓰고 건너뛴 요소 안내 Toast는 띄우지 않는다.
- 스크롤: 세로 스크롤 한 화면. 목록 최대 20행이라 가상 스크롤 없이 일반 렌더. 압도적으로 긴 N(최대 30)의 compare-row 30행도 일반 렌더.
- Navigation state contract:
  - Incoming: `location.state = { input: PlannerInput } | null`(null이면 `lbp:input`을 `loadInput()`으로 복원, 둘 다 없거나 무효면 `/`)
  - Outgoing: "다시 입력 → navigate('/')", "달력에 담기 → navigate('/calendar', { state: { draft: LeavePlanDraft } })", "입력하러 가기 → navigate('/')"
- Instrumentation contract:
  - 전환 이벤트 = Value AC(F4-AC-1)의 `logImpression("bridge_top3_result")`. bridge-card 컨테이너가 bridges.length ≥ 1로 렌더되는 effect에서 호출하고, 그 직후 같은 effect 안에서 `requestReviewOnce()`를 호출한다(성공 경로만). 두 호출은 각각 try/catch로 감싸 한쪽 실패가 다른 쪽을 막지 않고, 재시도하지 않는다(F4-AC-12).
  - logClick 전환 버튼은 없다.
  - "공유하기" 버튼은 `shareApp`을 호출한다. 호출 실패는 Toast "공유를 열지 못했어요. 잠시 후 다시 시도해주세요"로 알린다(F4-AC-11).
- Layout/Presentation contract: ScreenScaffold, SummaryHero(CountUp)로 핵심 숫자 강조(t2~t3), 조합·수당은 Card, 비교 막대는 MiniBar(`compare-bar`, data-value), 빈 상태는 Asset.ContentIcon. 필수 testid: `free-tier`, `locked-tier`, `summary-hero`, `bridge-card`, `allowance-card`, `compare-row`, `compare-bar`, `bridge-list-row`, `plan-row`, `result-ad`.

### 계획 달력 — `/calendar`
- 구성: Top("연차징검다리"), 월 이동 Button(이전/다음) + 월 라벨, 7열 달력 grid(셀은 button, 높이 ≥ 44px), 선택 요약("선택 N일 · 남은 연차 M일"), TextField 계획 이름(최대 20자), SubmitFooter "저장하기", 저장된 계획 ListRow 목록(`plan-row`, 탭하면 편집), 편집 중에만 "삭제" 버튼 + AlertDialog, Toast, FloatingTabBar.
- 상태: `lbp:plans` 읽는 동안 LoadingState, 빈 목록은 Asset.ContentIcon "저장된 계획이 없어요", 저장·삭제 실패는 Toast에 error 문구 표시하고 폼 상태와 목록은 그대로 유지(F8-AC-9, F8-AC-10). 저장소 읽기 불가는 빈 목록으로 표시(F8-AC-11). **[신규]** 저장된 계획 중 읽을 수 없는 요소가 있으면(skippedCount ≥ 1) 유효한 계획은 그대로 표시하고 진입 시 Toast로 개수를 알린다(F8-AC-12).
- 키보드: 이름 TextField 포커스 시 scrollIntoView, SubmitFooter가 키보드에 가리지 않음.
- 스크롤: 달력은 한 번에 한 달만 렌더. 계획 목록은 최대 20행이라 일반 스크롤.
- Navigation state contract:
  - Incoming: `location.state = { draft: LeavePlanDraft } | null`(소비 후 replace로 null)
  - Outgoing: 없음(탭 이동만)
- Layout/Presentation contract: ScreenScaffold, SubmitFooter가 1차 액션, 달력은 `data-testid="calendar-grid"`. 광고 없음.

## API Contract

외부 API 호출 없음. 공휴일 데이터는 번들이고 모든 데이터는 localStorage에만 저장된다. 서버 배포 불필요. 선언된 외부 서버 엔드포인트가 없으므로 HTTP 상태 코드 매핑도 없다. 모든 실패는 Common Principles의 "로컬 실패 처리 원칙"을 따른다.

## Assumptions

- 사용자는 주 5일(월~금) 근무이며, 공휴일·대체공휴일은 모두 쉬는 날이다. 토요일 근무·교대 근무·사업장별 공휴일 적용 차이는 반영하지 않는다.
- 연차는 정수 일 단위다(반차 0.5일 미지원). 소수 입력은 정수로 바꿔 받지 않고 거부한다(F3-AC-11). 남은 연차 입력 범위 1~30일은 이 앱의 입력 가드이며 법정 한도 주장이 아니다.
- "연차 사용 기한"은 사용자가 고른 Chip('올해 말' 12/31, '내년 말' 12/31)이다. 회사별 연차 회계연도·이월 규정은 반영하지 않는다.
- 탐색 창은 내일부터 시작한다. 창 밖 날짜는 근무일로 간주하므로, 오늘이 쉬는 날이고 구간이 오늘 이어지는 경우 총 쉬는 일수가 실제보다 적게 표시될 수 있다.
- 연차수당은 `일 통상임금 × 남은 일수`로 계산한 추정값이다. 회사 규정과 연차 사용촉진(근로기준법 제61조) 여부로 실제 지급이 달라질 수 있음을 화면에 표시한다.
- 번들 공휴일은 2026~2027년이다. 임시공휴일 지정 시 갱신·재배포가 필요하다(연 1회 갱신이 기본). 갱신으로 이미 저장된 계획의 연차 사용일이 쉬는 날이 될 수 있으며, 이 경우 계획은 그대로 남고 연차 일수 합산에서만 제외된다(F7-AC-16).
- 이 앱은 프로모션 리워드(grantPromotionReward), 인앱 결제, 푸시, 생성형 AI, 로그인을 쓰지 않는다. 광고·슬롯 ID는 콘솔 발급값이고 빌드 시점에 주입되므로 값이 바뀌면 재빌드·재배포가 필요하다.
- 출시 직후 DAU 15 기준이고 외부 채널 근거는 없다. 이용은 연말·연초에 몰릴 수 있다(PRD).
- 저장소가 막힌 환경(사생활 보호 모드 등)에서는 읽기가 "없음"으로 처리되므로 이전 입력·계획이 보이지 않을 수 있다. 쓰기는 입력 저장이면 조용히 건너뛰고, 계획 저장·삭제면 Toast로 알린다.
- 저장 스키마는 `version: 1`이다. 버전 없는 이전 형태(v0)는 읽을 수 있고 다음 쓰기 때 v1로 저장된다. 이후 버전이 올라가면 읽기 쪽에 변환을 추가하고, 변환이 없는 버전은 "없는 것"으로 본다.

## Open Questions

1. 번들 공휴일 데이터(2026·2027, 대체공휴일 포함)를 한국천문연구원 특일 정보와 「관공서의 공휴일에 관한 규정」으로 누가 어떤 절차로 검증하나? 2027년 데이터의 공표 시점과 확정 여부를 확인해야 한다.
2. 연차 사용 기한 Chip을 '올해 말'·'내년 말' 두 개로 충분한가? 입사일 기준 회계연도 사용자(가 있는 사용자)를 위해 기한을 날짜로 직접 고르는 입력이 필요한가? 필요하다면 TDS에 날짜 선택 컴포넌트가 있는지 확인이 필요하다.
3. 반차(0.5일) 단위 입력을 MVP에 넣을 것인가? 넣으면 후보 구간 규칙(k 정수)과 `leaveDays` 타입이 바뀌고, F3-AC-11의 소수점 거부 규칙도 바뀐다. 저장 스키마도 `version` 2로 올리고 v1 → v2 변환을 정의해야 한다.
4. 월 통상임금 입력을 받아 일 통상임금으로 환산하는 기능(예: 월 통상임금 ÷ 209시간 × 8시간)을 추가할 것인가? 추가한다면 근거 조항(근로기준법 시행령 제6조 등)과 209시간 기준을 고용노동부 최신 자료로 확인해야 하며, 확인 전에는 지어내지 않는다.
5. 연차수당 안내 문구에 인용한 근로기준법 제60조·제61조가 이 맥락(연차 유급휴가, 사용 촉진)에 맞는 조문인지 법무 검토가 필요하다. 5인 미만 사업장의 적용 차이도 확인이 필요하다.
6. 공휴일을 민간 사업장의 쉬는 날로 보는 가정의 법적 근거(근로기준법 시행령 관련 조항)와 사업장 규모별 적용 시점을 확인해야 한다.
7. 결과 노출 직후 `requestReviewOnce()`를 호출하는 시점이 첫 결과 화면에서 너무 이르지 않은지 확인이 필요하다. 호출 횟수·조건은 템플릿 구현에 따른다.
8. 콘솔에서 발급받을 값(광고 그룹 ID `VITE_TOSS_AD_GROUP_ID`, 보상형 슬롯 ID `VITE_TOSS_AD_SLOT_ID`)과 전환 지표로 등록할 이벤트명(`impression_bridge_top3_result`)은 운영자가 등록한다. 슬롯 ID가 없는 동안에는 잠금 층이 자동으로 열려 있다.
9. 연말에 이용이 몰리는 계절성을 고려해, 12월에 탐색 창이 짧아 잠금 층의 가치가 낮아지는 문제를 어떻게 다룰 것인가? 기본 기한을 '내년 말'로 제안하는 방안이 있다.
10. `TossRewardAd` 템플릿이 정하는 값이 SPEC에 없다. 닫힘 상태의 안내 문구·CTA 라벨, 광고 로드 대기 중 표시(스피너인지 빈 영역인지), 보상 없이 1회 닫힌 뒤 재시도 버튼 유무, 로드 타임아웃 길이(초)다. 템플릿 소스를 읽어 확인한 뒤 F5-AC-9와 F5-AC-6에 수치·문구를 채운다. 템플릿을 바꾸지 않으므로 확인 전에는 지어내지 않는다.
11. 템플릿 `AdSlot`이 배너 로드 실패 시 스스로 접히는지(높이 0), 빈 영역이 남는지 확인이 필요하다. 남는다면 `result-ad` 래퍼 대신 템플릿 수정이 필요한지 판단한다(F5-AC-10은 앱 쪽 래퍼만 규정).
12. 템플릿 `shareApp`이 사용자가 공유 시트를 직접 닫은 경우 resolve인지 reject인지, 브리지 호출 실패 때 reject하는지 확인이 필요하다. 사용자 취소는 실패 Toast 대상이 아니며(F4-AC-11), 구분이 안 되면 문구를 조정한다.
13. 사용자에게 보이는 새 문구는 카피 검토가 필요하다. "남은 연차는 정수로 입력해주세요"와 "공유를 열지 못했어요. 잠시 후 다시 시도해주세요"는 제안 문구를 채택한 것이고, 나머지는 같은 톤으로 새로 만든 문구다. 새로 만든 문구는 "일 통상임금은 정수로 입력해주세요", "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요", **[신규]** "저장된 계획 중 N개를 불러오지 못해 제외했어요", **[신규]** "연차 사용일 형식이 올바르지 않아요"다.
14. **[신규]** `lbp:plans`가 알 수 없는 `version`(예: 이후 버전을 쓴 뒤 이전 빌드로 돌아간 경우)이면 지금은 "없는 것"으로 읽고 다음 쓰기에서 덮는다(F7-AC-9). 이때 사용자의 저장된 계획이 사라지는 것을 허용할지, 아니면 알 수 없는 버전에서는 쓰기를 막아 보존할지 결정이 필요하다. 쓰기를 막으면 사용자가 새 계획을 저장할 수 없게 되므로 안내 문구와 복구 경로도 함께 정해야 한다.
15. **[신규]** 건너뛴 계획 안내 Toast(F8-AC-12)는 다음 성공한 쓰기 전까지 `/calendar`에 들어올 때마다 반복된다. 한 번만 보이게 하려면 "이미 알림" 상태를 저장해야 하는데, 그러면 저장 필드가 늘어난다. 지금은 반복 표시를 유지하는 것으로 두었다. 이 방식이 괜찮은지 확인이 필요하다.