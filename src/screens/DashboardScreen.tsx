import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { getDashboardStats, resolveImage } from "../api/client";
import type { DashboardStats } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { Text } from "../components/Typography";
import { useToast } from "../context/ToastContext";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "Dashboard">;

const STATUS_COLORS: Record<string, string> = {
  "در انتظار": colors.warning,
  "در حال پردازش": colors.brandLight,
  "ارسال شده": colors.brand,
  "تحویل شده": colors.success,
  "لغو شده": colors.danger,
  "ناموفق": colors.danger,
};

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function DashboardScreen({ navigation }: Props) {
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(isoDate(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(isoDate(new Date()));

  const load = async (f = from, t = to) => {
    setLoading(true);
    try {
      setStats(await getDashboardStats(f, t));
    } catch (e) {
      showToast({ message: (e as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const maxRevenue = Math.max(1, ...(stats?.salesOverTime.map((s) => s.revenue) ?? [1]));
  const maxQty = Math.max(1, ...(stats?.bestSellingProducts.map((p) => p.quantitySold) ?? [1]));
  const totalStatus = stats?.statusBreakdown.reduce((s, x) => s + x.value, 0) ?? 0;

  const summary = stats?.summary;
  const cards: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap; color: "primary" | "secondary" | "accent" | "success" }[] = [
    { label: "تعداد فروش", value: toFaDigits(summary?.paidOrders ?? 0), icon: "cart-outline", color: "primary" },
    { label: "مبلغ فروش", value: `${formatPrice(summary?.totalRevenue ?? 0)} ت`, icon: "cash-outline", color: "secondary" },
    { label: "تعداد سفارش", value: toFaDigits(summary?.totalOrders ?? 0), icon: "receipt-outline", color: "accent" },
    { label: "میانگین ارزش سفارش", value: `${formatPrice(summary?.averageOrderValue ?? 0)} ت`, icon: "people-outline", color: "success" },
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
        subtitle="گزارش فروش و آمار عملکرد"
        icon="analytics"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading && !stats ? (
          <View style={styles.center}><ActivityIndicator color={colors.brand} size="large" /></View>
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

            <Text style={styles.sectionTitle}>روند فروش</Text>
            <View style={styles.card}>
              {(stats?.salesOverTime ?? []).slice(-14).map((s, i) => (
                <View key={i} style={styles.barRow}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${Math.max(3, (s.revenue / maxRevenue) * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.barLabel}>{s.date.slice(5)}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>پرفروش‌ترین محصولات</Text>
            <View style={styles.card}>
              {(stats?.bestSellingProducts ?? []).slice(0, 5).map((p, i) => (
                <View key={i} style={styles.bestRow}>
                  <View style={styles.rank}><Text style={styles.rankText}>{toFaDigits(i + 1)}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bestName} numberOfLines={1}>{p.name}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, styles.barFillSecondary, { width: `${Math.max(5, (p.quantitySold / maxQty) * 100)}%` }]} />
                    </View>
                  </View>
                  <Text style={styles.bestQty}>{toFaDigits(p.quantitySold)}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>وضعیت سفارش‌ها</Text>
            <View style={styles.card}>
              {(stats?.statusBreakdown ?? []).map((s, i) => {
                const pct = totalStatus ? Math.round((s.value / totalStatus) * 100) : 0;
                const col = STATUS_COLORS[s.name] ?? colors.muted;
                return (
                  <View key={i} style={styles.statusRow}>
                    <View style={[styles.dot, { backgroundColor: col }]} />
                    <Text style={styles.statusName}>{s.name}</Text>
                    <View style={styles.statusBar}>
                      <View style={[styles.statusFill, { width: `${pct}%`, backgroundColor: col }]} />
                    </View>
                    <Text style={styles.statusPct}>{toFaDigits(pct)}٪</Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>محصولات پرفروش</Text>
            <View style={styles.card}>
              {(stats?.bestSellingProducts ?? []).map((p, i) => (
                <Pressable
                  key={i}
                  style={styles.tableRow}
                  onPress={() => p.slug && navigation.navigate("ProductDetail", { slug: p.slug })}
                >
                  <Text style={styles.tableName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.tableCell}>{toFaDigits(p.quantitySold)}</Text>
                  <Text style={styles.tableCell}>{formatPrice(p.revenue)} ت</Text>
                </Pressable>
              ))}
            </View>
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
  barLabel: { color: colors.muted, fontSize: 10, width: 42, textAlign: "left" },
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
  bestQty: { color: colors.brandLight, fontSize: 13, fontWeight: "800", width: 30, textAlign: "center" },
  statusRow: { flexDirection: "row", alignItems: "center", marginBottom: 10, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusName: { color: colors.textDim, fontSize: 12, width: 90 },
  statusBar: { flex: 1, height: 6, backgroundColor: colors.ink700, borderRadius: 3, overflow: "hidden" },
  statusFill: { height: "100%", borderRadius: 3 },
  statusPct: { color: colors.muted, fontSize: 11, width: 36, textAlign: "center" },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  tableName: { flex: 1, color: colors.text, fontSize: 12, fontWeight: "700" },
  tableCell: { color: colors.textDim, fontSize: 12, width: 80, textAlign: "center" },
});