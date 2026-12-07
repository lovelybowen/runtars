import { requireOptionalNativeModule } from "expo-modules-core";
import { beforeEach, expect, it, vi } from "vitest";
import { restorePrimaryAppIcon } from "./app-icon";

vi.mock("expo-modules-core", () => ({ requireOptionalNativeModule: vi.fn() }));

const current = vi.fn();
const set = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireOptionalNativeModule).mockReturnValue({ current, set });
});

it("restores an alternate icon and leaves the primary icon alone on the next activation", async () => {
  current.mockResolvedValueOnce("AppIcon-cap").mockResolvedValueOnce(null);
  await restorePrimaryAppIcon();
  await restorePrimaryAppIcon();
  expect(set).toHaveBeenCalledExactlyOnceWith(null);
});

it("retries on a later activation after iOS refuses the reset", async () => {
  current.mockResolvedValue("AppIcon-cap");
  set.mockRejectedValueOnce(new Error("inactive"));
  await expect(restorePrimaryAppIcon()).rejects.toThrow("inactive");
  await restorePrimaryAppIcon();
  expect(set.mock.calls).toEqual([[null], [null]]);
});
