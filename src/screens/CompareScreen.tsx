import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useCompare, MAX_COMPARE } from "../context/CompareContext";
import { ScreenHeader } from "../components/ScreenHeader";
import { EmptyState } from "../components/States";
import { Text } from "../components/Typography";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "Compare">;

export function CompareScreen({ navigation }: Props) {
  const compare = useCompare();

  const headerAnim = useSlideIn(0, 500);
  const tableAnim = useSlideIn(100, 500);
  const clearAnim = useSlideIn(200, 500);

  if (compare.count === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState text="محصولی برای مقایسه انتخاب نشده است" />
      </View>
    );
  }

  const rows: { label: string; render: (index: number) => string }[] = [
    { label: "نام", render: (i) => compare.items[i].name },
    { label: "برند", render: (i) => compare.items[i].brand?.name ?? "—" },
    {
      label: "دسته‌بندی",
      render: (i) => compare.items[i].category?.name ?? "—",
    },
    {
      label: "قیمت",
      render: (i) => `${formatPrice(compare.items[i].price)} تومان`,
    },
    { label: "موجودی", render: (i) => String(compare.items[i].stock) },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="مقایسه محصولات"
        subtitle={`${compare.count} محصول برای مقایسه`}
        icon="git-compare"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
      <Animated.View
        style={[
          {
            opacity: tableAnim.opacity,
            transform: [{ translateY: tableAnim.translateY }],
          },
        ]}
      >
        <View style={styles.table}>
          <View style={styles.headerRow}>
            <View style={styles.labelCell} />
            {compare.items.map((p) => (
              <Pressable
                key={p.id}
                style={styles.productCell}
                onPress={() =>
                  navigation.navigate("ProductDetail", { slug: p.slug })
                }
              >
                <View style={styles.productIcon}>
                  <Ionicons name="cube-outline" size={20} color={colors.brandLight} />
                </View>
                <Text style={styles.productName} numberOfLines={2}>
                  {p.name}
                </Text>
              </Pressable>
            ))}
            {compare.count < MAX_COMPARE ? (
              <View style={[styles.productCell, styles.emptyCell]}>
                <Ionicons name="add-circle-outline" size={24} color={colors.muted} />
                <Text style={styles.emptyText}>افزودن محصول</Text>
              </View>
            ) : null}
          </View>

          {rows.map((row) => (
            <View key={row.label} style={styles.dataRow}>
              <View style={styles.labelCell}>
                <Text style={styles.label}>{row.label}</Text>
              </View>
              {compare.items.map((p, i) => (
                <View key={p.id} style={styles.valueCell}>
                  <Text style={styles.value}>{row.render(i)}</Text>
                </View>
              ))}
              {compare.count < MAX_COMPARE ? (
                <View style={[styles.valueCell, styles.emptyCell]} />
              ) : null}
            </View>
          ))}
        </View>
      </Animated.View>

      <Animated.View
        style={[
          {
            opacity: clearAnim.opacity,
            transform: [{ translateY: clearAnim.translateY }],
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
          ]}
          onPress={compare.clear}
        >
          <LinearGradient
            colors={colors.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.clear, shadow.glow]}
          >
            <Ionicons name="trash-outline" size={18} color="#fff" />
            <Text style={styles.clearText}>پاک کردن مقایسه</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 100 },
  header: {
    paddingBottom: 0,
  },
  headerGradient: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
  },
  subtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 2,
  },
  table: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  headerRow: { flexDirection: "row" },
  dataRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  labelCell: {
    width: 70,
    paddingVertical: 14,
    justifyContent: "center",
    paddingLeft: 12,
  },
  productCell: {
    flex: 1,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  productIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  valueCell: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCell: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    margin: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  productName: {
    color: colors.text,
    fontWeight: "800",
    textAlign: "center",
    fontSize: 12,
    lineHeight: 18,
  },
  label: {
    color: colors.muted,
    fontWeight: "700",
    fontSize: 12,
  },
  value: {
    color: colors.textDim,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 18,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  clear: {
    borderRadius: radius.lg,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  clearText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});