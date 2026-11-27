import type { ISODate } from "@/lib/types";

/**
 * 날짜 유틸 — 전부 로컬 날짜 컴포넌트(년·월·일)로 계산한다.
 * toISOString/UTC 변환은 쓰지 않는다(자정 전후로 날짜가 하루 밀린다).
 */

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

let clock: (() => Date) | null = null;

/** 테스트용 시계 주입. null이면 실제 시계로 되돌린다. */
export function __setClock(fn: (() => Date) | null): void {
  clock = fn;
}

function pad(n: number, width: number): string {
  let s = String(n);
  while (s.length < width) s = "0" + s;
  return s;
}

/** 로컬 Date → YYYY-MM-DD */
function toISO(date: Date): ISODate {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** 정상 ISO 날짜면 로컬 정오 Date, 아니면 null (정오 기준이라 DST 경계에도 안전) */
function toLocalDate(iso: string): Date | null {
  const m = ISO_PATTERN.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d, 12, 0, 0, 0);
  // new Date는 2월 30일을 3월 2일로 넘기므로 되읽어 확인한다
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

/** 'YYYY-MM-DD' 형식이고 실제로 존재하는 날짜면 그대로, 아니면 null. 예외를 던지지 않는다. */
export function parseISODate(raw: unknown): ISODate | null {
  if (typeof raw !== "string") return null;
  return toLocalDate(raw) ? raw : null;
}

/** 오늘(로컬) 날짜 */
export function getToday(): ISODate {
  return toISO(clock ? clock() : new Date());
}

function mustParse(iso: ISODate): Date {
  const date = toLocalDate(iso);
  if (!date) throw new RangeError(`invalid ISO date: ${iso}`);
  return date;
}

/** 날짜에 n일을 더한다(음수 가능) */
export function addDays(iso: ISODate, n: number): ISODate {
  const date = mustParse(iso);
  date.setDate(date.getDate() + n);
  return toISO(date);
}

/** to - from 일수 */
export function diffDays(from: ISODate, to: ISODate): number {
  const a = mustParse(from);
  const b = mustParse(to);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

/** 요일 인덱스: 일 0 · 월 1 … 토 6 */
export function weekdayIndex(iso: ISODate): number {
  return mustParse(iso).getDay();
}

/** 토·일 여부 */
export function isWeekend(iso: ISODate): boolean {
  const w = weekdayIndex(iso);
  return w === 0 || w === 6;
}
