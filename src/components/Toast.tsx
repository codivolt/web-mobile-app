import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "../components/Typography";
import { colors, radius, shadow } from "../theme";

export interface ToastData {
  message: string;
  type?: "success" | "error" | "info";
  actionLabel?: string;
  onAction?: () => void;
  /** How long the toast stays on screen, in ms. */
  duration?: number;
}

interface ToastProps {
  toast: ToastData | null;
  onHide: () => void;
}

export function Toast({ toast, onHide }: ToastProps) {
  const anim = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (toast) {
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(toast.duration ?? (toast.actionLabel ? 4000 : 2000)),
        Animated.timing(anim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => onHide());
    }
  }, [toast]);

  if (!toast) return null;

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 0],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const config = {
    success: { icon: "checkmark-circle" as const, color: colors.success },
    error: { icon: "close-circle" as const, color: colors.danger },
    info: { icon: "information-circle" as const, color: colors.brandLight },
  };

  const { icon, color } = config[toast.type ?? "info"];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity,
          transform: [{ translateY }],
          top: insets.top + 10,
        },
      ]}
    >
      <View style={[styles.toast, { borderLeftColor: color }]}>
        <Ionicons name={icon} size={20} color={color} />
        <Text style={styles.message}>{toast.message}</Text>
        {toast.actionLabel && toast.onAction ? (
          <Pressable
            style={styles.actionBtn}
            onPress={() => {
              toast.onAction?.();
              onHide();
            }}
          >
            <Text style={styles.actionText}>{toast.actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: "center",
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(21,21,32,0.92)",
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderLeftWidth: 3,
    ...shadow.card,
  },
  message: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  actionBtn: {
    backgroundColor: colors.brand,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionText: {
    color: colors.ink950,
    fontSize: 12,
    fontWeight: "800",
  },
});