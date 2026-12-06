import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { getOrders } from "../api/client";
import type { Order } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { Text } from "../components/Typography";
import { useToast } from "../context/ToastContext";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatFaDate, formatPrice, toFaDigits } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "Dashboard">;

const PAGE_SIZE = 100;
const MAX_PAGES = 10;

/** Persian labels for the order status codes returned by the API. */
const STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  failed: "ناموفق",
};

const STATUS_COLORS: Record<string, string> = {
  pending: colors.warning,
  processing: colors.brandLight,
  shipped: colors.brand,
  delivered: colors.success,
  cancelled: colors.danger,
  failed: colors.danger,
};

function orderAmount(order: Order): number {
  return Number(order.totalAmount ?? order.total ?? 0);
}

/** Loads every page of the signed-in user's orders, de-duplicated by id. */
async function loadAllOrders(): Promise<Order[]> {
  const byId = new Map<string, Order>();
  let page = 1;
  let totalPages = 1;
  do {
    const res = await getOrders(page, PAGE_SIZE);
    res.data.forEach((order) => byId.set(order.id, order));
    totalPages = Math.max(res.totalPages ?? 1, 1);
    page += 1;
  } while (page <= totalPages && page <= MAX_PAGES);
  return [...byId.values()];
}

interface OwnStats {
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  monthly: { label: string; revenue: number }[];
  statusBreakdown: { key: string; label: string; value: number }[];
  topProducts: { key: string; name: string; quantity: number; revenue: number }[];
}

function buildStats(orders: Order[]): OwnStats {
  const paid = orders.filter((order) => order.paymentStatus === "paid");
  const totalRevenue = paid.reduce((sum, order) => sum + orderAmount(order), 0);

  // Last six months of spending.
  const now = new Date();
  const months: { key: string; label: string; revenue: number }[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("fa-IR", { month: "long" }),
      revenue: 0,
    });
  }
  paid.forEach((order) => {
    const d = new Date(order.createdAt);
    if (Number.isNaN(d.getTime())) return;
    const bucket = months.find(
      (m) => m.key === `${d.getFullYear()}-${d.getMonth()}`,
    );
    if (bucket) bucket.revenue += orderAmount(order);
  });

  const statusCounts = new Map<string, number>();
  orders.forEach((order) => {
    statusCounts.set(order.status, (statusCounts.get(order.status) ?? 0) + 1);
  });
  const statusBreakdown = [...statusCounts.entries()]
    .map(([key, value]) => ({
      key,
      label: STATUS_LABELS[key] ?? key,
      value,
    }))
    .sort((a, b) => b.value - a.value);

  const productTotals = new Map<
    string,
    { name: string; quantity: number; revenue: number }
  >();
  orders.forEach((order) => {
    (order.items ?? []).forEach((item) => {
      const name =
        item.productName ?? item.productNameSnapshot ?? "محصول سفارش";
      const key = item.productId ?? name;
      const entry =
        productTotals.get(key) ?? { name, quantity: 0, revenue: 0 };
      entry.quantity += item.quantity ?? 0;
      entry.revenue +=
        Number(item.totalPrice ?? Number(item.unitPrice ?? 0) * (item.quantity ?? 0));
      productTotals.set(key, entry);
    });
  });
  const topProducts = [...productTotals.entries()]
    .map(([key, entry]) => ({ key, ...entry }))
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 5);

  return {
    totalOrders: orders.length,
    paidOrders: paid.length,
    totalRevenue,
    averageOrderValue: paid.length ? Math.round(totalRevenue / paid.length) : 0,
    monthly: months,
    statusBreakdown,
    topProducts,
  };
}

export function DashboardScreen({ navigation }: Props) {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (mode: "initial" | "refresh") => {
      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);
      try {
        setOrders(await loadAllOrders());
        setError(null);
      } catch (e) {
        setError((e as Error).message);
        if (mode === "refresh") {
          showToast({ message: (e as Error).message, type: "error" });
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    void load("initial");
  }, [load]);

  const stats = useMemo(
    () => (orders ? buildStats(orders) : null),
    [orders],
  );

  const maxMonthly = Math.max(
    1,
    ...(stats?.monthly.map((m) => m.revenue) ?? [1]),
  );
  const maxQty = Math.max(
    1,
    ...(stats?.topProducts.map((p) => p.quantity) ?? [1]),
  );
  const totalStatus =
    stats?.statusBreakdown.reduce((sum, entry) => sum + entry.value, 0) ?? 0;

  const cards: {
    label: string;
    value: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: "primary" | "secondary" | "accent" | "success";
  }[] = [
    {
      label: "تعداد سفارش‌ها",
      value: toFaDigits(stats?.totalOrders ?? 0),
      icon: "receipt-outline",
      color: "primary",
    },
    {
      label: "سفارش‌های پرداخت‌شده",
      value: toFaDigits(stats?.paidOrders ?? 0),
      icon: "checkmark-done-outline",
      color: "secondary",
    },
    {
      label: "مجموع خرید",
      value: `${formatPrice(stats?.totalRevenue ?? 0)} ت`,
      icon: "cash-outline",
      color: "accent",
    },
    {
      label: "میانگین ارزش سفارش",
      value: `${formatPrice(stats?.averageOrderValue ?? 0)} ت`,
      icon: "trending-up-outline",
      color: "success",
    },
  ];
  const CARD_COLORS = {
    primary: { fg: colors.brand, bg: colors.brandSoft },
    secondary: { fg: colors.brandLight, bg: colors.brandSoft },
    accent: { fg: colors.warning, bg: colors.brandSoft },
    success: { fg: colors.success, bg: colors.success },
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="داشبورد"
        subtitle="خلاصه سفارش‌ها و خریدهای شما"
        icon="analytics"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load("refresh")}
            tintColor={colors.brandLight}
            colors={[colors.brand]}
            progressBackgroundColor={colors.ink800}
          />
        }
      >
        {loading && !stats ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand} size="large" />
          </View>
        ) : error && !stats ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retry} onPress={() => load("initial")}>
              <Text style={styles.retryText}>تلاش دوباره</Text>
            </Pressable>
          </View>
        ) : !stats || stats.totalOrders === 0 ? (
          <View style={styles.card}>
            <View style={styles.emptyWrap}>
              <Ionicons name="bar-chart-outline" size={40} color={colors.muted} />
              <Text style={styles.emptyTitle}>هنوز سفارشی ثبت نکرده‌اید</Text>
              <Text style={styles.emptyText}>
                پس از ثبت اولین سفارش، آمار خرید شما در این بخش نمایش داده می‌شود.
              </Text>
              <Pressable
                style={styles.retry}
                onPress={() => navigation.navigate("Orders")}
              >
                <Text style={styles.retryText}>مشاهده سفارش‌ها</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.grid2}>
              {cards.map((c) => {
                const col = CARD_COLORS[c.color];
                return (
                  <View key={c.label} style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: col.bg }]}>
                      <Ionicons name={c.icon} size={18} color={col.fg} />
                    </View>
                    <Text style={styles.statLabel}>{c.label}</Text>
                    <Text style={styles.statValue} numberOfLines={1}>{c.value}</Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>روند خرید شش ماه اخیر</Text>
            <View style={styles.card}>
              {stats.monthly.map((m) => (
                <View key={m.label} style={styles.barRow}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${Math.max(3, (m.revenue / maxMonthly) * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.barLabel}>{m.label}</Text>
                  <Text style={styles.barValue}>{formatPrice(m.revenue)}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>وضعیت سفارش‌ها</Text>
            <View style={styles.card}>
              {stats.statusBreakdown.map((s) => {
                const pct = totalStatus
                  ? Math.round((s.value / totalStatus) * 100)
                  : 0;
                const col = STATUS_COLORS[s.key] ?? colors.muted;
                return (
                  <View key={s.key} style={styles.statusRow}>
                    <View style={[styles.dot, { backgroundColor: col }]} />
                    <Text style={styles.statusName}>{s.label}</Text>
                    <View style={styles.statusBar}>
                      <View
                        style={[
                          styles.statusFill,
                          { width: `${pct}%`, backgroundColor: col },
                        ]}
                      />
                    </View>
                    <Text style={styles.statusPct}>{toFaDigits(pct)}٪</Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>محصولات پرخرید شما</Text>
            <View style={styles.card}>
              {stats.topProducts.length === 0 ? (
                <Text style={styles.emptyText}>داده‌ای برای نمایش وجود ندارد.</Text>
              ) : (
                stats.topProducts.map((p, i) => (
                  <View key={p.key} style={styles.bestRow}>
                    <View style={styles.rank}>
                      <Text style={styles.rankText}>{toFaDigits(i + 1)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bestName} numberOfLines={1}>{p.name}</Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            styles.barFillSecondary,
                            { width: `${Math.max(5, (p.quantity / maxQty) * 100)}%` },
                          ]}
                        />
                      </View>
                    </View>
                    <Text style={styles.bestQty}>{toFaDigits(p.quantity)} عدد</Text>
                  </View>
                ))
              )}
            </View>

            {orders && orders.length > 0 ? (
              <Text style={styles.note}>
                آخرین سفارش: {formatFaDate(orders[0]?.createdAt)}
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink950 },
  content: { padding: spacing.lg, paddingBottom: 100 },
  center: { paddingVertical: 60, alignItems: "center" },
  errorText: { color: colors.muted, fontSize: 13, textAlign: "center" },
  emptyWrap: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20,
  },
  retry: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  retryText: { color: colors.brand, fontWeight: "800", fontSize: 13 },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  statCard: {
    width: "48%",
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadow.card,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statLabel: { color: colors.muted, fontSize: 11, fontWeight: "600", marginBottom: 4 },
  statValue: { color: colors.text, fontSize: 16, fontWeight: "900" },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadow.card,
  },
  barRow: { flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 8 },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: colors.ink700,
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: { height: "100%", backgroundColor: colors.brand, borderRadius: 4 },
  barFillSecondary: { backgroundColor: colors.brandLight },
  barLabel: { color: colors.muted, fontSize: 11, width: 52, textAlign: "left" },
  barValue: { color: colors.textDim, fontSize: 10, width: 64, textAlign: "left" },
  bestRow: { flexDirection: "row", alignItems: "center", marginBottom: 10, gap: 10 },
  rank: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { color: colors.brand, fontSize: 12, fontWeight: "900" },
  bestName: { color: colors.textDim, fontSize: 12, fontWeight: "600", marginBottom: 4 },
  bestQty: { color: colors.brandLight, fontSize: 12, fontWeight: "800", width: 56, textAlign: "center" },
  statusRow: { flexDirection: "row", alignItems: "center", marginBottom: 10, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusName: { color: colors.textDim, fontSize: 12, width: 90 },
  statusBar: { flex: 1, height: 6, backgroundColor: colors.ink700, borderRadius: 3, overflow: "hidden" },
  statusFill: { height: "100%", borderRadius: 3 },
  statusPct: { color: colors.muted, fontSize: 11, width: 36, textAlign: "center" },
  note: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: spacing.lg,
  },
});
