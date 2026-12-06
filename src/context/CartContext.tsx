import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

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
import { useAuth } from "./AuthContext";

export interface CartItem {
  product: Product;
  quantity: number;
  /** Id of the matching server cart item; set once the cart is mirrored. */
  serverId?: string;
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
  const { token } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  // Mirrors `items` synchronously so consecutive mutations never read stale state.
  const itemsRef = useRef<CartItem[]>([]);

  const commit = useCallback((next: CartItem[], authenticated: boolean) => {
    itemsRef.current = next;
    setItems(next);
    if (!authenticated) {
      // Guests keep their cart on the device; the server is the source of truth
      // for signed-in users.
      setGuestCart(
        next.map(({ product, quantity }) => ({ product, quantity })),
      ).catch(() => undefined);
    }
  }, []);

  const reloadFromServer = useCallback(async () => {
    try {
      const serverItems = await getServerCart();
      const next: CartItem[] = serverItems.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        serverId: item.id,
      }));
      itemsRef.current = next;
      setItems(next);
    } catch {
      // Keep the current cart when the API is unreachable.
    }
  }, []);

  /** Mirrors a quantity change (0 = remove) to the server cart. */
  const pushQuantity = useCallback(
    async (before: CartItem[], productId: string, quantity: number) => {
      const item = before.find((entry) => entry.product.id === productId);
      if (!item) return;
      try {
        if (!item.serverId) {
          // Not mirrored yet (e.g. right after login); push the delta and resync.
          const delta = quantity - item.quantity;
          if (delta > 0) await addToServerCart(productId, delta);
          await reloadFromServer();
          return;
        }
        if (quantity <= 0) {
          await removeServerCartItem(item.serverId);
          return;
        }
        const updated = await updateServerCartItem(item.serverId, quantity);
        if (updated?.quantity != null && updated.quantity !== quantity) {
          // The server clamped the quantity (stock limit).
          const next = itemsRef.current.map((entry) =>
            entry.product.id === productId
              ? { ...entry, quantity: updated.quantity }
              : entry,
          );
          itemsRef.current = next;
          setItems(next);
        }
      } catch {
        await reloadFromServer();
      }
    },
    [reloadFromServer],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      const target = Math.max(0, quantity);
      const before = itemsRef.current;
      if (target === 0 && !before.some((entry) => entry.product.id === productId)) {
        return;
      }
      const next =
        target === 0
          ? before.filter((entry) => entry.product.id !== productId)
          : before.map((entry) =>
              entry.product.id === productId
                ? { ...entry, quantity: target }
                : entry,
            );
      commit(next, Boolean(token));
      if (token) void pushQuantity(before, productId, target);
    },
    [commit, pushQuantity, token],
  );

  // Hydrate on app start / login: merge the guest cart into the server cart for
  // signed-in users, restore the local cart for guests.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (token) {
        const guest = await getGuestCart();
        for (const item of guest) {
          try {
            await addToServerCart(item.product.id, item.quantity);
          } catch {
            // Ignore single failures; the server list below wins.
          }
        }
        if (guest.length > 0) await setGuestCart([]);
        if (cancelled) return;
        await reloadFromServer();
        return;
      }
      const guest = await getGuestCart();
      if (cancelled) return;
      // Keep items the user added while the cache was loading, but drop the
      // account cart after a logout (its items carry a serverId).
      const hasServerItems = itemsRef.current.some((entry) => entry.serverId);
      if (itemsRef.current.length > 0 && !hasServerItems) return;
      const restored: CartItem[] = guest.map((item) => ({
        product: item.product,
        quantity: item.quantity,
      }));
      itemsRef.current = restored;
      setItems(restored);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, reloadFromServer]);

  const add = (product: Product) => {
    const current = itemsRef.current;
    const existing = current.find((item) => item.product.id === product.id);
    if (existing) {
      setQuantity(product.id, existing.quantity + 1);
      return;
    }
    commit([...current, { product, quantity: 1 }], Boolean(token));
    if (!token) return;
    void (async () => {
      try {
        const created = await addToServerCart(product.id, 1);
        const next = itemsRef.current.map((entry) =>
          entry.product.id === product.id
            ? {
                product: created?.product ?? entry.product,
                quantity: created?.quantity ?? entry.quantity,
                serverId: created?.id,
              }
            : entry,
        );
        itemsRef.current = next;
        setItems(next);
      } catch {
        await reloadFromServer();
      }
    })();
  };

  const increment = (id: string) => {
    const item = itemsRef.current.find((entry) => entry.product.id === id);
    if (item) setQuantity(id, item.quantity + 1);
  };

  const decrement = (id: string) => {
    const item = itemsRef.current.find((entry) => entry.product.id === id);
    if (item) setQuantity(id, item.quantity - 1);
  };

  const remove = (id: string) => setQuantity(id, 0);

  const clear = () => {
    commit([], Boolean(token));
    if (token) void clearServerCart().catch(() => reloadFromServer());
  };

  const syncWithServer = async () => {
    if (token) await reloadFromServer();
  };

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
