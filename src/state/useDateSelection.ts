import { useCallback, useRef, useState } from "react";
import type { ISODate, LeavePlan } from "@/lib/types";
import { isOffDay } from "@/lib/holidays";
import { findConflict } from "@/lib/storage/planValidation";

export type DateSelectionOptions = {
  today: ISODate;
  holidays: Record<ISODate, string>;
  /** 저장된 계획 전체(편집 중인 계획은 excludeId로 뺀다) */
  plans: LeavePlan[];
  excludeId?: string;
  initial?: ISODate[];
};

export type DateSelection = {
  selected: ISODate[];
  /** 날짜를 토글한다. 선택할 수 없으면 Toast용 메시지를, 됐으면 null을 돌려준다 */
  toggle: (date: ISODate) => string | null;
  /** 선택을 통째로 바꾼다(초안 적용·계획 편집 전환) */
  replace: (dates: ISODate[]) => void;
};

function normalize(dates: ISODate[]): ISODate[] {
  return [...new Set(dates)].sort();
}

/** 연차 사용일 선택 규칙 — 쉬는 날·다른 계획에 든 날은 고를 수 없다 */
export function useDateSelection(options: DateSelectionOptions): DateSelection {
  const { today, holidays, plans, excludeId, initial } = options;
  const [selected, setSelected] = useState<ISODate[]>(() => normalize(initial ?? []));
  // 같은 이벤트 안에서 연달아 불려도 최신 선택을 보도록 ref에 같은 값을 둔다
  const latest = useRef<ISODate[]>(selected);

  const commit = useCallback((next: ISODate[]) => {
    latest.current = next;
    setSelected(next);
  }, []);

  const toggle = useCallback(
    (date: ISODate): string | null => {
      if (latest.current.includes(date)) {
        commit(latest.current.filter((d) => d !== date));
        return null;
      }
      // 과거 날짜는 그리드가 disabled로 막는다 — 여기 오면 조용히 무시한다
      if (date < today) return null;
      if (isOffDay(date, holidays)) return "쉬는 날에는 연차를 쓸 수 없어요";
      const conflict = findConflict(date, plans, excludeId);
      if (conflict) return `이미 '${conflict.name}' 계획에 포함된 날이에요`;
      commit(normalize([...latest.current, date]));
      return null;
    },
    [today, holidays, plans, excludeId, commit],
  );

  const replace = useCallback((dates: ISODate[]) => commit(normalize(dates)), [commit]);

  return { selected, toggle, replace };
}
