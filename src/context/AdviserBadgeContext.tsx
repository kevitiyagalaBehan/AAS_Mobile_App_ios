import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AppState } from "react-native";
import { BadgeCounts } from "../navigation/types";
import { getBadgeCounts } from "../utils/adviserApi";
import { useAuth } from "./AuthContext";

type AdviserBadgeContextType = {
  // null until loaded, and while the endpoint isn't available
  badgeCounts: BadgeCounts | null;
  refreshBadgeCounts: () => Promise<void>;
};

const AdviserBadgeContext = createContext<AdviserBadgeContextType>({
  badgeCounts: null,
  refreshBadgeCounts: async () => {},
});

export const useAdviserBadges = () => useContext(AdviserBadgeContext);

// Loads when the adviser layout opens, when the app returns to the foreground, and on
// pull to refresh (via refreshBadgeCounts)
export const AdviserBadgeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const [badgeCounts, setBadgeCounts] = useState<BadgeCounts | null>(null);

  const refreshBadgeCounts = useCallback(async () => {
    if (!authToken) return;
    setBadgeCounts(await getBadgeCounts(authToken));
  }, [authToken]);

  useEffect(() => {
    refreshBadgeCounts();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshBadgeCounts();
    });
    return () => subscription.remove();
  }, [refreshBadgeCounts]);

  return (
    <AdviserBadgeContext.Provider value={{ badgeCounts, refreshBadgeCounts }}>
      {children}
    </AdviserBadgeContext.Provider>
  );
};

// Tab badge text: hidden at 0, capped at "9+"
export const badgeText = (count: number | undefined) =>
  !count ? undefined : count > 9 ? "9+" : String(count);
