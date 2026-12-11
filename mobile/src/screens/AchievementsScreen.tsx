import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { colors, radii, spacing, typography } from "../theme";
import { Icon } from "../components/ui/Icon";
import { ProgressBar } from "../components/ui/ProgressBar";
import { ACHIEVEMENTS, levelForXp } from "../game/catalog";
import { completedArcs, usePlayer } from "../game/player.store";
import type { RootScreenProps } from "../navigation/types";

export function AchievementsScreen({ navigation }: RootScreenProps<"Achievements">) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { stats, bestStreak, xp, progress, achievements } = usePlayer();
  const ctx = { stats, bestStreak, level: levelForXp(xp), arcsCompleted: completedArcs(progress) };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back} accessibilityLabel={t("common.back")}>
          <Icon name="back" size={22} color={colors.text.primary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>{t("achievements.title")}</Text>
          <Text style={styles.summary}>
            {t("achievements.summary", { count: achievements.length, total: ACHIEVEMENTS.length })}
          </Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing[5], gap: spacing[3] }}>
        {ACHIEVEMENTS.map((a) => {
          const unlocked = achievements.includes(a.id);
          const value = Math.min(a.value(ctx), a.target);
          return (
            <View key={a.id} style={[styles.card, unlocked && styles.cardUnlocked]}>
              <View style={[styles.icon, unlocked && styles.iconUnlocked]}>
                <Icon name={a.icon} size={22} color={unlocked ? colors.amber : colors.text.faint} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name}>{t(`achievements.items.${a.id}.name` as any)}</Text>
                <Text style={styles.desc}>{t(`achievements.items.${a.id}.desc` as any)}</Text>
                {!unlocked && a.target > 1 && (
                  <View style={{ gap: 4, marginTop: 2 }}>
                    <ProgressBar progress={value / a.target} height={5} />
                    <Text style={styles.meta}>{t("achievements.progress", { count: value, target: a.target })}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.meta, unlocked && { color: colors.green }]}>
                {unlocked ? t("achievements.unlocked") : t("achievements.reward", { count: a.reward })}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  header: { flexDirection: "row", alignItems: "center", gap: spacing[3], paddingHorizontal: spacing[4], paddingVertical: spacing[3] },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: typography.families.display, fontSize: typography.sizes.xl, color: colors.text.primary },
  summary: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.secondary },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing[4],
  },
  cardUnlocked: { borderColor: colors.border.amber },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.bg.tertiary, alignItems: "center", justifyContent: "center" },
  iconUnlocked: { backgroundColor: colors.amberGlow },
  name: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: colors.text.primary },
  desc: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.secondary },
  meta: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.muted },
});
