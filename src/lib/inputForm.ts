import type { ISODate } from "@/lib/types";

export type FormError = {
  field: "leaveDays" | "dailyWage";
  code: "R1" | "I1" | "R2" | "I2";
  message: string;
};

export type DeadlineChip = { label: "올해 말" | "내년 말"; deadline: ISODate; disabled: boolean };

const MSG_R1 = "남은 연차는 1~30일 사이로 입력해주세요";
const MSG_I1 = "남은 연차는 정수로 입력해주세요";
const MSG_R2 = "일 통상임금은 1원~1,000,000원 사이로 입력해주세요";
const MSG_I2 = "일 통상임금은 정수로 입력해주세요";

/** 0-9 . - 만 남긴다 */
export function filterNumericInput(raw: string): string {
  return raw.replace(/[^0-9.-]/g, "");
}

/** 순수 digit 문자열에만 천 단위 콤마를 문자열로 삽입한다 */
export function formatThousands(raw: string): string {
  if (!/^\d+$/.test(raw)) return raw;
  return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function parseIntInRange(raw: string, min: number, max: number): boolean {
  if (!/^\d+$/.test(raw)) return false;
  const digits = raw.replace(/^0+/, "");
  if (digits.length > 7) return false;
  const n = Number(digits || "0");
  return n >= min && n <= max;
}

/** 필터된 값을 받아 R1 → I1 → R2 → I2 순서로 검증한다 */
export function validateHomeForm(form: { leaveDays: string; dailyWage: string }): FormError[] {
  const errors: FormError[] = [];

  const { leaveDays, dailyWage } = form;
  if (!/\d/.test(leaveDays)) {
    errors.push({ field: "leaveDays", code: "R1", message: MSG_R1 });
  } else if (leaveDays.includes(".")) {
    errors.push({ field: "leaveDays", code: "I1", message: MSG_I1 });
  } else if (!parseIntInRange(leaveDays, 1, 30)) {
    errors.push({ field: "leaveDays", code: "R1", message: MSG_R1 });
  }

  if (dailyWage !== "") {
    if (!/\d/.test(dailyWage)) {
      errors.push({ field: "dailyWage", code: "R2", message: MSG_R2 });
    } else if (dailyWage.includes(".")) {
      errors.push({ field: "dailyWage", code: "I2", message: MSG_I2 });
    } else if (!parseIntInRange(dailyWage, 1, 1000000)) {
      errors.push({ field: "dailyWage", code: "R2", message: MSG_R2 });
    }
  }

  return errors;
}

/** 기한 Chip 도출. today는 YYYY-MM-DD */
export function deriveDeadlineChips(
  today: ISODate,
  storedDeadline: ISODate | null,
): { chips: DeadlineChip[]; selected: ISODate } {
  const year = Number(today.slice(0, 4));
  const thisEnd = `${year}-12-31`;
  const nextEnd = `${year + 1}-12-31`;
  const chips: DeadlineChip[] = [
    { label: "올해 말", deadline: thisEnd, disabled: today >= thisEnd },
    { label: "내년 말", deadline: nextEnd, disabled: false },
  ];
  const stored = chips.find((c) => !c.disabled && c.deadline === storedDeadline);
  const fallback = chips.find((c) => !c.disabled) ?? chips[1];
  return { chips, selected: (stored ?? fallback).deadline };
}
