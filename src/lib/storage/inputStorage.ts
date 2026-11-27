import type { PlannerInput, StoredInput } from "@/lib/types";
import { parseISODate } from "@/lib/date";
import { STORAGE_VERSION, safeGet, safeSet } from "@/lib/storage/safeStorage";

const INPUT_KEY = "lbp:input";

function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

function isIntInRange(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}

/** 입력 3필드 검증. 하나라도 어긋나면 null */
export function parsePlannerInput(raw: unknown): PlannerInput | null {
  if (!isRecord(raw)) return null;
  const { leaveDays, dailyWage, deadline } = raw;
  if (!isIntInRange(leaveDays, 1, 30)) return null;
  if (dailyWage !== null && !isIntInRange(dailyWage, 1, 1000000)) return null;
  const date = parseISODate(deadline);
  if (!date) return null;
  return { leaveDays, dailyWage: dailyWage as number | null, deadline: date };
}

/** 저장 객체 검증. version이 없으면 v0(메모리에서만 v1로 본다), 1이면 v1, 그 외는 null */
export function parseStoredInput(raw: unknown): PlannerInput | null {
  if (!isRecord(raw)) return null;
  if (Object.prototype.hasOwnProperty.call(raw, "version") && raw.version !== STORAGE_VERSION) return null;
  return parsePlannerInput(raw);
}

/** 저장된 입력 읽기. 읽는 동안 쓰기·삭제는 하지 않는다 */
export function loadInput(): PlannerInput | null {
  const text = safeGet(INPUT_KEY);
  if (text === null) return null;
  try {
    return parseStoredInput(JSON.parse(text));
  } catch {
    return null;
  }
}

/** 입력 저장. 이전 값의 알 수 없는 키는 잇지 않고 예외도 던지지 않는다 */
export function saveInput(input: PlannerInput): void {
  try {
    const stored: StoredInput = {
      version: STORAGE_VERSION,
      leaveDays: input.leaveDays,
      dailyWage: input.dailyWage,
      deadline: input.deadline,
    };
    safeSet(INPUT_KEY, JSON.stringify(stored));
  } catch {
    // 직렬화 실패도 삼킨다
  }
}
