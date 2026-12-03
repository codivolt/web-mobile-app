import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { getProducts } from "../api/client";
import type { Product, SearchSuggestion } from "../api/types";
import { FilterPanel, type FilterValues } from "../components/FilterPanel";
import { ProductCard } from "../components/ProductCard";
import { ScreenHeader } from "../components/ScreenHeader";
import { SearchAutocomplete } from "../components/SearchAutocomplete";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useCompare } from "../context/CompareContext";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { TabScreenProps } from "../navigation/types";
import { colors, radius, spacing } from "../theme";

type Props = TabScreenProps<"Products">;

const PAGE_SIZE = 12;

export function ProductsScreen({ navigation, route }: Props) {
  const params = route.params;
  const categoryId = params?.categoryId;
  const brandId = params?.brandId;

  const [search, setSearch] = useState(params?.search ?? "");
  const [items, setItems] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({
    categoryId,
    brandId,
  });
  const compare = useCompare();

  const searchAnim = useSlideIn(0, 500);
  const listAnim = useSlideIn(100, 500);

  useEffect(() => {
    setSearch(params?.search ?? "");
    setFilters({ categoryId, brandId });
  }, [params?.search, categoryId, brandId]);

  const loadPage = useCallback(
    async (targetPage: number, replace: boolean) => {
      try {
        if (replace) setLoading(true);
        else setLoadingMore(true);
        const res = await getProducts({
          search: search || undefined,
          categoryId: filters.categoryId,
          brandId: filters.brandId,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          page: targetPage,
          limit: PAGE_SIZE,
        });
        setItems((current) => (replace ? res.data : [...current, ...res.data]));
        setTotalPages(res.totalPages);
        setPage(targetPage);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [search, filters],
  );

  useEffect(() => {
    loadPage(1, true);
  }, [loadPage]);

  const loadMore = () => {
    if (loadingMore || loading || page >= totalPages) return;
    loadPage(page + 1, false);
  };

  const openProduct = (product: Product) =>
    navigation.navigate("ProductDetail", { slug: product.slug });

  const handleSearchSubmit = (text: string) => {
    setSearch(text);
    loadPage(1, true);
  };

  const handleSelectSuggestion = (suggestion: SearchSuggestion) => {
    if (suggestion.type === "product") {
      navigation.navigate("ProductDetail", { slug: suggestion.href?.split("/").pop() ?? "" });
    } else {
      const params: Record<string, string> = {};
      if (suggestion.type === "category") params.categoryId = suggestion.id;
      else if (suggestion.type === "brand") params.brandId = suggestion.id;
      navigation.navigate("Products", params);
    }
  };

  const handleApplyFilters = (newFilters: FilterValues) => {
    setFilters(newFilters);
  };

  const hasFilters = filters.categoryId || filters.brandId || filters.minPrice || filters.maxPrice;

  if (loading) return <Loading />;
  if (error && items.length === 0) return <ErrorState text={error} />;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={
          filters.categoryId ? "محصولات دسته" : filters.brandId ? "محصولات برند" : "همه محصولات"
        }
        icon="bag"
        right={
          <View style={styles.headerActions}>
            {hasFilters ? (
              <Pressable
                style={styles.clearFilter}
                onPress={() => {
                  setFilters({});
                  navigation.setParams({ categoryId: undefined, brandId: undefined });
                }}
              >
                <Ionicons name="close-circle" size={16} color="#fff" />
                <Text style={styles.clearFilterText}>پاک کردن</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={styles.filterBtn}
              onPress={() => setFilterVisible(true)}
            >
              <Ionicons name="options" size={20} color="#fff" />
            </Pressable>
          </View>
        }
      />
      <View style={styles.searchSection}>
        <SearchAutocomplete
          value={search}
          onChangeText={setSearch}
          onSubmit={handleSearchSubmit}
          onSelectSuggestion={handleSelectSuggestion}
          placeholder="جستجوی محصول..."
        />
      </View>

      <Animated.View
        style={[
          { flex: 1, opacity: listAnim.opacity, transform: [{ translateY: listAnim.translateY }] },
        ]}
      >
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState text="محصولی یافت نشد" />}
          ListFooterComponent={
            loadingMore ? (
              <Loading />
            ) : page < totalPages ? (
              <Pressable style={styles.more} onPress={loadMore}>
                <Text style={styles.moreText}>مشاهده محصولات بیشتر</Text>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={openProduct}
              right={
                compare.has(item.id) ? (
                  <View style={styles.compareDot}>
                    <Ionicons name="checkmark" size={12} color="#fff" />
                  </View>
                ) : null
              }
            />
          )}
        />
      </Animated.View>

      <FilterPanel
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={handleApplyFilters}
        initialValues={filters}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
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
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  clearFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearFilterText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: 100 },
  searchSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 4,
  },
  row: { justifyContent: "space-between", marginBottom: 0 },
  more: {
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    padding: 16,
    alignItems: "center",
    marginVertical: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  moreText: { color: colors.text, fontWeight: "700" },
  compareDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
});