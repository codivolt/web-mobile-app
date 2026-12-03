import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Animated, ScrollView, StyleSheet, View } from "react-native";

import { getOrder } from "../api/client";
import type { Order } from "../api/types";
import { OrderTimeline } from "../components/OrderTimeline";
import { ScreenHeader } from "../components/ScreenHeader";
import { ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "OrderDetail">;

const statusConfig: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  paid: { color: colors.success, icon: "checkmark-circle" },
  pending: { color: colors.warning, icon: "hourglass-outline" },
  cancelled: { color: colors.danger, icon: "close-circle" },
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: "پرداخت نشده",
  paid: "پرداخت شده",
  refunded: "بازگشت داده شده",
};

export function OrderDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headerAnim = useSlideIn(0, 500);
  const itemsAnim = useSlideIn(100, 500);
  const summaryAnim = useSlideIn(200, 500);

  useEffect(() => {
    (async () => {
      try {
        setOrder(await getOrder(id));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <Loading />;
  if (error || !order) return <ErrorState text={error ?? "سفارش یافت نشد"} />;

  const total = order.totalAmount ?? order.total ?? 0;
  const config = statusConfig[order.status] ?? {
    color: colors.muted,
    icon: "ellipse-outline" as keyof typeof Ionicons.glyphMap,
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={
          order.orderNumber
            ? `#${toFaDigits(order.orderNumber)}`
            : order.id.slice(0, 8)
        }
        subtitle={new Date(order.createdAt).toLocaleDateString("fa-IR")}
        icon="receipt"
        onBack={() => navigation.goBack()}
        right={
          <View
            style={[
              styles.statusChip,
              { backgroundColor: "rgba(255,255,255,0.2)" },
            ]}
          >
            <Ionicons name={config.icon} size={14} color="#fff" />
            <Text style={styles.status}>{order.status}</Text>
          </View>
        }
      />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.timelineCard}>
        <Text style={styles.timelineTitle}>وضعیت سفارش</Text>
        <OrderTimeline status={order.status} />
      </View>

      <Animated.View
        style={[
          {
            opacity: itemsAnim.opacity,
            transform: [{ translateY: itemsAnim.translateY }],
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          اقلام سفارش
        </Text>
        {order.items.map((item, index) => (
          <View key={item.id ?? index} style={styles.item}>
            <View style={styles.itemIcon}>
              <Ionicons name="cube-outline" size={18} color={colors.brandLight} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName} numberOfLines={2}>
                {item.productName ?? item.productNameSnapshot}
              </Text>
              <View style={styles.itemFooter}>
                <Text style={styles.itemQty}>
                  تعداد: {toFaDigits(item.quantity)}
                </Text>
                <Text style={styles.itemPrice}>
                  {formatPrice(item.unitPrice)} تومان
                </Text>
              </View>
              {item.totalPrice != null ? (
                <Text style={styles.itemTotal}>
                  جمع: {formatPrice(item.totalPrice)} تومان
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </Animated.View>

      <Animated.View
        style={[
          {
            opacity: summaryAnim.opacity,
            transform: [{ translateY: summaryAnim.translateY }],
          },
        ]}
      >
        <View style={styles.totalCard}>
          {order.deliveryPrice != null && order.deliveryPrice > 0 ? (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>هزینه ارسال</Text>
              <Text style={styles.totalValue}>{formatPrice(order.deliveryPrice)} تومان</Text>
            </View>
          ) : null}
          {order.paymentStatus ? (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>وضعیت پرداخت</Text>
              <View style={[styles.paymentBadge, order.paymentStatus === "paid" ? styles.paymentPaid : order.paymentStatus === "refunded" ? styles.paymentRefunded : styles.paymentUnpaid]}>
                <Text style={[styles.paymentText, order.paymentStatus === "paid" ? { color: colors.success } : order.paymentStatus === "refunded" ? { color: colors.warning } : { color: colors.danger }]}>
                  {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                </Text>
              </View>
            </View>
          ) : null}
          <View style={[styles.totalRow, styles.totalRowLast]}>
            <Text style={styles.totalLabel}>مبلغ کل</Text>
            <Text style={styles.total}>{formatPrice(total)} تومان</Text>
          </View>
        </View>

        {order.address ? (
          <View style={styles.addressCard}>
            <View style={styles.addressHeader}>
              <Ionicons name="location-outline" size={18} color={colors.brandLight} />
              <Text style={styles.sectionTitle}>آدرس</Text>
            </View>
            <Text style={styles.address}>
              {[order.address.city, order.address.address]
                .filter(Boolean)
                .join(" - ")}
            </Text>
            {order.address.phone ? (
              <View style={styles.phoneRow}>
                <Ionicons name="call-outline" size={12} color={colors.muted} />
                <Text style={styles.phoneText}>{order.address.phone}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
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
    fontSize: 18,
    fontWeight: "900",
  },
  date: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 2,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: "auto",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  status: { color: "#fff", fontWeight: "700", fontSize: 11 },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    padding: 14,
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemName: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
  },
  itemFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  itemQty: { color: colors.muted, fontSize: 12 },
  itemPrice: { color: colors.brandLight, fontWeight: "800", fontSize: 13 },
  totalCard: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { color: colors.muted, fontSize: 14 },
  total: { color: colors.brandLight, fontWeight: "900", fontSize: 22 },
  addressCard: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addressHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  address: { color: colors.textDim, lineHeight: 24, fontSize: 14 },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  phoneText: { color: colors.muted, fontSize: 12 },
  timelineCard: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timelineTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: spacing.sm,
  },
  itemTotal: {
    color: colors.brandLight,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  totalValue: {
    color: colors.textDim,
    fontSize: 14,
    fontWeight: "700",
  },
  totalRowLast: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 8,
  },
  paymentBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  paymentPaid: { backgroundColor: "rgba(52,211,153,0.15)" },
  paymentRefunded: { backgroundColor: "rgba(251,191,36,0.15)" },
  paymentUnpaid: { backgroundColor: "rgba(244,63,94,0.15)" },
  paymentText: { fontSize: 11, fontWeight: "800" },
});