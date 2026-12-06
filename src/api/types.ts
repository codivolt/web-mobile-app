export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  sku?: string | null;
  imageUrl: string | null;
  images?: { id: string; url: string; isPrimary?: boolean }[];
  category?: { id: string; name: string; slug: string } | null;
  brand?: { id: string; name: string; slug: string } | null;
  createdAt?: string;
}

export interface ProductAttributeValue {
  id: string;
  productId: string;
  attributeId: string;
  value: string;
  attribute?: {
    id: string;
    name: string;
    type: string;
    options?: string[] | null;
    isRequired?: boolean;
    sortOrder?: number;
  };
}

export interface Category {
  id: string;
  parentId?: string | null;
  name: string;
  slug: string;
  imageUrl?: string | null;
  image?: string | null;
  description?: string | null;
  children?: Category[];
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  logo?: string | null;
  description?: string | null;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface User {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  role?: string;
  referralCode?: string | null;
  referredBy?: string | null;
}

export interface AuthResponse {
  access_token: string;
  refresh_token?: string;
  user?: User;
}

export interface Address {
  id: string;
  title?: string | null;
  fullName?: string | null;
  recipientName?: string | null;
  phone?: string | null;
  province?: string | null;
  city?: string | null;
  postalCode?: string | null;
  address?: string | null;
  addressLine?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}

export interface OrderItem {
  id?: string;
  productId?: string;
  productName?: string;
  productNameSnapshot?: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
}

export interface ReceiptHistory {
  id: string;
  receiptImageUrl?: string | null;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string | null;
  createdAt?: string;
}

export interface Order {
  id: string;
  orderNumber?: string;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "failed";
  paymentStatus?: "unpaid" | "paid" | "refunded";
  paymentMethod?: string | null;
  deliveryMethodId?: string | null;
  deliveryPrice?: number;
  receiptImageUrl?: string | null;
  rejectionReason?: string | null;
  receiptDeadline?: string | null;
  receiptHistory?: ReceiptHistory[];
  totalAmount?: number;
  total?: number;
  createdAt: string;
  items: OrderItem[];
  address?: Address | null;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: string | null;
  coverImage?: string | null;
  imageUrl?: string | null;
  authorName?: string | null;
  publishedAt?: string | null;
  createdAt?: string;
  viewCount?: number;
}

export interface DeliveryMethod {
  id: string;
  name: string;
  price: number;
  description?: string | null;
}

export interface PaymentAccount {
  id: string;
  name: string;
  type: "card_to_card" | "sheba" | "cash_on_delivery" | "crypto";
  bankName?: string | null;
  accountHolder?: string | null;
  cardNumber?: string | null;
  sheba?: string | null;
  cryptoAddress?: string | null;
}

export interface DiscountResult {
  valid: boolean;
  discount?: { id: string; code: string; type: string; value: number };
  discountAmount: number;
  message?: string;
}

export interface SearchSuggestion {
  type: "product" | "category" | "brand";
  id: string;
  title: string;
  subtitle?: string;
  href?: string;
}

export interface DashboardStats {
  range: { from: string; to: string };
  summary: {
    totalOrders: number;
    paidOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    uniqueCustomers: number;
  };
  bestSellingProducts: Array<{
    productId: string | null;
    name: string;
    slug: string | null;
    imageUrl: string | null;
    quantitySold: number;
    revenue: number;
  }>;
  salesOverTime: Array<{ date: string; orders: number; revenue: number }>;
  statusBreakdown: Array<{ name: string; value: number }>;
  paymentBreakdown: Array<{ name: string; value: number }>;
}