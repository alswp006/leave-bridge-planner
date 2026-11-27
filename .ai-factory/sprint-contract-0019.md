# Sprint Contract — 패킷 0019
<!-- 파이프라인이 이 패킷을 위해 생성(순수 생성 콜) — 다른 패킷의 계약서가 아니다 -->

Sprint Contract — 패킷: 라우팅 연결 + 전역 Provider 배선 (src/App.tsx)

**만들 항목**
- `src/App.tsx` 단일 파일 수정: 라우트 `/` → Home, `/result` → Result, `/calendar` → Calendar, 그 외 경로 `*` → `<Navigate to="/" replace />`.
- `PlansProvider`로 세 라우트 전체를 감싼다(Routes 바깥 래핑).
- `FloatingTabBar`를 레이아웃에서 한 번만 렌더. 탭 2개: 홈(`/`), 계획(`/calendar`). `useLocation().pathname === '/calendar'`이면 '계획', 그 외('/', '/result')는 '홈' 활성.

**사용할 타입**
- `src/lib/types.ts`에서 import (필요 시): `PlannerInput`, `LeavePlan`, `LeavePlanDraft`, `PlanResult`, `NextLongWeekend`. 본 패킷은 라우팅·Provider 배선이 주목적이므로 타입 직접 사용은 최소화한다.

**검증 방법**
- `/`, `/result`, `/calendar` 각각 해당 화면 렌더 확인.
- `/xyz` 접속 시 `/`로 replace 이동(히스토리 항목 증가 없음) 확인.
- `usePlans()` 호출 화면이 Provider 없음 오류 없이 동작하는지 확인.
- 탭 2개 존재, `/calendar`에서 '계획' 활성, `/`·`/result`에서 '홈' 활성 확인.
- 각 화면 컴포넌트 내부에 FloatingTabBar 렌더가 없음을 grep으로 확인.
- `npm run build` 및 타입 체크 통과.

**절대 하면 안 되는 것**
- `src/main.tsx` 수정 금지.
- 템플릿에 이미 있는 Provider·BrowserRouter 등 라우터 구조를 중복 래핑하지 않는다(기존 구조 유지).
- `src/App.tsx` 외 파일 수정 금지(화면 컴포넌트 내 탭바 직접 렌더 제거도 이 패킷 범위 밖이면 보고만 한다).
- `src/lib/types.ts` 타입 변경·재정의 금지, 반드시 import하여 사용.
- 탭바 가시성·활성 로직을 화면 컴포넌트에 분산하지 않는다.
