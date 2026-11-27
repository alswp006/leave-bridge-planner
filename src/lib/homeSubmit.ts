import type { ISODate, PlannerInput } from "@/lib/types";
import { saveInput } from "@/lib/storage/inputStorage";
import { validateHomeForm, type FormError } from "@/lib/inputForm";

export type HomeSubmitResult =
  | { ok: true; input: PlannerInput; errors: [] }
  | { ok: false; input: null; errors: FormError[] };

/** 검증 후 저장한다. 저장 실패는 삼키고 ok:true를 돌려준다 */
export function submitHome(form: { leaveDays: string; dailyWage: string; deadline: ISODate }): HomeSubmitResult {
  const errors = validateHomeForm(form);
  if (errors.length > 0) return { ok: false, input: null, errors };

  const input: PlannerInput = {
    leaveDays: Number(form.leaveDays),
    dailyWage: form.dailyWage === "" ? null : Number(form.dailyWage),
    deadline: form.deadline,
  };
  try {
    saveInput(input);
  } catch {
    // 저장 실패해도 계산은 계속한다
  }
  return { ok: true, input, errors: [] };
}
