import React from "react";
import { I18nManager, StyleSheet } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../../theme";
import { getCurrentLanguage, isRTLLanguage } from "../../i18n";

/**
 * Centralized UI icon component. Maps internal semantic names to vector icons
 * from @expo/vector-icons so functional icons (badges, buttons, status, tabs)
 * render identically across OS/devices instead of relying on emoji glyphs.
 *
 * Add new UI icons here rather than using raw emoji in screens.
 */

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];
type MaterialName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

type IconEntry =
  | { lib: "ion"; icon: IoniconName }
  | { lib: "material"; icon: MaterialName };

export const ICONS = {
  streak: { lib: "ion", icon: "flame" },
  trophy: { lib: "ion", icon: "trophy" },
  search: { lib: "material", icon: "magnify" },
  user: { lib: "ion", icon: "person" },
  coin: { lib: "material", icon: "cash-multiple" },
  star: { lib: "ion", icon: "star" },
  checkCircle: { lib: "ion", icon: "checkmark-circle" },
  closeCircle: { lib: "ion", icon: "close-circle" },
  hint: { lib: "ion", icon: "bulb" },
  lock: { lib: "ion", icon: "lock-closed" },
  home: { lib: "ion", icon: "home" },
  shop: { lib: "ion", icon: "cart" },
  back: { lib: "ion", icon: "chevron-back" },
  forward: { lib: "ion", icon: "chevron-forward" },
  clock: { lib: "ion", icon: "time" },
  target: { lib: "ion", icon: "locate" },
  medal: { lib: "ion", icon: "medal" },
  warning: { lib: "ion", icon: "warning" },
  scales: { lib: "material", icon: "scale-balance" },
  chat: { lib: "ion", icon: "chatbubbles" },
  calendar: { lib: "ion", icon: "calendar" },
  play: { lib: "ion", icon: "play" },
  // extra UI icons used across screens
  check: { lib: "ion", icon: "checkmark" },
  close: { lib: "ion", icon: "close" },
  arrowRight: { lib: "ion", icon: "arrow-forward" },
  bolt: { lib: "ion", icon: "flash" },
  people: { lib: "ion", icon: "people" },
  moon: { lib: "ion", icon: "moon" },
  sparkles: { lib: "ion", icon: "sparkles" },
  folder: { lib: "ion", icon: "folder-open" },
  tag: { lib: "ion", icon: "pricetag" },
  // category icons (crime types, ranks, avatars, titles)
  crown: { lib: "material", icon: "crown" },
  incognito: { lib: "material", icon: "incognito" },
  brain: { lib: "material", icon: "brain" },
  ghost: { lib: "material", icon: "ghost" },
  knife: { lib: "material", icon: "knife" },
  cash: { lib: "material", icon: "cash" },
  bomb: { lib: "material", icon: "bomb" },
  masks: { lib: "material", icon: "drama-masks" },
  menu: { lib: "ion", icon: "menu" },
  globe: { lib: "ion", icon: "globe-outline" },
  // game / settings
  book: { lib: "ion", icon: "book" },
  link: { lib: "ion", icon: "git-compare" },
  document: { lib: "ion", icon: "document-text" },
  fingerprint: { lib: "material", icon: "fingerprint" },
  phone: { lib: "ion", icon: "phone-portrait" },
  quote: { lib: "material", icon: "format-quote-open" },
  video: { lib: "ion", icon: "videocam" },
  edit: { lib: "ion", icon: "create-outline" },
  bell: { lib: "ion", icon: "notifications" },
  shield: { lib: "ion", icon: "shield-checkmark" },
  trash: { lib: "ion", icon: "trash-outline" },
  help: { lib: "ion", icon: "help-circle" },
  open: { lib: "ion", icon: "open-outline" },
  starOutline: { lib: "ion", icon: "star-outline" },
} satisfies Record<string, IconEntry>;

export type IconName = keyof typeof ICONS;

// Directional icons that must mirror horizontally in RTL layouts so back/forward
// affordances point the right way. Media-style icons (e.g. play) intentionally
// stay put. Never pass a custom `transform` to these names — the flip owns it.
const AUTO_FLIP: ReadonlySet<IconName> = new Set<IconName>([
  "back",
  "forward",
  "arrowRight",
]);

const flipStyle = StyleSheet.create({
  mirror: { transform: [{ scaleX: -1 }] },
});

/**
 * Whether the UI is currently right-to-left.
 *
 * `I18nManager.isRTL` alone is NOT reliable: verified on an Arabic build where
 * the native layout had fully mirrored (rows reversed, tab order flipped, text
 * right-aligned) while `I18nManager.isRTL` still read `false` in JS — so every
 * back/forward chevron kept pointing the LTR way against a mirrored screen.
 * The `scaleX: -1` flip itself was proven correct; only this gate was wrong.
 *
 * The selected language is the authoritative signal — it is what drove the
 * `forceRTL` call in the first place — so consult it too and treat either as
 * RTL. Read at render time so a language switch is picked up on next paint.
 */
function isRtlActive(): boolean {
  if (I18nManager.isRTL) return true;
  try {
    return isRTLLanguage(getCurrentLanguage());
  } catch {
    return false;
  }
}

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  style?: React.ComponentProps<typeof Ionicons>["style"];
}

export function Icon({ name, size = 20, color = colors.text.primary, style }: Props) {
  const entry = ICONS[name];
  const mergedStyle =
    isRtlActive() && AUTO_FLIP.has(name)
      ? [flipStyle.mirror, style]
      : style;
  if (entry.lib === "material") {
    return (
      <MaterialCommunityIcons
        name={entry.icon}
        size={size}
        color={color}
        style={mergedStyle}
      />
    );
  }
  return <Ionicons name={entry.icon} size={size} color={color} style={mergedStyle} />;
}
