import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useFonts } from "expo-font";
import {
  DMSerifDisplay_400Regular,
  DMSerifDisplay_400Regular_Italic,
} from "@expo-google-fonts/dm-serif-display";
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { SpaceMono_400Regular, SpaceMono_700Bold } from "@expo-google-fonts/space-mono";
import { RootNavigator } from "./src/navigation";
import { LoadingScreen } from "./src/screens/LoadingScreen";
import { ErrorBoundary } from "./src/components/ErrorBoundary";
import { initializeAds } from "./src/services/ads";
import { initMonitoring } from "./src/services/monitoring";
import { refreshReminders } from "./src/services/notifications";
import { initI18n } from "./src/i18n";
import { usePlayerHydrated } from "./src/game/player.store";

/**
 * Fully offline app: no accounts, no server. Boot = fonts + language + the
 * player save (AsyncStorage). Ads and the local reminder start in the
 * background and never block the first screen.
 */
export default function App() {
  const [i18nReady, setI18nReady] = useState(false);
  const hydrated = usePlayerHydrated();
  const [fontsLoaded] = useFonts({
    DMSerifDisplay: DMSerifDisplay_400Regular,
    "DMSerifDisplay-Italic": DMSerifDisplay_400Regular_Italic,
    "SpaceGrotesk-Regular": SpaceGrotesk_400Regular,
    "SpaceGrotesk-Medium": SpaceGrotesk_500Medium,
    "SpaceGrotesk-SemiBold": SpaceGrotesk_600SemiBold,
    "SpaceGrotesk-Bold": SpaceGrotesk_700Bold,
    SpaceMono: SpaceMono_400Regular,
    "SpaceMono-Bold": SpaceMono_700Bold,
  });

  useEffect(() => {
    initMonitoring();
    // Resolve the language before first render so nothing flashes in the wrong one.
    initI18n()
      .finally(() => setI18nReady(true))
      .then(() => refreshReminders());
    initializeAds();
  }, []);

  const ready = fontsLoaded && i18nReady && hydrated;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <ErrorBoundary>{ready ? <RootNavigator /> : <LoadingScreen />}</ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
