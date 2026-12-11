import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { colors, radii, spacing, typography } from "../theme";
import { Icon, type IconName } from "../components/ui/Icon";
import { GradientButton } from "../components/ui/GradientButton";
import { SegmentedProgress } from "../components/ui/ProgressBar";
import { LanguagePicker } from "../components/ui/LanguagePicker";
import { usePlayer } from "../game/player.store";
import { dateKey, getDailyCase } from "../game/cases";
import type { RootScreenProps } from "../navigation/types";

const SLIDES: { icon: IconName; title: string; body: string }[] = [
  { icon: "people", title: "onboarding.s1Title", body: "onboarding.s1Body" },
  { icon: "link", title: "onboarding.s2Title", body: "onboarding.s2Body" },
  { icon: "masks", title: "onboarding.s3Title", body: "onboarding.s3Body" },
];

/** First-run intro (also replayable as "How to play"). */
export function OnboardingScreen({ route, navigation }: RootScreenProps<"Onboarding">) {
  const replay = !!route.params?.replay;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [name, setName] = useState(usePlayer.getState().name);
  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index];

  function finish() {
    if (replay) return navigation.goBack();
    const store = usePlayer.getState();
    store.setName(name);
    store.completeOnboarding();
    navigation.reset({
      index: 1,
      routes: [{ name: "Tabs" }, { name: "Case", params: { caseId: getDailyCase(dateKey()).id } }],
    });
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top + spacing[3], paddingBottom: insets.bottom + spacing[4] }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.top}>
        <SegmentedProgress filled={index + 1} total={SLIDES.length} style={{ flex: 1 }} />
        <TouchableOpacity onPress={finish} style={styles.skip}>
          <Text style={styles.skipText}>{replay ? t("common.close") : t("onboarding.skip")}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.iconCircle}>
          <Icon name={slide.icon} size={44} color={colors.amber} />
        </View>
        <Text style={styles.title}>{t(slide.title as any)}</Text>
        <Text style={styles.text}>{t(slide.body as any)}</Text>

        {index === 0 && !replay && <LanguagePicker variant="labeled" style={{ alignSelf: "stretch", marginTop: spacing[6] }} />}

        {last && !replay && (
          <View style={styles.nameBox}>
            <Text style={styles.namePrompt}>{t("onboarding.namePrompt")}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t("onboarding.namePlaceholder")}
              placeholderTextColor={colors.text.faint}
              maxLength={20}
              style={styles.input}
              returnKeyType="done"
            />
          </View>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: spacing[5] }}>
        <GradientButton
          label={last ? (replay ? t("common.close") : t("onboarding.start")) : t("onboarding.next")}
          iconRight={last ? undefined : "forward"}
          onPress={() => (last ? finish() : setIndex(index + 1))}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  top: { flexDirection: "row", alignItems: "center", gap: spacing[4], paddingHorizontal: spacing[5] },
  skip: { minHeight: 40, justifyContent: "center", paddingHorizontal: spacing[2] },
  skipText: { fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.muted },
  body: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: spacing[6], gap: spacing[4] },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.amberGlow,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[2],
  },
  title: { fontFamily: typography.families.display, fontSize: typography.sizes["2xl"], color: colors.text.primary, textAlign: "center" },
  text: { fontFamily: typography.families.body, fontSize: typography.sizes.md, color: colors.text.soft, textAlign: "center", lineHeight: 26 },
  nameBox: { alignSelf: "stretch", gap: spacing[2], marginTop: spacing[4] },
  namePrompt: { fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.secondary },
  input: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.strong,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontFamily: typography.families.medium,
    fontSize: typography.sizes.md,
    color: colors.text.primary,
  },
});
