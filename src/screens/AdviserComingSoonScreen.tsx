import React from "react";
import { StyleSheet, View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useRoute } from "@react-navigation/native";
import { BottomTabParamListAdviser } from "../navigation/types";
import { colors } from "../theme/colors";

// Jobs, Queries and Inbox until their designs and endpoints are agreed
const TITLES: Partial<Record<keyof BottomTabParamListAdviser, string>> = {
  AdviserJobs: "Jobs",
  AdviserQueries: "Queries",
  AdviserInbox: "Inbox",
};

export default function AdviserComingSoonScreen() {
  const route = useRoute<RouteProp<BottomTabParamListAdviser>>();
  const title = TITLES[route.name] ?? "";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.body}>
        <Ionicons name="time-outline" size={48} color="#9CA3AF" />
        <Text style={styles.heading}>Coming soon</Text>
        <Text style={styles.text}>{title} will be available in a future update.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#eee",
  },
  title: {
    fontSize: RFPercentage(3),
    fontWeight: "bold",
    color: colors.primary,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  body: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  heading: {
    fontSize: RFPercentage(2.4),
    fontWeight: "bold",
    color: colors.primary,
    marginTop: 12,
  },
  text: {
    fontSize: RFPercentage(1.9),
    color: "#6B7280",
    textAlign: "center",
    marginTop: 6,
  },
});
