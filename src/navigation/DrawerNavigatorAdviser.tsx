import React from "react";
import { createDrawerNavigator } from "@react-navigation/drawer";
import BottomTabAdviser from "./BottomTabNavigatorAdviser";
import CustomDrawerContent from "./CustomDrawerContent";
import { DrawerParamListAdviser } from "./types";
import { AdviserBadgeProvider } from "../context/AdviserBadgeContext";
import { useAutoLogout } from "../../hooks/useAutoLogout";
import { useClearClientOnFocus } from "../../hooks/useClientView";
import { RFPercentage } from "react-native-responsive-fontsize";

const Drawer = createDrawerNavigator<DrawerParamListAdviser>();

// Layout for practice staff. Opening a client pushes the client layout on top of this
// one; this layout's auto-logout timer keeps running while a client is open.
export default function DrawerNavigatorAdviser() {
  useAutoLogout();
  useClearClientOnFocus();

  return (
    <AdviserBadgeProvider>
      <Drawer.Navigator
        // No client items in the menu: profile, PIN, Reset password and Log out only
        drawerContent={(props) => (
          <CustomDrawerContent {...props} menuItems={[]} />
        )}
        screenOptions={{
          drawerPosition: "right",
          headerShown: false,
          drawerStyle: { width: "75%" },
          drawerItemStyle: {
            borderRadius: 8,
            marginHorizontal: -3,
            marginVertical: 4,
          },
          drawerLabelStyle: {
            fontSize: RFPercentage(2),
          },
        }}
      >
        <Drawer.Screen name="AdviserTabs" component={BottomTabAdviser} />
      </Drawer.Navigator>
    </AdviserBadgeProvider>
  );
}
