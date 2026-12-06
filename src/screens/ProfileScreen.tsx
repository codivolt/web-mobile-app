import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  applyReferral,
  changePassword,
  createAddress,
  deleteAddress,
  getAddresses,
  resolveImage,
  setDefaultAddress,
  updateProfile,
} from "../api/client";
import type { Address } from "../api/types";
import { AddressMapPicker, type LatLng } from "../components/AddressMapPicker";
import { BottomSheetModal } from "../components/BottomSheetModal";
import { GlassPanel } from "../components/GlassPanel";
import { Text, TextInput } from "../components/Typography";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCompare } from "../context/CompareContext";
import { useFavorites } from "../context/FavoritesContext";
import { useToast } from "../context/ToastContext";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { geocodeAddress, reverseGeocode } from "../utils/geocode";

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface ProfileForm {
  firstName: string;
  lastName: string;
}
interface PasswordForm {
  currentPassword: string;
  newPassword: string;
}
interface ReferralForm {
  referralCode: string;
}
interface AddressForm {
  fullName: string;
  phone: string;
  province: string;
  city: string;
  postalCode: string;
  address: string;
}

export function ProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const insets = useSafeAreaInsets();
  const favorites = useFavorites();
  const compare = useCompare();
  const cart = useCart();
  const navigation = useNavigation<Nav>();
  const { showToast } = useToast();

  const [editVisible, setEditVisible] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [referralVisible, setReferralVisible] = useState(false);
  const [addressesVisible, setAddressesVisible] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressCoords, setAddressCoords] = useState<LatLng | null>(null);

  const profileForm = useForm<ProfileForm>({
    defaultValues: { firstName: user?.firstName ?? "", lastName: user?.lastName ?? "" },
  });
  const passwordForm = useForm<PasswordForm>({ defaultValues: { currentPassword: "", newPassword: "" } });
  const referralForm = useForm<ReferralForm>({ defaultValues: { referralCode: "" } });
  const addressForm = useForm<AddressForm>({
    defaultValues: { fullName: "", phone: "", province: "", city: "", postalCode: "", address: "" },
  });

  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.phone ||
    "کاربر";

  const heroAnim = useSlideIn(0, 600);
  const statsAnim = useSlideIn(100, 500);
  const rowsAnim = useSlideIn(200, 500);

  useEffect(() => {
    if (addressesVisible) {
      loadAddresses();
    }
  }, [addressesVisible]);

  useEffect(() => {
    profileForm.reset({ firstName: user?.firstName ?? "", lastName: user?.lastName ?? "" });
  }, [user]);

  // Auto-load address inputs when the map marker moves
  useEffect(() => {
    if (!addressCoords) return;
    let cancelled = false;
    (async () => {
      const res = await reverseGeocode(addressCoords.latitude, addressCoords.longitude);
      if (cancelled || !res) return;
      if (res.province) addressForm.setValue("province", res.province, { shouldDirty: true });
      if (res.city) addressForm.setValue("city", res.city, { shouldDirty: true });
      const currentAddress = addressForm.getValues("address");
      if (res.address && !currentAddress?.trim()) {
        addressForm.setValue("address", res.address, { shouldDirty: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [addressCoords?.latitude, addressCoords?.longitude]);

  const loadAddresses = async () => {
    try {
      const list = await getAddresses();
      setAddresses(list);
    } catch {}
  };

  const handleLogin = () => {
    logout();
  };

  const isAuthError = (e: unknown) => {
    const msg = (e as Error)?.message ?? "";
    return msg.includes("401") || msg.includes("Unauthorized") || msg.includes("احراز هویت");
  };

  const handleSaveProfile = profileForm.handleSubmit(async (data) => {
    try {
      await updateProfile({ firstName: data.firstName, lastName: data.lastName });
      await refreshUser();
      showToast({ message: "پروفایل به‌روزرسانی شد", type: "success" });
      setEditVisible(false);
    } catch (e) {
      if (isAuthError(e)) {
        showToast({ message: "احراز هویت لازم است", type: "error", actionLabel: "ورود به حساب", onAction: handleLogin });
      } else {
        showToast({ message: (e as Error).message, type: "error" });
      }
    }
  });

  const handleChangePassword = passwordForm.handleSubmit(async (data) => {
    try {
      await changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      showToast({ message: "رمز عبور تغییر کرد", type: "success" });
      setPasswordVisible(false);
      passwordForm.reset();
    } catch (e) {
      if (isAuthError(e)) {
        showToast({ message: "احراز هویت لازم است", type: "error", actionLabel: "ورود به حساب", onAction: handleLogin });
      } else {
        showToast({ message: (e as Error).message, type: "error" });
      }
    }
  });

  const handleApplyReferral = referralForm.handleSubmit(async (data) => {
    try {
      const res = await applyReferral(data.referralCode);
      showToast({ message: res.message, type: "success" });
      setReferralVisible(false);
      referralForm.reset();
    } catch (e) {
      if (isAuthError(e)) {
        showToast({ message: "احراز هویت لازم است", type: "error", actionLabel: "ورود به حساب", onAction: handleLogin });
      } else {
        showToast({ message: (e as Error).message, type: "error" });
      }
    }
  });

  const handleDeleteAddress = async (id: string) => {
    try {
      await deleteAddress(id);
      loadAddresses();
      showToast({ message: "آدرس حذف شد", type: "success" });
    } catch {}
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultAddress(id);
      loadAddresses();
      showToast({ message: "آدرس پیش‌فرض تنظیم شد", type: "success" });
    } catch {}
  };

  const handleLocateOnMap = async () => {
    const values = addressForm.getValues();
    const found = await geocodeAddress({
      province: values.province,
      city: values.city,
      address: values.address,
    });
    if (found) {
      setAddressCoords(found);
    } else {
      showToast({
        message: "آدرس روی نقشه پیدا نشد؛ نشانگر را دستی جابه‌جا کنید",
        type: "info",
        duration: 4000,
      });
    }
  };

  const handleAddAddress = addressForm.handleSubmit(async (data) => {
    try {
      let picked: LatLng | null = addressCoords;
      if (!picked) {
        picked = await geocodeAddress({
          province: data.province,
          city: data.city,
          address: data.address,
        });
        if (picked) setAddressCoords(picked);
      }
      await createAddress({
        recipientName: data.fullName,
        phone: data.phone,
        province: data.province,
        city: data.city,
        postalCode: data.postalCode || undefined,
        addressLine: data.address,
        latitude: picked?.latitude ?? null,
        longitude: picked?.longitude ?? null,
      });
      addressForm.reset();
      setAddressCoords(null);
      setShowAddressForm(false);
      loadAddresses();
      showToast({ message: "آدرس اضافه شد", type: "success" });
    } catch (e) {
      showToast({ message: (e as Error).message, type: "error" });
    }
  });

  const rows: { label: string; value?: string; onPress?: () => void; icon: keyof typeof Ionicons.glyphMap }[] = [
    { label: "داشبورد", onPress: () => navigation.navigate("Dashboard"), icon: "analytics-outline" },
    { label: "سفارش‌ها", onPress: () => navigation.navigate("Orders"), icon: "receipt-outline" },
    {
      label: "علاقه‌مندی‌ها",
      value: String(favorites.favorites.length),
      onPress: () => navigation.navigate("Favorites"),
      icon: "heart-outline",
    },
    {
      label: "مقایسه محصولات",
      value: String(compare.count),
      onPress: () => navigation.navigate("Compare"),
      icon: "git-compare-outline",
    },
    {
      label: "آدرس‌ها",
      onPress: () => { setAddressesVisible(true); loadAddresses(); },
      icon: "location-outline",
    },
    {
      label: "ویرایش پروفایل",
      onPress: () => { setEditVisible(true); },
      icon: "person-outline",
    },
    {
      label: "تغییر رمز عبور",
      onPress: () => setPasswordVisible(true),
      icon: "lock-closed-outline",
    },
    {
      label: "کد معرف",
      onPress: () => setReferralVisible(true),
      icon: "gift-outline",
    },
    { label: "بلاگ", onPress: () => navigation.navigate("Blog"), icon: "document-text-outline" },
  ];

  const shopRows = rows.slice(0, 4);
  const accountRows = rows.slice(4, 7);
  const moreRows = rows.slice(7);

  const renderRows = (items: typeof rows) =>
    items.map((row, index) => (
      <Pressable
        key={row.label}
        style={({ pressed }) => [
          styles.row,
          index < items.length - 1 && styles.rowBorder,
          pressed && styles.rowPressed,
        ]}
        onPress={row.onPress}
      >
        <View style={styles.rowIcon}>
          <Ionicons name={row.icon} size={18} color={colors.brandLight} />
        </View>
        <Text style={styles.rowLabel}>{row.label}</Text>
        <View style={styles.rowRight}>
          {row.value && row.value !== "0" ? (
            <View style={styles.rowValueBadge}>
              <Text style={styles.rowValue}>{row.value}</Text>
            </View>
          ) : null}
          <Ionicons name="chevron-back" size={16} color={colors.faint} />
        </View>
      </Pressable>
    ));

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.heroWrap,
            {
              opacity: heroAnim.opacity,
              transform: [{ translateY: heroAnim.translateY }],
            },
          ]}
        >
          <GlassPanel strong style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.avatar}>
                {user?.avatarUrl ? (
                  <Image
                    source={{ uri: resolveImage(user.avatarUrl) ?? "" }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Text style={styles.avatarText}>{name.charAt(0)}</Text>
                )}
              </View>

              <View style={styles.heroInfo}>
                <Text style={styles.heroEyebrow}>حساب کاربری</Text>
                <Text display style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={styles.phone}>{user?.phone}</Text>
                {user?.email ? (
                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={12} color={colors.muted} />
                    <Text style={styles.infoText} numberOfLines={1}>
                      {user.email}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                hitSlop={8}
                onPress={() => setEditVisible(true)}
                style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="create-outline" size={17} color={colors.text} />
              </Pressable>
            </View>

            {user?.role || user?.referralCode ? (
              <View style={styles.heroBadges}>
                {user?.role ? (
                  <View style={styles.roleBadge}>
                    <Ionicons
                      name={user.role === "admin" ? "shield-checkmark" : "person"}
                      size={11}
                      color={colors.brandLight}
                    />
                    <Text style={styles.roleText}>
                      {user.role === "admin" ? "مدیر فروشگاه" : "مشتری"}
                    </Text>
                  </View>
                ) : null}
                {user?.referralCode ? (
                  <View style={styles.referralBadge}>
                    <Ionicons name="gift" size={11} color={colors.brandLight} />
                    <Text style={styles.referralText}>کد معرف: {user.referralCode}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </GlassPanel>
        </Animated.View>

        <Animated.View
          style={[
            styles.statsRow,
            {
              opacity: statsAnim.opacity,
              transform: [{ translateY: statsAnim.translateY }],
            },
          ]}
        >
          {[
            {
              label: "سبد خرید",
              value: cart.count,
              icon: "bag-outline" as const,
              onPress: () => navigation.navigate("Cart" as never),
            },
            {
              label: "علاقه‌مندی",
              value: favorites.favorites.length,
              icon: "heart-outline" as const,
              onPress: () => navigation.navigate("Favorites"),
            },
            {
              label: "مقایسه",
              value: compare.count,
              icon: "git-compare-outline" as const,
              onPress: () => navigation.navigate("Compare"),
            },
          ].map((item) => (
            <Pressable
              key={item.label}
              onPress={item.onPress}
              style={({ pressed }) => [styles.statCard, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.statIcon}>
                <Ionicons name={item.icon} size={17} color={colors.brandLight} />
              </View>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </Animated.View>

        <Animated.View
          style={[
            {
              opacity: rowsAnim.opacity,
              transform: [{ translateY: rowsAnim.translateY }],
            },
          ]}
        >
          <Text display style={styles.sectionTitle}>
            خرید و سفارش
          </Text>
          <View style={styles.menuCard}>{renderRows(shopRows)}</View>

          <Text display style={styles.sectionTitle}>
            حساب کاربری
          </Text>
          <View style={styles.menuCard}>{renderRows(accountRows)}</View>

          <Text display style={styles.sectionTitle}>
            بیشتر
          </Text>
          <View style={styles.menuCard}>{renderRows(moreRows)}</View>

          <Pressable
            style={({ pressed }) => [styles.logout, pressed && { opacity: 0.85 }]}
            onPress={logout}
          >
            <View style={styles.logoutIcon}>
              <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            </View>
            <Text style={styles.logoutText}>خروج از حساب</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <BottomSheetModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        title="ویرایش پروفایل"
        icon="person-outline"
      >
        <Controller
          control={profileForm.control}
          name="firstName"
          rules={{ required: "نام الزامی است" }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View style={styles.field}>
              <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                <Ionicons name="person-outline" size={18} color={colors.muted} />
                <TextInput style={styles.inputInner} placeholder="نام" value={value} onChangeText={onChange} />
              </View>
              {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
            </View>
          )}
        />
        <Controller
          control={profileForm.control}
          name="lastName"
          rules={{ required: "نام خانوادگی الزامی است" }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View style={styles.field}>
              <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                <Ionicons name="person-outline" size={18} color={colors.muted} />
                <TextInput style={styles.inputInner} placeholder="نام خانوادگی" value={value} onChangeText={onChange} />
              </View>
              {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
            </View>
          )}
        />
        <Pressable style={styles.modalBtn} onPress={() => handleSaveProfile()}>
          <Text style={styles.modalBtnText}>ذخیره</Text>
        </Pressable>
      </BottomSheetModal>

      {/* Change Password Modal */}
      <BottomSheetModal
        visible={passwordVisible}
        onClose={() => setPasswordVisible(false)}
        title="تغییر رمز عبور"
        icon="lock-closed-outline"
      >
        <Controller
          control={passwordForm.control}
          name="currentPassword"
          rules={{ required: "رمز عبور فعلی الزامی است" }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View style={styles.field}>
              <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.muted} />
                <TextInput style={styles.inputInner} placeholder="رمز عبور فعلی" value={value} onChangeText={onChange} secureTextEntry />
              </View>
              {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
            </View>
          )}
        />
        <Controller
          control={passwordForm.control}
          name="newPassword"
          rules={{
            required: "رمز عبور جدید الزامی است",
            minLength: { value: 6, message: "رمز باید حداقل ۶ کاراکتر باشد" },
          }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View style={styles.field}>
              <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                <Ionicons name="key-outline" size={18} color={colors.muted} />
                <TextInput style={styles.inputInner} placeholder="رمز عبور جدید" value={value} onChangeText={onChange} secureTextEntry />
              </View>
              {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
            </View>
          )}
        />
        <Pressable style={styles.modalBtn} onPress={() => handleChangePassword()}>
          <Text style={styles.modalBtnText}>تغییر رمز</Text>
        </Pressable>
      </BottomSheetModal>

      {/* Referral Modal */}
      <BottomSheetModal
        visible={referralVisible}
        onClose={() => setReferralVisible(false)}
        title="کد معرف"
        icon="gift-outline"
      >
        <Text style={styles.referralDesc}>کد معرف خود را وارد کنید</Text>
        <Controller
          control={referralForm.control}
          name="referralCode"
          rules={{ required: "کد معرف الزامی است" }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View style={styles.field}>
              <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                <Ionicons name="gift-outline" size={18} color={colors.muted} />
                <TextInput style={styles.inputInner} placeholder="کد معرف" value={value} onChangeText={onChange} />
              </View>
              {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
            </View>
          )}
        />
        <Pressable style={styles.modalBtn} onPress={() => handleApplyReferral()}>
          <Text style={styles.modalBtnText}>ثبت کد</Text>
        </Pressable>
      </BottomSheetModal>

      {/* Addresses Modal */}
      <BottomSheetModal
        visible={addressesVisible}
        onClose={() => setAddressesVisible(false)}
        title="آدرس‌ها"
        icon="location-outline"
      >
        <ScrollView style={{ maxHeight: 400 }}>
          {addresses.length === 0 && !showAddressForm ? (
            <Text style={styles.emptyText}>آدرسی ثبت نشده است</Text>
          ) : (
            addresses.map((a) => (
              <View key={a.id} style={styles.addressCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressTitle}>{a.title || a.recipientName || a.fullName || "آدرس"}</Text>
                  <Text style={styles.addressText}>{[a.province, a.city, a.addressLine ?? a.address].filter(Boolean).join(" - ")}</Text>
                  {a.postalCode ? <Text style={styles.addressText}>کد پستی: {a.postalCode}</Text> : null}
                  {a.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>پیش‌فرض</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.addressActions}>
                  {!a.isDefault ? (
                    <Pressable style={styles.addressActionBtn} onPress={() => handleSetDefault(a.id)}>
                      <Ionicons name="star-outline" size={16} color={colors.brandLight} />
                    </Pressable>
                  ) : null}
                  <Pressable style={styles.addressActionBtn} onPress={() => handleDeleteAddress(a.id)}>
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            ))
          )}

          {showAddressForm ? (
            <View style={styles.addressForm}>
              <Text style={styles.formTitle}>اطلاعات آدرس</Text>
              <Controller
                control={addressForm.control}
                name="fullName"
                rules={{ required: "نام و نام خانوادگی الزامی است" }}
                render={({ field: { onChange, value }, fieldState: { error } }) => (
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>نام و نام خانوادگی</Text>
                    <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                      <Ionicons name="person-outline" size={18} color={colors.muted} />
                      <TextInput style={styles.inputInner} placeholder="نام کامل را وارد کنید" value={value} onChangeText={onChange} />
                    </View>
                    {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                  </View>
                )}
              />
              <Controller
                control={addressForm.control}
                name="phone"
                rules={{
                  required: "شماره تماس الزامی است",
                  pattern: { value: /^09\d{9}$/, message: "شماره موبایل معتبر نیست" },
                }}
                render={({ field: { onChange, value }, fieldState: { error } }) => (
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>شماره تماس</Text>
                    <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                      <Ionicons name="call-outline" size={18} color={colors.muted} />
                      <TextInput style={styles.inputInner} placeholder="09xxxxxxxxx" value={value} onChangeText={onChange} keyboardType="phone-pad" />
                    </View>
                    {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                  </View>
                )}
              />
              <View style={styles.fieldRow}>
                <Controller
                  control={addressForm.control}
                  name="province"
                  rules={{ required: "استان الزامی است" }}
                  render={({ field: { onChange, value }, fieldState: { error } }) => (
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.fieldLabel}>استان</Text>
                      <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                        <TextInput style={styles.inputInner} placeholder="استان" value={value} onChangeText={onChange} />
                      </View>
                      {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                    </View>
                  )}
                />
                <Controller
                  control={addressForm.control}
                  name="city"
                  rules={{ required: "شهر الزامی است" }}
                  render={({ field: { onChange, value }, fieldState: { error } }) => (
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.fieldLabel}>شهر</Text>
                      <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                        <TextInput style={styles.inputInner} placeholder="شهر" value={value} onChangeText={onChange} />
                      </View>
                      {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                    </View>
                  )}
                />
              </View>
              <Controller
                control={addressForm.control}
                name="postalCode"
                rules={{
                  required: "کد پستی الزامی است",
                  pattern: { value: /^\d{10}$/, message: "کد پستی باید ۱۰ رقم باشد" },
                }}
                render={({ field: { onChange, value }, fieldState: { error } }) => (
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>کد پستی</Text>
                    <View style={[styles.inputWrap, error && styles.inputWrapError]}>
                      <Ionicons name="mail-outline" size={18} color={colors.muted} />
                      <TextInput style={styles.inputInner} placeholder="کد پستی ۱۰ رقمی" value={value} onChangeText={onChange} keyboardType="number-pad" />
                    </View>
                    {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                  </View>
                )}
              />
              <Controller
                control={addressForm.control}
                name="address"
                rules={{ required: "نشانی کامل الزامی است" }}
                render={({ field: { onChange, value }, fieldState: { error } }) => (
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>نشانی کامل</Text>
                    <View style={[styles.inputWrap, styles.multilineWrap, error && styles.inputWrapError]}>
                      <TextInput
                        style={[styles.inputInner, styles.multiline]}
                        placeholder="نشانی دقیق را وارد کنید"
                        value={value}
                        onChangeText={onChange}
                        multiline
                      />
                    </View>
                    {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
                  </View>
                )}
              />
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>موقعیت روی نقشه</Text>
                <AddressMapPicker value={addressCoords} onChange={setAddressCoords} />
                <Pressable style={styles.addAddressBtn} onPress={handleLocateOnMap}>
                  <Ionicons name="search-outline" size={16} color={colors.brandLight} />
                  <Text style={styles.addAddressText}>پیدا کردن روی نقشه</Text>
                </Pressable>
              </View>
              <View style={styles.formActions}>
                <Pressable style={styles.cancelBtn} onPress={() => { setShowAddressForm(false); addressForm.reset(); setAddressCoords(null); }}>
                  <Text style={styles.cancelText}>انصراف</Text>
                </Pressable>
                <Pressable style={styles.saveAddressBtn} onPress={() => handleAddAddress()}>
                  <Text style={styles.saveAddressText}>ذخیره آدرس</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={styles.addAddressBtn}
              onPress={() => {
                setAddressCoords(null);
                setShowAddressForm(true);
              }}
            >
              <Ionicons name="add-circle-outline" size={18} color={colors.brandLight} />
              <Text style={styles.addAddressText}>افزودن آدرس جدید</Text>
            </Pressable>
          )}
        </ScrollView>
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 100 },
  heroWrap: { paddingBottom: 0 },
  hero: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    overflow: "hidden",
    position: "relative",
    borderRadius: radius.xl,
  },
  heroTop: { flexDirection: "row-reverse", alignItems: "center", gap: 14 },
  heroInfo: { flex: 1, alignItems: "flex-end" },
  heroEyebrow: {
    color: colors.brandLight,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarText: { color: colors.text, fontSize: 28, fontWeight: "900" },
  name: { color: colors.text, fontSize: 26, lineHeight: 34 },
  phone: { color: colors.muted, marginTop: 2, fontSize: 13 },
  heroBadges: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
    marginTop: spacing.md,
  },
  referralBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.22)",
  },
  referralText: { color: colors.brandLight, fontSize: 10.5, fontWeight: "700" },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "rgba(21,21,32,0.62)",
    borderRadius: radius.lg,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.22)",
  },
  statValue: { color: colors.text, fontSize: 19, fontWeight: "900" },
  statLabel: { color: colors.muted, marginTop: 2, fontSize: 11, fontWeight: "600" },

  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  menuCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: "rgba(21,21,32,0.62)",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadow.card,
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowPressed: { backgroundColor: "rgba(255,255,255,0.05)" },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.22)",
  },
  rowLabel: {
    flex: 1,
    color: colors.textDim,
    fontWeight: "700",
    fontSize: 14,
    textAlign: "right",
  },
  rowRight: { flexDirection: "row-reverse", alignItems: "center", gap: 6 },
  rowValueBadge: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  rowValue: { color: colors.brandLight, fontWeight: "800", fontSize: 12 },
  logout: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(244,63,94,0.05)",
    borderRadius: radius.lg,
    padding: 14,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(244,63,94,0.2)",
  },
  logoutIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "rgba(244,63,94,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: { color: colors.danger, fontWeight: "800", fontSize: 14 },
  modalBtn: {
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  modalBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  referralDesc: { color: colors.muted, fontSize: 13, marginBottom: 10 },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addressTitle: { color: colors.text, fontWeight: "800", fontSize: 14 },
  addressText: { color: colors.muted, fontSize: 12, marginTop: 2 },
  defaultBadge: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
    alignSelf: "flex-start",
  },
  defaultText: { color: colors.brandLight, fontSize: 10, fontWeight: "800" },
  addressActions: { flexDirection: "row", gap: 8 },
  addressActionBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.ink800,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    textAlign: "center",
    paddingVertical: spacing.xl,
  },
  addressForm: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  formTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: spacing.md,
  },
  field: {
    marginBottom: spacing.md,
  },
  fieldRow: {
    flexDirection: "row",
    gap: 10,
  },
  fieldLabel: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.ink800,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputInner: {
    flex: 1,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 14,
    marginLeft: 8,
  },
  inputWrapError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 4,
  },
  multilineWrap: {
    alignItems: "flex-start",
    paddingTop: 2,
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.ink800,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelText: {
    color: colors.muted,
    fontWeight: "700",
    fontSize: 14,
  },
  saveAddressBtn: {
    flex: 1,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveAddressText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
  },
  addAddressBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
  },
  addAddressText: {
    color: colors.brandLight,
    fontWeight: "700",
    fontSize: 14,
  },
  multiline: {
    height: 80,
    textAlignVertical: "top",
  },
  infoRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  infoText: {
    color: colors.muted,
    fontSize: 12,
  },
  roleBadge: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(244,84,127,0.22)",
  },
  roleText: {
    color: colors.brandLight,
    fontSize: 10,
    fontWeight: "800",
  },
});