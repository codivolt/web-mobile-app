import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import React from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "../components/Typography";
import { colors, radius, spacing } from "../theme";

const LOGO = require("../../assets/rollchi-logo.webp");

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onBack?: () => void;
}

export function ScreenHeader({ title, subtitle, icon, left, right, onBack }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <BlurView
        tint="dark"
        intensity={48}
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tint} />
      <View style={styles.content}>
        {left}
        {onBack ? (
          <Pressable style={styles.circleBtn} onPress={onBack}>
            <Ionicons name="arrow-forward" size={20} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.logoRing}>
            <Image source={LOGO} style={styles.logo} />
          </View>
        )}

        {icon && !onBack ? (
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={18} color={colors.brandLight} />
          </View>
        ) : null}

        <View style={styles.titles}>
          <Text display style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: "relative",
    overflow: "hidden",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11,11,18,0.55)",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  logoRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
  },
  logo: { width: "100%", height: "100%" },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  titles: { flex: 1, minWidth: 0 },
  title: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 30,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 1,
    fontWeight: "500",
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
