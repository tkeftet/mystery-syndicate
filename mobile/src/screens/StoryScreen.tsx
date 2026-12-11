import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { colors, radii, spacing, typography } from "../theme";
import { Icon } from "../components/ui/Icon";
import { ScreenHeader } from "../components/ui/ScreenHeader";
import { SegmentedProgress } from "../components/ui/ProgressBar";
import { Stars } from "../components/game/CaseModals";
import { storyCaseId } from "../game/cases";
import { ARCS } from "../game/story";
import { chapterState, type ChapterState } from "../game/storyProgress";
import { tx } from "../game/text";
import { usePlayer } from "../game/player.store";
import { useLang } from "../i18n/useLang";
import type { RootStackParamList } from "../navigation/types";

export function StoryScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const progress = usePlayer((s) => s.progress);

  const stateLabel: Record<Exclude<ChapterState, "done" | "available">, string> = {
    tomorrow: t("story.lockedTomorrow"),
    locked: t("story.lockedPrev"),
    arcLocked: t("story.lockedArc"),
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing[8] }}>
        <ScreenHeader kicker={t("story.subtitle")} title={t("story.title")} />
        {ARCS.map((arc, ai) => {
          const states = arc.chapters.map((_, ci) => chapterState(progress, ai, ci));
          const done = states.filter((s) => s === "done").length;
          return (
            <View key={arc.id} style={styles.arc}>
              <Text style={styles.arcKicker}>{tx(arc.subtitle, lang)}</Text>
              <Text style={styles.arcTitle}>{tx(arc.title, lang)}</Text>
              <Text style={styles.arcDesc}>{tx(arc.description, lang)}</Text>
              <SegmentedProgress filled={done} total={arc.chapters.length} style={{ marginTop: spacing[3] }} />
              <Text style={styles.arcProgress}>
                {done === arc.chapters.length
                  ? t("story.complete")
                  : t("story.progress", { done, total: arc.chapters.length })}
              </Text>
              <View style={{ gap: spacing[2], marginTop: spacing[3] }}>
                {arc.chapters.map((ch, ci) => {
                  const state = states[ci];
                  const id = storyCaseId(arc.id, ci);
                  const result = progress[id]?.result;
                  const playable = state === "done" || state === "available";
                  return (
                    <TouchableOpacity
                      key={id}
                      disabled={!playable}
                      onPress={() => nav.navigate("Case", { caseId: id })}
                      activeOpacity={0.75}
                      style={[styles.chapter, state === "available" && styles.chapterAvailable, !playable && styles.chapterLocked]}
                    >
                      <View style={[styles.num, state === "available" && styles.numActive]}>
                        {state === "done" ? (
                          <Icon name="check" size={16} color={colors.green} />
                        ) : playable ? (
                          <Text style={styles.numText}>{ci + 1}</Text>
                        ) : (
                          <Icon name="lock" size={14} color={colors.text.faint} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.chKicker}>{t("story.chapter", { n: ci + 1 })}</Text>
                        <Text style={styles.chTitle}>{tx(ch.title, lang)}</Text>
                        {!playable && <Text style={styles.chState}>{stateLabel[state as keyof typeof stateLabel]}</Text>}
                      </View>
                      {result?.solved ? (
                        <Stars count={result.stars} size={13} />
                      ) : result ? (
                        <Icon name="closeCircle" size={16} color={colors.coral} />
                      ) : state === "available" ? (
                        <Icon name="play" size={18} color={colors.amber} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  arc: {
    marginHorizontal: spacing[5],
    marginBottom: spacing[5],
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing[5],
  },
  arcKicker: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, letterSpacing: 2, color: colors.amber, textTransform: "uppercase" },
  arcTitle: { fontFamily: typography.families.display, fontSize: typography.sizes["2xl"], color: colors.text.primary, marginTop: 4 },
  arcDesc: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.soft, marginTop: spacing[2], lineHeight: 20 },
  arcProgress: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.secondary, marginTop: spacing[2] },
  chapter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.bg.tertiary,
    borderRadius: radii.md,
    padding: spacing[3],
    minHeight: 60,
  },
  chapterAvailable: { borderWidth: 1, borderColor: colors.amber },
  chapterLocked: { opacity: 0.55 },
  num: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg.secondary,
  },
  numActive: { backgroundColor: colors.amberGlow },
  numText: { fontFamily: typography.families.monoBold, fontSize: typography.sizes.sm, color: colors.amberLight },
  chKicker: { fontFamily: typography.families.mono, fontSize: 9.5, letterSpacing: 1, color: colors.text.label, textTransform: "uppercase" },
  chTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: colors.text.primary },
  chState: { fontFamily: typography.families.body, fontSize: typography.sizes.xs, color: colors.text.muted, marginTop: 2 },
});
