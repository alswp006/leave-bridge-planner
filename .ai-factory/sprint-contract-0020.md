# Sprint Contract — 패킷 0020
<!-- 파이프라인이 이 패킷을 위해 생성(순수 생성 콜) — 다른 패킷의 계약서가 아니다 -->

## Sprint Contract: 통합 검증 + 광고 배치·최종 UX 폴리시 테스트

**만들 항목**
- `src/test/integration.test.tsx`: 오늘을 2026-09-21로 고정하고 홈에 leaveDays '2'를 제출한다. /result에서 bridge-card가 보이고 첫 카드 '달력에 담기' 후 /calendar에 '9/22~9/27 휴가'와 선택 2일이 적용되는지 확인한다. AdSlot은 /result 성공 상태의 result-ad 안에 1개만 있고, 홈·/calendar·LoadingState·빈 상태·오류 상태에는 0개여야 한다. 슬롯 ID가 없어도 locked-tier가 열려 compare-row가 보여야 하며, 에러 Toast와 console.error는 0건이어야 한다.
- `src/test/sourceScan.test.ts`: src 프로덕션 파일을 정적 검사한다. #RRGGBB HEX, window.open, window.location.href, '앱을 설치하세요', '다운로드', `.at(`, structuredClone, Object.hasOwn, `.replaceAll(`이 0건이어야 한다. package.json에 외부 분석 패키지가 없어야 하며, 프로덕션 렌더 중 fetch·XMLHttpRequest 호출과 grantPromotionReward·IAP 사용도 0건이어야 한다.

**사용 타입 (src/lib/types.ts에서 import)**
PlannerInput, PlanResult, BridgeBlock, LeaveCountRow, Holiday, HolidayYearData, LeavePlan, LeavePlanDraft

**검증 방법**
- 통합 테스트는 실제 라우팅으로 실행하고, DOM testid와 localStorage 상태로 단언한다.
- 정적 검사는 파일을 읽어 정규식·문자열로 판정하며, 위반은 파일명과 줄 번호로 출력한다.
- `vitest run` 전체가 통과해야 한다.

**절대 하면 안 되는 것**
- App.tsx·main.tsx 수정 금지. 프로덕션 코드와 types.ts 수정 금지. 생성 파일은 테스트 2개뿐이다.
- 실제 네트워크 호출과 실제 시계 사용 금지. fetch는 모킹하고 날짜는 고정한다.
- 위반을 숨기려고 skip, 검사 제외 목록, 조건부 통과를 추가하지 않는다. 자기 자신(sourceScan.test.ts)만 검사 대상에서 제외한다.
- types.ts 밖에서 도메인 타입을 새로 정의하지 않는다.
