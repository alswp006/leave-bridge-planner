import { test, expect } from '@playwright/test';

// nightcrew Sentinel smoke 팩 — Factory 산출(§7.1)
// 핵심 막: 남은 연차 일수를 입력하면 공휴일·주말을 붙여 가장 길게 쉬는 상위 3개 조합을 제안 (무료), 미사용 연차수당 추정 (일 통상임금 × 남은 일수, 입력값 기반), 연간 전체의 징검다리 조합 목록과 휴가 일수별 비교 (리워드 시청 후 공개되는 층), 다음 연휴까지 D-day, 연차 사용 계획을 달력에 표시하고 저장
// 토스 브릿지 의존 구간(로그인·결제)은 외부 재현 불가 — 화면 도달 확인까지만.
const ROUTES = ["/","/Calendar.test","/Calendar","/Home.test","/Home"];
// WebView 밖 실행에서만 나는 콘솔 에러는 무시(앱인토스 관례 — toss visual-smoke 템플릿 계승)
const IGNORED_CONSOLE = [/SafeAreaInsets/i, /granite/i, /apps-in-toss/i];

for (const route of ROUTES) {
  test(`smoke: ${route} 렌더링과 콘솔 에러 없음`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !IGNORED_CONSOLE.some((re) => re.test(msg.text()))) errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.goto(route);
    await expect(page.locator('body')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
