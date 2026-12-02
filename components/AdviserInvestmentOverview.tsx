import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import Card from "./Card";
import { useAuth } from "../src/context/AuthContext";
import { getInvestmentOverview } from "../src/utils/adviserApi";
import {
  formatCompactCurrency,
  formatCurrency,
  formatShortDate,
} from "../src/utils/format";
import { InvestmentOverview } from "../src/navigation/types";
import { colors } from "../src/theme/colors";

type Props = {
  refreshTrigger: number;
};

const ENTITY_COLORS = [
  "#5B8DEF",
  "#4FB3A0",
  "#E0A63B",
  "#D9707A",
  "#9B7FD9",
  "#7A8699",
];

const GREEN = { background: "#E3F4E8", text: "#1E7B3C" };
const AMBER = { background: "#FDF0DC", text: "#A15C07" };

const formatPercent = (value: number) =>
  value > 0 && value < 1 ? "<1%" : `${Math.round(value)}%`;

const formatClients = (count: number) =>
  `${count.toLocaleString("en-AU")} ${count === 1 ? "client" : "clients"}`;

// "Company, Individual or Partnership"
const joinWithOr = (items: string[]) =>
  items.length <= 1
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;

// "2026-11-19" as a local date, so it doesn't shift a day in other time zones
const parseLocalDate = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
};

export default function AdviserInvestmentOverview({ refreshTrigger }: Props) {
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const [overview, setOverview] = useState<InvestmentOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    if (!authToken) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(false);

    getInvestmentOverview(authToken)
      .then((data) => {
        if (id === requestId.current) setOverview(data);
      })
      .catch((err) => {
        console.error("Failed to load investment overview:", err);
        if (id === requestId.current) setError(true);
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [authToken, refreshTrigger]);

  if (!overview) {
    return (
      <Card>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Text style={styles.emptyText}>
            {error
              ? "Couldn't load investment overview."
              : "No investment overview available."}
          </Text>
        )}
      </Card>
    );
  }

  const activeTypes = overview.entityTypes
    .filter((type) => type.clientCount > 0)
    .sort((a, b) => b.totalBalance - a.totalBalance);
  const zeroTypes = overview.entityTypes
    .filter((type) => type.clientCount <= 0)
    .map((type) => type.entityType);
  const activeTotal = activeTypes.reduce((sum, t) => sum + t.totalBalance, 0);
  const entityColor = (index: number) =>
    ENTITY_COLORS[index % ENTITY_COLORS.length];

  const checks = overview.portfolioChecks;
  const clearCount = checks.filter((check) => check.clientCount === 0).length;
  const allClear = clearCount === checks.length;

  return (
    <View style={loading && styles.dimmed}>
      <View style={styles.navyCard}>
        <Text style={styles.navyLabel}>Funds under management</Text>
        <Text style={styles.navyValue} adjustsFontSizeToFit numberOfLines={1}>
          {formatCurrency(overview.fundsUnderManagement, 0)}
        </Text>

        <View style={styles.tiles}>
          <View style={styles.tile}>
            <Text style={styles.tileLabel}>Portfolio clients</Text>
            <Text style={styles.tileValue}>
              {overview.portfolioClients.toLocaleString("en-AU")}
            </Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.tileLabel}>Average balance</Text>
            <Text style={styles.tileValue} adjustsFontSizeToFit numberOfLines={1}>
              {formatCurrency(overview.averageBalance, 0)}
            </Text>
          </View>
        </View>

        {activeTotal > 0 && (
          <>
            <View style={styles.bar}>
              {activeTypes.map((type, index) =>
                type.totalBalance > 0 ? (
                  <View
                    key={type.entityType}
                    style={{
                      flex: type.totalBalance,
                      backgroundColor: entityColor(index),
                    }}
                  />
                ) : null
              )}
            </View>
            <View style={styles.legend}>
              {activeTypes.map((type, index) => (
                <View key={type.entityType} style={styles.legendItem}>
                  <View
                    style={[styles.swatch, { backgroundColor: entityColor(index) }]}
                  />
                  <Text style={styles.legendText}>
                    {type.entityType}{" "}
                    {formatPercent((type.totalBalance / activeTotal) * 100)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>

      <Card>
        <Text style={styles.cardTitle}>Business overview</Text>
        {activeTypes.map((type, index) => (
          <View
            key={type.entityType}
            style={[styles.row, index > 0 && styles.rowBorder]}
          >
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>{type.entityType}</Text>
              <Text style={styles.rowSubtext}>
                {formatClients(type.clientCount)}
              </Text>
            </View>
            <View style={styles.rowAmounts}>
              <Text style={styles.rowValue}>
                {formatCompactCurrency(type.totalBalance)}
              </Text>
              <Text style={styles.rowSubtext}>
                Avg {formatCompactCurrency(type.averageBalance)}
              </Text>
            </View>
          </View>
        ))}
        {zeroTypes.length > 0 && (
          <Text style={styles.footnote}>No {joinWithOr(zeroTypes)} clients</Text>
        )}
      </Card>

      {checks.length > 0 && (
        <Card>
          <View style={styles.titleRow}>
            <Text style={[styles.cardTitle, styles.titleFlex]}>
              Portfolio checks
            </Text>
            <View
              style={[
                styles.pill,
                { backgroundColor: (allClear ? GREEN : AMBER).background },
              ]}
            >
              <Text
                style={[styles.pillText, { color: (allClear ? GREEN : AMBER).text }]}
              >
                {clearCount} of {checks.length} clear
              </Text>
            </View>
          </View>
          {checks.map((check, index) => {
            const clear = check.clientCount === 0;
            const tone = clear ? GREEN : AMBER;
            return (
              <View
                key={check.checkKey || check.label}
                style={[styles.row, index > 0 && styles.rowBorder]}
              >
                <Ionicons
                  name={clear ? "checkmark-circle" : "alert-circle"}
                  size={20}
                  color={tone.text}
                  style={styles.checkIcon}
                />
                <Text style={[styles.rowLabel, styles.titleFlex]}>
                  {check.label}
                </Text>
                <View style={[styles.pill, { backgroundColor: tone.background }]}>
                  <Text style={[styles.pillText, { color: tone.text }]}>
                    {check.clientCount}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {overview.topTenInvestments.length > 0 && (
        <Card>
          <Text style={styles.cardTitle}>Top 10 investments</Text>
          {!!overview.asAtDate && (
            <Text style={styles.cardSubtitle}>
              As at {formatShortDate(parseLocalDate(overview.asAtDate))}
            </Text>
          )}
          {overview.topTenInvestments.map((inv, index) => (
            <View
              key={`${inv.investmentCode}-${index}`}
              style={[styles.row, index > 0 && styles.rowBorder]}
            >
              <Text style={styles.rank}>{index + 1}</Text>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{inv.investmentCode}</Text>
                <Text style={styles.rowSubtext} numberOfLines={1}>
                  {[inv.investmentName, formatClients(inv.clientCount)]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
              <View style={styles.rowAmounts}>
                <Text style={styles.rowValue}>
                  {formatCompactCurrency(inv.marketValue)}
                </Text>
                <Text style={styles.rowSubtext}>
                  Avg {formatCompactCurrency(inv.averageValue)}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      )}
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
  navyLabel: {
    fontSize: RFPercentage(1.9),
    color: "#C9D3E6",
  },
  navyValue: {
    fontSize: RFPercentage(4.2),
    fontWeight: "bold",
    color: "#fff",
    marginTop: 2,
  },
  tiles: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  tile: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    padding: 10,
  },
  tileLabel: {
    fontSize: RFPercentage(1.6),
    color: "#C9D3E6",
  },
  tileValue: {
    fontSize: RFPercentage(2.6),
    fontWeight: "bold",
    color: "#fff",
    marginTop: 4,
  },
  bar: {
    flexDirection: "row",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    marginTop: 16,
    gap: 2,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
    columnGap: 14,
    rowGap: 6,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontSize: RFPercentage(1.6),
    color: "#C9D3E6",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  titleFlex: {
    flex: 1,
  },
  cardTitle: {
    fontSize: RFPercentage(2.2),
    fontWeight: "bold",
    color: colors.primary,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: RFPercentage(1.7),
    color: "#6B7280",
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
  rowText: {
    flex: 1,
    marginRight: 12,
  },
  rowLabel: {
    fontSize: RFPercentage(1.9),
    fontWeight: "600",
    color: "#333",
  },
  rowSubtext: {
    fontSize: RFPercentage(1.6),
    color: "#6B7280",
    marginTop: 2,
  },
  rowAmounts: {
    alignItems: "flex-end",
  },
  rowValue: {
    fontSize: RFPercentage(2),
    fontWeight: "bold",
    color: colors.primary,
  },
  rank: {
    width: 24,
    fontSize: RFPercentage(1.9),
    fontWeight: "bold",
    color: "#9CA3AF",
  },
  checkIcon: {
    marginRight: 10,
  },
  pill: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  pillText: {
    fontSize: RFPercentage(1.6),
    fontWeight: "bold",
  },
  footnote: {
    fontSize: RFPercentage(1.6),
    color: "#6B7280",
    marginTop: 8,
  },
  emptyText: {
    fontSize: RFPercentage(1.9),
    color: "#6B7280",
    paddingVertical: 8,
  },
});
