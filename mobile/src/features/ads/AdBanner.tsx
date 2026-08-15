import React from "react";
import { View, StyleSheet } from "react-native";
import { getAdsModule, getBannerAdUnitId } from "../../services/ads";
import { colors } from "../../theme";

/**
 * Anchored banner ad, meant to sit directly above the bottom tab bar (see
 * AppNavigator's custom `tabBar`). Renders nothing when the ads native module is
 * unavailable (Expo Go, or a build made before the ads package was added), so it
 * never crashes and simply takes no space there.
 *
 * Uses ANCHORED_ADAPTIVE_BANNER — Google's recommended size for a fixed bar
 * pinned to an edge; it sizes itself to the screen width and a sensible height.
 */
export function AdBanner() {
  const ads = getAdsModule();
  const unitId = getBannerAdUnitId();
  if (!ads || !unitId) return null;

  const { BannerAd, BannerAdSize } = ads;

  return (
    <View style={styles.wrap}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        // Personalization is governed by the UMP consent gathered at ads init.
        requestOptions={{}}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg.elevated,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
});
