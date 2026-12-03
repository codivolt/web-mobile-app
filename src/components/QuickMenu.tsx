import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getBrands, getCategories } from "../api/client";
import type { Brand, Category } from "../api/types";
import { Text } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

const LOGO = require("../../assets/rollchi-logo.webp");

interface QuickMenuProps {
  visible: boolean;
  onClose: () => void;
  onNavigate: (screen: string, params?: Record<string, string>) => void;
}

function categoryIcon(name: string): keyof typeof Ionicons.glyphMap {
  if (name.includes("سیگار برگ")) return "leaf-outline";
  if (name.includes("سیگار")) return "flame-outline";
  if (name.includes("توتون")) return "rose-outline";
  if (name.includes("کاغذ") || name.includes("فیلتر")) return "layers-outline";
  if (name.includes("لوازم")) return "cube-outline";
  return "grid-outline";
}

const PAGES: { label: string; icon: keyof typeof Ionicons.glyphMap; screen: string }[] = [
  { label: "خانه", icon: "home-outline", screen: "Home" },
  { label: "محصولات", icon: "bag-handle-outline", screen: "Products" },
  { label: "سبد خرید", icon: "cart-outline", screen: "Cart" },
  { label: "علاقه‌مندی‌ها", icon: "heart-outline", screen: "Favorites" },
  { label: "مقایسه", icon: "git-compare-outline", screen: "Compare" },
  { label: "بلاگ", icon: "document-text-outline", screen: "Blog" },
  { label: "سفارش‌ها", icon: "receipt-outline", screen: "Orders" },
  { label: "پروفایل", icon: "person-outline", screen: "Profile" },
];

export function QuickMenu({ visible, onClose, onNavigate }: QuickMenuProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [mounted, setMounted] = useState(visible);
  const [ready, setReady] = useState(false);
  const slide = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const content = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      closing.current = false;
      setMounted(true);
      setReady(false);
      const readyTimer = setTimeout(() => setReady(true), 260);
      drag.setValue(0);
      Animated.spring(slide, {
        toValue: 1,
        useNativeDriver: true,
        damping: 24,
        stiffness: 240,
        mass: 0.9,
      }).start();
      Animated.timing(content, {
        toValue: 1,
        duration: 320,
        delay: 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      (async () => {
        try {
          const [c, b] = await Promise.all([getCategories(), getBrands()]);
          setCategories(c);
          setBrands(b);
        } catch {}
      })();
      return () => clearTimeout(readyTimer);
    } else if (mounted) {
      animateOut();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const animateOut = useCallback(
    (after?: () => void) => {
      if (closing.current) return;
      closing.current = true;
      content.setValue(0);
      Animated.parallel([
        Animated.timing(slide, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(drag, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        closing.current = false;
        setMounted(false);
        after?.();
      });
    },
    [content, drag, slide]
  );

  const close = useCallback(() => {
    animateOut(onClose);
  }, [animateOut, onClose]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
      onPanResponderMove: (_, g) => {
        if (g.dx > 0) drag.setValue(g.dx);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx > 80 || g.vx > 0.6) {
          close();
        } else {
          Animated.spring(drag, {
            toValue: 0,
            useNativeDriver: true,
            damping: 22,
            stiffness: 260,
          }).start();
        }
      },
    })
  ).current;

  const translateX = Animated.add(
    slide.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }),
    drag
  );
  const backdropOpacity = slide.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const contentTranslate = content.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  const handleNav = (screen: string, params?: Record<string, string>) => {
    onClose();
    onNavigate(screen, params);
  };

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={close}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (ready) close();
            }}
          />
        </Animated.View>

        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.drawer,
            {
              transform: [{ translateX }],
              paddingTop: insets.top + spacing.md,
              paddingBottom: insets.bottom + spacing.md,
            },
          ]}
        >
          <BlurView
            tint="dark"
            intensity={44}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.drawerTint} />
          <View style={styles.drawerEdge} />

          <Animated.View
            style={{
              flex: 1,
              transform: [{ translateX: contentTranslate }],
            }}
          >
            <View style={styles.header}>
              <View style={styles.brandRow}>
                <Image source={LOGO} style={styles.logo} />
                <View>
                  <Text display style={styles.brandName}>
                    رولچی
                  </Text>
                  <Text style={styles.brandTag}>ROLL YOUR OWN</Text>
                </View>
              </View>
              <Pressable
                hitSlop={10}
                onPress={close}
                style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.sectionLabel}>دسته‌بندی‌ها</Text>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                  onPress={() => handleNav("Products", { categoryId: c.id })}
                >
                  <View style={styles.itemIcon}>
                    <Ionicons name={categoryIcon(c.name)} size={17} color={colors.brandLight} />
                  </View>
                  <Text style={styles.itemText} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Ionicons name="chevron-back" size={15} color={colors.faint} />
                </Pressable>
              ))}

              {brands.length > 0 && (
                <>
                  <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>برندها</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
                    {brands.map((b) => (
                      <Pressable
                        key={b.id}
                        style={({ pressed }) => [
                          styles.brandChip,
                          pressed && { opacity: 0.75 },
                        ]}
                        onPress={() => handleNav("Products", { brandId: b.id })}
                      >
                        <Text style={styles.brandChipText}>{b.name}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              )}

              <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>صفحات</Text>
              {PAGES.map((item) => (
                <Pressable
                  key={item.screen}
                  style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                  onPress={() => handleNav(item.screen)}
                >
                  <View style={styles.itemIcon}>
                    <Ionicons name={item.icon} size={17} color={colors.brandLight} />
                  </View>
                  <Text style={styles.itemText}>{item.label}</Text>
                  <Ionicons name="chevron-back" size={15} color={colors.faint} />
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              onPress={() => handleNav("Products")}
              style={({ pressed }) => [styles.cta, pressed && { opacity: 0.9 }]}
            >
              <LinearGradient
                colors={colors.brandGradient}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.ctaText}>مشاهده همه محصولات</Text>
              <Ionicons name="arrow-back" size={16} color={colors.ink950} />
            </Pressable>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(5,5,10,0.62)",
  },
  drawer: {
    width: 318,
    maxWidth: "88%",
    backgroundColor: "rgba(15,15,24,0.82)",
    borderTopLeftRadius: radius.xl,
    borderBottomLeftRadius: radius.xl,
    overflow: "hidden",
    ...shadow.card,
  },
  drawerTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11,11,18,0.42)",
  },
  drawerEdge: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 1,
    backgroundColor: colors.borderStrong,
  },

  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    zIndex: 1,
  },
  brandRow: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  brandName: { color: colors.text, fontSize: 22, lineHeight: 26 },
  brandTag: {
    color: colors.faint,
    fontSize: 8,
    letterSpacing: 1.4,
    fontWeight: "700",
    marginTop: -1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: colors.border,
  },

  scroll: { flex: 1, zIndex: 1 },
  scrollContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },

  sectionLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  sectionLabelSpaced: { marginTop: spacing.lg },

  item: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  itemPressed: { backgroundColor: "rgba(255,255,255,0.06)" },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brandSoft,
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.22)",
  },
  itemText: {
    flex: 1,
    color: colors.textDim,
    fontSize: 13.5,
    fontWeight: "600",
    textAlign: "right",
  },

  chipRow: { gap: 8, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  brandChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: colors.border,
  },
  brandChipText: { color: colors.textDim, fontSize: 11.5, fontWeight: "700" },

  cta: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    height: 48,
    borderRadius: radius.pill,
    overflow: "hidden",
    zIndex: 1,
  },
  ctaText: { color: colors.ink950, fontSize: 13, fontWeight: "900" },
});

export default QuickMenu;
