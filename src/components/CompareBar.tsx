import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef, useEffect } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "../components/Typography";
import { useCompare } from "../context/CompareContext";
import { colors, radius, shadow, spacing } from "../theme";

interface CompareBarProps {
  onCompare: () => void;
}

export function CompareBar({ onCompare }: CompareBarProps) {
  const compare = useCompare();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (compare.count > 0) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [compare.count]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [100, 0],
  });

  if (compare.count === 0) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          bottom: insets.bottom + 90,
        },
      ]}
    >
      <LinearGradient
        colors={colors.brandGradient}
        style={styles.bar}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Ionicons name="git-compare" size={20} color="#fff" />
          </View>
          <Text style={styles.text}>
            {compare.count} محصول انتخاب شده
          </Text>
          <Pressable
            style={styles.clearBtn}
            onPress={compare.clear}
          >
            <Ionicons name="close" size={18} color="#fff" />
          </Pressable>
          <Pressable
            style={styles.compareBtn}
            onPress={onCompare}
          >
            <Text style={styles.compareText}>مقایسه</Text>
            <Ionicons name="arrow-forward" size={16} color="#fff" />
          </Pressable>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
  },
  bar: {
    borderRadius: radius.pill,
    padding: 10,
    ...shadow.glow,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  text: {
    flex: 1,
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  compareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  compareText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800",
  },
});