import { mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../../../", import.meta.url);
const path = (name: string) => fileURLToPath(new URL(name, root));
const sources = "packages/ui-tokens/assets/app-icons";

const variants = (await readdir(path(sources)))
  .filter((file) => file.endsWith(".png"))
  .map((file) => ({ id: file.slice(0, -4), square: path(`${sources}/${file}`) }));
const icons = [{ id: "default", square: path("apps/mobile/assets/icon.png") }, ...variants];

for (const dir of [
  "apps/desktop/assets/app-icons",
  "apps/exact/assets/app-icons",
  "apps/mobile/assets/app-icons",
]) {
  await mkdir(path(dir), { recursive: true });
}
for (const { id, square } of icons) {
  if (id === "default") {
    await sharp(square).resize(256).png().toFile(path("apps/desktop/assets/app-icons/default.png"));
  }
  // iPhone home screen icons top out at 60pt @3x, so 180px is the largest any device draws.
  await sharp(square)
    .resize(180)
    .png()
    .toFile(path(`apps/mobile/assets/app-icons/${id}.png`));
  // Exact's iOS build takes 1024px alternates and generates the device sizes.
  if (id !== "default") {
    await sharp(square)
      .resize(1024)
      .png({ palette: true, colours: 256, dither: 0 })
      .toFile(path(`apps/exact/assets/app-icons/${id}.png`));
  }
}
