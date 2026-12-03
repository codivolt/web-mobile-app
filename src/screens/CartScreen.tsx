import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { resolveImage } from "../api/client";
import { ScreenHeader } from "../components/ScreenHeader";
import { EmptyState } from "../components/States";
import { Text } from "../components/Typography";
import { useCart } from "../context/CartContext";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { TabScreenProps } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice } from "../utils/format";

type Props = TabScreenProps<"Cart">;

export function CartScreen({ navigation }: Props) {
  const cart = useCart();

  const headerAnim = useSlideIn(0, 500);
  const itemsAnim = useSlideIn(100, 500);
  const summaryAnim = useSlideIn(200, 500);

  if (cart.items.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState text="سبد خرید شما خالی است" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="سبد خرید"
        subtitle="تعداد اقلام در سبد شما"
        icon="bag"
        right={
          <View style={styles.countBadge}>
            <Ionicons name="bag" size={16} color="#fff" />
            <Text style={styles.countText}>{cart.count}</Text>
          </View>
        }
      />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
      <Animated.View
        style={[
          { opacity: itemsAnim.opacity, transform: [{ translateY: itemsAnim.translateY }] },
        ]}
      >
        {cart.items.map((item, index) => {
          const img = resolveImage(item.product.imageUrl);
          return (
            <View key={item.product.id} style={styles.row}>
              <View style={styles.imageWrap}>
                {img ? (
                  <Image
                    source={{ uri: img }}
                    style={styles.image}
                    resizeMode="cover"
                  />
                ) : (
                  <LinearGradient
                    colors={colors.brandGradient}
                    style={[styles.image, styles.placeholder]}
                  >
                    <Ionicons name="cube-outline" size={28} color="#fff" />
                  </LinearGradient>
                )}
              </View>
              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.product.name}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>
                    {formatPrice(item.product.price)}
                  </Text>
                  <Text style={styles.currency}>تومان</Text>
                </View>
                <View style={styles.qtyRow}>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => cart.decrement(item.product.id)}
                  >
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </Pressable>
                  <Text style={styles.qty}>{item.quantity}</Text>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => cart.increment(item.product.id)}
                  >
                    <Ionicons name="add" size={16} color={colors.text} />
                  </Pressable>
                  <Pressable
                    style={styles.removeBtn}
                    onPress={() => cart.remove(item.product.id)}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </Animated.View>

      <Animated.View
        style={[
          styles.summary,
          {
            opacity: summaryAnim.opacity,
            transform: [{ translateY: summaryAnim.translateY }],
          },
        ]}
      >
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>تعداد کالا</Text>
          <Text style={styles.summaryValue}>{cart.count}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>مبلغ قابل پرداخت</Text>
          <Text style={styles.summaryTotal}>
            {formatPrice(cart.total)}
            <Text style={styles.summaryCurrency}> تومان</Text>
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
          ]}
          onPress={() => navigation.navigate("Checkout")}
        >
          <LinearGradient
            colors={colors.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.checkout, shadow.glow]}
          >
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.checkoutText}>تکمیل خرید</Text>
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
    paddingBottom: spacing.lg,
  },
  headerGradient: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: "#fff", fontSize: 24, fontWeight: "900" },
  subtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    marginTop: 4,
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  countText: { color: "#fff", fontSize: 14, fontWeight: "800" },
  row: {
    flexDirection: "row",
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: 12,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  imageWrap: { borderRadius: radius.md, overflow: "hidden" },
  image: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    backgroundColor: colors.ink800,
  },
  placeholder: { alignItems: "center", justifyContent: "center" },
  info: { flex: 1, marginLeft: 12 },
  name: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 6,
    gap: 4,
  },
  price: { color: colors.brandLight, fontWeight: "800", fontSize: 16 },
  currency: { color: colors.muted, fontSize: 12 },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 12,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.ink800,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  qty: {
    color: colors.text,
    minWidth: 28,
    textAlign: "center",
    fontWeight: "800",
    fontSize: 16,
  },
  removeBtn: {
    marginLeft: "auto",
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: "rgba(244,63,94,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  summary: {
    backgroundColor: colors.ink850,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 8,
  },
  summaryLabel: { color: colors.muted, fontSize: 14 },
  summaryValue: { color: colors.text, fontWeight: "800", fontSize: 16 },
  summaryTotal: {
    color: colors.brandLight,
    fontWeight: "900",
    fontSize: 20,
  },
  summaryCurrency: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  checkout: {
    borderRadius: radius.lg,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  checkoutText: { color: "#fff", fontWeight: "900", fontSize: 16 },
});