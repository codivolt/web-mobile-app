import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { resolveImage } from "../api/client";
import type { Product } from "../api/types";
import { colors, radius, shadow } from "../theme";
import { formatPrice } from "../utils/format";
import { Text } from "./Typography";

interface Props {
  product: Product;
  onPress: (product: Product) => void;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ProductCard({ product, onPress, right, style }: Props) {
  const image = resolveImage(product.imageUrl);
  return (
    <Pressable
      onPress={() => onPress(product)}
      style={({ pressed }) => [
        styles.card,
        style,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.imageWrap}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={colors.brandGradient}
            style={styles.image}
          >
            <Ionicons name="cube" size={36} color={colors.ink950} />
          </LinearGradient>
        )}
        <LinearGradient
          colors={["rgba(0,0,0,0)", "rgba(11,11,18,0.55)"]}
          style={styles.imageOverlay}
          start={{ x: 0.5, y: 0.3 }}
          end={{ x: 0.5, y: 1 }}
        />
        {right ? <View style={styles.corner}>{right}</View> : null}
      </View>

      <View style={styles.body}>
        {product.brand?.name ? (
          <View style={styles.brandChip}>
            <Text style={styles.brandText} numberOfLines={1}>
              {product.brand.name}
            </Text>
          </View>
        ) : null}
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={styles.priceRow}>
          <View style={styles.arrow}>
            <Ionicons name="chevron-back" size={13} color={colors.muted} />
          </View>
          <View style={styles.priceBlock}>
            <Text style={styles.currency}>قیمت</Text>
            <Text style={styles.price}>
              {formatPrice(product.price)}
              <Text style={styles.unit}> تومان</Text>
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "48%",
    backgroundColor: "rgba(21,21,32,0.62)",
    borderRadius: radius.xl,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  imageWrap: { position: "relative", borderRadius: radius.lg, overflow: "hidden" },
  image: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.ink900,
    alignItems: "center",
    justifyContent: "center",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  corner: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 1,
  },
  body: {
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 2,
  },
  brandChip: {
    alignSelf: "flex-start",
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  brandText: {
    color: colors.brandLight,
    fontSize: 10,
    fontWeight: "600",
  },
  name: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 6,
  },
  priceBlock: { flex: 1 },
  price: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  unit: { color: colors.faint, fontSize: 10, fontWeight: "500" },
  currency: { color: colors.faint, fontSize: 10 },
  arrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
