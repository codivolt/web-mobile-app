import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { Animated, Image, ScrollView, StyleSheet, View } from "react-native";

import { getArticleBySlug, resolveImage } from "../api/client";
import type { Article } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { ErrorState, Loading } from "../components/States";
import { Text } from "../components/Typography";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "BlogDetail">;

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function BlogDetailScreen({ navigation, route }: Props) {
  const { slug } = route.params;
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const imageAnim = useSlideIn(0, 500);
  const contentAnim = useSlideIn(100, 500);

  useEffect(() => {
    (async () => {
      try {
        setArticle(await getArticleBySlug(slug));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) return <Loading />;
  if (error || !article)
    return <ErrorState text={error ?? "مقاله یافت نشد"} />;

  const img = resolveImage(article.coverImage ?? article.imageUrl ?? null);
  const body = stripHtml(article.content ?? "");

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="مقاله"
        icon="document-text"
        onBack={() => navigation.goBack()}
      />
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {img ? (
        <Animated.View
          style={[
            styles.imageWrap,
            {
              opacity: imageAnim.opacity,
              transform: [{ translateY: imageAnim.translateY }],
            },
          ]}
        >
          <Image source={{ uri: img }} style={styles.image} resizeMode="cover" />
          <LinearGradient
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.5)"]}
            style={styles.imageOverlay}
            start={{ x: 0.5, y: 0.3 }}
            end={{ x: 0.5, y: 1 }}
          />
        </Animated.View>
      ) : null}

      <Animated.View
        style={[
          {
            opacity: contentAnim.opacity,
            transform: [{ translateY: contentAnim.translateY }],
          },
        ]}
      >
        <View style={styles.titleRow}>
          <View style={styles.iconBadge}>
            <Ionicons name="document-text" size={20} color={colors.brandLight} />
          </View>
          <Text style={styles.title}>{article.title}</Text>
        </View>
        {article.publishedAt || article.createdAt ? (
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.muted} />
            <Text style={styles.date}>
              {new Date(
                article.publishedAt ?? article.createdAt!,
              ).toLocaleDateString("fa-IR")}
            </Text>
          </View>
        ) : null}
        <View style={styles.divider} />
        {body ? <Text style={styles.body}>{body}</Text> : null}
      </Animated.View>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 100 },
  imageWrap: {
    borderRadius: radius.xl,
    overflow: "hidden",
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    ...shadow.card,
    position: "relative",
  },
  image: {
    width: "100%",
    aspectRatio: 1.8,
    borderRadius: radius.xl,
    backgroundColor: colors.ink800,
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 34,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.lg,
    marginTop: 12,
  },
  date: { color: colors.muted, fontSize: 13 },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
    marginHorizontal: spacing.lg,
  },
  body: {
    color: colors.textDim,
    lineHeight: 32,
    fontSize: 15,
    paddingHorizontal: spacing.lg,
  },
});