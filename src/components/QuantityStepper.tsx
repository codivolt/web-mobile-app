import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../components/Typography";
import { colors, radius } from "../theme";

interface QuantityStepperProps {
  value: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  max?: number;
}

export function QuantityStepper({ value, onIncrement, onDecrement, min = 1, max = 99 }: QuantityStepperProps) {
  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.btn, value <= min && styles.btnDisabled]}
        onPress={onDecrement}
        disabled={value <= min}
      >
        <Ionicons name="remove" size={16} color={value <= min ? colors.muted : colors.text} />
      </Pressable>
      <View style={styles.valueWrap}>
        <Text style={styles.value}>{value}</Text>
      </View>
      <Pressable
        style={[styles.btn, value >= max && styles.btnDisabled]}
        onPress={onIncrement}
        disabled={value >= max}
      >
        <Ionicons name="add" size={16} color={value >= max ? colors.muted : colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.ink800,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  valueWrap: {
    minWidth: 40,
    alignItems: "center",
  },
  value: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
});