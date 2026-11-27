import { describe, it, expect, vi } from "vitest";
import { safeShare, safeLogImpression, safeRequestReviewOnce } from "@/lib/native";
import { shareApp } from "@/lib/share";
import { logImpression } from "@/lib/analytics";
import { requestReviewOnce } from "@/lib/review";

vi.mock("@/lib/share", () => ({ shareApp: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ logImpression: vi.fn() }));
vi.mock("@/lib/review", () => ({ requestReviewOnce: vi.fn() }));

describe("native 래퍼", () => {
  it("safeShare는 성공하면 true, 예외·거부면 false", async () => {
    await expect(safeShare({ message: "m" })).resolves.toBe(true);
    vi.mocked(shareApp).mockImplementationOnce(() => {
      throw new Error("x");
    });
    await expect(safeShare({ message: "m" })).resolves.toBe(false);
    vi.mocked(shareApp).mockRejectedValueOnce(new Error("x"));
    await expect(safeShare({ message: "m" })).resolves.toBe(false);
  });

  it("로그·리뷰 래퍼는 서로 독립이고 throw하지 않는다", () => {
    vi.mocked(logImpression).mockImplementationOnce(() => {
      throw new Error("x");
    });
    expect(() => safeLogImpression("a")).not.toThrow();
    safeRequestReviewOnce();
    expect(requestReviewOnce).toHaveBeenCalledTimes(1);
  });
});
