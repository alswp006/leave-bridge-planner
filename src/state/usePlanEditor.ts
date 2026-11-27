import { useCallback, useEffect, useRef, useState } from "react";
import { useDialog, useToast } from "@toss/tds-mobile";
import { useLocation, useNavigate } from "react-router-dom";
import type { ISODate, LeavePlan, LeavePlanDraft } from "@/lib/types";
import { getToday, parseISODate } from "@/lib/date";
import { HOLIDAY_MAP } from "@/lib/holidays";
import { defaultPlanName, draftStartMonth } from "@/lib/calendarSummary";
import type { MonthKey } from "@/lib/calendarSummary";
import { usePlans } from "@/state/PlansContext";
import { useDateSelection } from "@/state/useDateSelection";
import type { DateSelection } from "@/state/useDateSelection";

const TOAST_SAVED = "계획을 저장했어요";
const TOAST_REMOVED = "삭제했어요";

export type PlanEditor = {
  name: string;
  setName: (name: string) => void;
  selection: DateSelection;
  /** 달력이 보여 주는 달 */
  viewMonth: MonthKey;
  setViewMonth: (month: MonthKey) => void;
  /** 편집 중인 저장된 계획의 id. 새 계획이면 null */
  editingId: string | null;
  /** 저장된 계획을 편집 대상으로 불러온다 */
  startEdit: (plan: LeavePlan) => void;
  /** 편집·입력 중인 내용을 비운다 */
  resetForm: () => void;
  /** 날짜를 토글하고, 고를 수 없는 날이면 이유를 Toast로 보여준다 */
  toggleDate: (date: ISODate) => void;
  save: () => void;
  /** 확인 창을 거쳐 편집 중인 계획을 삭제한다 */
  confirmRemove: () => Promise<void>;
};

/** location.state는 어디서든 올 수 있으니 모양을 확인하고 쓸 수 있는 부분만 받는다 */
function readDraft(state: unknown): LeavePlanDraft | undefined {
  if (typeof state !== "object" || state === null) return undefined;
  const draft = (state as { draft?: unknown }).draft;
  if (typeof draft !== "object" || draft === null) return undefined;
  const { name, leaveDates } = draft as { name?: unknown; leaveDates?: unknown };
  const dates: ISODate[] = [];
  if (Array.isArray(leaveDates)) {
    for (const d of leaveDates) {
      const iso = parseISODate(d);
      if (iso) dates.push(iso);
    }
  }
  return { name: typeof name === "string" ? name : "", leaveDates: dates };
}

/** /calendar 편집 상태 — 초안 적용, 이름·선택일·달, 저장·삭제와 그 결과 Toast */
export function usePlanEditor(): PlanEditor {
  const location = useLocation();
  const navigate = useNavigate();
  const { openToast } = useToast();
  const { openConfirm } = useDialog();
  const { plans, skippedCount, add, update, remove } = usePlans();
  const today = getToday();

  // 진입할 때의 초안을 한 번만 읽는다 — 이후 렌더에서 다시 적용하지 않는다
  const [draft] = useState(() => readDraft(location.state));
  const hadState = useRef(location.state != null);

  const [name, setName] = useState(() => draft?.name ?? "");
  const [viewMonth, setViewMonth] = useState<MonthKey>(() => draftStartMonth(draft, today));
  const [editingId, setEditingId] = useState<string | null>(null);

  const selection = useDateSelection({
    today,
    holidays: HOLIDAY_MAP,
    plans,
    excludeId: editingId ?? undefined,
    initial: draft?.leaveDates,
  });
  const { replace: replaceSelection, toggle } = selection;

  // 초안을 적용했으면 state를 비운다(새로고침·뒤로가기에서 다시 적용되지 않게)
  const clearedRef = useRef(false);
  const pathname = location.pathname;
  useEffect(() => {
    if (clearedRef.current) return;
    clearedRef.current = true;
    if (hadState.current) navigate(pathname, { replace: true, state: null });
  }, [navigate, pathname]);

  // 깨진 계획을 건너뛰었다면 진입 1회당 한 번만 알린다
  const skipToastedRef = useRef(false);
  useEffect(() => {
    if (skipToastedRef.current || skippedCount <= 0) return;
    skipToastedRef.current = true;
    openToast(`저장된 계획 중 ${skippedCount}개를 불러오지 못해 제외했어요`);
  }, [skippedCount, openToast]);

  const resetForm = useCallback(() => {
    setName("");
    setEditingId(null);
    replaceSelection([]);
  }, [replaceSelection]);

  const startEdit = useCallback(
    (plan: LeavePlan) => {
      setEditingId(plan.id);
      setName(plan.name);
      replaceSelection(plan.leaveDates);
      setViewMonth(draftStartMonth({ name: plan.name, leaveDates: plan.leaveDates }, today));
    },
    [replaceSelection, today],
  );

  const toggleDate = useCallback(
    (date: ISODate) => {
      const message = toggle(date);
      if (message) openToast(message);
    },
    [toggle, openToast],
  );

  const save = useCallback(() => {
    const planDraft: LeavePlanDraft = {
      name: name.trim() === "" ? defaultPlanName(plans) : name,
      leaveDates: selection.selected,
    };
    const result = editingId ? update(editingId, planDraft) : add(planDraft);
    if (!result.ok) {
      // 실패하면 폼은 그대로 둔다 — 반환된 문구를 가공하지 않고 보여준다
      openToast(result.error);
      return;
    }
    openToast(TOAST_SAVED);
    resetForm();
  }, [name, plans, selection.selected, editingId, add, update, openToast, resetForm]);

  const confirmRemove = useCallback(async () => {
    if (!editingId) return;
    const targetName = plans.find((p) => p.id === editingId)?.name ?? name;
    const confirmed = await openConfirm({
      title: `'${targetName}' 계획을 삭제할까요?`,
      confirmButton: "삭제하기",
      cancelButton: "닫기",
    });
    if (!confirmed) return;
    const result = remove(editingId);
    if (!result.ok) {
      openToast(result.error);
      return;
    }
    openToast(TOAST_REMOVED);
    resetForm();
  }, [editingId, plans, name, openConfirm, remove, openToast, resetForm]);

  return {
    name,
    setName,
    selection,
    viewMonth,
    setViewMonth,
    editingId,
    startEdit,
    resetForm,
    toggleDate,
    save,
    confirmRemove,
  };
}
