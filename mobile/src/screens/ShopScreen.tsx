import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { colors, radii, spacing, typography } from "../theme";
import { Icon } from "../components/ui/Icon";
import { ScreenHeader } from "../components/ui/ScreenHeader";
import { SectionLabel } from "../components/ui/SectionLabel";
import { AppPopup } from "../components/ui/AppPopup";
import { levelForXp, SHOP_ITEMS, type ShopItem, type ShopItemType } from "../game/catalog";
import { usePlayer } from "../game/player.store";
import { showRewardedAd } from "../services/ads";

type Popup =
  | { kind: "confirm"; item: ShopItem }
  | { kind: "bought" }
  | { kind: "coins" }
  | { kind: "level"; level: number }
  | { kind: "gotHint" }
  | { kind: "noVideo" };

export function ShopScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { coins, hints, xp, inventory, avatar, title } = usePlayer();
  const { buy, equip, addHints } = usePlayer.getState();
  const level = levelForXp(xp);
  const [popup, setPopup] = useState<Popup | null>(null);

  const name = (id: string) => t(`shop.items.${id}.name` as any);

  function onItem(item: ShopItem) {
    const owned = item.type !== "hint" && inventory.includes(item.id);
    if (owned) return equip(item.id);
    if (item.requiredLevel && level < item.requiredLevel) return setPopup({ kind: "level", level: item.requiredLevel });
    if (coins < item.price) return setPopup({ kind: "coins" });
    setPopup({ kind: "confirm", item });
  }

  function confirmBuy(item: ShopItem) {
    const r = buy(item.id);
    if (r === "ok") {
      if (item.type !== "hint") equip(item.id);
      setPopup({ kind: "bought" });
    } else if (r === "coins") setPopup({ kind: "coins" });
    else setPopup(null);
  }

  async function freeHint() {
    const earned = await showRewardedAd("shop_free_hint");
    if (earned) {
      addHints(1);
      setPopup({ kind: "gotHint" });
    } else setPopup({ kind: "noVideo" });
  }

  const section = (type: ShopItemType, label: string) => (
    <>
      <SectionLabel style={{ marginTop: spacing[5] }}>{label}</SectionLabel>
      <View style={styles.grid}>
        {SHOP_ITEMS.filter((i) => i.type === type).map((item) => {
          const owned = item.type !== "hint" && inventory.includes(item.id);
          const equipped = item.id === avatar || item.id === title;
          const locked = !!item.requiredLevel && level < item.requiredLevel;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.item, equipped && styles.itemEquipped]}
              onPress={() => onItem(item)}
              activeOpacity={0.8}
            >
              <View style={styles.itemIcon}>
                <Icon name={item.icon} size={26} color={locked ? colors.text.faint : colors.amberLight} />
              </View>
              <Text style={styles.itemName} numberOfLines={2}>
                {name(item.id)}
              </Text>
              <Text style={styles.itemDesc} numberOfLines={2}>
                {t(`shop.items.${item.id}.desc` as any)}
              </Text>
              <View style={[styles.price, owned && styles.priceOwned]}>
                {owned ? (
                  <Text style={[styles.priceText, { color: equipped ? colors.green : colors.text.soft }]}>
                    {equipped ? t("shop.equipped") : t("shop.equip")}
                  </Text>
                ) : locked ? (
                  <>
                    <Icon name="lock" size={12} color={colors.text.muted} />
                    <Text style={[styles.priceText, { color: colors.text.muted }]}>
                      {t("shop.level", { level: item.requiredLevel })}
                    </Text>
                  </>
                ) : (
                  <>
                    <Icon name="coin" size={13} color={colors.amber} />
                    <Text style={styles.priceText} allowFontScaling={false}>
                      {item.price}
                    </Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing[8] }}>
        <ScreenHeader
          kicker={t("shop.subtitle")}
          title={t("shop.title")}
          right={
            <View style={{ flexDirection: "row", gap: spacing[2] }}>
              <View style={styles.chip}>
                <Icon name="coin" size={15} color={colors.amber} />
                <Text style={styles.chipText}>{coins}</Text>
              </View>
              <View style={styles.chip}>
                <Icon name="hint" size={15} color={colors.amber} />
                <Text style={styles.chipText}>{hints}</Text>
              </View>
            </View>
          }
        />
        <TouchableOpacity style={styles.free} onPress={freeHint} activeOpacity={0.8}>
          <Icon name="video" size={22} color={colors.amber} />
          <View style={{ flex: 1 }}>
            <Text style={styles.freeTitle}>{t("shop.freeHint")}</Text>
            <Text style={styles.freeBody}>{t("shop.freeHintBody")}</Text>
          </View>
          <Icon name="forward" size={18} color={colors.text.muted} />
        </TouchableOpacity>
        {section("hint", t("shop.hints"))}
        {section("avatar", t("shop.avatars"))}
        {section("title", t("shop.titles"))}
      </ScrollView>

      <AppPopup
        visible={popup?.kind === "confirm"}
        variant="info"
        icon="coin"
        title={popup?.kind === "confirm" ? t("shop.buyTitle", { name: name(popup.item.id) }) : ""}
        message={popup?.kind === "confirm" ? t("shop.buyBody", { price: popup.item.price }) : ""}
        buttons={[
          { label: t("common.cancel"), variant: "secondary", onPress: () => setPopup(null) },
          { label: t("shop.buy"), onPress: () => popup?.kind === "confirm" && confirmBuy(popup.item) },
        ]}
        onClose={() => setPopup(null)}
      />
      <AppPopup visible={popup?.kind === "bought"} variant="success" title={t("shop.bought")} onClose={() => setPopup(null)} />
      <AppPopup
        visible={popup?.kind === "coins"}
        variant="warning"
        icon="coin"
        title={t("shop.notEnough")}
        message={t("shop.notEnoughBody")}
        onClose={() => setPopup(null)}
      />
      <AppPopup
        visible={popup?.kind === "level"}
        variant="warning"
        icon="lock"
        title={popup?.kind === "level" ? t("shop.levelLocked", { level: popup.level }) : ""}
        onClose={() => setPopup(null)}
      />
      <AppPopup visible={popup?.kind === "gotHint"} variant="success" icon="hint" title={t("shop.gotHint")} onClose={() => setPopup(null)} />
      <AppPopup visible={popup?.kind === "noVideo"} variant="warning" icon="video" title={t("case.noVideo")} onClose={() => setPopup(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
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
  chipText: { fontFamily: typography.families.monoBold, fontSize: typography.sizes.sm, color: colors.text.primary },
  free: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    marginHorizontal: spacing[5],
    padding: spacing[4],
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.amber,
    backgroundColor: colors.amberFaint,
  },
  freeTitle: { fontFamily: typography.families.semibold, fontSize: typography.sizes.base, color: colors.text.primary },
  freeBody: { fontFamily: typography.families.body, fontSize: typography.sizes.sm, color: colors.text.secondary },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing[3], paddingHorizontal: spacing[5] },
  item: {
    width: "47.5%",
    flexGrow: 1,
    backgroundColor: colors.bg.secondary,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    padding: spacing[3],
    gap: 6,
  },
  itemEquipped: { borderColor: colors.green },
  itemIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.bg.tertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  itemName: { fontFamily: typography.families.semibold, fontSize: typography.sizes.sm, color: colors.text.primary },
  itemDesc: { fontFamily: typography.families.body, fontSize: typography.sizes.xs, color: colors.text.muted, minHeight: 30 },
  price: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: radii.sm,
    backgroundColor: colors.amberFaint,
    paddingVertical: 8,
    minHeight: 36,
  },
  priceOwned: { backgroundColor: colors.bg.tertiary },
  priceText: { fontFamily: typography.families.monoBold, fontSize: typography.sizes.sm, color: colors.amberLight, flexShrink: 0 },
});
