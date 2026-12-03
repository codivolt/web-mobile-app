import {
  useFonts,
  Vazirmatn_300Light,
  Vazirmatn_400Regular,
  Vazirmatn_500Medium,
  Vazirmatn_600SemiBold,
  Vazirmatn_700Bold,
  Vazirmatn_800ExtraBold,
  Vazirmatn_900Black,
} from "@expo-google-fonts/vazirmatn";
import { Lalezar_400Regular } from "@expo-google-fonts/lalezar";
import {
  DarkTheme,
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { CompareBar } from "./src/components/CompareBar";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { CartProvider } from "./src/context/CartContext";
import { CompareProvider } from "./src/context/CompareContext";
import { FavoritesProvider } from "./src/context/FavoritesContext";
import { ToastProvider } from "./src/context/ToastContext";
import { RootNavigator, linking } from "./src/navigation/RootNavigator";
import type { RootStackParamList } from "./src/navigation/types";
import { LoginScreen } from "./src/screens/LoginScreen";
import { colors } from "./src/theme";

const navRef = createNavigationContainerRef<RootStackParamList>();

// Let the ambient background show through every navigator scene.
const transparentTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: "transparent" },
};

function Root() {
  const { token, loading } = useAuth();

  const handleCompare = () => {
    if (navRef.isReady()) {
      navRef.navigate("Compare" as never);
    }
  };

  if (loading) return null;
  if (!token) return <LoginScreen />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink950 }}>
      <NavigationContainer ref={navRef} linking={linking as any} theme={transparentTheme}>
        <RootNavigator />
      </NavigationContainer>
      <CompareBar onCompare={handleCompare} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Vazirmatn_300Light,
    Vazirmatn_400Regular,
    Vazirmatn_500Medium,
    Vazirmatn_600SemiBold,
    Vazirmatn_700Bold,
    Vazirmatn_800ExtraBold,
    Vazirmatn_900Black,
    Lalezar_400Regular,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color={colors.brand} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <FavoritesProvider>
            <CompareProvider>
              <CartProvider>
                <StatusBar style="light" />
                <Root />
              </CartProvider>
            </CompareProvider>
          </FavoritesProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.ink950,
    alignItems: "center",
    justifyContent: "center",
  },
});
