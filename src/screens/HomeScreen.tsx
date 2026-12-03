import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { getCategories, getProducts, resolveImage } from "../api/client";
import type { Category, Product } from "../api/types";
import { ProductCard } from "../components/ProductCard";
import { QuickMenu } from "../components/QuickMenu";
import { ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import type { TabScreenProps } from "../navigation/types";
import { colors, radius, shadow, spacing, splash, tileGradients } from "../theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSlideIn, useFadeIn } from "../hooks/useAnimations";

type Props = TabScreenProps<"Home">;

const CAT_ICONS: Record<string, string> = {
  "موبایل": "phone-portrait",
  "گوشی": "phone-portrait",
  "تبلت": "tablet",
  "لپتاپ": "laptop",
  "کامپیوتر": "desktop",
  "لوازم جانبي": "headset",
  "خانگی": "home",
  "خانه": "home",
  "مبل": "chair",
  "صندلی": "chair",
  "آینه": "mirror",
  "برقی": "power",
  "برق": "power",
  "گاز": "flame",
};

function categoryIcon(name: string): string {
  const key = Object.keys(CAT_ICONS).find((k) => name.includes(k));
  return key ? CAT_ICONS[key] : "layers";
}

const CATEGORY_GRADIENTS = tileGradients;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickMenuVisible, setQuickMenuVisible] = useState(false);

  const headerAnim = useSlideIn(0, 600);
  const bannerAnim = useSlideIn(150, 500);
  const categoriesAnim = useSlideIn(250, 500);
  const productsAnim = useSlideIn(350, 500);

  useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([
          getProducts({ limit: 8 }),
          getCategories(),
        ]);
        setProducts(p.data);
        setCategories(c);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openProduct = (product: Product) =>
    navigation.navigate("ProductDetail", { slug: product.slug });

  if (loading) return <Loading />;
  if (error) return <ErrorState text={error} />;

  return (
    <View style={{ flex: 1 }}>
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          styles.headerSection,
          { opacity: headerAnim.opacity, transform: [{ translateY: headerAnim.translateY }] },
        ]}
      >
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <View style={styles.heroDot} />
            <Text style={styles.heroBadgeText}>توتون سیگار خیابونی، از دل شهر</Text>
          </View>
          <Text display style={styles.title}>رولچی،</Text>
          <Text display style={styles.titleAccent}>سیگارت رو خودت رول کن</Text>
          <Text style={styles.subtitle}>
            توتون دست‌چین، کاغذ و فیلتر؛ همه‌چیز برای رول کردن.
          </Text>
          <Pressable onPress={() => navigation.navigate("Products")}>
            <LinearGradient
              colors={colors.brandGradient}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 0 }}
              style={styles.heroCta}
            >
              <Text style={styles.heroCtaText}>ورود به فروشگاه</Text>
              <Ionicons name="arrow-back" size={16} color={colors.ink950} />
            </LinearGradient>
          </Pressable>
        </View>
      </Animated.View>

      <Animated.View
        style={[
          styles.bannerWrap,
          { opacity: bannerAnim.opacity, transform: [{ translateY: bannerAnim.translateY }] },
        ]}
      >
        <Pressable
          onPress={() => navigation.navigate("Blog")}
          style={({ pressed }) => [
            pressed && { transform: [{ scale: 0.98 }] },
          ]}
        >
          <LinearGradient
            colors={colors.bannerGradient}
            style={styles.banner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.bannerIcon}>
              <Ionicons name="book" size={28} color={colors.brandLight} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitle}>بلاگ و راهنمای خرید</Text>
              <Text style={styles.bannerText}>مقالات و نکات مفید را بخوانید</Text>
            </View>
            <View style={styles.bannerArrow}>
              <Ionicons name="arrow-forward" size={18} color={colors.brandLight} />
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>

      <Animated.View
        style={[
          { opacity: categoriesAnim.opacity, transform: [{ translateY: categoriesAnim.translateY }] },
        ]}
      >
        <View style={styles.sectionHead}>
          <Text display style={styles.sectionTitle}>دسته‌بندی‌ها</Text>
          <Pressable onPress={() => navigation.navigate("Categories")}>
            <Text style={styles.seeAll}>مشاهده همه</Text>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {categories.map((c, index) => {
            const img = resolveImage(c.imageUrl ?? c.image ?? null);
            const iconName = categoryIcon(c.name);
            const gradient = CATEGORY_GRADIENTS[index % CATEGORY_GRADIENTS.length];
            return (
              <Pressable
                key={c.id}
                style={({ pressed }) => [
                  styles.catCard,
                  pressed && { transform: [{ scale: 0.95 }] },
                ]}
                onPress={() =>
                  navigation.navigate("Products", { categoryId: c.id })
                }
              >
                <View style={styles.catImageWrap}>
                  {img ? (
                    <Image
                      source={{ uri: img }}
                      style={styles.catImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <LinearGradient
                      colors={gradient}
                      style={styles.catImage}
                    >
                      <Ionicons
                        name={iconName as keyof typeof Ionicons.glyphMap}
                        size={26}
                        color="#fff"
                      />
                    </LinearGradient>
                  )}
                </View>
                <Text style={styles.catName} numberOfLines={1}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Animated.View>

      <Animated.View
        style={[
          { opacity: productsAnim.opacity, transform: [{ translateY: productsAnim.translateY }] },
        ]}
      >
        <View style={styles.sectionHead}>
          <Text display style={styles.sectionTitle}>محصولات ویژه</Text>
          <Pressable onPress={() => navigation.navigate("Products")}>
            <Text style={styles.seeAll}>مشاهده همه</Text>
          </Pressable>
        </View>
        <View style={styles.grid}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} onPress={openProduct} />
          ))}
        </View>
      </Animated.View>
    </ScrollView>
    <Pressable
      style={styles.fab}
      accessibilityRole="button"
      accessibilityLabel="منوی سریع"
      onPress={() => setQuickMenuVisible(true)}
    >
      <LinearGradient
        colors={colors.brandGradient}
        style={styles.fabGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Ionicons name="menu" size={24} color={colors.ink950} />
      </LinearGradient>
    </Pressable>
    <QuickMenu
      visible={quickMenuVisible}
      onClose={() => setQuickMenuVisible(false)}
      onNavigate={(screen, params) => {
        if (screen === "Home") navigation.navigate("Home");
        else if (screen === "Products") navigation.navigate("Products", params as any);
        else if (screen === "Cart") navigation.navigate("Cart");
        else if (screen === "Profile") navigation.navigate("Profile");
        else navigation.navigate(screen as any, params as any);
      }}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 100 },
  headerSection: { paddingBottom: spacing.lg },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: spacing.md,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: splash.yellow,
  },
  heroBadgeText: { color: colors.muted, fontSize: 10, fontWeight: "600" },
  title: {
    color: colors.text,
    fontSize: 36,
    lineHeight: 48,
  },
  titleAccent: {
    color: splash.yellow,
    fontSize: 30,
    lineHeight: 44,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 6,
    lineHeight: 22,
    maxWidth: 280,
  },
  heroCta: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: spacing.lg,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: radius.md,
  },
  heroCtaText: { color: colors.ink950, fontWeight: "800", fontSize: 13 },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    ...shadow.glow,
    borderRadius: radius.lg,
  },
  banner: {
    borderRadius: radius.lg,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
  },
  bannerIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,46,136,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerContent: { flex: 1, marginLeft: 14 },
  bannerTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  bannerText: {
    color: "rgba(255,255,255,0.6)",
    marginTop: 4,
    fontSize: 12,
  },
  bannerArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(6,199,246,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: { color: colors.text, fontSize: 22 },
  seeAll: { color: colors.brandLight, fontSize: 13, fontWeight: "700" },
  catRow: { gap: 12, paddingRight: spacing.lg, paddingLeft: spacing.lg },
  catCard: { width: 88 },
  catImageWrap: { borderRadius: radius.md, overflow: "hidden" },
  catImage: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    backgroundColor: colors.ink800,
    alignItems: "center",
    justifyContent: "center",
  },
  catName: {
    color: colors.textDim,
    marginTop: 8,
    fontSize: 12,
    textAlign: "center",
    fontWeight: "600",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: spacing.lg,
  },
  fab: {
    position: "absolute",
    left: spacing.lg,
    bottom: 140,
    ...shadow.glow,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
});