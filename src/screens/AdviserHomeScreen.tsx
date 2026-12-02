import React, { useState } from "react";
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  View,
  Text,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useRefreshTrigger } from "../../hooks/useRefreshTrigger";
import { useAdviserBadges } from "../context/AdviserBadgeContext";
import AdviserHeader from "../../components/AdviserHeader";
import AdviserJobSummary from "../../components/AdviserJobSummary";
import AdviserInvestmentOverview from "../../components/AdviserInvestmentOverview";
import { colors } from "../theme/colors";

type Section = "jobs" | "investments";

const SECTIONS: { key: Section; label: string }[] = [
  { key: "jobs", label: "Job Summary" },
  { key: "investments", label: "Investment Overview" },
];

export default function AdviserHomeScreen() {
  const { width, height } = useWindowDimensions();
  const { refreshBadgeCounts } = useAdviserBadges();
  // Reloads the visible section (via refreshTrigger) and the badge counts
  const { refreshTrigger, refreshing, onRefresh } =
    useRefreshTrigger(refreshBadgeCounts);
  const [section, setSection] = useState<Section>("jobs");
  const styles = getStyles(width);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ flexGrow: 1, paddingBottom: height * 0.02 }}
        showsVerticalScrollIndicator={false}
      >
        <AdviserHeader />
        <View style={styles.body}>
          <View style={styles.toggle}>
            {SECTIONS.map(({ key, label }) => {
              const selected = key === section;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.pill, selected && styles.pillSelected]}
                  onPress={() => setSection(key)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {section === "jobs" ? (
            <AdviserJobSummary refreshTrigger={refreshTrigger} />
          ) : (
            <AdviserInvestmentOverview refreshTrigger={refreshTrigger} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (width: number) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#eee",
    },
    body: {
      paddingHorizontal: width * 0.02,
    },
    toggle: {
      flexDirection: "row",
      gap: 8,
      marginTop: 4,
    },
    pill: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      backgroundColor: "#fff",
      borderWidth: 1,
      borderColor: "#E5E7EB",
    },
    pillSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    pillText: {
      fontSize: RFPercentage(1.8),
      fontWeight: "600",
      color: colors.primary,
    },
    pillTextSelected: {
      color: "#fff",
    },
  });
