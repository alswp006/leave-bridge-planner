import type { LeavePlan, LeavePlanDraft, StoredPlans } from "@/lib/types";
import { STORAGE_VERSION } from "@/lib/storage/safeStorage";
import { readPlans } from "@/lib/storage/plansRead";
import { validateDraft } from "@/lib/storage/planValidation";

const PLANS_KEY = "lbp:plans";

export type WriteResult = { ok: true; plan?: LeavePlan } | { ok: false; error: string };

const ERR_QUOTA = "저장 공간이 부족해요. 저장된 계획을 일부 삭제해주세요";
const ERR_UNAVAILABLE = "저장소를 사용할 수 없어요. 잠시 후 다시 시도해주세요";
const ERR_NOT_FOUND = "존재하지 않는 계획이에요";

function isQuotaError(e: unknown): boolean {
  if (typeof e !== "object" || e === null) return false;
  const err = e as { name?: unknown; code?: unknown };
  return err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22 || err.code === 1014;
}

/** {version:1,plans} 전체를 쓴다. 예외는 던지지 않고 문구로 돌려준다 */
function writePlans(plans: LeavePlan[], allowQuotaMessage: boolean): { ok: true } | { ok: false; error: string } {
  try {
    const stored: StoredPlans = { version: STORAGE_VERSION, plans };
    window.localStorage.setItem(PLANS_KEY, JSON.stringify(stored));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: allowQuotaMessage && isQuotaError(e) ? ERR_QUOTA : ERR_UNAVAILABLE };
  }
}

function generateId(taken: Set<string>): string {
  let id = "";
  do {
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  } while (taken.has(id));
  return id;
}

export function addPlan(draft: LeavePlanDraft): WriteResult {
  const { plans } = readPlans();
  const checked = validateDraft(draft, plans, { mode: "add" });
  if (!checked.ok) return checked;

  const plan: LeavePlan = {
    id: generateId(new Set(plans.map((p) => p.id))),
    name: checked.normalized.name,
    leaveDates: checked.normalized.leaveDates,
    createdAt: Date.now(),
  };
  const written = writePlans([...plans, plan], true);
  return written.ok ? { ok: true, plan } : written;
}

export function updatePlan(id: string, draft: LeavePlanDraft): WriteResult {
  const { plans } = readPlans();
  const target = plans.find((p) => p.id === id);
  if (!target) return { ok: false, error: ERR_NOT_FOUND };

  const checked = validateDraft(draft, plans, { mode: "update", excludeId: id });
  if (!checked.ok) return checked;

  const plan: LeavePlan = { ...target, name: checked.normalized.name, leaveDates: checked.normalized.leaveDates };
  const written = writePlans(
    plans.map((p) => (p.id === id ? plan : p)),
    true,
  );
  return written.ok ? { ok: true, plan } : written;
}

export function deletePlan(id: string): WriteResult {
  const { plans } = readPlans();
  if (!plans.some((p) => p.id === id)) return { ok: false, error: ERR_NOT_FOUND };
  // 삭제 실패는 예외 종류와 무관하게 저장소 문구를 쓴다
  const written = writePlans(
    plans.filter((p) => p.id !== id),
    false,
  );
  return written.ok ? { ok: true } : written;
}
