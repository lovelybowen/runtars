import { isBotAvatarValue } from "@rakazo/contracts";
import {
  avatarEyeRects,
  avatarIdentitySeed,
  BOT_COLOR_LIST,
  botEyeTone,
  botLookWithShape,
  ORGANIC_AVATAR_EYES,
  ORGANIC_AVATAR_VIEWBOX,
  organicAvatarEyeTilt,
  organicAvatarPath,
  parseBotAvatarValue,
  resolvePersonaColorDef,
  SHIPPED_BOT_AVATAR_EYES,
  SHIPPED_BOT_AVATAR_SHAPE_KEYS,
  SHIPPED_BOT_AVATAR_SHAPE_NAMES,
  SHIPPED_BOT_AVATAR_VIEWBOX,
  shippedBotAvatarShapePath,
} from "@rakazo/core/avatar-art";
import type { Result, Sources } from "../../app.contract.d.ts";
import { reply, rpc } from "../api/client.ts";
import { avatarRequest } from "./avatar-request.prompt.ts";

type BotAvatar = Result<"newBotLook">["avatar"];

/** The same still avatar in a bot's profile, chats and groups. */
export function botAvatar(id: string, value: string, _avatarSet?: string): BotAvatar {
  const parsed = parseBotAvatarValue(value);
  const color = resolvePersonaColorDef(
    id,
    parsed.kind === "color" || parsed.kind === "shape" ? parsed.color : undefined,
  ).hex;
  const eye = botEyeTone(color);
  if (parsed.kind === "shape") {
    return {
      path: shippedBotAvatarShapePath(parsed.shapeIndex),
      frame: SHIPPED_BOT_AVATAR_VIEWBOX,
      eyes: avatarEyeRects(SHIPPED_BOT_AVATAR_EYES),
      color,
      eye,
      photo: "",
      photoUrl: "",
      tilt: 0,
      offset: 0,
    };
  }
  const seed = avatarIdentitySeed(id);
  return {
    path: organicAvatarPath(seed),
    frame: ORGANIC_AVATAR_VIEWBOX,
    eyes: avatarEyeRects(ORGANIC_AVATAR_EYES),
    color,
    eye,
    photo:
      parsed.kind === "image" &&
      !parsed.imageUrl.startsWith("/") &&
      isBotAvatarValue(parsed.imageUrl)
        ? parsed.imageUrl
        : "",
    photoUrl: parsed.kind === "image" && parsed.imageUrl.startsWith("/") ? parsed.imageUrl : "",
    tilt: organicAvatarEyeTilt(seed),
    offset: 0,
  };
}

export const NO_AVATAR: BotAvatar = {
  frame: "",
  eyes: [],
  path: "",
  color: "",
  eye: "page",
  photo: "",
  photoUrl: "",
  tilt: 0,
  offset: 0,
};

function avatarValue(color: string, shape: number): string {
  return shape < 0 ? color : botLookWithShape(color, shape);
}

export const avatarSources: Pick<
  Sources,
  "botAppearanceChoices" | "botAppearancePreview" | "botAvatarRequest" | "saveBotAppearance"
> = {
  botAppearanceChoices: ([id, value]) => {
    const selected = botAvatar(id, value);
    const parsed = parseBotAvatarValue(value);
    const colors = BOT_COLOR_LIST.map(({ id, name, hex }) => ({ id, title: name, value: hex }));
    if (!colors.some(({ value }) => value === selected.color)) {
      colors.unshift({ id: "custom", title: "Current color", value: selected.color });
    }
    return {
      color: selected.color,
      shape: parsed.kind === "shape" ? parsed.shapeIndex : -1,
      hasPhoto: parsed.kind === "image",
      colors,
    };
  },
  botAppearancePreview: ([id, color, shape]) => ({
    avatar: botAvatar(id, avatarValue(color, shape)),
    shapes: [
      { index: -1, title: "Automatic shape", avatar: botAvatar(id, color) },
      ...SHIPPED_BOT_AVATAR_SHAPE_KEYS.map((key, index) => ({
        index,
        title: SHIPPED_BOT_AVATAR_SHAPE_NAMES[key],
        avatar: botAvatar(id, avatarValue(color, index)),
      })),
    ],
  }),
  botAvatarRequest: async ([spaceId], store) => {
    const { available } = await rpc(store, "botAvatars/generation", undefined, {
      space: spaceId || undefined,
    });
    return available ? avatarRequest : "";
  },
  saveBotAppearance: ([id, spaceId, expectedColor, color, shape, photo], store) =>
    reply(async () => {
      await rpc(
        store,
        "bots/update",
        {
          botId: id,
          expectedColor,
          color: photo || avatarValue(color, shape),
        },
        { space: spaceId || undefined },
      );
    }),
};
