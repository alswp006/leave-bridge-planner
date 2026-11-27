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
