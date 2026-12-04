import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Image,
  StyleSheet,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors } from "../theme";

type Props = {
  uri?: string | null;
  style?: StyleProp<ImageStyle> | StyleProp<ViewStyle>;
  icon?: keyof typeof Ionicons.glyphMap;
  iconSize?: number;
  iconColor?: string;
  gradient?: readonly [string, string, ...string[]];
};

/**
 * Product / article image with the shared brand-gradient placeholder.
 * Used anywhere the app shows a remote image that may be missing.
 */
export function ImageWithFallback({
  uri,
  style,
  icon = "cube-outline",
  iconSize = 32,
  iconColor = "#fff",
  gradient = colors.brandGradient,
}: Props) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={style as StyleProp<ImageStyle>}
        resizeMode="cover"
      />
    );
  }

  return (
    <LinearGradient
      colors={gradient}
      style={[styles.fallback, style as StyleProp<ViewStyle>]}
    >
      <Ionicons name={icon} size={iconSize} color={iconColor} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: "center", justifyContent: "center" },
});
