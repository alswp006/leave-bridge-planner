import { Spacing } from "@toss/tds-mobile";
import { useNavigate } from "react-router-dom";
import { ScreenScaffold } from "@/components/ScreenScaffold";
import { SubmitFooter } from "@/components/SubmitFooter";
import { DdayCard } from "@/components/DdayCard";
import { HomeInputFields } from "@/components/HomeInputFields";
import { fireHaptic, useHomeForm } from "@/state/useHomeForm";
import type { ResultRouteState } from "@/lib/types";

/** 홈 — 다음 연휴 D-day + 연차 입력. 진입 화면이라 광고·다이얼로그·location.state 읽기가 없다. */
export default function Home() {
  const navigate = useNavigate();
  const form = useHomeForm();

  const submit = () => {
    const input = form.submit();
    if (!input) return;
    const state: ResultRouteState = { input };
    navigate("/result", { state });
  };

  const submitByEnter = () => {
    fireHaptic("success");
    submit();
  };

  return (
    <ScreenScaffold bottom={<SubmitFooter label="추천 조합 보기" onClick={submit} />}>
      <DdayCard />
      <Spacing size={24} />
      <HomeInputFields
        leaveDays={form.leaveDays}
        wageDisplay={form.wageDisplay}
        deadline={form.deadline}
        chips={form.chips}
        leaveError={form.leaveError}
        wageError={form.wageError}
        leaveRef={form.leaveRef}
        wageRef={form.wageRef}
        onChangeLeaveDays={form.changeLeaveDays}
        onChangeWage={form.changeWage}
        onSelectDeadline={form.selectDeadline}
        onEnter={submitByEnter}
      />
    </ScreenScaffold>
  );
}
