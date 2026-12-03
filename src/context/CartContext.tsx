import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  addToServerCart,
  clearServerCart,
  getGuestCart,
  getServerCart,
  removeServerCartItem,
  setGuestCart,
  updateServerCartItem,
} from "../api/client";
import type { Product } from "../api/types";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  add: (product: Product) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  syncWithServer: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    (async () => {
      const guest = await getGuestCart();
      if (guest.length > 0) {
        setItems(guest);
      }
    })();
  }, []);

  useEffect(() => {
    setGuestCart(items);
  }, [items]);

  const syncWithServer = async () => {
    try {
      const serverItems = await getServerCart();
      const mapped: CartItem[] = serverItems.map((item) => ({
        product: item.product,
        quantity: item.quantity,
      }));
      setItems(mapped);
    } catch {
      // If server sync fails, keep guest cart
    }
  };

  const add = (product: Product) => {
    setItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  };

  const increment = (id: string) =>
    setItems((current) =>
      current.map((item) =>
        item.product.id === id ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    );

  const decrement = (id: string) =>
    setItems((current) =>
      current
        .map((item) =>
          item.product.id === id
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );

  const remove = (id: string) =>
    setItems((current) => current.filter((item) => item.product.id !== id));

  const clear = () => setItems([]);

  const { count, total } = useMemo(
    () => ({
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      total: items.reduce(
        (sum, item) => sum + Number(item.product.price) * item.quantity,
        0,
      ),
    }),
    [items],
  );

  return (
    <CartContext.Provider
      value={{ items, count, total, add, increment, decrement, remove, clear, syncWithServer }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}