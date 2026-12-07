import { expect, test } from "@playwright/test";
import {
  captureScreenshot,
  completeOnboarding,
  openUserSettings,
  signup,
} from "../helpers/helpers";

test("general preferences show only the supported appearance controls", async ({
  page,
}, testInfo) => {
  await signup(page, `bot-style-${Date.now()}@rakazo.test`, "password12", "Tester");
  await completeOnboarding(page);
  const settings = await openUserSettings(page);
  await expect(settings.getByText("Appearance", { exact: true })).toBeVisible();
  await expect(settings.getByTestId("bot-style-select")).toHaveCount(0);
  await expect(settings.getByTestId("app-icon-select")).toHaveCount(0);
  await captureScreenshot(page, testInfo, "general-preferences");
});
