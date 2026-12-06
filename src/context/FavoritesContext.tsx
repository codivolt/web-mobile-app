import React, { createContext, useContext, useEffect, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { addFavorite, getFavorites, removeFavorite } from "../api/client";
import type { Product } from "../api/types";
import { useAuth } from "./AuthContext";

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
  const { token } = useAuth();
  const [favorites, setFavorites] = useState<Product[]>([]);

  // Hydrate from the server for signed-in users, from the device cache for
  // guests. If the server is unreachable, fall back to the cached list.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (token) {
        try {
          const serverFavorites = await getFavorites();
          if (!cancelled) setFavorites(serverFavorites);
          return;
        } catch {
          // fall through to the local cache
        }
      }
      try {
        const raw = await AsyncStorage.getItem(FAVORITES_KEY);
        if (raw && !cancelled) setFavorites(JSON.parse(raw));
      } catch {
        // ignore corrupt cache
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)).catch(
      () => undefined,
    );
  }, [favorites]);

  const isFavorite = (id: string) => favorites.some((p) => p.id === id);

  const toggle = (product: Product) => {
    const exists = favorites.some((p) => p.id === product.id);
    setFavorites((current) =>
      current.some((p) => p.id === product.id)
        ? current.filter((p) => p.id !== product.id)
        : [...current, product],
    );
    if (token) {
      (exists ? removeFavorite(product.id) : addFavorite(product.id)).catch(
        () => undefined,
      );
    }
  };

  const remove = (id: string) => {
    setFavorites((current) => current.filter((p) => p.id !== id));
    if (token) removeFavorite(id).catch(() => undefined);
  };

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
