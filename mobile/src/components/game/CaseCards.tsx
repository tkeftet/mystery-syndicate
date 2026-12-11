import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Ellipse, G, Path } from "react-native-svg";
import { useTranslation } from "react-i18next";
import { colors, radii, spacing, typography } from "../../theme";
import { Icon, type IconName } from "../ui/Icon";
import { Portrait, type Mood } from "./Portrait";
import { tx } from "../../game/text";
import type { Evidence, EvidenceKind, Lang, Statement, Suspect } from "../../game/types";
import { haptics } from "../../services/haptics";

const KIND_ICON: Record<EvidenceKind, IconName> = {
  report: "document",
  document: "document",
  physical: "fingerprint",
  digital: "phone",
  testimony: "quote",
};

/** Distinct accent per suspect so the cast is easy to tell apart. */
export const SUSPECT_COLORS = ["#D4A84B", "#6FA0E8", "#D46A5E", "#6FBF8B", "#B58BD6"];

export function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function SuspectBadge({
  suspect,
  color,
  size = 40,
  mood,
}: {
  suspect: Suspect;
  color: string;
  size?: number;
  mood?: Mood;
}) {
  return <Portrait seed={suspect.name.en} gender={suspect.gender} color={color} size={size} mood={mood} />;
}

function NewTag({ floating }: { floating?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.newTag, floating && styles.newTagFloating]}>
      <Text style={styles.newTagText}>{t("case.new")}</Text>
    </View>
  );
}

/* ── LIE stamp ─────────────────────────────────────────────────────────── */

export function LieStamp({
  big,
  animate,
  delay = 0,
  label,
  color = colors.coral,
}: {
  big?: boolean;
  animate?: boolean;
  delay?: number;
  label?: string;
  color?: string;
}) {
  const { t } = useTranslation();
  const v = useRef(new Animated.Value(animate ? 0 : 1)).current;
  useEffect(() => {
    if (!animate) return;
    const timer = setTimeout(() => haptics.impact(), delay + 140);
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
    ]).start();
    return () => clearTimeout(timer);
  }, [animate, delay, v]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [3.2, 1] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        big ? styles.stampBig : styles.stamp,
        { borderColor: color },
        { opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ rotate: "-12deg" }, { scale }] },
      ]}
    >
      <Text style={[big ? styles.stampBigText : styles.stampText, { color }]}>{label ?? t("case.lie")}</Text>
    </Animated.View>
  );
}

/* ── Chat bubbles ──────────────────────────────────────────────────────── */

/** Statements that already played their typing animation this session. */
const typedOnce = new Set<string>();

function TypingDots() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 3, duration: 900, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <Animated.View
          key={i}
          style={[
            styles.dotTyping,
            {
              opacity: v.interpolate({
                inputRange: [0, i, i + 0.5, i + 1, 3],
                outputRange: [0.3, 0.3, 1, 0.3, 0.3],
                extrapolate: "clamp",
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

interface BubbleProps {
  statement: Statement;
  lang: Lang;
  color: string;
  isLie: boolean;
  hinted: boolean;
  isNew: boolean;
  paused: boolean;
  disabled: boolean;
  onPress: () => void;
}

function Bubble({ statement, lang, color, isLie, hinted, isNew, paused, disabled, onPress }: BubbleProps) {
  const { t } = useTranslation();
  const [typing, setTyping] = useState(isNew && !typedOnce.has(statement.id));
  const appear = useRef(new Animated.Value(typing ? 0 : 1)).current;

  useEffect(() => {
    if (!typing) return;
    Animated.timing(appear, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    if (paused) return;
    const timer = setTimeout(() => {
      typedOnce.add(statement.id);
      setTyping(false);
      haptics.tap();
    }, 1400);
    return () => clearTimeout(timer);
  }, [typing, paused, statement.id, appear]);

  return (
    <Animated.View style={{ opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
      <TouchableOpacity
        activeOpacity={0.75}
        disabled={disabled || isLie || typing}
        onPress={() => {
          haptics.tap();
          onPress();
        }}
        style={[
          styles.bubble,
          { borderColor: color + "55" },
          isLie && styles.bubbleLie,
          hinted && !isLie && styles.bubbleHinted,
        ]}
        accessibilityRole="button"
        accessibilityHint={t("case.present")}
      >
        {typing ? (
          <TypingDots />
        ) : (
          <>
            {isNew && <NewTag floating />}
            <Text style={[styles.bubbleText, isLie && styles.bubbleTextLie]}>{tx(statement.text, lang)}</Text>
            {hinted && !isLie && <Text style={styles.hintedText}>{t("case.hinted")}</Text>}
            {!isLie && !disabled && (
              <View style={styles.challenge}>
                <Icon name="search" size={11} color={colors.text.muted} />
              </View>
            )}
            {isLie && <LieStamp />}
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

interface SuspectCardProps {
  suspect: Suspect;
  color: string;
  lang: Lang;
  statements: Statement[];
  lieIds: Set<string>;
  hintedId?: string;
  newIds: Set<string>;
  caughtLying: boolean;
  disabled: boolean;
  /** True while a popup covers the screen — typing waits until it closes. */
  paused: boolean;
  onPressStatement: (st: Statement) => void;
}

export function SuspectCard({
  suspect,
  color,
  lang,
  statements,
  lieIds,
  hintedId,
  newIds,
  caughtLying,
  disabled,
  paused,
  onPressStatement,
}: SuspectCardProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.card, caughtLying && { borderColor: colors.coral + "55" }]}>
      <View style={styles.suspectHeader}>
        <SuspectBadge suspect={suspect} color={color} size={64} mood={caughtLying ? "nervous" : "calm"} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name}>{tx(suspect.name, lang)}</Text>
          <Text style={styles.role}>{tx(suspect.role, lang)}</Text>
          {caughtLying && (
            <View style={styles.liarPill}>
              <Text style={styles.liarPillText}>{t("case.caughtLying")}</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.motiveRow}>
        <Text style={styles.motiveLabel}>{t("case.motive")}</Text>
        <Text style={styles.motive}>{tx(suspect.motive, lang)}</Text>
      </View>
      <View style={styles.thread}>
        {statements.map((st) => (
          <Bubble
            key={st.id}
            statement={st}
            lang={lang}
            color={color}
            isLie={lieIds.has(st.id)}
            hinted={hintedId === st.id}
            isNew={newIds.has(st.id)}
            paused={paused}
            disabled={disabled}
            onPress={() => onPressStatement(st)}
          />
        ))}
      </View>
    </View>
  );
}

/* ── Evidence, drawn as objects ────────────────────────────────────────── */

interface EvidenceCardProps {
  evidence: Evidence;
  lang: Lang;
  isNew?: boolean;
  onPress?: () => void;
  compact?: boolean;
  /** The person shown in a photo, when the evidence is a photo of a suspect. */
  subject?: { suspect: Suspect; color: string };
}

function timeIn(e: Evidence): string | undefined {
  return e.text.en.match(/\b\d{1,2}:\d{2}\b/)?.[0];
}

function Fingerprint({ size = 46, color = "#2B4A6B" }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 44 52">
      <G stroke={color} strokeWidth={1.5} fill="none" strokeLinecap="round">
        {[4, 7.5, 11, 14.5, 18].map((r, i) => (
          <Ellipse
            key={r}
            cx={22}
            cy={27}
            rx={r}
            ry={r * 1.3}
            strokeDasharray={i % 2 ? "14 3" : "9 4 20 3"}
            rotation={i * 23}
            origin="22, 27"
          />
        ))}
        <Path d="M22 27 Q24 22 22 18" />
      </G>
    </Svg>
  );
}

function Barcode() {
  const widths = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1];
  return (
    <View style={styles.barcode}>
      {widths.map((w, i) => (
        <View key={i} style={{ width: w, height: 18, backgroundColor: i % 2 ? "transparent" : "#2A2418" }} />
      ))}
    </View>
  );
}

export function EvidenceCard({ evidence, lang, isNew, onPress, compact, subject }: EvidenceCardProps) {
  const { t } = useTranslation();
  const Wrapper: React.ComponentType<any> = onPress ? TouchableOpacity : View;
  const press = onPress
    ? () => {
        haptics.tap();
        onPress();
      }
    : undefined;
  const title = tx(evidence.title, lang);
  const text = tx(evidence.text, lang);
  const time = timeIn(evidence);
  const pad = compact ? spacing[3] : spacing[4];

  switch (evidence.visual) {
    case "report":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={[styles.paper, { padding: pad }]}>
          <View style={styles.paperHead}>
            <Text style={styles.paperKicker}>{t("evidenceVisual.report")}</Text>
            <View style={styles.fileStamp}>
              <Text style={styles.fileStampText}>{t("evidenceVisual.file")}</Text>
            </View>
          </View>
          <Text style={styles.paperTitle}>{title}</Text>
          <View style={styles.rule} />
          <Text style={styles.paperText}>{text}</Text>
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    case "photo":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={[styles.polaroid, compact && styles.unrotated]}>
          <View style={styles.photo}>
            {subject ? (
              <Portrait seed={subject.suspect.name.en} gender={subject.suspect.gender} color={subject.color} size={compact ? 180 : 200} square />
            ) : (
              <Icon name="user" size={48} color="#555" />
            )}
            {time && <Text style={styles.photoStamp}>{time}</Text>}
          </View>
          <Text style={styles.polaroidTitle}>{title}</Text>
          <Text style={styles.polaroidText}>{text}</Text>
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    case "phone":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={[styles.phone, { padding: compact ? 10 : 14 }]}>
          <View style={styles.phoneStatus}>
            <Text style={styles.phoneClock}>{time ?? ""}</Text>
            <View style={styles.phoneNotch} />
            <Icon name="phone" size={12} color="#8A8A96" />
          </View>
          <View style={styles.notif}>
            <View style={styles.notifIcon}>
              <Icon name="phone" size={16} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.notifTitle}>{title}</Text>
              <Text style={styles.notifText}>{text}</Text>
            </View>
          </View>
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    case "lock":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={[styles.receipt, { padding: pad }]}>
          <Text style={styles.receiptHead}>{t("evidenceVisual.lock")}</Text>
          <View style={styles.dashed} />
          <Text style={styles.receiptTitle}>{title}</Text>
          <Text style={styles.receiptText}>{text}</Text>
          <View style={styles.dashed} />
          <Barcode />
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    case "lab":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={[styles.lab, { padding: pad }]}>
          <Text style={styles.labHead}>{t("evidenceVisual.lab")}</Text>
          <View style={styles.labRow}>
            <View style={styles.labPrint}>
              <Fingerprint size={compact ? 38 : 46} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.labTitle}>{title}</Text>
              <Text style={styles.labText}>{text}</Text>
            </View>
          </View>
          <View style={styles.matchStamp}>
            <Text style={styles.matchStampText}>{t("evidenceVisual.match")}</Text>
          </View>
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    case "witness":
    case "note":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={[styles.note, compact && styles.unrotated, { padding: pad }]}>
          <View style={styles.noteMargin} />
          <Text style={styles.noteKicker}>{title}</Text>
          <Text style={styles.noteText}>{text}</Text>
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    case "object":
      return (
        <Wrapper activeOpacity={0.8} onPress={press} style={styles.bag}>
          <View style={styles.bagStrip}>
            <Text style={styles.bagStripText}>{t("evidenceVisual.evidence")}</Text>
            <Text style={styles.bagStripText}>#{evidence.id === "ev_trap" ? "07" : "12"}</Text>
          </View>
          <View style={[styles.bagBody, { padding: pad }]}>
            <View style={styles.bagIcon}>
              <Icon name={KIND_ICON[evidence.kind]} size={22} color="#C9D6DE" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.bagTitle}>{title}</Text>
              <Text style={styles.bagText}>{text}</Text>
            </View>
          </View>
          {isNew && <NewTag floating />}
        </Wrapper>
      );

    default:
      return (
        <Wrapper
          activeOpacity={0.75}
          onPress={press}
          style={[styles.card, compact && styles.cardCompact, onPress && styles.cardPressable]}
        >
          <View style={styles.evidenceTop}>
            <View style={styles.kindIcon}>
              <Icon name={KIND_ICON[evidence.kind]} size={16} color={colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.kindLabel}>{t(`evidenceKind.${evidence.kind}`)}</Text>
              <Text style={styles.evidenceTitle}>{title}</Text>
            </View>
            {isNew && <NewTag />}
          </View>
          <Text style={styles.evidenceText}>{text}</Text>
        </Wrapper>
      );
  }
}

const PAPER = "#ECE5D3";
const PAPER_INK = "#2A2418";

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing[4],
  },
  cardCompact: { padding: spacing[3] },
  cardPressable: { borderColor: colors.border.amber },
  suspectHeader: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  name: { fontFamily: typography.families.semibold, fontSize: typography.sizes.md, color: colors.text.primary },
  role: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.secondary },
  motiveRow: { marginTop: spacing[3], gap: 2 },
  motive: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.soft },
  motiveLabel: {
    fontFamily: typography.families.mono,
    fontSize: 9.5,
    letterSpacing: 1.2,
    color: colors.text.label,
    textTransform: "uppercase",
  },
  liarPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.coral + "22",
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 2,
  },
  liarPillText: { fontFamily: typography.families.mono, fontSize: 9, color: colors.coral, letterSpacing: 0.6 },

  thread: { gap: spacing[2], marginTop: spacing[3], paddingStart: spacing[2] },
  bubble: {
    backgroundColor: colors.bg.tertiary,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    paddingEnd: spacing[6],
    minHeight: 44,
    justifyContent: "center",
  },
  bubbleLie: { borderColor: colors.coral + "66", backgroundColor: colors.coral + "10" },
  bubbleHinted: { borderColor: colors.amber, borderWidth: 1.5 },
  bubbleText: {
    fontFamily: typography.families.body,
    fontSize: typography.sizes.base,
    color: colors.text.primary,
    lineHeight: typography.sizes.base * 1.45,
  },
  bubbleTextLie: { textDecorationLine: "line-through", color: colors.text.muted },
  challenge: { position: "absolute", end: 10, bottom: 10 },
  hintedText: { marginTop: 4, fontFamily: typography.families.medium, fontSize: typography.sizes.xs, color: colors.amber },
  dots: { flexDirection: "row", gap: 5, paddingVertical: 4 },
  dotTyping: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.text.secondary },

  stamp: {
    position: "absolute",
    end: 12,
    top: "50%",
    marginTop: -16,
    borderWidth: 2.5,
    borderColor: colors.coral,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 2,
    backgroundColor: colors.bg.primary + "AA",
  },
  stampText: { fontFamily: typography.families.monoBold, fontSize: 18, color: colors.coral, letterSpacing: 3 },
  stampBig: {
    borderWidth: 4,
    borderColor: colors.coral,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 4,
    backgroundColor: colors.bg.primary + "88",
  },
  stampBigText: { fontFamily: typography.families.monoBold, fontSize: 34, color: colors.coral, letterSpacing: 6 },

  newTag: { backgroundColor: colors.amber, borderRadius: radii.pill, paddingHorizontal: 6, paddingVertical: 1 },
  newTagFloating: { position: "absolute", top: -8, end: 10, zIndex: 2 },
  newTagText: { fontFamily: typography.families.monoBold, fontSize: 8.5, color: colors.text.inverse, letterSpacing: 1 },

  // Generic evidence
  evidenceTop: { flexDirection: "row", alignItems: "center", gap: spacing[3], marginBottom: spacing[2] },
  kindIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.amberFaint,
    alignItems: "center",
    justifyContent: "center",
  },
  kindLabel: { fontFamily: typography.families.mono, fontSize: 9.5, letterSpacing: 1, color: colors.text.label, textTransform: "uppercase" },
  evidenceTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: colors.text.primary },
  evidenceText: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.soft, lineHeight: typography.sizes.sm * 1.55 },

  unrotated: { transform: [{ rotate: "0deg" }] },

  // Police report
  paper: { backgroundColor: PAPER, borderRadius: 4, gap: 6 },
  paperHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  paperKicker: { fontFamily: typography.families.monoBold, fontSize: 9.5, letterSpacing: 1.6, color: "#6B5E45", textTransform: "uppercase" },
  fileStamp: { borderWidth: 1.5, borderColor: "#A33A2E", borderRadius: 3, paddingHorizontal: 5, transform: [{ rotate: "4deg" }] },
  fileStampText: { fontFamily: typography.families.monoBold, fontSize: 9, color: "#A33A2E", letterSpacing: 1 },
  paperTitle: { fontFamily: typography.families.display, fontSize: typography.sizes.lg, color: PAPER_INK },
  rule: { height: 1, backgroundColor: "#C9BFA6" },
  paperText: { fontFamily: typography.families.mono, fontSize: 12.5, lineHeight: 19, color: PAPER_INK },

  // Polaroid
  polaroid: {
    backgroundColor: "#F4F1EA",
    padding: 10,
    paddingBottom: 14,
    borderRadius: 3,
    alignSelf: "center",
    width: "92%",
    transform: [{ rotate: "-1.5deg" }],
    gap: 6,
  },
  photo: {
    backgroundColor: "#17171C",
    aspectRatio: 4 / 3,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  photoStamp: {
    position: "absolute",
    end: 8,
    bottom: 6,
    fontFamily: typography.families.monoBold,
    fontSize: 12,
    color: "#FF9A3C",
  },
  polaroidTitle: { fontFamily: typography.families.displayItalic, fontSize: typography.sizes.md, color: PAPER_INK },
  polaroidText: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: "#4A4234", lineHeight: 19 },

  // Phone
  phone: { backgroundColor: "#0B0B0E", borderRadius: 24, borderWidth: 2, borderColor: "#34343E", gap: 10 },
  phoneStatus: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 6 },
  phoneClock: { fontFamily: typography.families.semibold, fontSize: 12, color: "#E6E6EE", minWidth: 40 },
  phoneNotch: { width: 54, height: 14, borderRadius: 7, backgroundColor: "#1C1C22" },
  notif: { flexDirection: "row", gap: 10, backgroundColor: "#22222A", borderRadius: 16, padding: 12 },
  notifIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: "#3D7BE0", alignItems: "center", justifyContent: "center" },
  notifTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.sm, color: "#FFFFFF" },
  notifText: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: "#C8C8D2", lineHeight: 19, marginTop: 2 },

  // Receipt (door lock log)
  receipt: { backgroundColor: "#F2EFE6", borderRadius: 2, gap: 6, alignSelf: "center", width: "88%" },
  receiptHead: { fontFamily: typography.families.monoBold, fontSize: 11, letterSpacing: 2, color: PAPER_INK, textAlign: "center" },
  dashed: { borderTopWidth: 1.5, borderStyle: "dashed", borderColor: "#9A9282" },
  receiptTitle: { fontFamily: typography.families.monoBold, fontSize: 12.5, color: PAPER_INK },
  receiptText: { fontFamily: typography.families.mono, fontSize: 12.5, lineHeight: 19, color: PAPER_INK },
  barcode: { flexDirection: "row", gap: 1.5, alignSelf: "center", marginTop: 2 },

  // Forensic lab
  lab: { backgroundColor: "#DCE4E7", borderRadius: 6, gap: 8, overflow: "hidden" },
  labHead: { fontFamily: typography.families.monoBold, fontSize: 9.5, letterSpacing: 1.6, color: "#3B5468" },
  labRow: { flexDirection: "row", gap: spacing[3], alignItems: "center" },
  labPrint: { backgroundColor: "#F3F6F7", borderRadius: 6, padding: 6, borderWidth: 1, borderColor: "#B9C7CE" },
  labTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: "#1D2B36" },
  labText: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: "#2E3E4A", lineHeight: 19 },
  matchStamp: {
    position: "absolute",
    end: 10,
    top: 8,
    borderWidth: 2,
    borderColor: "#A33A2E",
    borderRadius: 4,
    paddingHorizontal: 6,
    transform: [{ rotate: "8deg" }],
  },
  matchStampText: { fontFamily: typography.families.monoBold, fontSize: 11, color: "#A33A2E", letterSpacing: 2 },

  // Notepad (witness / account)
  note: { backgroundColor: "#F1E6C2", borderRadius: 2, paddingStart: spacing[6], gap: 6, transform: [{ rotate: "0.8deg" }] },
  noteMargin: { position: "absolute", start: 18, top: 0, bottom: 0, width: 1.5, backgroundColor: "#D98A7E" },
  noteKicker: { fontFamily: typography.families.monoBold, fontSize: 10, letterSpacing: 1, color: "#7A6A42", textTransform: "uppercase" },
  noteText: { fontFamily: typography.families.displayItalic, fontSize: typography.sizes.md, color: "#2B2416", lineHeight: 25 },

  // Evidence bag
  bag: { borderRadius: 10, borderWidth: 1.5, borderColor: "#7E8E99", backgroundColor: "#232830", overflow: "hidden" },
  bagStrip: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#9B3434", paddingHorizontal: 12, paddingVertical: 4 },
  bagStripText: { fontFamily: typography.families.monoBold, fontSize: 10, letterSpacing: 2, color: "#FFFFFF" },
  bagBody: { flexDirection: "row", gap: spacing[3], alignItems: "center" },
  bagIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF14", alignItems: "center", justifyContent: "center" },
  bagTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: "#EEF2F5" },
  bagText: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: "#B9C4CC", lineHeight: 19 },
});
