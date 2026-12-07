/** Icon names retained for installations upgrading from the alternate icon picker. */
export const APP_ICONS = [
  "default",
  "sunglasses",
  "headphones",
  "beanie",
  "cap",
  "tie",
  "bow-tie",
  "scarf",
  "flower",
  "sprout",
  "feet",
] as const;

export type AppIcon = (typeof APP_ICONS)[number];

export const DEFAULT_APP_ICON: AppIcon = "default";
