import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from "react-native";
import { useTranslation } from "react-i18next";
import { colors, typography, spacing, radii } from "../../theme";
import { Icon } from "./Icon";
import { AppPopup } from "./AppPopup";
import {
  SUPPORTED_LANGUAGES,
  setAppLanguage,
  getCurrentLanguage,
  type LanguageCode,
} from "../../i18n";

interface Props {
  /** "row" (default) renders an inline pill row; "labeled" adds a globe + title header above it. */
  variant?: "row" | "labeled";
  style?: StyleProp<ViewStyle>;
  /** Called after the language actually changes in-place (not when a reload is triggered). */
  onChanged?: (code: LanguageCode) => void;
  /**
   * Called instead of showing the built-in notice when the writing direction
   * changed but the app could not reload itself. Pass this when the picker is
   * rendered inside a `Modal` (e.g. AppMenu): the built-in notice would unmount
   * with its parent the moment the menu closes, so the host must own it.
   */
  onRestartRequired?: () => void;
}

/**
 * Reusable three-pill language switcher. Switching to/from Arabic flips the
 * writing direction and reloads the app; when reload isn't available (Expo Go)
 * it surfaces a themed "please restart" notice. Shared by the auth screens and
 * AppMenu.
 */
export function LanguagePicker({
  variant = "row",
  style,
  onChanged,
  onRestartRequired,
}: Props) {
  const { t } = useTranslation();
  const current = getCurrentLanguage();
  const [restartNotice, setRestartNotice] = React.useState(false);

  async function change(code: LanguageCode) {
    if (code === current) return;
    const result = await setAppLanguage(code);
    if (result === "restart-required") {
      // Render the notice rather than calling `t(...)` here: at this point the
      // language has already changed but this closure still holds the `t` from
      // the previous render, so an imperative Alert showed the message in the
      // language the user just switched AWAY from. Flipping a flag re-renders
      // first, so the copy comes out in the newly chosen language.
      if (onRestartRequired) onRestartRequired();
      else setRestartNotice(true);
    } else {
      onChanged?.(code);
    }
  }

  return (
    <View style={style}>
      <RestartNotice
        visible={restartNotice}
        onClose={() => setRestartNotice(false)}
      />
      {variant === "labeled" && (
        <View style={styles.header}>
          <Icon name="globe" size={18} color={colors.amber} />
          <Text style={styles.headerText}>{t("language.title")}</Text>
        </View>
      )}
      <View style={styles.pills}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = lang.code === current;
          return (
            <TouchableOpacity
              key={lang.code}
              style={[styles.pill, active && styles.pillActive]}
              activeOpacity={0.7}
              onPress={() => change(lang.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {lang.nativeLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/**
 * The themed "restart to finish switching direction" notice.
 *
 * Exported so a host that renders `LanguagePicker` inside a `Modal` can place
 * this OUTSIDE that modal (see AppMenu) — otherwise it unmounts along with its
 * parent and the user never sees it. Reads its copy through `t` at render time,
 * so it always speaks the language the user just chose.
 */
export function RestartNotice({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppPopup
      visible={visible}
      variant="info"
      icon="globe"
      title={t("language.title")}
      message={t("language.restartRequired")}
      buttons={[{ label: t("common.ok"), variant: "primary", onPress: onClose }]}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  headerText: {
    fontFamily: typography.families.body,
    fontSize: typography.sizes.base,
    color: colors.text.primary,
  },
  pills: {
    flexDirection: "row",
    gap: spacing[2],
  },
  pill: {
    flex: 1,
    paddingVertical: spacing[2],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: "center",
  },
  pillActive: {
    borderColor: colors.amber,
    backgroundColor: colors.bg.secondary,
  },
  pillText: {
    fontFamily: typography.families.body,
    fontSize: typography.sizes.xs,
    color: colors.text.muted,
  },
  pillTextActive: {
    color: colors.amber,
  },
});
