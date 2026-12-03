import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

export type TabParamList = {
  Home: undefined;
  Categories: undefined;
  Products: { categoryId?: string; brandId?: string; search?: string } | undefined;
  Cart: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  ProductDetail: { slug: string };
  Checkout: undefined;
  Orders: undefined;
  OrderDetail: { id: string };
  Favorites: undefined;
  Compare: undefined;
  Blog: undefined;
  BlogDetail: { slug: string };
  Dashboard: undefined;
};

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;