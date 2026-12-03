import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  getProductAttributeValues,
  getProductBySlug,
  getProductImages,
  getRelatedProducts,
  resolveImage,
} from "../api/client";
import type { Product, ProductAttributeValue } from "../api/types";
import { ProductCard } from "../components/ProductCard";
import { ScreenHeader } from "../components/ScreenHeader";
import { ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useCart } from "../context/CartContext";
import { useCompare, MAX_COMPARE } from "../context/CompareContext";
import { useFavorites } from "../context/FavoritesContext";
import { useToast } from "../context/ToastContext";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice, toFaDigits } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "ProductDetail">;

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: "پرداخت نشده",
  paid: "پرداخت شده",
  refunded: "بازگشت داده شده",
};

export function ProductDetailScreen({ navigation, route }: Props) {
  const { slug } = route.params;
  const [product, setProduct] = useState<Product | null>(null);
  const [images, setImages] = useState<{ id: string; imageUrl: string; isPrimary: boolean; sortOrder: number }[]>([]);
  const [attributes, setAttributes] = useState<ProductAttributeValue[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const insets = useSafeAreaInsets();
  const cart = useCart();
  const compare = useCompare();
  const favorites = useFavorites();
  const { showToast } = useToast();

  const imageAnim = useSlideIn(0, 500);
  const infoAnim = useSlideIn(100, 500);
  const actionsAnim = useSlideIn(200, 500);

  useEffect(() => {
    (async () => {
      try {
        const p = await getProductBySlug(slug);
        setProduct(p);
        const [imgs, attrs] = await Promise.all([
          getProductImages(p.id),
          getProductAttributeValues(p.id),
        ]);
        setImages(imgs);
        setAttributes(attrs);
        if (p.category?.id) {
          const rel = await getRelatedProducts(p.category.id, 4);
          setRelated(rel.data);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) return <Loading />;
  if (error || !product) return <ErrorState text={error ?? "محصول یافت نشد"} />;

  const image = resolveImage(product.imageUrl);
  const inCart = cart.items.some((i) => i.product.id === product.id);
  const isFavorite = favorites.isFavorite(product.id);
  const inCompare = compare.has(product.id);
  const galleryImages = images.length > 0
    ? images
    : image
      ? [{ id: "main", imageUrl: image, isPrimary: true, sortOrder: 0 }]
      : [];

  const handleAddToCart = () => {
    cart.add(product);
    const total = cart.count + 1;
    showToast({
      message: `${toFaDigits(total)} کالا در سبد خرید شماست`,
      type: "success",
    });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="جزئیات محصول"
        subtitle={product.brand?.name ?? undefined}
        right={
          <Pressable
            style={styles.headerBack}
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                (navigation as any).navigate("Tabs", { screen: "Home" });
              }
            }}
          >
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </Pressable>
        }
      />
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          styles.imageWrap,
          {
            opacity: imageAnim.opacity,
            transform: [{ translateY: imageAnim.translateY }],
          },
        ]}
      >
        {galleryImages.length > 0 ? (
          <Image
            source={{ uri: resolveImage(galleryImages[activeImage]?.imageUrl) ?? "" }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={colors.brandGradient}
            style={[styles.image, styles.placeholder]}
          >
            <Ionicons name="cube" size={64} color="#fff" />
          </LinearGradient>
        )}
        {galleryImages.length > 1 ? (
          <View style={styles.thumbnails}>
            {galleryImages.map((img, index) => (
              <Pressable
                key={img.id}
                style={[
                  styles.thumbnail,
                  activeImage === index && styles.thumbnailActive,
                ]}
                onPress={() => setActiveImage(index)}
              >
                <Image
                  source={{ uri: resolveImage(img.imageUrl) ?? "" }}
                  style={styles.thumbnailImage}
                />
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={styles.imageBadges}>
          {product.stock > 0 ? (
            <View style={styles.stockBadge}>
              <Ionicons name="checkmark-circle" size={12} color={colors.success} />
              <Text style={styles.stockText}>موجود</Text>
            </View>
          ) : (
            <View style={styles.stockBadgeOut}>
              <Ionicons name="close-circle" size={12} color={colors.danger} />
              <Text style={styles.stockTextOut}>ناموجود</Text>
            </View>
          )}
          {product.sku ? (
            <View style={styles.skuBadge}>
              <Text style={styles.skuText}>{product.sku}</Text>
            </View>
          ) : null}
        </View>
        {product.brand?.name ? (
          <View style={styles.brandChip}>
            <Text style={styles.brandText}>{product.brand.name}</Text>
          </View>
        ) : null}
      </Animated.View>

      <Animated.View
        style={[
          {
            opacity: infoAnim.opacity,
            transform: [{ translateY: infoAnim.translateY }],
          },
        ]}
      >
        <Text display style={styles.name}>
          {product.name}
        </Text>

        <View style={styles.metaRow}>
          {product.category?.name ? (
            <Pressable
              style={styles.categoryChip}
              onPress={() =>
                (navigation as any).navigate("Tabs", { screen: "Products", params: { categoryId: product.category!.id } })
              }
            >
              <Ionicons name="grid-outline" size={12} color={colors.brandLight} />
              <Text style={styles.categoryText}>{product.category.name}</Text>
            </Pressable>
          ) : null}

          {product.stock > 0 ? (
            <View style={styles.stockPill}>
              <View style={styles.stockDot} />
              <Text style={styles.stockPillText}>{toFaDigits(product.stock)} عدد موجود</Text>
            </View>
          ) : (
            <View style={styles.stockPillOut}>
              <Text style={styles.stockPillTextOut}>ناموجود</Text>
            </View>
          )}
        </View>

        <View style={styles.priceCard}>
          <LinearGradient
            colors={["rgba(244,84,127,0.16)", "rgba(253,186,116,0.05)"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.priceIcon}>
            <Ionicons name="pricetag" size={19} color={colors.brandLight} />
          </View>
          <View style={styles.priceBlock}>
            <Text style={styles.priceLabel}>قیمت محصول</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(product.price)}</Text>
              <Text style={styles.currency}>تومان</Text>
            </View>
          </View>
        </View>

        <View style={styles.trustRow}>
          {[
            { icon: "flash-outline" as const, label: "ارسال سریع" },
            { icon: "shield-checkmark-outline" as const, label: "اصالت کالا" },
            { icon: "card-outline" as const, label: "پرداخت امن" },
          ].map((item) => (
            <View key={item.label} style={styles.trustItem}>
              <Ionicons name={item.icon} size={15} color={colors.brandLight} />
              <Text style={styles.trustText}>{item.label}</Text>
            </View>
          ))}
        </View>

        {attributes.length > 0 ? (
          <View style={styles.specsCard}>
            <View style={styles.specsHeader}>
              <Ionicons name="list-outline" size={18} color={colors.brandLight} />
              <Text style={styles.sectionTitle}>مشخصات</Text>
            </View>
            {attributes.map((attr) => (
              <View key={attr.id} style={styles.specRow}>
                <Text style={styles.specLabel}>{attr.attribute?.name ?? "—"}</Text>
                <Text style={styles.specValue}>{attr.value}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Animated.View>

      <Animated.View
        style={[
          styles.actions,
          {
            opacity: actionsAnim.opacity,
            transform: [{ translateY: actionsAnim.translateY }],
          },
        ]}
      >
        <View style={styles.secondaryRow}>
          <Pressable
            style={[
              styles.secondaryBtn,
              isFavorite && styles.secondaryBtnActive,
            ]}
            onPress={() => favorites.toggle(product)}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={20}
              color={isFavorite ? colors.danger : colors.muted}
            />
            <Text
              style={[
                styles.secondaryText,
                isFavorite && { color: colors.danger },
              ]}
            >
              {isFavorite ? "ذخیره شده" : "علاقه‌مندی"}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.secondaryBtn,
              inCompare && styles.secondaryBtnActive,
            ]}
            onPress={() => {
              if (compare.count >= MAX_COMPARE && !inCompare) {
                return;
              }
              compare.toggle(product);
            }}
          >
            <Ionicons
              name={inCompare ? "git-compare" : "git-compare-outline"}
              size={20}
              color={inCompare ? colors.brandLight : colors.muted}
            />
            <Text
              style={[
                styles.secondaryText,
                inCompare && { color: colors.brandLight },
              ]}
            >
              {inCompare ? "در حال مقایسه" : "مقایسه"}
            </Text>
          </Pressable>
        </View>

        {compare.count > 0 ? (
          <Pressable
            style={styles.compareLink}
            onPress={() => navigation.navigate("Compare")}
          >
            <Ionicons name="git-compare" size={16} color={colors.brandLight} />
            <Text style={styles.compareLinkText}>
              مشاهده مقایسه ({compare.count})
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ) : null}
      </Animated.View>

      {product.description ? (
        <View style={styles.descCard}>
          <View style={styles.descHeader}>
            <Ionicons name="document-text-outline" size={20} color={colors.brandLight} />
            <Text style={styles.sectionTitle}>توضیحات</Text>
          </View>
          <Text style={styles.description}>{product.description}</Text>
        </View>
      ) : null}

      {related.length > 0 ? (
        <View style={styles.relatedSection}>
          <Text style={[styles.sectionTitle, styles.relatedTitle]}>محصولات مرتبط</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.relatedRow}
          >
            {related.map((p) => (
              <View key={p.id} style={styles.relatedCard}>
                <ProductCard
                  product={p}
                  style={styles.relatedCardInner}
                  onPress={(prod) =>
                    navigation.push("ProductDetail", { slug: prod.slug })
                  }
                />
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + spacing.sm }]}>
        <BlurView
          tint="dark"
          intensity={52}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.bottomTint} />
        <View style={styles.bottomRow}>
          <View style={styles.bottomPrice}>
            <Text style={styles.bottomPriceLabel}>مبلغ قابل پرداخت</Text>
            <Text style={styles.bottomPriceValue}>{formatPrice(product.price)}</Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.9 }]}
            onPress={handleAddToCart}
          >
            <LinearGradient
              colors={colors.brandGradient}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={styles.addBtnGradient}
            >
              <Ionicons name={inCart ? "bag-check" : "bag-add"} size={18} color={colors.ink950} />
              <Text style={styles.addBtnText}>
                {inCart ? "افزودن یکی دیگر" : "افزودن به سبد"}
              </Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="سبد خرید"
            style={styles.cartShortcut}
            onPress={() => (navigation as any).navigate("Cart")}
          >
            <Ionicons name="bag-outline" size={20} color={colors.text} />
            {cart.count > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{toFaDigits(cart.count)}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 170 },
  imageWrap: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...shadow.card,
  },
  image: {
    width: "100%",
    aspectRatio: 4 / 3,
    maxHeight: 340,
    backgroundColor: colors.ink800,
  },
  placeholder: { alignItems: "center", justifyContent: "center" },
  cartBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.ink950,
  },
  cartBadgeText: { color: colors.ink950, fontSize: 10, fontWeight: "900" },
  headerBack: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnails: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: "row-reverse",
    gap: 8,
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbnailActive: {
    borderColor: colors.brand,
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
  },
  imageBadges: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row-reverse",
    gap: 6,
  },
  stockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(52,211,153,0.2)",
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stockText: { color: colors.success, fontSize: 11, fontWeight: "700" },
  stockBadgeOut: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(244,63,94,0.2)",
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stockTextOut: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  skuBadge: {
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  skuText: { color: "#fff", fontSize: 10, fontWeight: "600" },
  brandChip: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  brandText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  name: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    lineHeight: 34,
  },
  categoryChip: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.22)",
  },
  categoryText: { color: colors.brandLight, fontSize: 11, fontWeight: "700" },
  metaRow: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.lg,
    marginTop: 10,
  },
  stockPill: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(52,211,153,0.12)",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.25)",
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  stockPillText: { color: colors.success, fontSize: 11, fontWeight: "700" },
  stockPillOut: {
    backgroundColor: "rgba(244,63,94,0.12)",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(244,63,94,0.25)",
  },
  stockPillTextOut: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  priceCard: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
    ...shadow.card,
  },
  priceIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: "rgba(244,84,127,0.16)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.28)",
  },
  priceBlock: { flex: 1, alignItems: "flex-end" },
  priceLabel: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  priceRow: { flexDirection: "row-reverse", alignItems: "baseline", gap: 4, marginTop: 2 },
  price: { color: colors.brandLight, fontSize: 24, fontWeight: "900" },
  currency: { color: colors.muted, fontSize: 12 },

  trustRow: {
    flexDirection: "row-reverse",
    gap: 8,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  trustItem: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radius.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  trustText: { color: colors.textDim, fontSize: 10.5, fontWeight: "700" },
  specsCard: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  specsHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.sm,
  },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  specRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  specLabel: { color: colors.muted, fontSize: 13 },
  specValue: { color: colors.textDim, fontSize: 13, fontWeight: "600" },
  actions: { marginTop: spacing.lg, marginHorizontal: spacing.lg, gap: 10 },
  primaryBtn: { borderRadius: radius.lg, overflow: "hidden" },
  gradientBtn: {
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  secondaryRow: { flexDirection: "row-reverse", gap: 10 },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  secondaryText: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  compareLink: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compareLinkText: { color: colors.brandLight, fontWeight: "700", fontSize: 13 },
  descCard: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  descHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  description: { color: colors.textDim, lineHeight: 28, fontSize: 14 },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    overflow: "hidden",
  },
  bottomTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11,11,18,0.62)",
  },
  bottomRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    zIndex: 1,
  },
  bottomPrice: { alignItems: "flex-end" },
  bottomPriceLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
  bottomPriceValue: { color: colors.text, fontSize: 17, fontWeight: "900" },
  addBtn: {
    flex: 1,
    borderRadius: radius.pill,
    overflow: "hidden",
    ...shadow.glow,
  },
  addBtnGradient: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 13,
  },
  addBtnText: { color: colors.ink950, fontWeight: "900", fontSize: 14 },
  cartShortcut: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  relatedSection: { marginTop: spacing.xl },
  relatedTitle: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  relatedRow: { gap: 12, paddingHorizontal: spacing.lg, paddingVertical: 2 },
  relatedCard: { width: 200 },
  relatedCardInner: { width: "100%" },
});