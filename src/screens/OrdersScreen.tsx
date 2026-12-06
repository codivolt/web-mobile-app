import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useState } from "react";
import {
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import { getOrders } from "../api/client";
import type { Order } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatFaDate, formatPrice, toFaDigits } from "../utils/format";
import { orderStatusMeta } from "../utils/orderStatus";

type Props = NativeStackScreenProps<RootStackParamList, "Orders">;

const PAGE_SIZE = 10;

/** Appends a page while keeping one row per order id. */
function mergeOrders(current: Order[], incoming: Order[]): Order[] {
  const seen = new Set(current.map((order) => order.id));
  return [...current, ...incoming.filter((order) => !seen.has(order.id))];
}

export function OrdersScreen({ navigation }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const headerAnim = useSlideIn(0, 500);
  const listAnim = useSlideIn(100, 500);

  const loadPage = useCallback(
    async (targetPage: number, mode: "replace" | "append" | "refresh") => {
      if (mode === "append") setLoadingMore(true);
      else if (mode === "refresh") setRefreshing(true);
      else setLoading(true);
      try {
        const res = await getOrders(targetPage, PAGE_SIZE);
        setOrders((current) =>
          mode === "append" ? mergeOrders(current, res.data) : res.data,
        );
        setTotal(res.total ?? res.data.length);
        setTotalPages(Math.max(res.totalPages ?? 1, 1));
        setPage(res.page ?? targetPage);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadPage(1, "replace");
  }, [loadPage]);

  const loadMore = () => {
    if (loading || refreshing || loadingMore || page >= totalPages) return;
    loadPage(page + 1, "append");
  };

  const onRefresh = () => {
    if (loading || refreshing) return;
    loadPage(1, "refresh");
  };

  if (loading) return <Loading />;
  if (error && orders.length === 0) return <ErrorState text={error} />;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="سفارش‌ها"
        subtitle={`${toFaDigits(total || orders.length)} سفارش ثبت شده`}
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
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.brandLight}
              colors={[colors.brand]}
              progressBackgroundColor={colors.ink800}
            />
          }
          ListEmptyComponent={<EmptyState text="سفارشی ثبت نشده است" />}
          ListFooterComponent={
            loadingMore ? (
              <Loading />
            ) : error ? (
              <Pressable style={styles.more} onPress={onRefresh}>
                <Text style={styles.moreText}>خطا در دریافت سفارش‌ها؛ تلاش دوباره</Text>
              </Pressable>
            ) : page < totalPages ? (
              <Pressable style={styles.more} onPress={loadMore}>
                <Text style={styles.moreText}>مشاهده سفارش‌های بیشتر</Text>
              </Pressable>
            ) : undefined
          }
          renderItem={({ item }) => {
            const config = orderStatusMeta(item.status);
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
                    <Text style={styles.date}>{formatFaDate(item.createdAt)}</Text>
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
  more: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    marginBottom: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.ink850,
  },
  moreText: {
    color: colors.brandLight,
    fontWeight: "700",
    fontSize: 13,
  },
});