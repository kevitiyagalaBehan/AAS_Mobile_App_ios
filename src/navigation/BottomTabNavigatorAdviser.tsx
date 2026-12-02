import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useWindowDimensions } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AdviserHomeScreen from "../screens/AdviserHomeScreen";
import AdviserAccountsScreen from "../screens/AdviserAccountsScreen";
import AdviserComingSoonScreen from "../screens/AdviserComingSoonScreen";
import { badgeText, useAdviserBadges } from "../context/AdviserBadgeContext";
import { BottomTabParamListAdviser } from "./types";
import { colors } from "../theme/colors";

const Tab = createBottomTabNavigator<BottomTabParamListAdviser>();

export default function BottomTabAdviser() {
  const { badgeCounts } = useAdviserBadges();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tabBarStyle = {
    height: height * 0.075 + insets.bottom,
    paddingTop: height * 0.008,
    paddingBottom: insets.bottom,
  };

  return (
    <Tab.Navigator
      initialRouteName="AdviserHome"
      screenOptions={{
        headerShown: false,
        tabBarStyle,
        tabBarActiveTintColor: colors.link,
        tabBarLabelStyle: { fontSize: RFPercentage(1.4), fontWeight: "bold" },
        tabBarBadgeStyle: { fontSize: 10, fontWeight: "bold" },
      }}
    >
      <Tab.Screen
        name="AdviserHome"
        component={AdviserHomeScreen}
        options={{
          tabBarLabel: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="AdviserAccounts"
        component={AdviserAccountsScreen}
        options={{
          tabBarLabel: "Accounts",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="AdviserJobs"
        component={AdviserComingSoonScreen}
        options={{
          tabBarLabel: "Jobs",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="AdviserQueries"
        component={AdviserComingSoonScreen}
        options={{
          tabBarLabel: "Queries",
          tabBarBadge: badgeText(badgeCounts?.unansweredQueries),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="help-circle" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="AdviserInbox"
        component={AdviserComingSoonScreen}
        options={{
          tabBarLabel: "Inbox",
          tabBarBadge: badgeText(badgeCounts?.unreadInbox),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="mail" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
