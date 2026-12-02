import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import { useAuth } from "../src/context/AuthContext";
import { useAdviserBadges } from "../src/context/AdviserBadgeContext";
import { colors } from "../src/theme/colors";

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export default function AdviserHeader() {
  const { userData, loggedInUser } = useAuth();
  const { badgeCounts } = useAdviserBadges();
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);

  // Older servers don't send user.first_name on login
  const firstName =
    userData?.firstName || loggedInUser?.fullName?.trim().split(/\s+/)[0] || "";
  const hasNotifications = (badgeCounts?.unreadNotifications ?? 0) > 0;

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text style={styles.greeting}>{getGreeting()}</Text>
        {!!firstName && (
          <Text style={styles.name} numberOfLines={1}>
            {firstName}
          </Text>
        )}
      </View>
      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() =>
            Alert.alert("Notifications", "Notifications are coming soon.")
          }
          activeOpacity={0.7}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Ionicons name="notifications-outline" size={20} color={colors.primary} />
          {hasNotifications && <View style={styles.dot} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          activeOpacity={0.7}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
        >
          <Ionicons name="menu" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const getStyles = (width: number, height: number) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: width * 0.02,
      paddingTop: height * 0.02,
      paddingBottom: height * 0.01,
    },
    textContainer: {
      flex: 1,
      marginRight: width * 0.03,
    },
    greeting: {
      fontSize: RFPercentage(2),
      color: "#5A6478",
    },
    name: {
      fontSize: RFPercentage(3),
      fontWeight: "bold",
      color: colors.primary,
      marginTop: 2,
    },
    buttons: {
      flexDirection: "row",
      gap: 10,
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: "#fff",
      justifyContent: "center",
      alignItems: "center",
    },
    dot: {
      position: "absolute",
      top: 10,
      right: 11,
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor: "#F97316",
      borderWidth: 1.5,
      borderColor: "#fff",
    },
  });
