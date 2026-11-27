import { StrictMode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { mockAll } from "@/__tests__/__helpers__/mocks";

vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  logImpression: vi.fn(),
}));
vi.mock("@/lib/review", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/review")>()),
  requestReviewOnce: vi.fn(),
}));

import { logImpression } from "@/lib/analytics";
import { requestReviewOnce } from "@/lib/review";
import { BridgeCards } from "@/components/BridgeCards";
import type { BridgeBlock } from "@/lib/types";

mockAll();

const block: BridgeBlock = {
  startDate: "2026-09-22",
  endDate: "2026-09-27",
  totalDays: 6,
  leaveCount: 2,
  leaveDates: ["2026-09-22", "2026-09-23"],
  efficiency: 3,
  holidayNames: ["추석"],
};

describe("BridgeCards", () => {
  it("StrictMode 이중 effect에서도 노출 로그·리뷰 요청은 1회", () => {
    render(
      <StrictMode>
        <MemoryRouter>
          <BridgeCards bridges={[block]} />
        </MemoryRouter>
      </StrictMode>,
    );
    expect(screen.getAllByTestId("bridge-card")).toHaveLength(1);
    expect(logImpression).toHaveBeenCalledTimes(1);
    expect(requestReviewOnce).toHaveBeenCalledTimes(1);
  });

  it("결과가 없으면 노출 로그·리뷰 요청을 보내지 않는다", () => {
    render(
      <MemoryRouter>
        <BridgeCards bridges={[]} />
      </MemoryRouter>,
    );
    expect(logImpression).not.toHaveBeenCalled();
    expect(requestReviewOnce).not.toHaveBeenCalled();
  });
});
