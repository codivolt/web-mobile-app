import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  Address,
  Article,
  AuthResponse,
  Brand,
  Category,
  DashboardStats,
  DeliveryMethod,
  DiscountResult,
  Order,
  Paginated,
  PaymentAccount,
  Product,
  SearchSuggestion,
  User,
} from "./types";

/**
 * API base URL, read from the environment. `.env.example` declares it empty and
 * each environment fills it in:

EXPO_PUBLIC_API_URL=
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

const TOKEN_KEY = "rollchi_token";
const GUEST_CART_KEY = "rollchi_guest_cart";

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `درخواست ناموفق (HTTP ${response.status})`);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function apiMultipart<T>(
  path: string,
  formData: FormData,
  method = "POST",
): Promise<T> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `درخواست ناموفق (HTTP ${response.status})`);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const getToken = () => AsyncStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => AsyncStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => AsyncStorage.removeItem(TOKEN_KEY);

export const resolveImage = (url: string | null | undefined): string | null => {
  if (!url) return null;
  return url.startsWith("http") ? url : `${API_URL}${url}`;
};

export interface ProductFilters {
  search?: string;
  categoryId?: string;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export function buildProductsQuery(filters: ProductFilters): string {
  const params = new URLSearchParams();
  params.set("isActive", "true");
  if (filters.search) params.set("search", filters.search);
  if (filters.categoryId) params.set("categoryId", filters.categoryId);
  if (filters.brandId) params.set("brandId", filters.brandId);
  if (filters.minPrice != null) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));
  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 12));
  return params.toString();
}

export const getProducts = (filters: ProductFilters = {}) =>
  api<Paginated<Product>>(`/products?${buildProductsQuery(filters)}`);

export const getProductBySlug = (slug: string) =>
  api<Product>(`/products/slug/${slug}`);

export const getProductImages = (productId: string) =>
  api<{ id: string; imageUrl: string; isPrimary: boolean; sortOrder: number }[]>(
    `/products/${productId}/images`,
  );

export const getProductAttributeValues = (productId: string) =>
  api<{ id: string; productId: string; attributeId: string; value: string; attribute?: { id: string; name: string; type: string; options?: string[] | null; isRequired?: boolean; sortOrder?: number } }[]>(
    `/products/${productId}/attribute-values`,
  );

export const getRelatedProducts = (categoryId: string, limit = 4) =>
  api<Paginated<Product>>(`/products?categoryId=${categoryId}&limit=${limit}&isActive=true`);

export const getCategories = async () =>
  (await api<Paginated<Category>>("/categories?limit=100&isActive=true")).data;

export const getCategoryBySlug = (slug: string) =>
  api<Category>(`/categories/slug/${slug}`);

export const getBrands = async () =>
  (await api<Paginated<Brand>>("/brands?limit=100&isActive=true")).data;

export const getArticles = (page = 1, limit = 10) =>
  api<Paginated<Article>>(`/articles?page=${page}&limit=${limit}`);

export const getArticleBySlug = (slug: string) =>
  api<Article>(`/articles/slug/${slug}`);

export const getOrders = (page = 1, limit = 10) =>
  api<Paginated<Order>>(`/orders?page=${page}&limit=${limit}`);

export const getOrder = (id: string) => api<Order>(`/orders/${id}`);

export interface CreateOrderItem {
  productId: string;
  productNameSnapshot: string;
  unitPrice: number;
  quantity: number;
}

export const createOrder = (body: {
  addressId: string;
  deliveryMethodId?: string;
  paymentMethod?: string;
  items: CreateOrderItem[];
}) => api<Order>("/orders", { method: "POST", body: JSON.stringify(body) });

export const uploadReceipt = (orderId: string, file: { uri: string; name: string; type: string }) => {
  const formData = new FormData();
  formData.append("file", file as any);
  return apiMultipart<Order>(`/orders/${orderId}/receipt`, formData);
};

export const getAddresses = async (): Promise<Address[]> => {
  // The endpoint is paginated, so the list lives under `data`.
  const res = await api<Paginated<Address> | Address[]>("/addresses?limit=50");
  return Array.isArray(res) ? res : (res?.data ?? []);
};

export const createAddress = (body: Partial<Address>) =>
  api<Address>("/addresses", { method: "POST", body: JSON.stringify(body) });

export const deleteAddress = (id: string) =>
  api<void>(`/addresses/${id}`, { method: "DELETE" });

export const setDefaultAddress = (id: string) =>
  api<Address>(`/addresses/${id}/default`, { method: "PUT" });

export const getFavorites = () => api<Product[]>("/favorites");

export const addFavorite = (productId: string) =>
  api<Product>(`/favorites/${productId}`, { method: "POST" });

export const removeFavorite = (productId: string) =>
  api<{ message: string }>(`/favorites/${productId}`, { method: "DELETE" });

export const getDeliveryMethods = () =>
  api<DeliveryMethod[]>("/delivery/active");

export const getPaymentAccounts = () =>
  api<PaymentAccount[]>("/payment-accounts/active");

export const validateDiscount = (code: string, orderAmount: number) =>
  api<DiscountResult>("/discounts/validate", {
    method: "POST",
    body: JSON.stringify({ code, orderAmount }),
  });

export const updateProfile = (body: { firstName?: string; lastName?: string }) =>
  api<User>("/users/me", { method: "PUT", body: JSON.stringify(body) });

export const uploadAvatar = (file: { uri: string; name: string; type: string }) => {
  const formData = new FormData();
  formData.append("file", file as any);
  return apiMultipart<User>("/users/me/avatar", formData);
};

export const changePassword = (body: { currentPassword?: string; newPassword: string }) =>
  api<{ message: string }>("/users/me/password", {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const applyReferral = (referralCode: string) =>
  api<{ message: string }>("/users/me/referral", {
    method: "POST",
    body: JSON.stringify({ referralCode }),
  });

export const getSearchSuggestions = (q: string, limit = 8) =>
  api<SearchSuggestion[]>(`/search/suggestions?q=${encodeURIComponent(q)}&limit=${limit}`);

export const getDashboardStats = (from?: string, to?: string) => {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const qs = params.toString();
  return api<DashboardStats>(`/dashboard/stats${qs ? `?${qs}` : ""}`);
};

export const getGuestCart = async (): Promise<{ product: Product; quantity: number }[]> => {
  try {
    const raw = await AsyncStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const setGuestCart = (items: { product: Product; quantity: number }[]) =>
  AsyncStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));

export const mergeGuestCart = async () => {
  const guest = await getGuestCart();
  for (const item of guest) {
    await api("/cart", {
      method: "POST",
      body: JSON.stringify({ productId: item.product.id, quantity: item.quantity }),
    });
  }
  await AsyncStorage.removeItem(GUEST_CART_KEY);
};

export const getServerCart = () =>
  api<{ id: string; productId: string; product: Product; quantity: number; totalPrice: number }[]>("/cart");

export const addToServerCart = (productId: string, quantity: number) =>
  api("/cart", { method: "POST", body: JSON.stringify({ productId, quantity }) });

export const updateServerCartItem = (id: string, quantity: number) =>
  api(`/cart/${id}`, { method: "PUT", body: JSON.stringify({ quantity }) });

export const removeServerCartItem = (id: string) =>
  api(`/cart/${id}`, { method: "DELETE" });

export const clearServerCart = () => api("/cart", { method: "DELETE" });

export type { AuthResponse, User };