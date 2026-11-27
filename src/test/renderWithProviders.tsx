import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import type { RenderResult } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { InitialEntry } from "react-router-dom";
import { PlansProvider } from "@/state/PlansContext";

/** MemoryRouter + PlansProvider로 감싸 렌더한다. initialEntries 항목은 { pathname, state }도 받는다 */
export function renderWithProviders(
  ui: ReactElement,
  options: { initialEntries?: InitialEntry[] } = {},
): RenderResult {
  return render(
    <MemoryRouter initialEntries={options.initialEntries ?? ["/"]}>
      <PlansProvider>{ui}</PlansProvider>
    </MemoryRouter>,
  );
}
