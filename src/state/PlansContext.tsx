import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { LeavePlan, LeavePlanDraft } from "@/lib/types";
import { loadPlans, readPlans } from "@/lib/storage/plansRead";
import { addPlan, deletePlan, updatePlan } from "@/lib/storage/plansWrite";
import type { WriteResult } from "@/lib/storage/plansWrite";

export type PlansContextValue = {
  plans: LeavePlan[];
  skippedCount: number;
  reload: () => void;
  add: (draft: LeavePlanDraft) => WriteResult;
  update: (id: string, draft: LeavePlanDraft) => WriteResult;
  remove: (id: string) => WriteResult;
};

const PlansContext = createContext<PlansContextValue | null>(null);

export function PlansProvider({ children }: { children: ReactNode }) {
  // 마운트 시 한 번만 읽는다(읽는 동안 쓰기·삭제는 없다)
  const [state, setState] = useState(() => readPlans());

  const reload = useCallback(() => {
    setState(readPlans());
  }, []);

  // 쓰기 성공 시에만 목록을 다시 읽는다. 쓰기는 깨진 항목을 걸러 저장하므로 skippedCount는 0이 된다
  const afterWrite = useCallback((result: WriteResult): WriteResult => {
    if (result.ok) setState({ plans: loadPlans(), skippedCount: 0 });
    return result;
  }, []);

  const add = useCallback((draft: LeavePlanDraft) => afterWrite(addPlan(draft)), [afterWrite]);
  const update = useCallback(
    (id: string, draft: LeavePlanDraft) => afterWrite(updatePlan(id, draft)),
    [afterWrite],
  );
  const remove = useCallback((id: string) => afterWrite(deletePlan(id)), [afterWrite]);

  const value = useMemo<PlansContextValue>(
    () => ({ plans: state.plans, skippedCount: state.skippedCount, reload, add, update, remove }),
    [state, reload, add, update, remove],
  );

  return <PlansContext.Provider value={value}>{children}</PlansContext.Provider>;
}

export function usePlans(): PlansContextValue {
  const ctx = useContext(PlansContext);
  if (!ctx) throw new Error("usePlans는 PlansProvider 안에서만 쓸 수 있어요");
  return ctx;
}
