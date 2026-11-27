import React from "react";
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
// App·usePlans를 mocks.ts보다 먼저 import한다 — mocks.ts는 import되는 순간 react-router-dom 목
// (useNavigate/useLocation 스텁)을 등록하므로, 그 뒤에 import한 App·FloatingTabBar는 실제 라우터를 못 본다.
// 이 테스트는 실제 라우팅(탭 이동·replace)을 검증하므로 라우터는 실물이어야 한다.
import { usePlans } from "@/state/PlansContext";
import App from "@/App";
import { mockTds, mockAppsInToss } from "@/__tests__/__helpers__/mocks";

mockTds();
mockAppsInToss();

// 화면 컴포넌트는 스텁으로 — 라우팅·Provider·탭바 배선만 본다. 스텁은 탭바를 렌더하지 않는다.
vi.mock("@/pages/Home", () => ({
  default: () => React.createElement("div", { "data-testid": "page-home" }, "홈화면"),
}));
vi.mock("@/pages/Result", () => ({
  default: () => {
    const { plans } = usePlans();
    return React.createElement("div", { "data-testid": "page-result" }, `결과화면 ${plans.length}`);
  },
}));
vi.mock("@/pages/Calendar", () => ({
  default: () => {
    const { plans } = usePlans();
    return React.createElement("div", { "data-testid": "page-calendar" }, `달력화면 ${plans.length}`);
  },
}));

let nav: ReturnType<typeof useNavigate>;
let loc: ReturnType<typeof useLocation>;
function Probe() {
  nav = useNavigate();
  loc = useLocation();
  return null;
}

function renderApp(entries: string[], index?: number) {
  return render(
    React.createElement(
      MemoryRouter,
      { initialEntries: entries, initialIndex: index ?? entries.length - 1 },
      React.createElement(App),
      React.createElement(Probe),
    ),
  );
}

const tabs = () => screen.getAllByRole("tab");
const selected = () => tabs().filter((t) => t.getAttribute("aria-selected") === "true").map((t) => t.getAttribute("aria-label"));

beforeEach(() => {
  window.localStorage.clear();
});

describe("라우팅 연결 + 전역 Provider 배선(App.tsx)", () => {
  it("AC-1[P0]: '/', '/result', '/calendar'가 각 화면을 렌더한다", () => {
    const home = renderApp(["/"]);
    expect(screen.getByTestId("page-home")).toHaveTextContent("홈화면");
    expect(screen.queryByTestId("page-result")).toBeNull();
    home.unmount();

    const result = renderApp(["/result"]);
    expect(screen.getByTestId("page-result")).toBeInTheDocument();
    expect(screen.queryByTestId("page-home")).toBeNull();
    result.unmount();

    renderApp(["/calendar"]);
    expect(screen.getByTestId("page-calendar")).toBeInTheDocument();
    expect(screen.queryByTestId("page-result")).toBeNull();
  });

  it("AC-1[P0]: 알 수 없는 경로는 '/'로 replace 이동한다(히스토리에 남지 않음)", async () => {
    // 직전 항목은 정의된 경로여야 한다('/start' 같은 미정의 경로는 그 자체로 다시 '/'로 리다이렉트된다)
    renderApp(["/calendar", "/xyz"]);
    expect(loc.pathname).toBe("/");
    expect(screen.getByTestId("page-home")).toBeInTheDocument();
    // replace였다면 뒤로 가면 '/calendar' — push였다면 '/xyz'로 돌아가 다시 '/'가 된다
    await act(async () => {
      nav(-1);
    });
    await waitFor(() => expect(loc.pathname).toBe("/calendar"));
    expect(screen.getByTestId("page-calendar")).toBeInTheDocument();
  });

  it("AC-2[P0]: PlansProvider가 세 라우트 모두를 감싼다(usePlans가 던지지 않음)", () => {
    window.localStorage.setItem(
      "lbp:plans",
      JSON.stringify({ version: 1, plans: [{ id: "a", name: "추석", leaveDates: ["2026-09-25"], createdAt: 1 }] }),
    );
    const r = renderApp(["/result"]);
    expect(screen.getByTestId("page-result")).toHaveTextContent("결과화면 1");
    r.unmount();
    renderApp(["/calendar"]);
    expect(screen.getByTestId("page-calendar")).toHaveTextContent("달력화면 1");
  });

  it("AC-3[P0]: 탭은 2개(홈·계획)이고 '/'에서는 홈이 활성이다", () => {
    renderApp(["/"]);
    expect(tabs().map((t) => t.getAttribute("aria-label"))).toEqual(["홈", "계획"]);
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    expect(selected()).toEqual(["홈"]);
  });

  it("AC-3[P0]: '/result'에서도 홈이 활성이고 '/calendar'에서는 계획이 활성이다", () => {
    const r = renderApp(["/result"]);
    expect(selected()).toEqual(["홈"]);
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    r.unmount();
    renderApp(["/calendar"]);
    expect(selected()).toEqual(["계획"]);
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
  });

  it("AC-3: 탭을 누르면 '/calendar'와 '/'로 이동하고 탭바는 하나만 유지된다", () => {
    renderApp(["/"]);
    fireEvent.click(screen.getByRole("tab", { name: "계획" }));
    expect(loc.pathname).toBe("/calendar");
    expect(screen.getByTestId("page-calendar")).toBeInTheDocument();
    expect(selected()).toEqual(["계획"]);
    fireEvent.click(screen.getByRole("tab", { name: "홈" }));
    expect(loc.pathname).toBe("/");
    expect(selected()).toEqual(["홈"]);
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
  });

  it("AC-3: 화면 파일은 FloatingTabBar를 직접 렌더하지 않는다", () => {
    for (const f of ["Home", "Result", "Calendar"]) {
      const src = fs.readFileSync(path.resolve(__dirname, `../pages/${f}.tsx`), "utf8");
      expect(src).not.toMatch(/FloatingTabBar/);
    }
    const app = fs.readFileSync(path.resolve(__dirname, "../App.tsx"), "utf8");
    expect(app.match(/<FloatingTabBar/g)).toHaveLength(1);
  });

  it("AC-4: App은 라우터·TDS Provider를 중복 래핑하지 않고 main.tsx는 PlansProvider를 모른다", () => {
    const app = fs.readFileSync(path.resolve(__dirname, "../App.tsx"), "utf8");
    expect(app).not.toMatch(/<(BrowserRouter|MemoryRouter|HashRouter|TDSMobileAITProvider)/);
    expect(app.match(/<PlansProvider/g)).toHaveLength(1);
    const main = fs.readFileSync(path.resolve(__dirname, "../main.tsx"), "utf8");
    expect(main).not.toMatch(/PlansProvider/);
    expect(main).toMatch(/TDSMobileAITProvider/);
  });
});
