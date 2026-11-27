import { useRef, useState } from "react";
import { generateHapticFeedback } from "@apps-in-toss/web-framework";
import type { ISODate, PlannerInput } from "@/lib/types";
import { getToday } from "@/lib/date";
import {
  deriveDeadlineChips,
  filterNumericInput,
  formatThousands,
  validateHomeForm,
  type DeadlineChip,
  type FormError,
} from "@/lib/inputForm";
import { submitHome } from "@/lib/homeSubmit";
import { loadInput } from "@/lib/storage/inputStorage";

/** SDK는 WebView 밖에서 throw하므로 가드한다(흰 화면 방지). */
export function fireHaptic(type: "tickWeak" | "success"): void {
  try {
    Promise.resolve(generateHapticFeedback({ type })).catch(() => {});
  } catch {
    /* WebView 밖에서는 무시 */
  }
}

type Initial = { leaveDays: string; dailyWage: string; deadline: ISODate; chips: DeadlineChip[] };

function readInitial(): Initial {
  const today = getToday();
  let stored: PlannerInput | null = null;
  try {
    stored = loadInput();
  } catch {
    stored = null;
  }
  const { chips, selected } = deriveDeadlineChips(today, stored?.deadline ?? null);
  return {
    leaveDays: stored ? String(stored.leaveDays) : "",
    dailyWage: stored && stored.dailyWage !== null ? formatThousands(String(stored.dailyWage)) : "",
    deadline: selected,
    chips,
  };
}

/** 홈 입력 폼 상태 — 저장값 복원, 입력 필터, 제출 후에만 보이는 에러 */
export function useHomeForm() {
  const [initial] = useState(readInitial);
  const [leaveDays, setLeaveDays] = useState(initial.leaveDays);
  const [wageDisplay, setWageDisplay] = useState(initial.dailyWage);
  const [deadline, setDeadline] = useState<ISODate>(initial.deadline);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState({ leave: false, wage: false });
  const leaveRef = useRef<HTMLInputElement>(null);
  const wageRef = useRef<HTMLInputElement>(null);

  // 천 단위 콤마는 표시용이다 — 검증·저장에는 숫자만 쓴다
  const wageRaw = wageDisplay.replace(/,/g, "");
  const errors: FormError[] = validateHomeForm({ leaveDays, dailyWage: wageRaw });
  // 값을 넣은 칸은 바로, 그 밖의 칸은 제출 뒤에 에러를 보인다
  const leaveError = errors.find((e) => e.field === "leaveDays" && (submitted || touched.leave))?.message;
  const wageError = errors.find((e) => e.field === "dailyWage" && (submitted || touched.wage))?.message;

  const changeLeaveDays = (raw: string) => {
    setTouched((t) => ({ ...t, leave: true }));
    setLeaveDays(filterNumericInput(raw));
  };
  const changeWage = (raw: string) => {
    setTouched((t) => ({ ...t, wage: true }));
    setWageDisplay(formatThousands(filterNumericInput(raw)));
  };

  const selectDeadline = (next: ISODate) => {
    if (next !== deadline) fireHaptic("tickWeak");
    setDeadline(next);
  };

  /** 검증 통과 시 저장된 입력을 돌려준다. 실패하면 첫 에러 칸에 포커스하고 null */
  const submit = (): PlannerInput | null => {
    setSubmitted(true);
    const result = submitHome({ leaveDays, dailyWage: wageRaw, deadline });
    if (result.ok) return result.input;
    const first = result.errors[0];
    (first?.field === "dailyWage" ? wageRef : leaveRef).current?.focus();
    return null;
  };

  return {
    chips: initial.chips,
    leaveDays,
    wageDisplay,
    deadline,
    leaveError,
    wageError,
    leaveRef,
    wageRef,
    changeLeaveDays,
    changeWage,
    selectDeadline,
    submit,
  };
}
