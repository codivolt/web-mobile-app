import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Animated, FlatList, Pressable, StyleSheet, View } from "react-native";

import { getOrders } from "../api/client";
import type { Order } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "Orders">;

const statusConfig: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  paid: { color: colors.success, icon: "checkmark-circle" },
  pending: { color: colors.warning, icon: "hourglass-outline" },
  cancelled: { color: colors.danger, icon: "close-circle" },
};

export function OrdersScreen({ navigation }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headerAnim = useSlideIn(0, 500);
  const listAnim = useSlideIn(100, 500);

  useEffect(() => {
    (async () => {
      try {
        const res = await getOrders();
        setOrders(res.data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorState text={error} />;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="سفارش‌ها"
        subtitle={`${orders.length} سفارش ثبت شده`}
        icon="receipt"
        onBack={() => navigation.goBack()}
      />

      <Animated.View
        style={[
          { flex: 1, opacity: listAnim.opacity, transform: [{ translateY: listAnim.translateY }] },
        ]}
      >
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState text="سفارشی ثبت نشده است" />}
          renderItem={({ item }) => {
            const config = statusConfig[item.status] ?? {
              color: colors.muted,
              icon: "ellipse-outline" as keyof typeof Ionicons.glyphMap,
            };
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
                ]}
                onPress={() => navigation.navigate("OrderDetail", { id: item.id })}
              >
                <View style={styles.row}>
                  <View style={styles.orderIcon}>
                    <Ionicons name="bag-outline" size={20} color={colors.brandLight} />
                  </View>
                  <View style={styles.orderInfo}>
                    <Text style={styles.number}>
                      {item.orderNumber
                        ? `#${toFaDigits(item.orderNumber)}`
                        : item.id.slice(0, 8)}
                    </Text>
                    <Text style={styles.date}>
                      {new Date(item.createdAt).toLocaleDateString("fa-IR")}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusChip,
                      { backgroundColor: config.color + "15" },
                    ]}
                  >
                    <Ionicons
                      name={config.icon}
                      size={12}
                      color={config.color}
                    />
                    <Text
                      style={[styles.status, { color: config.color }]}
                    >
                      {item.status}
                    </Text>
                  </View>
                </View>
                <View style={styles.footer}>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>مبلغ کل</Text>
                    <Text style={styles.total}>
                      {formatPrice(item.totalAmount ?? item.total)} تومان
                    </Text>
                  </View>
                  <Ionicons name="chevron-back" size={18} color={colors.muted} />
                </View>
              </Pressable>
            );
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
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
  content: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  orderIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  orderInfo: { flex: 1 },
  number: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 15,
  },
  date: {
    color: colors.muted,
    marginTop: 4,
    fontSize: 12,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  status: {
    fontWeight: "700",
    fontSize: 11,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  totalLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  total: {
    color: colors.brandLight,
    fontWeight: "800",
    fontSize: 16,
  },
});