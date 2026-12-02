import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import Card from "./Card";
import { useAuth } from "../src/context/AuthContext";
import { getJobSummary } from "../src/utils/adviserApi";
import {
  currentFyEndYear,
  findCurrentYear,
  fyEndYear,
  getToggleYears,
} from "../src/utils/financialYear";
import { JobPhase, JobSummary } from "../src/navigation/types";
import { colors } from "../src/theme/colors";

type Props = {
  refreshTrigger: number;
};

const PHASES: { phase: JobPhase; label: string; color: string }[] = [
  { phase: "notStarted", label: "Not started", color: "#8FA9D9" },
  { phase: "inProgress", label: "In progress", color: "#F5B700" },
  { phase: "lodged", label: "Lodged", color: "#5BCB5B" },
];

// Jobs at a stage, across every job type
const stageTotal = (summary: JobSummary, code: string) =>
  summary.jobTypes.reduce((sum, jt) => sum + (jt.stageCounts[code] ?? 0), 0);

const phaseTotals = (summary: JobSummary) => {
  const totals: Record<JobPhase, number> = {
    notStarted: 0,
    inProgress: 0,
    lodged: 0,
  };
  summary.stages.forEach((stage) => {
    if (stage.phase) totals[stage.phase] += stageTotal(summary, stage.code);
  });
  return totals;
};

export default function AdviserJobSummary({ refreshTrigger }: Props) {
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const [summary, setSummary] = useState<JobSummary | null>(null);
  const [selectedYearId, setSelectedYearId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // Ignores replies to requests that a newer one replaced
  const requestId = useRef(0);

  const load = useCallback(
    async (yearId: number | null) => {
      if (!authToken) return;
      const id = ++requestId.current;
      setLoading(true);
      setError(false);

      try {
        let result = await getJobSummary(authToken, yearId ?? undefined);

        // The server's idea of the current year can lag; open on the real current year
        if (yearId == null) {
          const shownEnd = result.financialYear && fyEndYear(result.financialYear);
          const current = findCurrentYear(result.availableFinancialYears);
          if (current && shownEnd !== currentFyEndYear()) {
            result = await getJobSummary(authToken, current.id);
          }
        }

        if (id !== requestId.current) return;
        setSummary(result);
        setSelectedYearId(result.financialYear?.id ?? yearId);
      } catch (err) {
        console.error("Failed to load job summary:", err);
        if (id === requestId.current) setError(true);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [authToken]
  );

  // First load, and pull to refresh of whichever year is showing
  const selectedRef = useRef(selectedYearId);
  selectedRef.current = selectedYearId;
  useEffect(() => {
    load(selectedRef.current);
  }, [load, refreshTrigger]);

  const selectYear = (yearId: number) => {
    if (loading || yearId === selectedYearId) return;
    setSelectedYearId(yearId);
    load(yearId);
  };

  if (!summary) {
    return (
      <Card>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Text style={styles.emptyText}>
            {error ? "Couldn't load job summary." : "No job summary available."}
          </Text>
        )}
      </Card>
    );
  }

  const totals = phaseTotals(summary);
  const totalJobs = totals.notStarted + totals.inProgress + totals.lodged;
  const years = getToggleYears(summary.availableFinancialYears);
  const inProgressStages = summary.stages
    .filter((stage) => stage.phase === "inProgress")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const jobTypes = summary.jobTypes
    .filter((jt) => jt.total > 0)
    .sort((a, b) => b.total - a.total);
  const yearLabel = summary.financialYear?.label ?? "this year";

  return (
    <View style={loading && styles.dimmed}>
      <View style={styles.navyCard}>
        <View style={styles.navyTopRow}>
          <View>
            <Text style={styles.navyLabel}>Total jobs</Text>
            <Text style={styles.navyValue}>{totalJobs}</Text>
          </View>
          <View style={styles.yearToggle}>
            {years.map((fy) => {
              const selected = fy.id === selectedYearId;
              return (
                <TouchableOpacity
                  key={fy.id}
                  style={[styles.yearPill, selected && styles.yearPillSelected]}
                  onPress={() => selectYear(fy.id)}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: loading }}
                >
                  <Text
                    style={[styles.yearText, selected && styles.yearTextSelected]}
                  >
                    {fy.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {totalJobs > 0 && (
          <View style={styles.bar}>
            {PHASES.filter(({ phase }) => totals[phase] > 0).map(
              ({ phase, color }) => (
                <View
                  key={phase}
                  style={{ flex: totals[phase], backgroundColor: color }}
                />
              )
            )}
          </View>
        )}

        <View style={styles.tiles}>
          {PHASES.map(({ phase, label, color }) => (
            <View key={phase} style={styles.tile}>
              <View style={styles.tileLabelRow}>
                <View style={[styles.swatch, { backgroundColor: color }]} />
                <Text style={styles.tileLabel} numberOfLines={1}>
                  {label}
                </Text>
              </View>
              <Text style={styles.tileValue}>{totals[phase]}</Text>
            </View>
          ))}
        </View>
      </View>

      {inProgressStages.length > 0 && (
        <Card>
          <Text style={styles.cardTitle}>In progress by stage</Text>
          {inProgressStages.map((stage, index) => (
            <View
              key={stage.code}
              style={[styles.row, index > 0 && styles.rowBorder]}
            >
              <Text style={styles.rowLabel}>{stage.name}</Text>
              <Text style={styles.rowValue}>
                {stageTotal(summary, stage.code)}
              </Text>
            </View>
          ))}
        </Card>
      )}

      <Card>
        <Text style={styles.cardTitle}>Jobs by type</Text>
        {jobTypes.length === 0 ? (
          <Text style={styles.emptyText}>No jobs for {yearLabel}.</Text>
        ) : (
          jobTypes.map((jt, index) => (
            <View
              key={jt.jobTypeName}
              style={[styles.row, index > 0 && styles.rowBorder]}
            >
              <Text style={styles.rowLabel}>{jt.jobTypeName}</Text>
              <Text style={styles.rowValue}>{jt.total}</Text>
            </View>
          ))
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  dimmed: {
    opacity: 0.5,
  },
  navyCard: {
    backgroundColor: colors.primary,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
  },
  navyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  navyLabel: {
    fontSize: RFPercentage(1.9),
    color: "#C9D3E6",
  },
  navyValue: {
    fontSize: RFPercentage(4.4),
    fontWeight: "bold",
    color: "#fff",
    marginTop: 2,
  },
  yearToggle: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 16,
    padding: 3,
  },
  yearPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 13,
  },
  yearPillSelected: {
    backgroundColor: "#fff",
  },
  yearText: {
    fontSize: RFPercentage(1.7),
    fontWeight: "600",
    color: "#C9D3E6",
  },
  yearTextSelected: {
    color: colors.primary,
  },
  bar: {
    flexDirection: "row",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    marginTop: 16,
    gap: 2,
  },
  tiles: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  tile: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    padding: 10,
  },
  tileLabelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  tileLabel: {
    flexShrink: 1,
    fontSize: RFPercentage(1.6),
    color: "#C9D3E6",
  },
  tileValue: {
    fontSize: RFPercentage(2.8),
    fontWeight: "bold",
    color: "#fff",
    marginTop: 4,
  },
  cardTitle: {
    fontSize: RFPercentage(2.2),
    fontWeight: "bold",
    color: colors.primary,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E7EB",
  },
  rowLabel: {
    flex: 1,
    fontSize: RFPercentage(1.9),
    color: "#333",
    marginRight: 12,
  },
  rowValue: {
    fontSize: RFPercentage(2),
    fontWeight: "bold",
    color: colors.primary,
  },
  emptyText: {
    fontSize: RFPercentage(1.9),
    color: "#6B7280",
    paddingVertical: 8,
  },
});
