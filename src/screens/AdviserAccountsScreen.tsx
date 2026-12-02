import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";
import { useClientView } from "../../hooks/useClientView";
import { getAdviserAccounts, markAccountViewed } from "../utils/adviserApi";
import { formatCompactCurrency } from "../utils/format";
import { normaliseKey } from "../utils/userRoute";
import { AccountsSummary, AdviserAccount } from "../navigation/types";
import { colors } from "../theme/colors";

const RECENT_LIMIT = 10;

// First letters of the first two words, ignoring punctuation: "Chen Family Super Fund" -> "CF"
const getAccountInitials = (name: string) =>
  name
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

// lastViewedAt is Australian local time with no offset. It's only used for ordering, so
// read it as device local time.
const parseLocalDateTime = (value: string | null): number | null => {
  if (!value) return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?/);
  if (!m) return null;
  const ms = m[7] ? Math.round(Number(`0.${m[7]}`) * 1000) : 0;
  return new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4] ?? 0),
    Number(m[5] ?? 0),
    Number(m[6] ?? 0),
    ms
  ).getTime();
};

const formatBalance = (balance: number | null) =>
  balance == null ? "-" : formatCompactCurrency(balance);

export default function AdviserAccountsScreen() {
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const { openClient } = useClientView();
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);

  const [data, setData] = useState<AccountsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  // Accounts opened on this device, so they jump to the front of Recently viewed
  // without waiting for the server
  const [viewedLocally, setViewedLocally] = useState<Record<string, number>>({});
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!authToken) return;
    const id = ++requestId.current;
    setLoading(true);
    try {
      const result = await getAdviserAccounts(authToken);
      if (id !== requestId.current) return;
      setData(result);
      setError(false);
    } catch (err) {
      console.error("Failed to load accounts:", err);
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [authToken]);

  // Whenever the tab appears, which also refreshes Recently viewed after visiting a client
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const viewedAt = useCallback(
    (account: AdviserAccount) =>
      Math.max(
        parseLocalDateTime(account.lastViewedAt) ?? 0,
        viewedLocally[account.accountId] ?? 0
      ),
    [viewedLocally]
  );

  const items = data?.items ?? [];
  const query = search.trim().toLowerCase();
  const filterKey = normaliseKey(filter);

  const filtered = useMemo(
    () =>
      items
        .filter(
          (account) =>
            filterKey === "all" || normaliseKey(account.accountType) === filterKey
        )
        .filter(
          (account) =>
            !query ||
            account.accountName.toLowerCase().includes(query) ||
            (account.clientNames ?? "").toLowerCase().includes(query) ||
            account.accountCode.toLowerCase().includes(query)
        )
        .sort((a, b) =>
          a.accountName.localeCompare(b.accountName, "en-AU", {
            sensitivity: "base",
          })
        ),
    [items, filterKey, query]
  );

  const recent = useMemo(
    () =>
      items
        .filter((account) => viewedAt(account) > 0)
        .sort((a, b) => viewedAt(b) - viewedAt(a))
        .slice(0, RECENT_LIMIT),
    [items, viewedAt]
  );

  const chips = (data?.filters ?? []).filter(
    (chip) => chip.count > 0 || chip.key === "all" || chip.key === filter
  );
  const showRecent = !query && filterKey === "all" && recent.length > 0;

  const open = (account: AdviserAccount) => {
    if (authToken) markAccountViewed(authToken, account.accountId);
    setViewedLocally((prev) => ({ ...prev, [account.accountId]: Date.now() }));
    openClient(account);
  };

  const renderAvatar = (name: string, size: number) => (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={styles.avatarText}>{getAccountInitials(name) || "?"}</Text>
    </View>
  );

  const renderRow = ({ item }: { item: AdviserAccount }) => {
    const details = [
      item.accountType,
      item.accountCode,
      item.clientNames !== item.accountName ? item.clientNames : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <TouchableOpacity
        style={styles.row}
        onPress={() => open(item)}
        activeOpacity={0.6}
        accessibilityRole="button"
      >
        {renderAvatar(item.accountName, 40)}
        <View style={styles.rowText}>
          <Text style={styles.rowName} numberOfLines={1}>
            {item.accountName}
          </Text>
          <Text style={styles.rowDetails} numberOfLines={1}>
            {details}
          </Text>
        </View>
        <Text style={styles.rowBalance}>{formatBalance(item.balance)}</Text>
        <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
      </TouchableOpacity>
    );
  };

  const header = (
    <View>
      <Text style={styles.title} accessibilityRole="header">
        Accounts
      </Text>
      {!!data && (
        <Text style={styles.summary}>
          {data.totalAccounts.toLocaleString("en-AU")}{" "}
          {data.totalAccounts === 1 ? "account" : "accounts"} ·{" "}
          {formatCompactCurrency(data.fundsUnderManagement)} under management
        </Text>
      )}

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#9CA3AF" />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name or account code"
          placeholderTextColor="#9CA3AF"
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="never"
          returnKeyType="search"
        />
        {!!search && (
          <TouchableOpacity
            onPress={() => setSearch("")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {chips.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          {chips.map((chip) => {
            const selected = chip.key === filter;
            return (
              <TouchableOpacity
                key={chip.key}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setFilter(chip.key)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {chip.label} {chip.count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {showRecent && (
        <>
          <Text style={styles.sectionTitle}>Recently viewed</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentRow}
          >
            {recent.map((account) => (
              <TouchableOpacity
                key={account.accountId}
                style={styles.recentCard}
                onPress={() => open(account)}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                {renderAvatar(account.accountName, 36)}
                <Text style={styles.recentName} numberOfLines={2}>
                  {account.accountName}
                </Text>
                <Text style={styles.recentBalance}>
                  {formatBalance(account.balance)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}

      {!!data && <Text style={styles.sectionTitle}>All accounts</Text>}
    </View>
  );

  const empty = !data ? (
    loading ? (
      <ActivityIndicator style={styles.spinner} color={colors.primary} />
    ) : error ? (
      <Text style={styles.emptyText}>Couldn't load accounts.</Text>
    ) : null
  ) : (
    <Text style={styles.emptyText}>
      {query ? "No accounts match your search." : "No accounts."}
    </Text>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.accountId}
        renderItem={renderRow}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </SafeAreaView>
  );
}

const getStyles = (width: number, height: number) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#eee",
    },
    list: {
      paddingHorizontal: width * 0.03,
      paddingBottom: height * 0.03,
    },
    title: {
      fontSize: RFPercentage(3),
      fontWeight: "bold",
      color: colors.primary,
      paddingTop: height * 0.02,
    },
    summary: {
      fontSize: RFPercentage(1.8),
      color: "#5A6478",
      marginTop: 2,
    },
    searchBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fff",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "#E5E7EB",
      paddingHorizontal: 12,
      marginTop: 12,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: RFPercentage(2),
      color: "#111827",
      paddingVertical: 10,
    },
    chips: {
      gap: 8,
      paddingVertical: 12,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: "#fff",
      borderWidth: 1,
      borderColor: "#E5E7EB",
    },
    chipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      fontSize: RFPercentage(1.7),
      fontWeight: "600",
      color: colors.primary,
    },
    chipTextSelected: {
      color: "#fff",
    },
    sectionTitle: {
      fontSize: RFPercentage(2.1),
      fontWeight: "bold",
      color: colors.primary,
      marginTop: 8,
      marginBottom: 8,
    },
    recentRow: {
      gap: 10,
      paddingBottom: 8,
    },
    recentCard: {
      width: width * 0.32,
      backgroundColor: "#fff",
      borderRadius: 14,
      borderWidth: 1,
      borderColor: "#E5E7EB",
      padding: 10,
    },
    recentName: {
      fontSize: RFPercentage(1.7),
      fontWeight: "600",
      color: "#333",
      marginTop: 8,
      minHeight: RFPercentage(4.6),
    },
    recentBalance: {
      fontSize: RFPercentage(1.8),
      fontWeight: "bold",
      color: colors.primary,
      marginTop: 4,
    },
    avatar: {
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    avatarText: {
      color: "#fff",
      fontWeight: "bold",
      fontSize: RFPercentage(1.7),
      letterSpacing: 0.5,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fff",
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    separator: {
      height: 8,
    },
    rowText: {
      flex: 1,
      marginHorizontal: 10,
    },
    rowName: {
      fontSize: RFPercentage(1.9),
      fontWeight: "600",
      color: "#333",
    },
    rowDetails: {
      fontSize: RFPercentage(1.6),
      color: "#6B7280",
      marginTop: 2,
    },
    rowBalance: {
      fontSize: RFPercentage(1.9),
      fontWeight: "bold",
      color: colors.primary,
      marginRight: 4,
    },
    spinner: {
      marginTop: 24,
    },
    emptyText: {
      fontSize: RFPercentage(1.9),
      color: "#6B7280",
      textAlign: "center",
      marginTop: 24,
    },
  });
