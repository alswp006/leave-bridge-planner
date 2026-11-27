import type { HolidayYearData } from "@/lib/types";

/**
 * 번들 공휴일 데이터 (2026·2027). 연 1회 개발자가 수정해 재배포한다. localStorage를 쓰지 않는다.
 *
 * 기준: 「관공서의 공휴일에 관한 규정」(대체공휴일 포함) · 한국천문연구원 특일 정보.
 * 이 파일의 값은 holidays.source.ts(원문 대조본)와 holidays.verify.test.ts로 일치를 검사한다.
 * 한쪽만 고치면 테스트가 실패한다 — 반드시 두 파일을 원문과 함께 고친다.
 *
 * TODO(Open Question): 이 값은 작성 시점에 한국천문연구원 특일 정보 페이지를 직접 열어
 *   대조하지 못했다(네트워크 접근 불가). 배포 전에 사람이 원문과 한 건씩 대조해야 한다.
 * TODO(Open Question): 2026-07-17 제헌절의 공휴일 지정 여부를 확인하지 못해 넣지 않았다.
 * TODO(Open Question): 5월 1일 근로자의 날은 「관공서의 공휴일에 관한 규정」 대상이 아니라 넣지 않았다.
 *   민간 사업장 쉬는 날 적용 여부는 SPEC Open Question 6번과 함께 확인한다.
 */
export const HOLIDAY_DATA: HolidayYearData[] = [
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
