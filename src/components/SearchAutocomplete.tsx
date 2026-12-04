import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";

import { getSearchSuggestions } from "../api/client";
import type { SearchSuggestion } from "../api/types";
import { Text, TextInput } from "../components/Typography";
import { colors, radius, spacing } from "../theme";

interface SearchAutocompleteProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: (text: string) => void;
  onSelectSuggestion: (suggestion: SearchSuggestion) => void;
  placeholder?: string;
}

const RECENT_KEY = "rollchi_recent_searches";
const TRENDING = ["گوشی", "لپ‌تاپ", "هدفون", "ساعت هوشمند", "تبلت"];

export function SearchAutocomplete({
  value,
  onChangeText,
  onSubmit,
  onSelectSuggestion,
  placeholder = "جستجوی محصول...",
}: SearchAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    loadRecent();
  }, []);

  const loadRecent = async () => {
    try {
      const AsyncStorage = require("@react-native-async-storage/async-storage").default;
      const raw = await AsyncStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
  };

  const saveRecent = async (text: string) => {
    if (!text.trim()) return;
    const updated = [text, ...recent.filter((r) => r !== text)].slice(0, 5);
    setRecent(updated);
    try {
      const AsyncStorage = require("@react-native-async-storage/async-storage").default;
      await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    } catch {}
  };

  const fetchSuggestions = useCallback(async (q: string) => {
    if (!q.trim() || q.length < 2) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const results = await getSearchSuggestions(q);
      setSuggestions(results);
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChangeText = (text: string) => {
    onChangeText(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(text), 300);
  };

  const handleSubmit = () => {
    saveRecent(value);
    onSubmit(value);
    setFocused(false);
    setSuggestions([]);
  };

  const handleSelect = (suggestion: SearchSuggestion) => {
    saveRecent(suggestion.title);
    onSelectSuggestion(suggestion);
    setFocused(false);
    setSuggestions([]);
  };

  const showDropdown = focused && (suggestions.length > 0 || recent.length > 0 || value.length >= 2);

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={handleChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          onFocus={() => setFocused(true)}
          onSubmitEditing={handleSubmit}
          returnKeyType="search"
        />
        {loading ? (
          <ActivityIndicator size="small" color={colors.brand} />
        ) : value.length > 0 ? (
          <Pressable style={styles.clearBtn} onPress={() => handleChangeText("")}>
            <Ionicons name="close" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {showDropdown && (
        <View style={styles.dropdown}>
          {suggestions.length > 0 ? (
            <FlatList
              data={suggestions}
              keyExtractor={(item) => `${item.type}-${item.id}`}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  style={styles.suggestionItem}
                  onPress={() => handleSelect(item)}
                >
                  <View style={styles.suggestionIcon}>
                    <Ionicons
                      name={
                        item.type === "product"
                          ? "cube-outline"
                          : item.type === "category"
                            ? "grid-outline"
                            : "business-outline"
                      }
                      size={16}
                      color={colors.brandLight}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.suggestionTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {item.subtitle ? (
                      <Text style={styles.suggestionSubtitle} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="arrow-up-outline" size={14} color={colors.muted} />
                </Pressable>
              )}
            />
          ) : recent.length > 0 && !value ? (
            <>
              <View style={styles.dropdownHeader}>
                <Ionicons name="time-outline" size={14} color={colors.muted} />
                <Text style={styles.dropdownTitle}>جستجوهای اخیر</Text>
              </View>
              {recent.map((r) => (
                <Pressable
                  key={r}
                  style={styles.suggestionItem}
                  onPress={() => {
                    onChangeText(r);
                    onSubmit(r);
                    setFocused(false);
                  }}
                >
                  <Ionicons name="time-outline" size={16} color={colors.muted} />
                  <Text style={[styles.suggestionTitle, { marginLeft: 8 }]}>
                    {r}
                  </Text>
                </Pressable>
              ))}
            </>
          ) : value.length >= 2 && !loading ? (
            <>
              <View style={styles.dropdownHeader}>
                <Ionicons name="trending-up-outline" size={14} color={colors.muted} />
                <Text style={styles.dropdownTitle}>جستجوهای پرطرفدار</Text>
              </View>
              {TRENDING.map((t) => (
                <Pressable
                  key={t}
                  style={styles.suggestionItem}
                  onPress={() => {
                    onChangeText(t);
                    onSubmit(t);
                    setFocused(false);
                  }}
                >
                  <Ionicons name="trending-up-outline" size={16} color={colors.muted} />
                  <Text style={[styles.suggestionTitle, { marginLeft: 8 }]}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 10,
  },
  searchBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: colors.ink850,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    marginRight: 8,
  },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.ink700,
    alignItems: "center",
    justifyContent: "center",
  },
  dropdown: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: colors.ink800,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
    maxHeight: 300,
    zIndex: 20,
  },
  dropdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dropdownTitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    marginLeft: 6,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  suggestionIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  suggestionSubtitle: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
});