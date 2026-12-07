// @vitest-environment jsdom
import { BotAvatar, BotAvatarActivityProvider } from "@rakazo/ui-web";
import { act } from "react";
import type { Root } from "react-dom/client";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { webLogoAvatarActivity } from "./logo-avatar-activity";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  webLogoAvatarActivity.clear();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  webLogoAvatarActivity.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("renders the original avatar for a legacy bot while its call is active", async () => {
  const subscribe = vi.spyOn(webLogoAvatarActivity, "subscribe");
  webLogoAvatarActivity.hydrate("call", {
    threadId: "thread-a",
    cursor: 0,
    botId: "bot-a",
    run: { id: "run-a", botId: "bot-a", status: "running", trigger: "user" },
  });
  await act(async () =>
    root.render(
      <BotAvatarActivityProvider source={webLogoAvatarActivity}>
        <BotAvatar identity="bot-a" color="#10B981" avatarSet="rakazo" status="running" />
      </BotAvatarActivityProvider>,
    ),
  );
  expect(container.querySelector(".rakazo-organic-avatar")).not.toBeNull();
  expect(container.querySelector(".rakazo-logo-avatar")).toBeNull();
  expect(subscribe).not.toHaveBeenCalled();
});
