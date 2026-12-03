import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getBrands, getCategories, resolveImage } from "../api/client";
import type { Brand, Category } from "../api/types";
import { ErrorState, Loading } from "../components/States";
import { Text, TextInput } from "../components/Typography";
import type { TabScreenProps } from "../navigation/types";
import { colors, radius, shadow, spacing, tileGradients } from "../theme";

type Props = TabScreenProps<"Categories">;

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

export function CategoriesScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const cardsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      try {
        const [c, b] = await Promise.all([getCategories(), getBrands()]);
        setCategories(c);
        setBrands(b);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
        Animated.timing(headerAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }).start();
        Animated.timing(searchAnim, {
          toValue: 1,
          duration: 500,
          delay: 150,
          useNativeDriver: true,
        }).start();
        Animated.timing(cardsAnim, {
          toValue: 1,
          duration: 600,
          delay: 250,
          useNativeDriver: true,
        }).start();
      }
    })();
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorState text={error} />;

  const filtered = categories.filter(
    (c) => !search || c.name.toLowerCase().includes(search.toLowerCase()),
  );

  const headerTranslateY = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
  });
  const searchScale = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });
  const cardsTranslateY = cardsAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: headerAnim,
            transform: [{ translateY: headerTranslateY }],
          }}
        >
          <View style={styles.header}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>کاتالوگ رولچی</Text>
            </View>
            <Text display style={styles.title}>
              دسته‌بندی‌ها
            </Text>
            <Text style={styles.subtitle}>
              هر چی برای رول کردن لازم داری، همین‌جاست
            </Text>
          </View>

          <Animated.View
            style={[
              styles.searchShell,
              { opacity: searchAnim, transform: [{ scale: searchScale }] },
            ]}
          >
            <BlurView
              tint="dark"
              intensity={32}
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.searchTint} />
            <View style={styles.searchRow}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="جستجوی دسته‌بندی..."
                placeholderTextColor={colors.faint}
                value={search}
                onChangeText={setSearch}
              />
              {search ? (
                <Pressable hitSlop={10} onPress={() => setSearch("")}>
                  <Ionicons name="close-circle" size={18} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={{
            opacity: cardsAnim,
            transform: [{ translateY: cardsTranslateY }],
          }}
        >
          <View style={styles.sectionHead}>
            <Text display style={styles.sectionTitle}>
              همه دسته‌ها
            </Text>
            <View style={styles.countChip}>
              <Text style={styles.countText}>{filtered.length} دسته</Text>
            </View>
          </View>

          <View style={styles.grid}>
            {filtered.map((c, index) => {
              const img = resolveImage(c.imageUrl ?? c.image ?? null);
              const iconName = categoryIcon(c.name);
              const gradient = CATEGORY_GRADIENTS[index % CATEGORY_GRADIENTS.length];
              const featured = index === 0 && !search;

              return (
                <Pressable
                  key={c.id}
                  style={({ pressed }) => [
                    styles.tile,
                    featured ? styles.tileFeatured : styles.tileSmall,
                    pressed && styles.tilePressed,
                  ]}
                  onPress={() => navigation.navigate("Products", { categoryId: c.id })}
                >
                  {img ? (
                    <Image source={{ uri: img }} style={styles.tileImage} resizeMode="cover" />
                  ) : (
                    <LinearGradient colors={gradient} style={styles.tileImage} />
                  )}
                  <LinearGradient
                    colors={["rgba(11,11,18,0.05)", "rgba(11,11,18,0.82)"]}
                    style={styles.tileOverlay}
                    start={{ x: 0.5, y: 0.1 }}
                    end={{ x: 0.5, y: 1 }}
                  />

                  <View style={styles.tileTop}>
                    <View style={styles.iconChip}>
                      <Ionicons
                        name={iconName as keyof typeof Ionicons.glyphMap}
                        size={featured ? 20 : 16}
                        color={colors.text}
                      />
                    </View>
                    {featured ? (
                      <LinearGradient
                        colors={colors.brandGradient}
                        start={{ x: 1, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        style={styles.featuredPill}
                      >
                        <Text style={styles.featuredText}>پیشنهاد رولچی</Text>
                      </LinearGradient>
                    ) : null}
                  </View>

                  <View style={styles.tileBottom}>
                    <View style={styles.tileTextWrap}>
                      <Text
                        display={featured}
                        style={[styles.tileName, featured && styles.tileNameFeatured]}
                        numberOfLines={1}
                      >
                        {c.name}
                      </Text>
                      <Text style={styles.tileHint} numberOfLines={1}>
                        {featured ? "پرفروش‌ترین دسته این هفته" : "مشاهده محصولات"}
                      </Text>
                    </View>
                    <View style={styles.tileArrow}>
                      <Ionicons name="arrow-back" size={16} color={colors.ink950} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {filtered.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="search" size={22} color={colors.faint} />
              </View>
              <Text style={styles.emptyText}>دسته‌ای با این اسم پیدا نشد</Text>
            </View>
          ) : null}

          {brands.length > 0 && (
            <View style={styles.brandsSection}>
              <View style={styles.sectionHead}>
                <Text display style={styles.sectionTitle}>
                  برندها
                </Text>
                <View style={styles.countChip}>
                  <Text style={styles.countText}>{brands.length} برند</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.brandScroll}
              >
                {brands.map((b, index) => {
                  const img = resolveImage(b.imageUrl ?? b.logo ?? null);
                  const gradient = CATEGORY_GRADIENTS[index % CATEGORY_GRADIENTS.length];
                  return (
                    <Pressable
                      key={b.id}
                      style={({ pressed }) => [
                        styles.brandCard,
                        pressed && { transform: [{ scale: 0.96 }] },
                      ]}
                      onPress={() => navigation.navigate("Products", { brandId: b.id })}
                    >
                      <LinearGradient
                        colors={[`${gradient[0]}38`, "rgba(21,21,32,0.35)"]}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                      />
                      {img ? (
                        <>
                          <View style={styles.brandLogoWrap}>
                            <Image source={{ uri: img }} style={styles.brandImage} resizeMode="contain" />
                          </View>
                          <Text style={styles.brandName} numberOfLines={1}>
                            {b.name}
                          </Text>
                        </>
                      ) : (
                        <>
                          <View style={styles.brandMark}>
                            <Text style={styles.brandMarkText}>{b.name.charAt(0)}</Text>
                          </View>
                          <Text style={styles.brandFallbackName} numberOfLines={2}>
                            {b.name}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 110 },

  header: { paddingHorizontal: spacing.lg },
  eyebrowRow: { flexDirection: "row-reverse", justifyContent: "flex-end", alignItems: "center", gap: 6, marginBottom: 6 },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.brand,
  },
  eyebrow: { color: colors.brandLight, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 },
  title: {
    color: colors.text,
    fontSize: 34,
    lineHeight: 44,
    letterSpacing: 0.5,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
    fontWeight: "500",
  },

  searchShell: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
    ...shadow.card,
  },
  searchRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    zIndex: 1,
  },
  searchTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15,15,24,0.55)",
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "500",
    padding: 0,
  },

  sectionHead: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionTitle: { color: colors.text, fontSize: 22 },
  countChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.28)",
  },
  countText: { color: colors.brandLight, fontSize: 11, fontWeight: "800" },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: spacing.lg,
  },
  tile: {
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: colors.ink850,
    borderWidth: 1,
    borderColor: colors.border,
    position: "relative",
    ...shadow.card,
  },
  tileFeatured: { width: "100%", height: 210 },
  tileSmall: { width: "47%", height: 158 },
  tilePressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  tileImage: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  tileOverlay: { ...StyleSheet.absoluteFillObject },

  tileTop: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,15,24,0.45)",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  featuredPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  featuredText: { color: colors.ink950, fontSize: 10, fontWeight: "900" },

  tileBottom: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
    flexDirection: "row-reverse",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  tileTextWrap: { flex: 1 },
  tileName: { color: colors.text, fontSize: 15, fontWeight: "800" },
  tileNameFeatured: { fontSize: 26, lineHeight: 34 },
  tileHint: { color: "rgba(248,248,252,0.72)", fontSize: 11, marginTop: 2, fontWeight: "500" },
  tileArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(248,248,252,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },

  empty: { alignItems: "center", gap: 10, marginTop: spacing.xl },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink800,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: { color: colors.muted, fontSize: 13, fontWeight: "600" },

  brandsSection: { marginTop: spacing.sm },
  brandScroll: { gap: 10, paddingHorizontal: spacing.lg, paddingVertical: 2 },
  brandCard: {
    width: 122,
    height: 104,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadow.card,
  },
  brandLogoWrap: {
    width: 70,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  brandImage: { width: 70, height: 38 },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,15,24,0.45)",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  brandMarkText: { color: colors.text, fontSize: 16, fontWeight: "900" },
  brandName: { color: colors.textDim, fontSize: 11, fontWeight: "700", maxWidth: 100 },
  brandFallbackName: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "800",
    textAlign: "center",
    maxWidth: 102,
  },
});

export default CategoriesScreen;
