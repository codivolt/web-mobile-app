import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { getArticles, resolveImage } from "../api/client";
import type { Article } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { EmptyState, ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Blog">;

export function BlogScreen({ navigation }: Props) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headerAnim = useSlideIn(0, 500);
  const listAnim = useSlideIn(100, 500);

  useEffect(() => {
    (async () => {
      try {
        const res = await getArticles(1, 20);
        setArticles(res.data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorState text={error} />;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="بلاگ"
        subtitle="مقالات و نکات مفید خرید"
        icon="book"
        onBack={() => navigation.goBack()}
      />

      <Animated.View
        style={[
          { flex: 1, opacity: listAnim.opacity, transform: [{ translateY: listAnim.translateY }] },
        ]}
      >
        <FlatList
          data={articles}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState text="مقاله‌ای یافت نشد" />}
          renderItem={({ item }) => {
            const img = resolveImage(item.coverImage ?? item.imageUrl ?? null);
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
                ]}
                onPress={() =>
                  navigation.navigate("BlogDetail", { slug: item.slug })
                }
              >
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
                      style={styles.image}
                    >
                      <Ionicons name="document-text" size={32} color="#fff" />
                    </LinearGradient>
                  )}
                  <LinearGradient
                    colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.5)"]}
                    style={styles.imageOverlay}
                    start={{ x: 0.5, y: 0.3 }}
                    end={{ x: 0.5, y: 1 }}
                  />
                </View>
                <View style={styles.contentWrap}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  {item.excerpt ? (
                    <Text style={styles.excerpt} numberOfLines={2}>
                      {item.excerpt}
                    </Text>
                  ) : null}
                  <View style={styles.readMore}>
                    <Ionicons name="arrow-forward" size={16} color={colors.brandLight} />
                    <Text style={styles.readMoreText}>ادامه مطلب</Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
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
  card: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  imageWrap: {
    borderRadius: radius.md,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    aspectRatio: 1.8,
    borderRadius: radius.md,
    backgroundColor: colors.ink800,
    alignItems: "center",
    justifyContent: "center",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  contentWrap: {
    padding: 8,
  },
  cardTitle: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 16,
    lineHeight: 24,
  },
  excerpt: {
    color: colors.muted,
    marginTop: 8,
    lineHeight: 22,
    fontSize: 13,
  },
  readMore: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    gap: 6,
  },
  readMoreText: {
    color: colors.brandLight,
    fontWeight: "700",
    fontSize: 13,
  },
});