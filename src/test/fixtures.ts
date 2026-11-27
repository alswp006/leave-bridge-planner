// SPEC 픽스처 — 날짜(YYYY-MM-DD) → 공휴일 이름.
export const TODAY_FIX = "2026-09-21";

export const HOL_A: Record<string, string> = {
  "2026-09-24": "테스트공휴일",
  "2026-09-25": "테스트공휴일",
  "2026-09-26": "테스트공휴일",
};

export const HOL_B: Record<string, string> = {
  ...HOL_A,
  "2026-10-05": "테스트공휴일",
  "2026-10-09": "테스트공휴일",
};
