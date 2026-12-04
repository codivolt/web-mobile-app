import { Ionicons } from "@expo/vector-icons";

import { colors } from "../theme";

export type OrderStatusMeta = {
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const ORDER_STATUS_META: Record<string, OrderStatusMeta> = {
  paid: { color: colors.success, icon: "checkmark-circle" },
  pending: { color: colors.warning, icon: "hourglass-outline" },
  cancelled: { color: colors.danger, icon: "close-circle" },
};

/** Color + icon for an order status, with a neutral fallback. */
export function orderStatusMeta(status?: string | null): OrderStatusMeta {
  return (status && ORDER_STATUS_META[status]) || {
    color: colors.muted,
    icon: "ellipse-outline",
  };
}
