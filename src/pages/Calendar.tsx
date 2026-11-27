import { useMemo, useState } from "react";
import { Asset, Button, ListRow, Paragraph, Spacing, TextField } from "@toss/tds-mobile";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { SubmitFooter } from "@/components/SubmitFooter";
import { EmptyState } from "@/components/EmptyState";
import { CalendarGrid } from "@/components/CalendarGrid";
import { usePlans } from "@/state/PlansContext";
import { usePlanEditor } from "@/state/usePlanEditor";
import { loadInput } from "@/lib/storage/inputStorage";
import { countPlannedLeave } from "@/lib/storage/planValidation";
import { HOLIDAY_MAP } from "@/lib/holidays";
import { summarizePlan, summarizeSelection } from "@/lib/calendarSummary";

const MIN_TOUCH = 44;

/** 계획 달력 — 연차 쓸 날을 골라 이름 붙여 저장하고, 저장한 계획을 고쳐 쓰거나 지운다. 광고는 두지 않는다. */
export default function Calendar() {
  const { plans } = usePlans();
  const editor = usePlanEditor();
  const { selection, editingId } = editor;

  // 홈에서 입력한 연차 — 읽기만 하고 쓰지 않는다(없거나 깨졌으면 null)
  const [input] = useState(() => loadInput());

  const remainingLeave = useMemo(() => {
    if (!input) return null;
    const others = plans.filter((p) => p.id !== editingId);
    return input.leaveDays - countPlannedLeave(others, HOLIDAY_MAP) - selection.selected.length;
  }, [input, plans, editingId, selection.selected.length]);

  const summary =
    remainingLeave === null
      ? null
      : summarizeSelection({ selectedCount: selection.selected.length, remainingLeave });

  return (
    <ScreenScaffold bottom={<SubmitFooter label="저장하기" onClick={editor.save} />}>
      <div data-testid="selection-summary">
        {summary !== null ? (
          <Paragraph.Text typography="t5">{summary}</Paragraph.Text>
        ) : (
          <>
            <Paragraph.Text typography="t5">{`선택 ${selection.selected.length}일`}</Paragraph.Text>
            <Spacing size={4} />
            <div>
              <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
                남은 연차는 홈에서 입력하면 비교해 드려요
              </Paragraph.Text>
            </div>
          </>
        )}
      </div>
      <Spacing size={16} />

      <div style={{ minHeight: MIN_TOUCH }}>
        <CalendarGrid
          month={editor.viewMonth}
          selected={selection.selected}
          onToggle={editor.toggleDate}
          onMonthChange={editor.setViewMonth}
        />
      </div>
      <Spacing size={24} />

      <div style={{ margin: "0 -20px" }}>
      <TextField
        variant="line"
        label="계획 이름"
        labelOption="sustain"
        placeholder="예: 추석 연휴"
        value={editor.name}
        enterKeyHint="done"
        onChange={(e) => editor.setName(e.target.value)}
        onFocus={(e) => {
          // 키보드가 올라와도 입력칸이 가려지지 않게 — 지원하지 않는 환경에서는 그냥 넘어간다
          try {
            e.currentTarget.scrollIntoView?.({ block: "center", behavior: "smooth" });
          } catch {
            /* 무시 */
          }
        }}
      />
      </div>
      <Spacing size={24} />

      <Paragraph.Text typography="t4">저장된 계획</Paragraph.Text>
      <Spacing size={4} />
      {plans.length === 0 ? (
        <EmptyState
          icon={<Asset.ContentIcon name="icon-star-mono" alt="" style={{ width: 48, height: 48 }} />}
          text="저장된 계획이 없어요"
        />
      ) : (
        <div>
          {plans.map((plan) => (
            <div key={plan.id} style={{ minHeight: MIN_TOUCH, overflowWrap: "anywhere" }}>
              <ListRow
                data-testid="plan-row"
                onClick={() => editor.startEdit(plan)}
                contents={
                  <ListRow.Texts type="2RowTypeA" top={plan.name} bottom={summarizePlan(plan.leaveDates)} />
                }
              />
            </div>
          ))}
        </div>
      )}

      {editingId !== null ? (
        <>
          <Spacing size={16} />
          <Button variant="weak" display="block" size="large" onClick={() => void editor.confirmRemove()}>
            삭제
          </Button>
          <Spacing size={8} />
          <Button variant="weak" display="block" size="large" onClick={editor.resetForm}>
            편집 취소
          </Button>
        </>
      ) : null}
      <Spacing size={32} />
    </ScreenScaffold>
  );
}
