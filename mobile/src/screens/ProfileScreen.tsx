import React, { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Constants from "expo-constants";
import { colors, radii, spacing, typography } from "../theme";
import { Icon, type IconName } from "../components/ui/Icon";
import { Avatar } from "../components/ui/Avatar";
import { ProgressBar } from "../components/ui/ProgressBar";
import { StatTile } from "../components/ui/StatTile";
import { SectionLabel } from "../components/ui/SectionLabel";
import { AppPopup } from "../components/ui/AppPopup";
import { LanguagePicker } from "../components/ui/LanguagePicker";
import { ACHIEVEMENTS, levelProgress, shopItem } from "../game/catalog";
import { liveStreak, usePlayer } from "../game/player.store";
import { PRIVACY_POLICY_URL, SUPPORT_EMAIL, TERMS_URL } from "../constants/links";
import { showAdPrivacyOptions } from "../services/ads";
import { disableReminders, enableReminders, remindersEnabled } from "../services/notifications";
import type { RootStackParamList } from "../navigation/types";

function Row({ icon, label, onPress, danger, right }: { icon: IconName; label: string; onPress?: () => void; danger?: boolean; right?: React.ReactNode }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress} activeOpacity={0.75}>
      <Icon name={icon} size={18} color={danger ? colors.coral : colors.text.secondary} />
      <Text style={[styles.rowText, danger && { color: colors.coral }]}>{label}</Text>
      {right ?? (onPress ? <Icon name="forward" size={16} color={colors.text.faint} /> : null)}
    </TouchableOpacity>
  );
}

export function ProfileScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const p = usePlayer();
  const { setName, resetAll } = usePlayer.getState();
  const [draft, setDraft] = useState(p.name);
  const [reminders, setReminders] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    remindersEnabled().then(setReminders);
  }, []);
  useEffect(() => setDraft(p.name), [p.name]);

  const { level, into, span } = levelProgress(p.xp);
  const played = p.stats.solved + p.stats.failed;
  const accuracy = played ? Math.round((p.stats.solved / played) * 100) : 0;
  const avatarIcon = shopItem(p.avatar)?.icon;
  const titleItem = shopItem(p.title);

  async function toggleReminders(on: boolean) {
    if (on) setReminders(await enableReminders());
    else {
      await disableReminders();
      setReminders(false);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing[8] }}>
        <View style={styles.hero}>
          <Avatar size={76} icon={avatarIcon} initials={(p.name || "?")[0]?.toUpperCase()} level={level} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.label}>{t("profile.editName")}</Text>
            <View style={styles.nameRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onEndEditing={() => setName(draft)}
                placeholder={t("onboarding.namePlaceholder")}
                placeholderTextColor={colors.text.faint}
                maxLength={20}
                style={styles.nameInput}
                returnKeyType="done"
              />
              <Icon name="edit" size={16} color={colors.text.muted} />
            </View>
            {titleItem && (
              <View style={styles.titleRow}>
                <Icon name={titleItem.icon} size={13} color={colors.amber} />
                <Text style={styles.titleText}>{t(`shop.items.${titleItem.id}.name` as any)}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.levelBox}>
          <View style={styles.levelHead}>
            <Text style={styles.levelText}>{t("profile.level", { level })}</Text>
            <Text style={styles.xpText}>{t("profile.xpToNext", { into, span })}</Text>
          </View>
          <ProgressBar progress={into / span} />
        </View>

        <View style={styles.stats}>
          <StatTile value={p.stats.solved} label={t("profile.solved")} accent={colors.green} />
          <StatTile value={`${accuracy}%`} label={t("profile.accuracy")} accent={colors.blue} />
          <StatTile value={p.stats.perfect} label={t("profile.perfect")} accent={colors.amber} />
        </View>
        <View style={styles.stats}>
          <StatTile value={p.stats.liesCaught} label={t("profile.lies")} accent={colors.coral} />
          <StatTile value={liveStreak(p.streak, p.lastDailyDate)} label={t("profile.streak")} accent={colors.amber} />
          <StatTile value={p.bestStreak} label={t("profile.bestStreak")} accent={colors.amber} />
        </View>

        <View style={styles.group}>
          <Row
            icon="trophy"
            label={`${t("profile.achievements")} · ${p.achievements.length}/${ACHIEVEMENTS.length}`}
            onPress={() => nav.navigate("Achievements")}
          />
          <Row icon="help" label={t("profile.howToPlay")} onPress={() => nav.navigate("Onboarding", { replay: true })} />
        </View>

        <SectionLabel style={{ marginTop: spacing[6] }}>{t("profile.settings")}</SectionLabel>
        <View style={[styles.group, { padding: spacing[4] }]}>
          <LanguagePicker variant="labeled" />
        </View>
        <View style={styles.group}>
          <Row
            icon="bell"
            label={t("profile.reminders")}
            right={
              <Switch
                value={reminders}
                onValueChange={toggleReminders}
                trackColor={{ true: colors.amberDim, false: colors.bg.tertiary }}
                thumbColor={reminders ? colors.amber : colors.text.muted}
              />
            }
          />
          <Row
            icon="chat"
            label={t("profile.feedback")}
            onPress={() =>
              Linking.openURL(
                `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Mystery Syndicate ${Constants.expoConfig?.version ?? ""} — feedback`)}`,
              ).catch(() => {})
            }
          />
          <Row icon="shield" label={t("profile.adPrivacy")} onPress={showAdPrivacyOptions} />
          <Row icon="document" label={t("profile.privacyPolicy")} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)} />
          <Row icon="document" label={t("profile.terms")} onPress={() => Linking.openURL(TERMS_URL)} />
          <Row icon="trash" label={t("profile.reset")} danger onPress={() => setConfirmReset(true)} />
        </View>

        <Text style={styles.footnote}>{t("profile.savedLocally")}</Text>
        <Text style={styles.footnote}>{t("profile.version", { version: Constants.expoConfig?.version ?? "" })}</Text>
      </ScrollView>

      <AppPopup
        visible={confirmReset}
        variant="danger"
        icon="trash"
        title={t("profile.resetTitle")}
        message={t("profile.resetBody")}
        buttons={[
          { label: t("common.cancel"), variant: "secondary", onPress: () => setConfirmReset(false) },
          {
            label: t("profile.resetConfirm"),
            variant: "danger",
            onPress: () => {
              resetAll();
              setConfirmReset(false);
            },
          },
        ]}
        onClose={() => setConfirmReset(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  hero: { flexDirection: "row", alignItems: "center", gap: spacing[4], padding: spacing[5] },
  label: { fontFamily: typography.families.mono, fontSize: 10, letterSpacing: 1.4, color: colors.text.muted, textTransform: "uppercase" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing[2], borderBottomWidth: 1, borderBottomColor: colors.border.strong },
  nameInput: {
    flex: 1,
    fontFamily: typography.families.display,
    fontSize: typography.sizes.xl,
    color: colors.text.primary,
    paddingVertical: 4,
    textAlign: "auto",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  titleText: { fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.amber },
  levelBox: { marginHorizontal: spacing[5], gap: spacing[2], marginBottom: spacing[4] },
  levelHead: { flexDirection: "row", justifyContent: "space-between" },
  levelText: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: colors.text.primary },
  xpText: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.secondary },
  stats: { flexDirection: "row", gap: spacing[2], marginHorizontal: spacing[5], marginBottom: spacing[2] },
  group: {
    marginHorizontal: spacing[5],
    marginTop: spacing[3],
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  rowText: { flex: 1, fontFamily: typography.families.medium, fontSize: typography.sizes.base, color: colors.text.primary },
  footnote: {
    fontFamily: typography.families.body,
    fontSize: typography.sizes.xs,
    color: colors.text.muted,
    textAlign: "center",
    marginTop: spacing[4],
    marginHorizontal: spacing[6],
  },
});
