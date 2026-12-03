import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { Animated, FlatList, Pressable, StyleSheet, View } from "react-native";

import { ProductCard } from "../components/ProductCard";
import { ScreenHeader } from "../components/ScreenHeader";
import { EmptyState } from "../components/States";
import { Text } from "../components/Typography";
import { useFavorites } from "../context/FavoritesContext";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Favorites">;

export function FavoritesScreen({ navigation }: Props) {
  const favorites = useFavorites();

  const headerAnim = useSlideIn(0, 500);
  const listAnim = useSlideIn(100, 500);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="علاقه‌مندی‌ها"
        subtitle={`${favorites.favorites.length} محصول ذخیره شده`}
        icon="heart"
        onBack={() => navigation.goBack()}
      />

      <Animated.View
        style={[
          { flex: 1, opacity: listAnim.opacity, transform: [{ translateY: listAnim.translateY }] },
        ]}
      >
        <FlatList
          data={favorites.favorites}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState text="لیست علاقه‌مندی‌ها خالی است" />}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={(p) => navigation.navigate("ProductDetail", { slug: p.slug })}
              right={
                <Pressable
                  style={styles.remove}
                  onPress={() => favorites.remove(item.id)}
                >
                  <Ionicons name="heart" size={14} color="#fff" />
                </Pressable>
              }
            />
          )}
        />
      </Animated.View>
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
    fontSize: 20,
    fontWeight: "900",
  },
  subtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 2,
  },
  content: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 100,
  },
  row: { justifyContent: "space-between" },
  remove: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
});