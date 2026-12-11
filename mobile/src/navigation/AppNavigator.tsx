import React from "react";
import { View } from "react-native";
import { createBottomTabNavigator, BottomTabBar } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "../components/ui/Icon";
import { AdBanner } from "../features/ads/AdBanner";
import { HomeScreen } from "../screens/HomeScreen";
import { StoryScreen } from "../screens/StoryScreen";
import { ShopScreen } from "../screens/ShopScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { colors, typography } from "../theme";
import type { TabParamList } from "./types";

const Tab = createBottomTabNavigator<TabParamList>();

const TABS: { name: keyof TabParamList; component: React.ComponentType<any>; label: string; icon: IconName }[] = [
  { name: "HomeTab", component: HomeScreen, label: "tabs.home", icon: "home" },
  { name: "StoryTab", component: StoryScreen, label: "tabs.story", icon: "book" },
  { name: "ShopTab", component: ShopScreen, label: "tabs.shop", icon: "shop" },
  { name: "ProfileTab", component: ProfileScreen, label: "tabs.profile", icon: "user" },
];

/** Bottom tabs. The banner ad sits above the tab bar on these screens only —
 *  never during an investigation (the Case screen is outside the tabs). */
export function AppNavigator() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      tabBar={(props) => (
        <View>
          <AdBanner />
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg.elevated,
          borderTopColor: colors.border.subtle,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingBottom: 8 + insets.bottom,
          paddingTop: 10,
        },
        tabBarActiveTintColor: colors.amber,
        tabBarInactiveTintColor: colors.text.faint,
        tabBarLabelStyle: {
          fontFamily: typography.families.mono,
          fontSize: 9.5,
          letterSpacing: 0.4,
          marginTop: 2,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarLabel: t(tab.label as any),
            tabBarIcon: ({ color }) => <Icon name={tab.icon} size={22} color={color} />,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
