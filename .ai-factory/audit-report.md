# 디자인 감사 보고서 — 연차징검다리

감사일: 2026-11-28 · 코드 변경: 없음(P0/P1 해당 사항 없음)

| 차원 | 점수 | 요약 |
|---|---|---|
| 접근성 | 3/4 | 아이콘 전용 버튼 aria-label 충족(CalendarGrid 이전/다음 달, FloatingTabBar). 날짜 셀 이름이 숫자뿐 |
| 성능 | 3/4 | 미사용 의존성 없음, __TdsGallery는 DEV 전용 lazy. 이미지 없음 |
| 다크모드 | 4/4 | src 내 HEX 0건, `var(--tds-color-*)` 사용 0건(주석 언급만), TDSMobileAITProvider 유지(main.tsx) |
| TDS 준수 | 3/4 | Tailwind 0건, Button/TextField variant 정상. 커스텀 레이아웃 래퍼에 인라인 padding/margin 존재 |

## P0 / P1
없음.

## P2 (보고만, 미수정)
- `CalendarGrid.tsx:121` 날짜 셀 `<button>`에 접근 가능한 이름이 "5"처럼 숫자뿐이다. 스크린리더가 월·요일·공휴일을 읽지 못한다. `aria-label`에 전체 날짜를 넣는 것을 권장한다. 기존 테스트가 이름으로 조회하는지 확인이 필요해 이번에 수정하지 않았다.
- `Calendar.tsx:65`, `HomeInputFields.tsx:49,91` `margin: "0 -20px"` 음수 마진으로 TextField 폭을 키운다. TDS 간격 규칙과 어긋나지만 레이아웃 보정 용도라 보류한다.
- `TossPurchase.tsx:122` 자체 `<button>`(className `toss-purchase-button`)이다. 현재 화면에서 쓰이면 TDS Button으로 교체해야 한다. 사용처를 확인하지 못해 보류한다.
- `TossRewardAd.tsx:321` + `reward-ad.css`는 자체 버튼·CSS를 쓴다. 색은 `--adaptive*` 토큰이지만 TDS Button이 아니다. 광고 게이트 담당 패킷 몫이다.
- 인라인 padding(PageShell, ScreenScaffold, Card, SubmitFooter, FloatingTabBar, StateView)은 자체 레이아웃 컨테이너용이며 TDS 컴포넌트에 덧씌운 것이 아니다.

## P3
- `useMemo/memo` 사용이 5곳뿐이다. 캘린더 셀(월 ~42개)에 `memo`를 적용하면 선택 토글 시 리렌더를 줄일 수 있으나 체감 영향은 작다.
- `src/styles`의 `font-family`는 TDS가 폰트를 주입하므로 중복이다. 무해하다.

## 검증
- `npx tsc --noEmit`: 오류 출력 없음(npm 경고만).
- 코드 변경이 없어 `vite build`는 재실행하지 않았다.
