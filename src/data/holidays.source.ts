import type { HolidayYearData } from "@/lib/types";

/**
 * 공식 원문 대조본 — holidays.ts(번들)와 날짜·이름·대체 여부가 정확히 같아야 한다.
 * 출처: 「관공서의 공휴일에 관한 규정」 · 한국천문연구원 특일 정보(월력요항).
 *
 * 이 파일은 번들 값을 import하지 않고 따로 적는다. 같은 값을 두 번 옮겨 적어 한쪽 오타를 잡는 게이트다.
 *
 * TODO(Open Question): 작성 시점에 한국천문연구원 특일 정보 페이지를 직접 열어 보지 못했다.
 *   아래 값은 규정(고정일·대체공휴일 규칙)과 음력 환산 결과를 옮긴 것이고, 원문 스냅샷으로 교체·대조가 필요하다.
 *   원문을 확인하면 이 TODO를 지운다. 확인 전에는 "원문 일치"로 간주하지 않는다.
 * TODO(Open Question): 2026-07-17 제헌절 지정 여부 미확인 — 넣지 않음.
 * TODO(Open Question): 5월 1일 근로자의 날은 관공서 공휴일 규정 대상이 아니라 넣지 않음.
 */
export const HOLIDAY_SOURCE: HolidayYearData[] = [
  {
    year: 2026,
    holidays: [
      { date: "2026-01-01", name: "신정", isSubstitute: false },
      { date: "2026-02-16", name: "설날 연휴", isSubstitute: false },
      { date: "2026-02-17", name: "설날", isSubstitute: false },
      { date: "2026-02-18", name: "설날 연휴", isSubstitute: false },
      { date: "2026-03-01", name: "삼일절", isSubstitute: false },
      { date: "2026-03-02", name: "대체공휴일(삼일절)", isSubstitute: true },
      { date: "2026-05-05", name: "어린이날", isSubstitute: false },
      { date: "2026-05-24", name: "부처님오신날", isSubstitute: false },
      { date: "2026-05-25", name: "대체공휴일(부처님오신날)", isSubstitute: true },
      { date: "2026-06-03", name: "전국동시지방선거일", isSubstitute: false },
      { date: "2026-06-06", name: "현충일", isSubstitute: false },
      { date: "2026-08-15", name: "광복절", isSubstitute: false },
      { date: "2026-08-17", name: "대체공휴일(광복절)", isSubstitute: true },
      { date: "2026-09-24", name: "추석 연휴", isSubstitute: false },
      { date: "2026-09-25", name: "추석", isSubstitute: false },
      { date: "2026-09-26", name: "추석 연휴", isSubstitute: false },
      { date: "2026-10-03", name: "개천절", isSubstitute: false },
      { date: "2026-10-05", name: "대체공휴일(개천절)", isSubstitute: true },
      { date: "2026-10-09", name: "한글날", isSubstitute: false },
      { date: "2026-12-25", name: "성탄절", isSubstitute: false },
    ],
  },
  {
    year: 2027,
    holidays: [
      { date: "2027-01-01", name: "신정", isSubstitute: false },
      { date: "2027-02-06", name: "설날 연휴", isSubstitute: false },
      { date: "2027-02-07", name: "설날", isSubstitute: false },
      { date: "2027-02-08", name: "설날 연휴", isSubstitute: false },
      { date: "2027-02-09", name: "대체공휴일(설날)", isSubstitute: true },
      { date: "2027-03-01", name: "삼일절", isSubstitute: false },
      { date: "2027-05-05", name: "어린이날", isSubstitute: false },
      { date: "2027-05-13", name: "부처님오신날", isSubstitute: false },
      { date: "2027-06-06", name: "현충일", isSubstitute: false },
      { date: "2027-08-15", name: "광복절", isSubstitute: false },
      { date: "2027-08-16", name: "대체공휴일(광복절)", isSubstitute: true },
      { date: "2027-09-14", name: "추석 연휴", isSubstitute: false },
      { date: "2027-09-15", name: "추석", isSubstitute: false },
      { date: "2027-09-16", name: "추석 연휴", isSubstitute: false },
      { date: "2027-10-03", name: "개천절", isSubstitute: false },
      { date: "2027-10-04", name: "대체공휴일(개천절)", isSubstitute: true },
      { date: "2027-10-09", name: "한글날", isSubstitute: false },
      { date: "2027-10-11", name: "대체공휴일(한글날)", isSubstitute: true },
      { date: "2027-12-25", name: "성탄절", isSubstitute: false },
      { date: "2027-12-27", name: "대체공휴일(성탄절)", isSubstitute: true },
    ],
  },
];
