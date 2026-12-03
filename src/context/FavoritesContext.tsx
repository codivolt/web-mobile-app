import React, { createContext, useContext, useEffect, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Product } from "../api/types";

const FAVORITES_KEY = "rollchi_favorites";

interface FavoritesContextValue {
  favorites: Product[];
  isFavorite: (id: string) => boolean;
  toggle: (product: Product) => void;
  remove: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(
  undefined,
);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<Product[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(FAVORITES_KEY);
        if (raw) setFavorites(JSON.parse(raw));
      } catch {
        // ignore corrupt cache
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)).catch(
      () => undefined,
    );
  }, [favorites]);

  const isFavorite = (id: string) => favorites.some((p) => p.id === id);

  const toggle = (product: Product) =>
    setFavorites((current) =>
      current.some((p) => p.id === product.id)
        ? current.filter((p) => p.id !== product.id)
        : [...current, product],
    );

  const remove = (id: string) =>
    setFavorites((current) => current.filter((p) => p.id !== id));

  return (
    <FavoritesContext.Provider
      value={{ favorites, isFavorite, toggle, remove }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context)
    throw new Error("useFavorites must be used within FavoritesProvider");
  return context;
}