import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getBrands, getCategories } from "../api/client";
import type { Brand, Category } from "../api/types";
import { Text, TextInput } from "../components/Typography";
import { colors, radius, shadow, spacing } from "../theme";

export interface FilterValues {
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
}

interface FilterPanelProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterValues) => void;
  initialValues?: FilterValues;
}

export function FilterPanel({ visible, onClose, onApply, initialValues }: FilterPanelProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(initialValues?.categoryId);
  const [selectedBrand, setSelectedBrand] = useState<string | undefined>(initialValues?.brandId);
  const [minPrice, setMinPrice] = useState(initialValues?.minPrice?.toString() ?? "");
  const [maxPrice, setMaxPrice] = useState(initialValues?.maxPrice?.toString() ?? "");
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      (async () => {
        try {
          const [c, b] = await Promise.all([getCategories(), getBrands()]);
          setCategories(c);
          setBrands(b);
        } catch {}
      })();
      setSelectedCategory(initialValues?.categoryId);
      setSelectedBrand(initialValues?.brandId);
      setMinPrice(initialValues?.minPrice?.toString() ?? "");
      setMaxPrice(initialValues?.maxPrice?.toString() ?? "");
    }
  }, [visible]);

  const handleApply = () => {
    onApply({
      categoryId: selectedCategory,
      brandId: selectedBrand,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
    });
    onClose();
  };

  const handleClear = () => {
    setSelectedCategory(undefined);
    setSelectedBrand(undefined);
    setMinPrice("");
    setMaxPrice("");
  };

  const hasFilters = selectedCategory || selectedBrand || minPrice || maxPrice;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <LinearGradient
            colors={colors.brandGradient}
            style={styles.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>فیلترها</Text>
              <Pressable style={styles.closeBtn} onPress={onClose}>
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>
            </View>
          </LinearGradient>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>دسته‌بندی</Text>
            <View style={styles.chipRow}>
              <Pressable
                style={[styles.chip, !selectedCategory && styles.chipActive]}
                onPress={() => setSelectedCategory(undefined)}
              >
                <Text style={[styles.chipText, !selectedCategory && styles.chipTextActive]}>
                  همه
                </Text>
              </Pressable>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  style={[styles.chip, selectedCategory === c.id && styles.chipActive]}
                  onPress={() => setSelectedCategory(c.id)}
                >
                  <Text style={[styles.chipText, selectedCategory === c.id && styles.chipTextActive]}>
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: spacing.lg }]}>برند</Text>
            <View style={styles.chipRow}>
              <Pressable
                style={[styles.chip, !selectedBrand && styles.chipActive]}
                onPress={() => setSelectedBrand(undefined)}
              >
                <Text style={[styles.chipText, !selectedBrand && styles.chipTextActive]}>
                  همه
                </Text>
              </Pressable>
              {brands.map((b) => (
                <Pressable
                  key={b.id}
                  style={[styles.chip, selectedBrand === b.id && styles.chipActive]}
                  onPress={() => setSelectedBrand(b.id)}
                >
                  <Text style={[styles.chipText, selectedBrand === b.id && styles.chipTextActive]}>
                    {b.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: spacing.lg }]}>محدوده قیمت</Text>
            <View style={styles.priceRow}>
              <TextInput
                style={styles.priceInput}
                placeholder="از"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                value={minPrice}
                onChangeText={setMinPrice}
              />
              <Text style={styles.priceDash}>—</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="تا"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                value={maxPrice}
                onChangeText={setMaxPrice}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {hasFilters ? (
              <Pressable style={styles.clearBtn} onPress={handleClear}>
                <Text style={styles.clearText}>پاک کردن</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.applyBtn} onPress={handleApply}>
              <LinearGradient
                colors={colors.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.applyGradient}
              >
                <Text style={styles.applyText}>اعمال فیلتر</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    backgroundColor: colors.ink900,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: "80%",
    ...shadow.card,
  },
  header: {
    padding: spacing.lg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  headerContent: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "right",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: spacing.lg,
  },
  label: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.ink800,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  chipText: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#fff",
    fontWeight: "800",
  },
  priceRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  priceInput: {
    flex: 1,
    backgroundColor: colors.ink800,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 14,
    textAlign: "center",
  },
  priceDash: {
    color: colors.muted,
    fontSize: 16,
  },
  footer: {
    flexDirection: "row",
    padding: spacing.lg,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  clearBtn: {
    flex: 1,
    backgroundColor: colors.ink800,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearText: {
    color: colors.muted,
    fontWeight: "700",
    fontSize: 14,
  },
  applyBtn: {
    flex: 2,
    borderRadius: radius.md,
    overflow: "hidden",
    ...shadow.glow,
  },
  applyGradient: {
    paddingVertical: 14,
    alignItems: "center",
  },
  applyText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
  },
});