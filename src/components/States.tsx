import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors } from "../theme";
import { Text } from "./Typography";

export function Loading() {
  return (
    <View style={styles.center}>
      <View style={styles.loaderWrap}>
        <ActivityIndicator color={colors.brand} size="large" />
      </View>
    </View>
  );
}

export function EmptyState({
  text,
  icon = "bag-outline",
}: {
  text: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.center}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={40} color={colors.muted} />
      </View>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

export function ErrorState({ text }: { text: string }) {
  return (
    <View style={styles.center}>
      <View style={styles.iconWrapError}>
        <Ionicons name="alert-circle-outline" size={40} color={colors.danger} />
      </View>
      <Text style={[styles.text, { color: colors.danger }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  loaderWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.ink850,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.ink850,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  iconWrapError: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(244,63,94,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  text: {
    color: colors.muted,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "600",
  },
});