import React from "react";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AppNavigator } from "./AppNavigator";
import { CaseScreen } from "../screens/CaseScreen";
import { AchievementsScreen } from "../screens/AchievementsScreen";
import { OnboardingScreen } from "../screens/OnboardingScreen";
import { usePlayer } from "../game/player.store";
import { colors } from "../theme";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg.primary, card: colors.bg.elevated, primary: colors.amber },
};

/** Render only after the player save has hydrated (see App.tsx). */
export function RootNavigator() {
  // Read once: the initial route is decided at mount; onboarding then resets
  // the stack itself when it finishes.
  const onboarded = usePlayer.getState().onboarded;
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        initialRouteName={onboarded ? "Tabs" : "Onboarding"}
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.primary } }}
      >
        <Stack.Screen name="Tabs" component={AppNavigator} />
        <Stack.Screen name="Case" component={CaseScreen} options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="Achievements" component={AchievementsScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: "fade" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
