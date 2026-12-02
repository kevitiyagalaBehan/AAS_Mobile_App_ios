import { useCallback } from "react";
import { InteractionManager } from "react-native";
import {
  StackActions,
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";
import { useAuth } from "../src/context/AuthContext";
import { navigationRef } from "../src/navigation/RootNavigation";
import { AdviserAccount } from "../src/navigation/types";
import { getClientRoute } from "../src/utils/userRoute";

// Practice staff open a client's account in the existing client screens. Every client
// screen reads the account from the session, so opening one is a session change: swap in
// the client's accountId and accountType (keeping the adviser's token and role) and push
// the client layout on top of the adviser layout.
export const useClientView = () => {
  const {
    setUserData,
    setViewingClient,
    setCurrentAccountName,
    setEntityAccounts,
  } = useAuth();

  const openClient = (account: AdviserAccount) => {
    setViewingClient({
      accountId: account.accountId,
      accountName: account.accountName,
      accountType: account.accountType,
      clientNames: account.clientNames,
    });
    setUserData((prev) =>
      prev
        ? {
            ...prev,
            accountId: account.accountId,
            accountType: account.accountType,
          }
        : null
    );
    setCurrentAccountName(account.accountName);
    setEntityAccounts([]);

    navigationRef.dispatch(
      StackActions.push(getClientRoute(account.accountType), {})
    );
  };

  // The client itself is cleared when the adviser layout regains focus, so the home
  // button, the menu row and the back gesture all end in the same state.
  const backToAdviser = () => {
    navigationRef.dispatch(StackActions.popTo("Adviser"));
  };

  const clearClient = useCallback(() => {
    setViewingClient(null);
    setUserData((prev) =>
      prev && (prev.accountId || prev.accountType)
        ? { ...prev, accountId: "", accountType: "" }
        : prev
    );
    setCurrentAccountName(null);
    setEntityAccounts([]);
  }, []);

  return { openClient, backToAdviser, clearClient };
};

// Used by the adviser layout: whenever it's focused, no client is open. Waits for the
// back animation to finish so the client screens don't blank while sliding away, and
// skips the clear if another client was opened in the meantime.
export const useClearClientOnFocus = () => {
  const { clearClient } = useClientView();
  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      const task = InteractionManager.runAfterInteractions(() => {
        if (navigation.isFocused()) clearClient();
      });
      return () => task.cancel();
    }, [clearClient, navigation])
  );
};
