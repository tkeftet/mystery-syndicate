import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { colors, radii, spacing, typography, shadows } from "../theme";
import { Icon } from "../components/ui/Icon";
import { GradientButton } from "../components/ui/GradientButton";
import { DifficultyPips, Pill, StatusPill } from "../components/ui/Badge";
import { SectionLabel } from "../components/ui/SectionLabel";
import { Stars } from "../components/game/CaseModals";
import { addDays, dailyCaseId, dateKey, getDailyCase, getStoryCase, parseDateKey } from "../game/cases";
import { ARCS } from "../game/story";
import { currentChapter } from "../game/storyProgress";
import { tx } from "../game/text";
import { liveStreak, usePlayer } from "../game/player.store";
import type { CaseProgress } from "../game/types";
import { useLang } from "../i18n/useLang";
import type { RootStackParamList } from "../navigation/types";

const ARCHIVE_DAYS = 14;
const DIFF_KEY = ["", "difficulty.easy", "difficulty.medium", "difficulty.hard"] as const;

function useMidnightCountdown() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((midnight.getTime() - now.getTime()) / 60000));
  return { label: `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`, today: dateKey(now) };
}

function statusOf(p?: CaseProgress): "new" | "progress" | "solved" | "failed" {
  if (!p) return "new";
  if (p.result) return p.result.solved ? "solved" : "failed";
  return p.caught.length || p.mistakes || p.hintsUsed ? "progress" : "new";
}

export function HomeScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { label: countdown, today } = useMidnightCountdown();
  const { name, coins, hints, streak, lastDailyDate, progress } = usePlayer();

  const todayCase = getDailyCase(today);
  const todayProg = progress[todayCase.id];
  const todayStatus = statusOf(todayProg);
  const streakNow = liveStreak(streak, lastDailyDate);
  const chapter = currentChapter(progress);
  const open = (caseId: string) => nav.navigate("Case", { caseId });

  const dateLabel = parseDateKey(today).toLocaleDateString(lang, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const statusPill = {
    new: { label: t("home.statusNew"), color: colors.amber },
    progress: { label: t("home.statusInProgress"), color: colors.blue },
    solved: { label: t("home.statusSolved"), color: colors.green },
    failed: { label: t("home.statusFailed"), color: colors.coral },
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing[8] }}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>{dateLabel}</Text>
            <Text style={styles.greeting}>{t("home.greeting", { name: name || t("home.defaultName") })}</Text>
          </View>
          <View style={styles.chip}>
            <Icon name="coin" size={15} color={colors.amber} />
            <Text style={styles.chipText} allowFontScaling={false}>
              {coins}
            </Text>
          </View>
          <View style={styles.chip}>
            <Icon name="hint" size={15} color={colors.amber} />
            <Text style={styles.chipText} allowFontScaling={false}>
              {hints}
            </Text>
          </View>
        </View>

        {/* Streak */}
        <View style={styles.streakRow}>
          <Icon name="streak" size={22} color={streakNow > 0 ? colors.amber : colors.text.faint} />
          <Text style={styles.streakValue}>{streakNow}</Text>
          <Text style={styles.streakLabel}>{t("home.streak")}</Text>
          <View style={styles.week}>
            {Array.from({ length: 7 }).map((_, i) => {
              const key = addDays(today, i - 6);
              const r = progress[dailyCaseId(key)]?.result;
              return (
                <View
                  key={key}
                  style={[
                    styles.weekDot,
                    r && { backgroundColor: r.solved ? colors.amber : colors.coral },
                    key === today && styles.weekDotToday,
                  ]}
                />
              );
            })}
          </View>
        </View>

        {/* Today's case */}
        <View style={[styles.hero, shadows.hero]}>
          <View style={styles.heroTop}>
            <Text style={styles.heroKicker}>{t("home.todayCase")}</Text>
            <StatusPill label={statusPill[todayStatus].label} color={statusPill[todayStatus].color} />
          </View>
          <Text style={styles.heroTitle}>{tx(todayCase.title, lang)}</Text>
          <Text style={styles.heroSetting}>{tx(todayCase.setting, lang)}</Text>
          <View style={styles.heroMeta}>
            <Pill label={t(`crime.${todayCase.crime}`)} icon={todayCase.crime === "murder" ? "knife" : "cash"} />
            <DifficultyPips level={todayCase.difficulty} total={3} label={t(DIFF_KEY[todayCase.difficulty])} />
          </View>
          {todayProg?.result ? (
            <View style={styles.heroDone}>
              {todayProg.result.solved && <Stars count={todayProg.result.stars} size={22} />}
              <Text style={styles.countdown}>{t("home.nextCaseIn", { time: countdown })}</Text>
              <GradientButton variant="outline" label={t("home.review")} onPress={() => open(todayCase.id)} />
            </View>
          ) : (
            <GradientButton
              label={todayStatus === "progress" ? t("home.resume") : t("home.play")}
              icon="search"
              onPress={() => open(todayCase.id)}
              style={{ marginTop: spacing[4] }}
            />
          )}
          <Text style={styles.weekdayNote}>{t("home.weekday")}</Text>
        </View>

        {/* Story */}
        {chapter && (
          <>
            <SectionLabel style={{ marginTop: spacing[6] }}>{t("home.story")}</SectionLabel>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.storyCard}
              onPress={() =>
                chapter.state === "available"
                  ? open(getStoryCase(ARCS[chapter.arcIndex].id, chapter.chapter).id)
                  : nav.navigate("Tabs", { screen: "StoryTab" })
              }
            >
              <Icon name="book" size={26} color={colors.amber} />
              <View style={{ flex: 1 }}>
                <Text style={styles.storyArc}>
                  {tx(ARCS[chapter.arcIndex].title, lang)} · {t("story.chapter", { n: chapter.chapter + 1 })}
                </Text>
                <Text style={styles.storyTitle}>{tx(ARCS[chapter.arcIndex].chapters[chapter.chapter].title, lang)}</Text>
                <Text style={styles.storyState}>
                  {chapter.state === "available"
                    ? t("story.play")
                    : chapter.state === "tomorrow"
                      ? t("story.lockedTomorrow")
                      : t("story.lockedPrev")}
                </Text>
              </View>
              <Icon name="forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>
          </>
        )}

        {/* Archive */}
        <SectionLabel style={{ marginTop: spacing[6] }}>{t("home.archive")}</SectionLabel>
        <Text style={styles.archiveHint}>{t("home.archiveHint")}</Text>
        <View style={styles.archive}>
          {Array.from({ length: ARCHIVE_DAYS }).map((_, i) => {
            const key = addDays(today, -(i + 1));
            const c = getDailyCase(key);
            const p = progress[c.id];
            const st = statusOf(p);
            return (
              <TouchableOpacity key={key} style={styles.archiveRow} onPress={() => open(c.id)} activeOpacity={0.75}>
                <Text style={styles.archiveDate}>
                  {parseDateKey(key).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" })}
                </Text>
                <Text style={styles.archiveTitle} numberOfLines={1}>
                  {tx(c.title, lang)}
                </Text>
                {p?.result?.solved ? (
                  <Stars count={p.result.stars} size={13} />
                ) : st === "failed" ? (
                  <Icon name="closeCircle" size={16} color={colors.coral} />
                ) : st === "progress" ? (
                  <Icon name="clock" size={16} color={colors.blue} />
                ) : (
                  <DifficultyPips level={c.difficulty} total={3} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.howTo} onPress={() => nav.navigate("Onboarding", { replay: true })}>
          <Icon name="help" size={18} color={colors.text.muted} />
          <Text style={styles.howToText}>{t("home.howToPlay")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  header: { flexDirection: "row", alignItems: "center", gap: spacing[2], padding: spacing[5], paddingBottom: spacing[3] },
  kicker: {
    fontFamily: typography.families.mono,
    fontSize: 10,
    letterSpacing: 1.4,
    color: colors.text.muted,
    textTransform: "uppercase",
  },
  greeting: { fontFamily: typography.families.display, fontSize: typography.sizes.xl, color: colors.text.primary, marginTop: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  chipText: { fontFamily: typography.families.monoBold, fontSize: typography.sizes.sm, color: colors.text.primary, flexShrink: 0 },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginHorizontal: spacing[5],
    marginBottom: spacing[4],
  },
  streakValue: { fontFamily: typography.families.display, fontSize: typography.sizes.xl, color: colors.text.primary },
  streakLabel: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.label, letterSpacing: 1.2 },
  week: { flexDirection: "row", gap: 6, marginStart: "auto" },
  weekDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.bg.tertiary },
  weekDotToday: { borderWidth: 1.5, borderColor: colors.amberLight },
  hero: {
    marginHorizontal: spacing[5],
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border.amber,
    padding: spacing[5],
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroKicker: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, letterSpacing: 2, color: colors.amber, textTransform: "uppercase" },
  heroTitle: { fontFamily: typography.families.display, fontSize: typography.sizes["2xl"], color: colors.text.primary, marginTop: spacing[3], lineHeight: 36 },
  heroSetting: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.secondary, marginTop: 4 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: spacing[4], marginTop: spacing[4] },
  heroDone: { marginTop: spacing[4], gap: spacing[3], alignItems: "flex-start" },
  countdown: { fontFamily: typography.families.mono, fontSize: typography.sizes.sm, color: colors.text.soft },
  weekdayNote: { fontFamily: typography.families.body, fontSize: typography.sizes.xs, color: colors.text.muted, marginTop: spacing[3] },
  storyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    marginHorizontal: spacing[5],
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing[4],
  },
  storyArc: { fontFamily: typography.families.mono, fontSize: 10, letterSpacing: 1, color: colors.text.label, textTransform: "uppercase" },
  storyTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.md, color: colors.text.primary, marginTop: 2 },
  storyState: { fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.amber, marginTop: 2 },
  archiveHint: { fontFamily: typography.families.body, fontSize: typography.sizes.xs, color: colors.text.muted, marginHorizontal: spacing[5], marginTop: -spacing[2], marginBottom: spacing[3] },
  archive: {
    marginHorizontal: spacing[5],
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: "hidden",
  },
  archiveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    minHeight: 50,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  archiveDate: { width: 92, fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.secondary },
  archiveTitle: { flex: 1, fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.primary },
  howTo: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing[2], padding: spacing[5] },
  howToText: { fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.muted },
});
