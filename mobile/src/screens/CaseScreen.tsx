import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { colors, radii, spacing, typography } from "../theme";
import { Icon } from "../components/ui/Icon";
import { GradientButton } from "../components/ui/GradientButton";
import { AppPopup } from "../components/ui/AppPopup";
import { DifficultyPips, Pill } from "../components/ui/Badge";
import { EvidenceCard, SuspectCard, SUSPECT_COLORS } from "../components/game/CaseCards";
import { AccuseModal, CaughtModal, PresentModal, ResultModal } from "../components/game/CaseModals";
import { getCaseById } from "../game/cases";
import { tx } from "../game/text";
import { isUnlocked, useCaseProgress, usePlayer, type AccuseOutcome } from "../game/player.store";
import type { Contradiction, Evidence, Statement } from "../game/types";
import { haptics } from "../services/haptics";
import { useLang } from "../i18n/useLang";
import { showInterstitialAd, showRewardedAd } from "../services/ads";
import { enableReminders } from "../services/notifications";
import { track, AnalyticsEvent } from "../services/analytics";
import type { RootScreenProps } from "../navigation/types";

type Popup =
  | { kind: "caught"; x: Contradiction; statement: Statement }
  | { kind: "wrong" }
  | { kind: "already" }
  | { kind: "hintConfirm" }
  | { kind: "noHints" }
  | { kind: "nothingToHint" }
  | { kind: "noVideo" }
  | { kind: "reminders" };

export function CaseScreen({ route, navigation }: RootScreenProps<"Case">) {
  const { caseId } = route.params;
  const { t } = useTranslation();
  const lang = useLang();
  const insets = useSafeAreaInsets();
  const c = useMemo(() => getCaseById(caseId), [caseId]);
  const prog = useCaseProgress(caseId);
  const hints = usePlayer((s) => s.hints);
  const remindersAsked = usePlayer((s) => s.remindersAsked);
  const { present, takeHint, addHints, accuse, doubleRewards, markRemindersAsked } = usePlayer.getState();

  const [tab, setTab] = useState<"suspects" | "evidence">("suspects");
  const [selected, setSelected] = useState<Statement | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [accusing, setAccusing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [outcome, setOutcome] = useState<AccuseOutcome>();
  const [briefingOpen, setBriefingOpen] = useState(prog.caught.length === 0 && !prog.result);

  if (!c) return null;
  const done = !!prog.result;
  const caught = prog.caught;
  const statements = c.statements.filter((s) => isUnlocked(s, caught));
  const evidence = c.evidence.filter((e) => isUnlocked(e, caught));
  const lastCaught = caught[caught.length - 1];
  const newIds = new Set(
    [...c.statements, ...c.evidence].filter((i) => lastCaught && i.unlockedBy === lastCaught).map((i) => i.id),
  );
  const newEvidenceCount = c.evidence.filter((e) => e.unlockedBy === lastCaught && lastCaught).length;
  // Every statement a caught contradiction covers is a proven lie — the
  // culprit's alibi and denial are broken by the same piece of evidence.
  const lieIds = new Set(
    c.contradictions.filter((x) => caught.includes(x.id)).flatMap((x) => x.statementIds),
  );
  const liars = new Set(c.contradictions.filter((x) => caught.includes(x.id)).map((x) => x.suspectId));
  const speaker = selected ? c.suspects.find((s) => s.id === selected.suspectId) : undefined;
  const colorOf = (suspectId: string) =>
    SUSPECT_COLORS[Math.max(0, c.suspects.findIndex((s) => s.id === suspectId)) % SUSPECT_COLORS.length];
  // A photo of a suspect (ev_<sid>_proof) shows that suspect's portrait.
  const subjectFor = (e: Evidence) => {
    if (e.visual !== "photo") return undefined;
    const sid = e.id.match(/^ev_(s\d+)_/)?.[1];
    const suspect = c.suspects.find((s) => s.id === sid);
    return suspect ? { suspect, color: colorOf(suspect.id) } : undefined;
  };

  function onPresent(evidenceId: string) {
    if (!selected) return;
    const statement = selected;
    const r = present(caseId, selected.id, evidenceId);
    setSelected(null);
    if (r.kind === "caught") setPopup({ kind: "caught", x: r.contradiction, statement });
    else {
      if (r.kind === "wrong") haptics.error();
      setPopup({ kind: r.kind });
    }
  }

  function onHintPress() {
    if (prog.hinted) {
      setTab("suspects");
      return;
    }
    if (hints <= 0) setPopup({ kind: "noHints" });
    else setPopup({ kind: "hintConfirm" });
  }

  function applyHint() {
    const r = takeHint(caseId);
    if (r.kind === "hinted") {
      setTab("suspects");
      setPopup(null);
    } else if (r.kind === "no-hints") setPopup({ kind: "noHints" });
    else setPopup({ kind: "nothingToHint" });
  }

  async function watchForHint() {
    setPopup(null);
    const earned = await showRewardedAd("free_hint");
    if (earned) {
      addHints(1);
      setPopup({ kind: "hintConfirm" });
    } else setPopup({ kind: "noVideo" });
  }

  function onAccuse(suspectId: string, methodId: string) {
    const out = accuse(caseId, suspectId, methodId);
    setAccusing(false);
    if (!out) return;
    track(AnalyticsEvent.CASE_COMPLETED, {
      kind: c!.kind,
      solved: out.result.solved,
      stars: out.result.stars,
      difficulty: c!.difficulty,
    });
    if (out.result.solved) haptics.success();
    else haptics.error();
    setOutcome(out);
    setShowResult(true);
  }

  async function onDouble() {
    const earned = await showRewardedAd("double_rewards");
    if (earned) doubleRewards(caseId);
    else setPopup({ kind: "noVideo" });
  }

  function leave() {
    navigation.goBack();
  }

  function onResultDone() {
    setShowResult(false);
    if (!remindersAsked && outcome) {
      setPopup({ kind: "reminders" });
      return;
    }
    // A finished case is a natural break; frequency-capped inside ads.ts.
    if (outcome) showInterstitialAd("case_complete").finally(leave);
    else leave();
  }

  // What the last catch unlocked, listed in the "Lie caught!" popup.
  const caughtX = popup?.kind === "caught" ? popup.x : undefined;
  const unlockedByCatch = caughtX
    ? [
        ...c.statements
          .filter((s) => s.unlockedBy === caughtX.id)
          .map((s) =>
            t("case.newStatement", { name: tx(c.suspects.find((x) => x.id === s.suspectId)!.name, lang) }),
          ),
        ...c.evidence.filter((e) => e.unlockedBy === caughtX.id).map((e) => tx(e.title, lang)),
      ]
    : [];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={leave} style={styles.iconBtn} accessibilityLabel={t("common.back")}>
          <Icon name="back" size={22} color={colors.text.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker} numberOfLines={1}>
            {tx(c.setting, lang)}
          </Text>
          <Text style={styles.title} numberOfLines={2}>
            {tx(c.title, lang)}
          </Text>
        </View>
        {!done && (
          <TouchableOpacity onPress={onHintPress} style={styles.hintBtn} accessibilityLabel={t("case.hint")}>
            <Icon name="hint" size={18} color={colors.amber} />
            <Text style={styles.hintCount}>{hints}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Progress strip */}
      <View style={styles.strip}>
        <View style={styles.stripItem}>
          <Icon name="search" size={14} color={colors.amber} />
          <Text style={styles.stripText}>
            {t("case.liesCaught")} {caught.length}/{c.contradictions.length}
          </Text>
        </View>
        <View style={styles.stripItem}>
          <Icon name="close" size={14} color={prog.mistakes ? colors.coral : colors.text.muted} />
          <Text style={styles.stripText}>
            {t("case.slips")} {prog.mistakes}
          </Text>
        </View>
        <DifficultyPips level={c.difficulty} total={3} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing[4], gap: spacing[3], paddingBottom: 120 }}>
        {/* Briefing */}
        <TouchableOpacity activeOpacity={0.8} onPress={() => setBriefingOpen((o) => !o)} style={styles.briefing}>
          <View style={styles.briefingHead}>
            <Pill label={t(`crime.${c.crime}`)} icon={c.crime === "murder" ? "knife" : "cash"} />
            <Text style={styles.briefingLabel}>{t("case.briefing")}</Text>
            <Icon name={briefingOpen ? "close" : "document"} size={16} color={colors.text.muted} />
          </View>
          {briefingOpen && (
            <>
              {c.storyText && <Text style={styles.storyText}>{tx(c.storyText, lang)}</Text>}
              <Text style={styles.briefingText}>{tx(c.briefing, lang)}</Text>
            </>
          )}
        </TouchableOpacity>

        {!done && caught.length === 0 && prog.mistakes === 0 && (
          <View style={styles.tip}>
            <Icon name="hint" size={16} color={colors.amber} />
            <Text style={styles.tipText}>{t("case.tip")}</Text>
          </View>
        )}

        {/* Tabs */}
        <View style={styles.tabs}>
          {(["suspects", "evidence"] as const).map((k) => (
            <TouchableOpacity
              key={k}
              style={[styles.tab, tab === k && styles.tabActive]}
              onPress={() => setTab(k)}
              accessibilityState={{ selected: tab === k }}
            >
              <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>
                {t(`case.${k}`)} · {k === "suspects" ? c.suspects.length : evidence.length}
              </Text>
              {k === "evidence" && newEvidenceCount > 0 && tab !== "evidence" && <View style={styles.dot} />}
            </TouchableOpacity>
          ))}
        </View>

        {tab === "suspects"
          ? c.suspects.map((s, i) => (
              <SuspectCard
                key={s.id}
                suspect={s}
                color={SUSPECT_COLORS[i % SUSPECT_COLORS.length]}
                lang={lang}
                statements={statements.filter((st) => st.suspectId === s.id)}
                lieIds={lieIds}
                hintedId={prog.hinted}
                newIds={newIds}
                caughtLying={liars.has(s.id)}
                disabled={done}
                paused={!!popup || !!selected}
                onPressStatement={setSelected}
              />
            ))
          : evidence.map((e) => (
              <EvidenceCard key={e.id} evidence={e} lang={lang} isNew={newIds.has(e.id)} subject={subjectFor(e)} />
            ))}
      </ScrollView>

      {/* Bottom action */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing[3] }]}>
        {done ? (
          <GradientButton label={t("case.viewResult")} icon="trophy" onPress={() => setShowResult(true)} />
        ) : (
          <GradientButton label={t("case.accuse")} icon="scales" onPress={() => setAccusing(true)} />
        )}
      </View>

      <PresentModal
        statement={selected}
        speaker={speaker}
        speakerColor={speaker ? colorOf(speaker.id) : colors.amber}
        evidence={evidence}
        lang={lang}
        subjectFor={subjectFor}
        onPresent={onPresent}
        onClose={() => setSelected(null)}
      />
      <AccuseModal
        visible={accusing}
        caseFile={c}
        lang={lang}
        caught={caught.length}
        onAccuse={onAccuse}
        onClose={() => setAccusing(false)}
      />
      {prog.result && (
        <ResultModal
          visible={showResult}
          caseFile={c}
          result={prog.result}
          outcome={outcome}
          lang={lang}
          canDouble={prog.result.solved && !prog.result.doubled && !!outcome}
          onDouble={onDouble}
          onDone={onResultDone}
        />
      )}

      {/* Feedback popups */}
      <CaughtModal
        visible={popup?.kind === "caught"}
        suspect={caughtX ? c.suspects.find((s) => s.id === caughtX.suspectId) : undefined}
        color={caughtX ? colorOf(caughtX.suspectId) : colors.coral}
        lang={lang}
        statementText={popup?.kind === "caught" ? tx(popup.statement.text, lang) : ""}
        reveal={caughtX ? tx(caughtX.reveal, lang) : ""}
        leads={unlockedByCatch}
        onContinue={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "wrong"}
        variant="danger"
        title={t("case.wrong")}
        message={t("case.wrongBody")}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "already"}
        variant="info"
        title={t("case.already")}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "hintConfirm"}
        variant="info"
        title={t("case.useHintTitle")}
        message={t("case.useHintBody", { count: hints })}
        buttons={[
          { label: t("common.cancel"), variant: "secondary", onPress: () => setPopup(null) },
          { label: t("case.hint"), onPress: applyHint },
        ]}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "noHints"}
        variant="warning"
        icon="hint"
        title={t("case.noHints")}
        message={t("case.noHintsBody")}
        buttons={[
          { label: t("common.cancel"), variant: "secondary", onPress: () => setPopup(null) },
          { label: t("case.watchVideo"), onPress: watchForHint },
        ]}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "nothingToHint"}
        variant="info"
        title={t("case.nothingToHint")}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "noVideo"}
        variant="warning"
        icon="video"
        title={t("case.noVideo")}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "reminders"}
        variant="info"
        icon="bell"
        title={t("reminders.askTitle")}
        message={t("reminders.askBody")}
        buttons={[
          {
            label: t("reminders.no"),
            variant: "secondary",
            onPress: () => {
              markRemindersAsked();
              setPopup(null);
              leave();
            },
          },
          {
            label: t("reminders.yes"),
            onPress: async () => {
              markRemindersAsked();
              setPopup(null);
              await enableReminders();
              leave();
            },
          },
        ]}
        onClose={() => {
          markRemindersAsked();
          setPopup(null);
          leave();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  kicker: {
    fontFamily: typography.families.mono,
    fontSize: 10,
    letterSpacing: 1.4,
    color: colors.text.muted,
    textTransform: "uppercase",
  },
  title: { fontFamily: typography.families.display, fontSize: typography.sizes.lg, color: colors.text.primary },
  hintBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border.amber,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  hintCount: { fontFamily: typography.families.monoBold, fontSize: typography.sizes.sm, color: colors.amberLight },
  strip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[4],
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  stripItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  stripText: { fontFamily: typography.families.mono, fontSize: typography.sizes.xs, color: colors.text.soft },
  briefing: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing[4],
    gap: spacing[3],
  },
  briefingHead: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  briefingLabel: {
    flex: 1,
    fontFamily: typography.families.mono,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.6,
    color: colors.text.label,
    textTransform: "uppercase",
  },
  storyText: {
    fontFamily: typography.families.displayItalic,
    fontSize: typography.sizes.md,
    color: colors.amberLight,
    lineHeight: 24,
  },
  briefingText: { fontFamily: typography.families.body, fontSize: typography.sizes.base, color: colors.text.soft, lineHeight: 23 },
  tip: {
    flexDirection: "row",
    gap: spacing[2],
    alignItems: "flex-start",
    backgroundColor: colors.amberFaint,
    borderRadius: radii.md,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border.amber,
  },
  tipText: { flex: 1, fontFamily: typography.families.medium, fontSize: typography.sizes.sm, color: colors.text.primary },
  tabs: { flexDirection: "row", backgroundColor: colors.bg.secondary, borderRadius: radii.md, padding: 4, gap: 4 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: radii.sm, flexDirection: "row", gap: 6 },
  tabActive: { backgroundColor: colors.bg.tertiary },
  tabText: { fontFamily: typography.families.semibold, fontSize: typography.sizes.sm, color: colors.text.muted },
  tabTextActive: { color: colors.amberLight },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.amber },
  bottom: {
    position: "absolute",
    start: 0,
    end: 0,
    bottom: 0,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    backgroundColor: colors.bg.primary + "F2",
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  leads: { alignSelf: "stretch", backgroundColor: colors.bg.tertiary, borderRadius: radii.md, padding: spacing[3], gap: 4 },
  leadsLabel: {
    fontFamily: typography.families.mono,
    fontSize: typography.sizes.xs,
    letterSpacing: 1.4,
    color: colors.amber,
    textTransform: "uppercase",
  },
  leadLine: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.primary },
});
