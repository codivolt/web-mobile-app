import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Product } from "../api/types";

export const MAX_COMPARE = 2;
const COMPARE_KEY = "rollchi_compare";

interface CompareContextValue {
  items: Product[];
  count: number;
  has: (id: string) => boolean;
  toggle: (product: Product) => void;
  clear: () => void;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(COMPARE_KEY);
        if (raw) setItems(JSON.parse(raw));
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(COMPARE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items]);

  const has = (id: string) => items.some((p) => p.id === id);

  const toggle = (product: Product) =>
    setItems((current) => {
      if (current.some((p) => p.id === product.id)) {
        return current.filter((p) => p.id !== product.id);
      }
      if (current.length >= MAX_COMPARE) return current;
      return [...current, product];
    });

  const clear = () => setItems([]);

  return (
    <CompareContext.Provider value={{ items, count: items.length, has, toggle, clear }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const context = useContext(CompareContext);
  if (!context) throw new Error("useCompare must be used within CompareProvider");
  return context;
}