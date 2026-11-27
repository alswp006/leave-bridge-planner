import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { PlannerInput } from "@/lib/types";
import { getToday } from "@/lib/date";
import { loadInput, parsePlannerInput } from "@/lib/storage/inputStorage";

export type ResultInputState =
  | { status: "loading" }
  | { status: "redirect" }
  | { status: "ready"; input: PlannerInput };

/** 오늘 이후 마감일만 쓸 수 있다 — 지난 마감일은 계산할 창이 없다 */
function usable(input: PlannerInput | null): PlannerInput | null {
  if (!input) return null;
  return input.deadline > getToday() ? input : null;
}

function readStateInput(state: unknown): PlannerInput | null {
  if (typeof state !== "object" || state === null) return null;
  return usable(parsePlannerInput((state as { input?: unknown }).input));
}

/**
 * 결과 화면 입력 — location.state.input 우선, 없으면 lbp:input(loadInput) 복원.
 * 둘 다 없거나 무효면 홈으로 replace 이동한다. 저장소에는 쓰지 않는다.
 */
export function useResultInput(): ResultInputState {
  const navigate = useNavigate();
  const location = useLocation();
  const stateInput = useMemo(() => readStateInput(location.state), [location.state]);
  const [restored, setRestored] = useState<{ done: boolean; input: PlannerInput | null }>({
    done: false,
    input: null,
  });
  const redirected = useRef(false);

  useEffect(() => {
    if (stateInput) return;
    // 저장값 복원은 한 틱 뒤에 — 그 사이 첫 화면은 로딩 상태다(광고 없음)
    const timer = setTimeout(() => {
      setRestored({ done: true, input: usable(loadInput()) });
    }, 0);
    return () => clearTimeout(timer);
  }, [stateInput]);

  const redirect = !stateInput && restored.done && restored.input === null;
  useEffect(() => {
    if (!redirect || redirected.current) return;
    redirected.current = true;
    navigate("/", { replace: true });
  }, [redirect, navigate]);

  if (stateInput) return { status: "ready", input: stateInput };
  if (!restored.done) return { status: "loading" };
  if (restored.input) return { status: "ready", input: restored.input };
  return { status: "redirect" };
}
