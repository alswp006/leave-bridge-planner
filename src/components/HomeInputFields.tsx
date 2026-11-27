import type { FocusEvent, KeyboardEvent, RefObject } from "react";
import { Chip, ChipItem, Paragraph, Spacing, TextField } from "@toss/tds-mobile";
import type { ISODate } from "@/lib/types";
import type { DeadlineChip } from "@/lib/inputForm";

export type HomeInputFieldsProps = {
  leaveDays: string;
  wageDisplay: string;
  deadline: ISODate;
  chips: DeadlineChip[];
  leaveError?: string;
  wageError?: string;
  leaveRef: RefObject<HTMLInputElement>;
  wageRef: RefObject<HTMLInputElement>;
  onChangeLeaveDays: (raw: string) => void;
  onChangeWage: (raw: string) => void;
  onSelectDeadline: (deadline: ISODate) => void;
  /** 일 통상임금 칸에서 Enter — 제출과 같다 */
  onEnter: () => void;
};

function centerOnFocus(e: FocusEvent<HTMLInputElement>) {
  try {
    e.currentTarget.scrollIntoView?.({ block: "center" });
  } catch {
    /* 스크롤 보정 실패는 무시 */
  }
}

/** 연차 입력 섹션 — 남은 연차, 일 통상임금, 사용 기한 Chip */
export function HomeInputFields({
  leaveDays,
  wageDisplay,
  deadline,
  chips,
  leaveError,
  wageError,
  leaveRef,
  wageRef,
  onChangeLeaveDays,
  onChangeWage,
  onSelectDeadline,
  onEnter,
}: HomeInputFieldsProps) {
  return (
    <>
      <Paragraph.Text typography="t4">연차 입력</Paragraph.Text>
      <Spacing size={12} />
      <div style={{ margin: "0 -20px" }}>
      <TextField
        ref={leaveRef}
        variant="box"
        label="남은 연차(일)"
        labelOption="sustain"
        placeholder="예: 5"
        inputMode="numeric"
        enterKeyHint="next"
        value={leaveDays}
        onChange={(e) => onChangeLeaveDays(e.target.value)}
        onFocus={centerOnFocus}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") wageRef.current?.focus();
        }}
        hasError={!!leaveError}
        help={leaveError}
      />
      <Spacing size={4} />
      <TextField
        ref={wageRef}
        variant="box"
        label="일 통상임금(원, 선택)"
        labelOption="sustain"
        placeholder="예: 100,000"
        inputMode="numeric"
        enterKeyHint="done"
        value={wageDisplay}
        onChange={(e) => onChangeWage(e.target.value)}
        onFocus={centerOnFocus}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") onEnter();
        }}
        hasError={!!wageError}
        help={wageError ?? "모르면 비워도 돼요 (연차수당 추정에만 쓰여요)"}
      />
      </div>
      <Spacing size={20} />
      <Paragraph.Text typography="t6" color="var(--adaptiveGrey600)">
        연차 사용 기한
      </Paragraph.Text>
      <Spacing size={8} />
      <div style={{ margin: "0 -20px" }}>
      <Chip kind="select">
        {chips.map((chip) => (
          <ChipItem
            key={chip.label}
            selected={deadline === chip.deadline}
            disabled={chip.disabled}
            onClick={() => onSelectDeadline(chip.deadline)}
          >
            {chip.label}
          </ChipItem>
        ))}
      </Chip>
      </div>
      <Spacing size={32} />
    </>
  );
}
