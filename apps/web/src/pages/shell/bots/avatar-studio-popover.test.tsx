// @vitest-environment jsdom

import type { BotAvatarSet } from "@rakazo/contracts";
import type { ReactNode } from "react";
import { act, useState } from "react";
import type { Root } from "react-dom/client";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@lingui/react/macro", () => ({
  Trans: ({ children }: { children: ReactNode }) => children,
}));

import { AvatarStudioPopover } from "./avatar-studio-popover";

let container: HTMLDivElement;
let root: Root;
const changed = vi.fn<(value: string, avatarSet?: BotAvatarSet) => void>();

function Harness({ value: initial }: { value: string }) {
  const [value, setValue] = useState(initial);
  return (
    <AvatarStudioPopover
      value={value}
      identity="sample-bot"
      onChange={(next) => {
        changed(next);
        setValue(next);
      }}
    />
  );
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as typeof window.matchMedia;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  changed.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});
function button(name: string) {
  const found = [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (node) => node.getAttribute("aria-label") === name || node.textContent === name,
  );
  if (!found) throw new Error(`Missing button ${name}`);
  return found;
}
async function click(name: string) {
  await act(async () => button(name).click());
}
async function render(value: string) {
  await act(async () => root.render(<Harness value={value} />));
}

describe("original bot appearance", () => {
  it("opens an old logo avatar with its original shape and color controls", async () => {
    await render("#10B981");
    await click("Customize bot avatar");
    expect(document.querySelector(".rakazo-organic-avatar")).not.toBeNull();
    expect(document.querySelector('[aria-label="Icon set"]')).toBeNull();
    expect(button("wedge")).toBeDefined();
    expect(changed).not.toHaveBeenCalled();
  });
  it("keeps a photo assigned before the upgrade", async () => {
    const photo = "data:image/png;base64,abc";
    await render(photo);
    await click("Customize bot avatar");
    expect(document.querySelector(`img[src="${photo}"]`)).not.toBeNull();
    expect(changed).not.toHaveBeenCalled();
  });
  it("keeps the chosen shape while changing colour", async () => {
    await render("#8B5CF6::shape_2");
    await click("Customize bot avatar");
    await click("Color #00C972");
    expect(changed).toHaveBeenLastCalledWith("#00C972::shape_2");
  });
});
