import type { CSSProperties } from "react";
import { Button, Paragraph, Spacing } from "@toss/tds-mobile";
import type { ISODate } from "@/lib/types";
import { addDays, getToday, isWeekend, weekdayIndex } from "@/lib/date";
import { HOLIDAY_MAP } from "@/lib/holidays";
import { MAX_MONTH, monthOf, type MonthKey } from "@/lib/calendarSummary";

const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
const CELL_HEIGHT = 48;

export type CalendarGridProps = {
  /** 표시할 달 'YYYY-MM' */
  month: MonthKey;
  selected: ISODate[];
  holidays?: Record<ISODate, string>;
  /** 날짜 셀을 탭했을 때. 선택 가능 여부는 부모(useDateSelection)가 판단한다 */
  onToggle: (date: ISODate) => void;
  onMonthChange: (month: MonthKey) => void;
};

function shiftMonth(month: MonthKey, delta: number): MonthKey {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  const year = Math.floor(index / 12);
  const mm = (index % 12) + 1;
  return `${year}-${mm < 10 ? "0" : ""}${mm}`;
}

function daysInMonth(month: MonthKey): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

function cellStyle(selected: boolean, off: boolean, past: boolean): CSSProperties {
  return {
    height: CELL_HEIGHT,
    minWidth: 0,
    border: "none",
    borderRadius: 12,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    cursor: past ? "default" : "pointer",
    background: selected ? "var(--adaptiveBlue100)" : "transparent",
    color: selected
      ? "var(--adaptiveBlue700)"
      : past
        ? "var(--adaptiveGrey400)"
        : off
          ? "var(--adaptiveGrey500)"
          : "var(--adaptiveGrey900)",
  };
}

/** 월 달력 — 표시만 맡는다. 어떤 날을 고를 수 있는지는 모르고 onToggle(date)만 부른다 */
export function CalendarGrid({
  month,
  selected,
  holidays = HOLIDAY_MAP,
  onToggle,
  onMonthChange,
}: CalendarGridProps) {
  const today = getToday();
  const [year, mm] = month.split("-").map(Number);
  const firstDate = `${month}-01`;
  const lead = weekdayIndex(firstDate);
  const total = daysInMonth(month);
  const selectedSet = new Set(selected);

  const days: ISODate[] = [];
  for (let i = 0; i < total; i++) days.push(addDays(firstDate, i));

  const canPrev = month > monthOf(today);
  const canNext = month < MAX_MONTH;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Button
          variant="weak"
          size="small"
          aria-label="이전 달"
          disabled={!canPrev}
          onClick={() => onMonthChange(shiftMonth(month, -1))}
        >
          이전
        </Button>
        <Paragraph.Text typography="t4">{`${year}년 ${mm}월`}</Paragraph.Text>
        <Button
          variant="weak"
          size="small"
          aria-label="다음 달"
          disabled={!canNext}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
        >
          다음
        </Button>
      </div>
      <Spacing size={12} />
      <div
        data-testid="calendar-grid"
        style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: 4 }}
      >
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} style={{ display: "flex", justifyContent: "center" }}>
            <Paragraph.Text typography="t7" color="var(--adaptiveGrey600)">
              {label}
            </Paragraph.Text>
          </div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} aria-hidden="true" />
        ))}
        {days.map((date) => {
          const isSelected = selectedSet.has(date);
          const holidayName = Object.prototype.hasOwnProperty.call(holidays, date) ? holidays[date] : undefined;
          const off = isWeekend(date) || holidayName !== undefined;
          const past = date < today;
          return (
            <button
              key={date}
              type="button"
              data-testid={`day-${date}`}
              aria-pressed={isSelected}
              disabled={past}
              onClick={() => onToggle(date)}
              style={cellStyle(isSelected, off, past)}
            >
              <Paragraph.Text typography="t6">{String(Number(date.slice(8)))}</Paragraph.Text>
              {holidayName !== undefined ? (
                <span
                  style={{
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Paragraph.Text typography="t7">{holidayName}</Paragraph.Text>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
