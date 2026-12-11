import React, { useEffect, useRef, useState } from "react";
import { Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { colors, radii, spacing, typography } from "../../theme";
import { Icon } from "../ui/Icon";
import { GradientButton } from "../ui/GradientButton";
import { EvidenceCard, LieStamp, SuspectBadge, SUSPECT_COLORS } from "./CaseCards";
import { tx } from "../../game/text";
import type { CaseFile, CaseResult, Evidence, Lang, Statement, Suspect } from "../../game/types";
import type { AccuseOutcome } from "../../game/player.store";

/** Bottom sheet frame shared by the case modals. */
function Sheet({
  visible,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing[4] }]}>
          <View style={styles.grabber} />
          <ScrollView contentContainerStyle={{ padding: spacing[5], gap: spacing[3] }}>{children}</ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </View>
      </View>
    </Modal>
  );
}

// ── Present evidence against a statement ───────────────────────────────────
export function PresentModal({
  statement,
  speaker,
  speakerColor,
  evidence,
  lang,
  subjectFor,
  onPresent,
  onClose,
}: {
  statement: Statement | null;
  speaker?: Suspect;
  speakerColor: string;
  evidence: Evidence[];
  lang: Lang;
  subjectFor: (e: Evidence) => { suspect: Suspect; color: string } | undefined;
  onPresent: (evidenceId: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet visible={!!statement} onClose={onClose}>
      {statement && (
        <>
          <Text style={styles.sheetTitle}>{t("case.presentTitle")}</Text>
          <View style={styles.quoteRow}>
            {speaker && <SuspectBadge suspect={speaker} color={speakerColor} size={48} />}
            <View style={styles.quoteBox}>
              {speaker && <Text style={[styles.quoteSpeaker, { color: speakerColor }]}>{tx(speaker.name, lang)}</Text>}
              <Text style={styles.quoteText}>{tx(statement.text, lang)}</Text>
            </View>
          </View>
          <Text style={styles.sheetHint}>{t("case.presentHint")}</Text>
          {evidence.map((e) => (
            <EvidenceCard
              key={e.id}
              evidence={e}
              lang={lang}
              compact
              subject={subjectFor(e)}
              onPress={() => onPresent(e.id)}
            />
          ))}
        </>
      )}
    </Sheet>
  );
}

// ── Accusation ─────────────────────────────────────────────────────────────
export function AccuseModal({
  visible,
  caseFile,
  lang,
  caught,
  onAccuse,
  onClose,
}: {
  visible: boolean;
  caseFile: CaseFile;
  lang: Lang;
  caught: number;
  onAccuse: (suspectId: string, methodId: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [who, setWho] = useState<string>();
  const [how, setHow] = useState<string>();
  const suspect = caseFile.suspects.find((s) => s.id === who);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      footer={
        <GradientButton
          label={suspect ? t("case.confirmAccuse", { name: tx(suspect.name, lang) }) : t("case.pickBoth")}
          icon="scales"
          disabled={!who || !how}
          onPress={() => who && how && onAccuse(who, how)}
        />
      }
    >
      <Text style={styles.sheetTitle}>{t("case.accuseTitle")}</Text>
      <Text style={styles.sheetHint}>
        {t("case.accuseNote", { caught, total: caseFile.contradictions.length })}
      </Text>
      <Text style={styles.label}>{t("case.who")}</Text>
      <View style={styles.choiceGrid}>
        {caseFile.suspects.map((s, i) => {
          const active = who === s.id;
          return (
            <TouchableOpacity
              key={s.id}
              style={[styles.choice, active && styles.choiceActive]}
              onPress={() => setWho(s.id)}
              accessibilityState={{ selected: active }}
            >
              <SuspectBadge suspect={s} color={SUSPECT_COLORS[i % SUSPECT_COLORS.length]} size={38} />
              <Text style={[styles.choiceText, active && styles.choiceTextActive]} numberOfLines={2}>
                {tx(s.name, lang)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.label}>{t("case.how")}</Text>
      <View style={styles.choiceGrid}>
        {caseFile.methods.map((m) => {
          const active = how === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              style={[styles.choice, active && styles.choiceActive]}
              onPress={() => setHow(m.id)}
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{tx(m.label, lang)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </Sheet>
  );
}

// ── A lie is caught: the suspect cracks ───────────────────────────────────
export function CaughtModal({
  visible,
  suspect,
  color,
  lang,
  statementText,
  reveal,
  leads,
  onContinue,
}: {
  visible: boolean;
  suspect?: Suspect;
  color: string;
  lang: Lang;
  statementText: string;
  reveal: string;
  leads: string[];
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const shake = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      fade.setValue(0);
      return;
    }
    const s = (to: number) => Animated.timing(shake, { toValue: to, duration: 50, useNativeDriver: true });
    const anim = Animated.parallel([
      Animated.sequence([Animated.delay(420), s(9), s(-9), s(7), s(-7), s(4), s(0)]),
      Animated.sequence([Animated.delay(800), Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: true })]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [visible, shake, fade]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onContinue}>
      <View style={styles.resultOverlay}>
        <View style={[styles.resultCard, styles.caughtCard]}>
          <ScrollView contentContainerStyle={{ padding: spacing[5], gap: spacing[3], alignItems: "center" }}>
            {suspect && (
              <Animated.View style={{ transform: [{ translateX: shake }], alignItems: "center", gap: 6 }}>
                <SuspectBadge suspect={suspect} color={color} size={104} mood="nervous" />
                <Text style={[styles.caughtName, { color }]}>{tx(suspect.name, lang)}</Text>
              </Animated.View>
            )}
            <View style={styles.caughtBubble}>
              <Text style={styles.caughtQuote}>{statementText}</Text>
              <View style={styles.stampLayer} pointerEvents="none">
                <LieStamp big animate={visible} delay={220} />
              </View>
            </View>
            <Animated.View style={{ opacity: fade, alignSelf: "stretch", gap: spacing[3], alignItems: "center" }}>
              <Text style={styles.caughtTitle}>{t("case.caught")}</Text>
              <Text style={styles.resultLine}>{reveal}</Text>
              {leads.length > 0 && (
                <View style={styles.leads}>
                  <Text style={styles.leadsLabel}>{t("case.newLeads")}</Text>
                  {leads.map((line) => (
                    <Text key={line} style={styles.leadLine}>
                      • {line}
                    </Text>
                  ))}
                </View>
              )}
            </Animated.View>
          </ScrollView>
          <Animated.View style={[styles.resultFooter, { opacity: fade }]}>
            <GradientButton label={t("common.continue")} onPress={onContinue} />
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

// ── Result ─────────────────────────────────────────────────────────────────
export function Stars({ count, size = 28 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {[0, 1, 2].map((i) => (
        <Icon
          key={i}
          name={i < count ? "star" : "starOutline"}
          size={size}
          color={i < count ? colors.amber : colors.text.faint}
        />
      ))}
    </View>
  );
}

export function ResultModal({
  visible,
  caseFile,
  result,
  outcome,
  lang,
  canDouble,
  onDouble,
  onDone,
}: {
  visible: boolean;
  caseFile: CaseFile;
  result: CaseResult;
  outcome?: AccuseOutcome;
  lang: Lang;
  canDouble: boolean;
  onDouble: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const accused = caseFile.suspects.find((s) => s.id === result.accusedId);
  const color = result.solved ? colors.green : colors.coral;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <View style={styles.resultOverlay}>
        <View style={[styles.resultCard, { borderColor: color }]}>
          <ScrollView contentContainerStyle={{ padding: spacing[5], gap: spacing[3], alignItems: "center" }}>
            {accused ? (
              <View style={styles.mugshot}>
                <SuspectBadge
                  suspect={accused}
                  color={SUSPECT_COLORS[caseFile.suspects.indexOf(accused) % SUSPECT_COLORS.length]}
                  size={104}
                  mood={result.solved ? "nervous" : "calm"}
                />
                <View style={styles.stampLayer} pointerEvents="none">
                  <LieStamp
                    big
                    animate={!!outcome && visible}
                    delay={350}
                    color={color}
                    label={t(result.solved ? "result.guilty" : "result.innocent")}
                  />
                </View>
              </View>
            ) : (
              <Icon name={result.solved ? "checkCircle" : "closeCircle"} size={44} color={color} />
            )}
            <Text style={[styles.resultTitle, { color }]}>{t(result.solved ? "result.solved" : "result.failed")}</Text>
            {result.solved && <Stars count={result.stars} />}
            {accused && <Text style={styles.resultLine}>{t("result.accused", { name: tx(accused.name, lang) })}</Text>}
            {result.solved && !result.methodCorrect && (
              <Text style={[styles.resultLine, { color: colors.warning }]}>{t("result.wrongMethod")}</Text>
            )}

            <View style={styles.rewardRow}>
              <Text style={styles.reward}>{t("result.xp", { count: result.xp })}</Text>
              <Text style={styles.reward}>{t("result.coins", { count: result.coins })}</Text>
            </View>
            {result.doubled && <Text style={[styles.resultLine, { color: colors.amber }]}>{t("result.doubled")}</Text>}

            {outcome?.streak && (
              <View style={styles.bonus}>
                <Icon name="streak" size={18} color={colors.amber} />
                <Text style={styles.bonusText}>
                  {t("result.streak", { count: outcome.streak.value })}
                  {outcome.streak.reward?.coins ? `  ${t("result.coins", { count: outcome.streak.reward.coins })}` : ""}
                  {outcome.streak.reward?.hints ? `  ${t("result.hintsGained", { count: outcome.streak.reward.hints })}` : ""}
                </Text>
              </View>
            )}
            {outcome?.levelUp && (
              <View style={styles.bonus}>
                <Icon name="medal" size={18} color={colors.amber} />
                <Text style={styles.bonusText}>
                  {t("result.levelUp", { level: outcome.levelUp.level })}
                  {`  ${t("result.coins", { count: outcome.levelUp.coins })}`}
                  {outcome.levelUp.hints ? `  ${t("result.hintsGained", { count: outcome.levelUp.hints })}` : ""}
                </Text>
              </View>
            )}
            {outcome?.achievements.map((id) => (
              <View key={id} style={styles.bonus}>
                <Icon name="trophy" size={18} color={colors.amber} />
                <Text style={styles.bonusText}>
                  {t("result.achievement")} · {t(`achievements.items.${id}.name` as any)}
                </Text>
              </View>
            ))}

            <View style={styles.truthBox}>
              <Text style={styles.label}>{t("result.truth")}</Text>
              <Text style={styles.truthText}>{tx(caseFile.explanation, lang)}</Text>
            </View>

            {caseFile.cliffhanger && (
              <View style={styles.truthBox}>
                <Text style={styles.label}>{t("result.toBeContinued")}</Text>
                <Text style={[styles.truthText, { fontFamily: typography.families.displayItalic }]}>
                  {tx(caseFile.cliffhanger, lang)}
                </Text>
              </View>
            )}
          </ScrollView>
          <View style={styles.resultFooter}>
            {canDouble && <GradientButton variant="outline" icon="video" label={t("result.double")} onPress={onDouble} />}
            <GradientButton label={t("result.done")} onPress={onDone} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.bg.overlay, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.bg.elevated,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    maxHeight: "88%",
    borderTopWidth: 1,
    borderColor: colors.border.strong,
  },
  grabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border.strong,
    marginTop: spacing[2],
  },
  footer: { paddingHorizontal: spacing[5], paddingTop: spacing[2] },
  sheetTitle: { fontFamily: typography.families.display, fontSize: typography.sizes.xl, color: colors.text.primary },
  sheetHint: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.secondary },
  quoteBox: {
    flex: 1,
    backgroundColor: colors.bg.tertiary,
    borderRadius: radii.md,
    padding: spacing[3],
    borderStartWidth: 3,
    borderStartColor: colors.amber,
  },
  quoteSpeaker: { fontFamily: typography.families.semibold, fontSize: typography.sizes.sm, color: colors.amber, marginBottom: 4 },
  quoteText: { fontFamily: typography.families.body, fontSize: typography.sizes.base, color: colors.text.primary, lineHeight: 22 },
  label: {
    fontFamily: typography.families.mono,
    fontSize: typography.sizes.xs,
    color: colors.text.label,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    marginTop: spacing[2],
  },
  choiceGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.secondary,
    minWidth: "47%",
    flexGrow: 1,
    minHeight: 48,
  },
  choiceActive: { borderColor: colors.amber, backgroundColor: colors.amberGlow },
  choiceText: { flexShrink: 1, fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.soft },
  choiceTextActive: { color: colors.amberLight },
  resultOverlay: { flex: 1, backgroundColor: colors.bg.overlay, justifyContent: "center", padding: spacing[5] },
  resultCard: {
    backgroundColor: colors.bg.elevated,
    borderRadius: radii.xl,
    borderWidth: 1,
    maxHeight: "90%",
    overflow: "hidden",
  },
  resultTitle: { fontFamily: typography.families.display, fontSize: typography.sizes["2xl"], textAlign: "center" },
  resultLine: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.soft, textAlign: "center" },
  rewardRow: { flexDirection: "row", gap: spacing[4] },
  reward: { fontFamily: typography.families.monoBold, fontSize: typography.sizes.sm, color: colors.amberLight },
  bonus: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.amberFaint,
    borderRadius: radii.md,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    alignSelf: "stretch",
  },
  bonusText: { flex: 1, fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.primary },
  truthBox: { alignSelf: "stretch", backgroundColor: colors.bg.tertiary, borderRadius: radii.md, padding: spacing[3], gap: 4 },
  truthText: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.soft, lineHeight: 21 },
  quoteRow: { flexDirection: "row", gap: spacing[3], alignItems: "flex-start" },
  mugshot: { alignItems: "center", justifyContent: "center", minWidth: 220, minHeight: 112 },
  stampLayer: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  caughtCard: { borderColor: colors.coral },
  caughtName: { fontFamily: typography.families.semibold, fontSize: typography.sizes.md },
  caughtBubble: {
    alignSelf: "stretch",
    backgroundColor: colors.bg.tertiary,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: spacing[4],
    minHeight: 84,
    justifyContent: "center",
  },
  caughtQuote: {
    fontFamily: typography.families.body,
    fontSize: typography.sizes.base,
    color: colors.text.muted,
    lineHeight: 22,
    textDecorationLine: "line-through",
  },
  caughtTitle: { fontFamily: typography.families.display, fontSize: typography.sizes["2xl"], color: colors.text.primary },
  leads: { alignSelf: "stretch", backgroundColor: colors.bg.tertiary, borderRadius: radii.md, padding: spacing[3], gap: 4 },
  leadsLabel: {
    fontFamily: typography.families.mono,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.4,
    color: colors.amber,
    textTransform: "uppercase",
  },
  leadLine: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.primary },
  resultFooter: { padding: spacing[4], gap: spacing[2], borderTopWidth: 1, borderTopColor: colors.border.subtle },
});
