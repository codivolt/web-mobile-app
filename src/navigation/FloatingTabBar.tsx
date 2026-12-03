import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "../components/Typography";
import { colors, radius, shadow } from "../theme";

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  Home: ["home", "home-outline"],
  Categories: ["grid", "grid-outline"],
  Products: ["bag-handle", "bag-handle-outline"],
  Cart: ["cart", "cart-outline"],
  Profile: ["person", "person-outline"],
};

export function FloatingTabBar(props: BottomTabBarProps) {
  const { state, descriptors, navigation } = props;
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.outer, { paddingBottom: insets.bottom + 10 }]}>
      <View style={styles.bar}>
        <BlurView
          tint="dark"
          intensity={48}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.tint} />
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = (options.title ?? route.name) as string;
          const focused = state.index === index;
          const [activeIcon, inactiveIcon] = ICONS[route.name] ?? ["ellipse", "ellipse-outline"];

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              onPress={onPress}
              style={styles.item}
            >
              <View style={styles.iconWrap}>
                {focused ? (
                  <LinearGradient
                    colors={colors.brandGradient}
                    start={{ x: 1, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.activePill}
                  />
                ) : null}
                <Ionicons
                  name={focused ? activeIcon : inactiveIcon}
                  size={21}
                  color={focused ? colors.ink950 : colors.muted}
                />
              </View>
              <Text
                style={[
                  styles.label,
                  focused && { color: colors.brandLight, fontWeight: "800" },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 16,
    paddingTop: 6,
    backgroundColor: "transparent",
  },
  bar: {
    flexDirection: "row",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
    paddingVertical: 10,
    ...shadow.card,
  },
  tint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15,15,24,0.52)",
  },
  item: { flex: 1, alignItems: "center" },
  iconWrap: {
    width: 46,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    overflow: "hidden",
  },
  activePill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 15,
  },
  label: { fontSize: 11, color: colors.muted, fontWeight: "600" },
});
