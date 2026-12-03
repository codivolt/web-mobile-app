import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "../components/Typography";
import { colors, radius, spacing } from "../theme";

interface OrderTimelineProps {
  status: string;
}

const STEPS = [
  { key: "pending", label: "در انتظار", icon: "hourglass-outline" },
  { key: "processing", label: "در حال پردازش", icon: "settings-outline" },
  { key: "shipped", label: "ارسال شده", icon: "airplane-outline" },
  { key: "delivered", label: "تحویل شده", icon: "checkmark-circle-outline" },
] as const;

export function OrderTimeline({ status }: OrderTimelineProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === status);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;

  return (
    <View style={styles.container}>
      {STEPS.map((step, index) => {
        const isActive = index <= activeIndex;
        const isCurrent = index === activeIndex;
        return (
          <View key={step.key} style={styles.stepRow}>
            <View style={styles.stepLeft}>
              <View
                style={[
                  styles.iconCircle,
                  isActive && styles.iconCircleActive,
                  isCurrent && styles.iconCircleCurrent,
                ]}
              >
                <Ionicons
                  name={isActive ? step.icon.replace("-outline", "") as keyof typeof Ionicons.glyphMap : step.icon as keyof typeof Ionicons.glyphMap}
                  size={16}
                  color={isActive ? "#fff" : colors.muted}
                />
              </View>
              {index < STEPS.length - 1 ? (
                <View
                  style={[
                    styles.line,
                    index < activeIndex && styles.lineActive,
                  ]}
                />
              ) : null}
            </View>
            <View style={styles.stepRight}>
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                  isCurrent && styles.stepLabelCurrent,
                ]}
              >
                {step.label}
              </Text>
              {isCurrent ? (
                <View style={styles.currentBadge}>
                  <Text style={styles.currentText}>فعلی</Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  stepRow: {
    flexDirection: "row",
  },
  stepLeft: {
    alignItems: "center",
    width: 36,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.ink800,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.border,
  },
  iconCircleActive: {
    backgroundColor: colors.ink700,
    borderColor: colors.brand,
  },
  iconCircleCurrent: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: colors.border,
  },
  lineActive: {
    backgroundColor: colors.brand,
  },
  stepRight: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: spacing.md,
    paddingLeft: spacing.sm,
  },
  stepLabel: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  stepLabelActive: {
    color: colors.textDim,
    fontWeight: "700",
  },
  stepLabelCurrent: {
    color: colors.brandLight,
    fontWeight: "900",
  },
  currentBadge: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  currentText: {
    color: colors.brandLight,
    fontSize: 10,
    fontWeight: "800",
  },
});