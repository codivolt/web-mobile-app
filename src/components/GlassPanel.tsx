import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";

import { colors, radius } from "../theme";

interface GlassPanelProps {
  children: React.ReactNode;
  style?: ViewStyle;
  strong?: boolean;
}

/**
 * Glass surface matching the web `.glass-panel` / `.glass-strong` classes:
 * dark translucent fill, white gradient sheen, hairline border and backdrop blur.
 */
export function GlassPanel({ children, style, strong }: GlassPanelProps) {
  return (
    <View style={[styles.shell, strong && styles.strong, style]}>
      <BlurView
        tint="dark"
        intensity={strong ? 45 : 28}
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          "rgba(255,255,255,0.16)",
          "rgba(255,255,255,0.04)",
          "rgba(255,255,255,0.10)",
        ]}
        locations={[0, 0.44, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    overflow: "hidden",
  },
  strong: {
    backgroundColor: colors.glassStrong,
    borderColor: colors.borderStrong,
  },
  body: { zIndex: 1 },
});
