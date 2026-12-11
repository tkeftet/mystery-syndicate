import type { NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

export type TabParamList = {
  HomeTab: undefined;
  StoryTab: undefined;
  ShopTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Onboarding: { replay?: boolean } | undefined;
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Case: { caseId: string };
  Achievements: undefined;
};

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;
