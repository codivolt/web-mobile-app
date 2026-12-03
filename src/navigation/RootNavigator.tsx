import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useIsFocused } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import React from "react";
import { StyleSheet, View } from "react-native";

import { AcidBackground } from "../components/AcidBackground";
import { colors } from "../theme";
import type { RootStackParamList, TabParamList } from "./types";
import { FloatingTabBar } from "./FloatingTabBar";

import { CartScreen } from "../screens/CartScreen";
import { CategoriesScreen } from "../screens/CategoriesScreen";
import { CheckoutScreen } from "../screens/CheckoutScreen";
import { CompareScreen } from "../screens/CompareScreen";
import { FavoritesScreen } from "../screens/FavoritesScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { OrderDetailScreen } from "../screens/OrderDetailScreen";
import { OrdersScreen } from "../screens/OrdersScreen";
import { ProductDetailScreen } from "../screens/ProductDetailScreen";
import { ProductsScreen } from "../screens/ProductsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { BlogScreen } from "../screens/BlogScreen";
import { BlogDetailScreen } from "../screens/BlogDetailScreen";
import { DashboardScreen } from "../screens/DashboardScreen";

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const stackScreenOptions: NativeStackNavigationOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.ink950 },
  animation: "slide_from_right",
  animationDuration: 300,
};

/**
 * Every screen gets its own opaque ambient backdrop. Inactive tabs stay mounted
 * in the navigator, so without an opaque layer the previous tab's content shows
 * through and overlaps the newly focused one.
 */
function ScreenShell({
  children,
  hideWhenBlurred = false,
}: {
  children: React.ReactNode;
  hideWhenBlurred?: boolean;
}) {
  const isFocused = useIsFocused();
  return (
    <View style={[styles.screen, hideWhenBlurred && !isFocused && styles.hidden]}>
      {isFocused ? <AcidBackground /> : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

function withAmbient<P extends object>(
  Screen: React.ComponentType<P>,
  hideWhenBlurred = false
) {
  function AmbientScreen(props: P) {
    return (
      <ScreenShell hideWhenBlurred={hideWhenBlurred}>
        <Screen {...props} />
      </ScreenShell>
    );
  }
  AmbientScreen.displayName = `Ambient(${Screen.displayName ?? Screen.name ?? "Screen"})`;
  return AmbientScreen;
}

const HomeTab = withAmbient(HomeScreen, true);
const CategoriesTab = withAmbient(CategoriesScreen, true);
const ProductsTab = withAmbient(ProductsScreen, true);
const CartTab = withAmbient(CartScreen, true);
const ProfileTab = withAmbient(ProfileScreen, true);
const ProductDetailStack = withAmbient(ProductDetailScreen);
const CheckoutStack = withAmbient(CheckoutScreen);
const OrdersStack = withAmbient(OrdersScreen);
const OrderDetailStack = withAmbient(OrderDetailScreen);
const FavoritesStack = withAmbient(FavoritesScreen);
const CompareStack = withAmbient(CompareScreen);
const BlogStack = withAmbient(BlogScreen);
const BlogDetailStack = withAmbient(BlogDetailScreen);
const DashboardStack = withAmbient(DashboardScreen);

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <Tab.Screen
        name="Home"
        component={HomeTab}
        options={{ title: "خانه" }}
      />
      <Tab.Screen
        name="Categories"
        component={CategoriesTab}
        options={{ title: "دسته‌ها" }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsTab}
        options={{ title: "محصولات" }}
      />
      <Tab.Screen
        name="Cart"
        component={CartTab}
        options={{ title: "سبد" }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileTab}
        options={{ title: "پروفایل" }}
      />
    </Tab.Navigator>
  );
}

export const linking = {
  prefixes: ["rollchi://", "http://localhost:8081"],
  config: {
    screens: {
      Tabs: {
        screens: {
          Home: "home",
          Categories: "categories",
          Products: "products",
          Cart: "cart",
          Profile: "profile",
        },
      },
      ProductDetail: "product/:slug",
      Checkout: "checkout",
      Orders: "orders",
      OrderDetail: "order/:id",
      Favorites: "favorites",
      Compare: "compare",
      Blog: "blog",
      BlogDetail: "blog/:slug",
      Dashboard: "dashboard",
    },
  },
};

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="ProductDetail"
        component={ProductDetailStack}
        options={{ title: "جزئیات محصول", headerShown: false }}
      />
      <Stack.Screen
        name="Checkout"
        component={CheckoutStack}
        options={{ title: "تکمیل خرید" }}
      />
      <Stack.Screen
        name="Orders"
        component={OrdersStack}
        options={{ title: "سفارش‌ها" }}
      />
      <Stack.Screen
        name="OrderDetail"
        component={OrderDetailStack}
        options={{ title: "جزئیات سفارش" }}
      />
      <Stack.Screen
        name="Favorites"
        component={FavoritesStack}
        options={{ title: "علاقه‌مندی‌ها" }}
      />
      <Stack.Screen
        name="Compare"
        component={CompareStack}
        options={{ title: "مقایسه" }}
      />
      <Stack.Screen
        name="Blog"
        component={BlogStack}
        options={{ title: "بلاگ" }}
      />
      <Stack.Screen
        name="BlogDetail"
        component={BlogDetailStack}
        options={{ title: "مقاله" }}
      />
      <Stack.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{ title: "داشبورد" }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink950 },
  // Keep content above the ambient layer on web (absolute + zIndex: 0 paints
  // over non-positioned siblings there).
  content: { flex: 1, zIndex: 1 },
  hidden: { display: "none" },
});
