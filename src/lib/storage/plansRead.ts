import type { ISODate, LeavePlan, PlansReadResult } from "@/lib/types";
import { parseISODate } from "@/lib/date";
import { STORAGE_VERSION, safeGet } from "@/lib/storage/safeStorage";

const PLANS_KEY = "lbp:plans";
const MAX_PLANS = 20;
const NAME_MAX = 20;

/** 계획 하나 검증. 무효면 null. 날짜는 중복 제거·오름차순으로 정리한다 */
export function parseLeavePlan(raw: unknown): LeavePlan | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || r.id === "") return null;
  if (typeof r.name !== "string") return null;
  const name = r.name.trim();
  if (name.length < 1 || name.length > NAME_MAX) return null;
  if (typeof r.createdAt !== "number" || !Number.isFinite(r.createdAt)) return null;
  if (!Array.isArray(r.leaveDates) || r.leaveDates.length < 1) return null;
  const dates = new Set<ISODate>();
  for (const d of r.leaveDates) {
    const iso = parseISODate(d);
    if (!iso) return null;
    dates.add(iso);
  }
  // YYYY-MM-DD는 사전순이 곧 날짜순이다
  const leaveDates = [...dates].sort();
  return { id: r.id, name, leaveDates, createdAt: r.createdAt };
}

/** 저장된 계획 읽기. 깨진 항목은 건너뛰고 개수만 센다. 읽는 동안 쓰기·삭제는 하지 않는다 */
export function readPlans(): PlansReadResult {
  const empty: PlansReadResult = { plans: [], skippedCount: 0 };
  const text = safeGet(PLANS_KEY);
  if (text === null) return empty;

  let items: unknown[];
  try {
    const parsed: unknown = JSON.parse(text);
    if (Array.isArray(parsed)) {
      items = parsed; // v0: 최상위 배열
    } else if (
      typeof parsed === "object" &&
      parsed !== null &&
      (parsed as Record<string, unknown>).version === STORAGE_VERSION &&
      Array.isArray((parsed as Record<string, unknown>).plans)
    ) {
      items = (parsed as { plans: unknown[] }).plans;
    } else {
      return empty;
    }
  } catch {
    return empty;
  }

  const plans: LeavePlan[] = [];
  const ids = new Set<string>();
  let skippedCount = 0;
  for (const item of items) {
    if (plans.length >= MAX_PLANS) {
      skippedCount += 1;
      continue;
    }
    const plan = parseLeavePlan(item);
    if (!plan || ids.has(plan.id)) {
      skippedCount += 1;
      continue;
    }
    ids.add(plan.id);
    plans.push(plan);
  }
  return { plans, skippedCount };
}

export function loadPlans(): LeavePlan[] {
  return readPlans().plans;
}
