import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  createAddress,
  createOrder,
  getAddresses,
  getDeliveryMethods,
  getPaymentAccounts,
  uploadReceipt,
  validateDiscount,
} from "../api/client";
import type {
  Address,
  DeliveryMethod,
  DiscountResult,
  PaymentAccount,
} from "../api/types";
import { BottomSheetModal } from "../components/BottomSheetModal";
import { ScreenHeader } from "../components/ScreenHeader";
import { ErrorState, Loading } from "../components/States";
import { Text, TextInput } from "../components/Typography";
import { QuantityStepper } from "../components/QuantityStepper";
import { useCart } from "../context/CartContext";
import { useSlideIn, useFadeIn } from "../hooks/useAnimations";
import type { RootStackParamList } from "../navigation/types";
import { colors, radius, shadow, spacing } from "../theme";
import { formatPrice } from "../utils/format";

type Props = NativeStackScreenProps<RootStackParamList, "Checkout">;

interface AddressFormValues {
  fullName: string;
  phone: string;
  province: string;
  city: string;
  postalCode: string;
  address: string;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createRequestId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

const PAYMENT_LABELS: Record<string, string> = {
  card_to_card: "کارت به کارت",
  sheba: "شبا",
  cash_on_delivery: "پرداخت در محل",
  crypto: "ارز دیجیتال",
};

const PAYMENT_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  card_to_card: "card-outline",
  sheba: "business-outline",
  cash_on_delivery: "cash-outline",
  crypto: "logo-bitcoin",
};

export function CheckoutScreen({ navigation }: Props) {
  const cart = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deliveryMethods, setDeliveryMethods] = useState<DeliveryMethod[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<string | null>(null);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<string | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [discountResult, setDiscountResult] = useState<DiscountResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  // Reused until the order is created so a retry after a timeout cannot
  // create a second order (the API dedupes on userId + clientRequestId).
  const clientRequestId = useRef(createRequestId());

  const addressForm = useForm<AddressFormValues>({
    defaultValues: { fullName: "", phone: "", province: "", city: "", postalCode: "", address: "" },
  });

  const headerAnim = useSlideIn(0, 500);
  const addressesAnim = useSlideIn(100, 500);
  const summaryAnim = useSlideIn(200, 500);

  useEffect(() => {
    (async () => {
      const results = await Promise.allSettled([
        getAddresses(),
        getDeliveryMethods(),
        getPaymentAccounts(),
      ]);

      const addrResult = results[0];
      if (addrResult.status === "fulfilled") {
        const addrList = addrResult.value;
        setAddresses(addrList);
        setSelectedId(addrList[0]?.id ?? null);
      }
      setShowForm(false);

      const deliveryResult = results[1];
      if (deliveryResult.status === "fulfilled" && deliveryResult.value?.length) {
        const delivery = deliveryResult.value;
        setDeliveryMethods(delivery);
        setSelectedDelivery(delivery[0]?.id ?? null);
      } else {
        const fallback = [{ id: "default", name: "ارسال عادی", price: 0, description: "تحویل درب منزل" }];
        setDeliveryMethods(fallback);
        setSelectedDelivery(fallback[0].id);
      }

      const paymentResult = results[2];
      if (paymentResult.status === "fulfilled" && paymentResult.value?.length) {
        const payments = paymentResult.value;
        setPaymentAccounts(payments);
        const cardPayment = payments.find((p) => p.type === "card_to_card");
        setSelectedPayment(cardPayment?.id ?? payments[0]?.id ?? null);
      } else {
        const fallback = [{ id: "default-cash", name: "پرداخت در محل", type: "cash_on_delivery" as const }];
        setPaymentAccounts(fallback);
        setSelectedPayment(fallback[0].id);
      }

      setLoading(false);
    })();
  }, []);

  const saveAddress = addressForm.handleSubmit(async (data) => {
    try {
      let picked: { lat: number; lng: number } | null = null;
      try {
        const q = [data.province, data.city, data.address].filter(Boolean).join(' ');
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fa&q=${encodeURIComponent(q)}`);
        const json = await res.json();
        if (json && json[0]) picked = { lat: Number(json[0].lat), lng: Number(json[0].lon) };
      } catch {}
      if (!picked) {
        try {
          const q2 = [data.city, data.province].filter(Boolean).join(' ');
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fa&q=${encodeURIComponent(q2)}`);
          const json = await res.json();
          if (json && json[0]) picked = { lat: Number(json[0].lat), lng: Number(json[0].lon) };
        } catch {}
      }
      const created = await createAddress({
        recipientName: data.fullName,
        phone: data.phone,
        province: data.province,
        city: data.city,
        postalCode: data.postalCode || undefined,
        addressLine: data.address,
        latitude: picked?.lat ?? null,
        longitude: picked?.lng ?? null,
      });
      setAddresses((current) => [...current, created]);
      setSelectedId(created.id);
      setShowForm(false);
      addressForm.reset();
    } catch (e) {
      setError((e as Error).message);
    }
  });

  const handleValidateDiscount = async () => {
    if (!discountCode.trim()) {
      setDiscountResult(null);
      return;
    }
    try {
      const result = await validateDiscount(discountCode.trim(), cart.total);
      setDiscountResult(result);
    } catch (e) {
      setDiscountResult({ valid: false, discountAmount: 0, message: "کد نامعتبر" });
    }
  };

  const submit = async () => {
    if (!selectedId) {
      setError("لطفاً یک آدرس انتخاب کنید");
      return;
    }
    if (!selectedDelivery || !UUID_PATTERN.test(selectedDelivery)) {
      setError("روش ارسال در دسترس نیست؛ صفحه را دوباره باز کنید");
      return;
    }
    if (!selectedPayment || !UUID_PATTERN.test(selectedPayment)) {
      setError("روش پرداخت در دسترس نیست؛ صفحه را دوباره باز کنید");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const order = await createOrder({
        addressId: selectedId,
        deliveryMethodId: selectedDelivery,
        paymentMethod: selectedPayment,
        discountCode: discountResult?.valid ? discountCode.trim() : undefined,
        clientRequestId: clientRequestId.current,
        items: cart.items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      setCreatedOrderId(order.id);
      clientRequestId.current = createRequestId();
      cart.clear();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadReceipt = async () => {
    if (!createdOrderId) return;
    // In a real app, you'd use expo-image-picker here
    // For now, just show a placeholder
    setError("برای آپلود رسید، از دوربین یا گالری استفاده کنید");
  };

  if (loading) return <Loading />;
  if (createdOrderId) {
    return (
      <View style={styles.screen}>
        <LinearGradient
          colors={colors.brandGradient}
          style={styles.successHeader}
        >
          <Ionicons name="checkmark-circle" size={64} color="#fff" />
          <Text style={styles.successTitle}>سفارش ثبت شد!</Text>
          <Text style={styles.successText}>شماره سفارش شما ثبت شد</Text>
        </LinearGradient>
        <View style={styles.successContent}>
          <Pressable
            style={styles.uploadReceiptBtn}
            onPress={handleUploadReceipt}
          >
            <Ionicons name="camera-outline" size={20} color="#fff" />
            <Text style={styles.uploadReceiptText}>آپلود رسید پرداخت</Text>
          </Pressable>
          <Pressable
            style={styles.viewOrderBtn}
            onPress={() => navigation.reset({ index: 0, routes: [{ name: "Orders" }] })}
          >
            <Text style={styles.viewOrderText}>مشاهده سفارش‌ها</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.brandLight} />
          </Pressable>
        </View>
      </View>
    );
  }

  const selectedDeliveryMethod = deliveryMethods.find((d) => d.id === selectedDelivery);
  const deliveryPrice = selectedDeliveryMethod?.price ?? 0;
  const finalTotal = (discountResult?.valid
    ? cart.total - discountResult.discountAmount
    : cart.total) + deliveryPrice;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="تکمیل خرید"
        subtitle="اطلاعات سفارش را تکمیل کنید"
        icon="location"
        onBack={() => navigation.goBack()}
      />
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          {
            opacity: addressesAnim.opacity,
            transform: [{ translateY: addressesAnim.translateY }],
          },
        ]}
      >
        <Text style={styles.sectionTitle}>آدرس تحویل</Text>
        {addresses.length === 0 ? (
          <Text style={styles.emptyAddress}>هنوز آدرسی ثبت نشده است</Text>
        ) : (
          addresses.map((a) => (
            <Pressable
              key={a.id}
              style={[
                styles.address,
                selectedId === a.id && styles.addressSelected,
              ]}
              onPress={() => setSelectedId(a.id)}
            >
              <View
                style={[
                  styles.radio,
                  selectedId === a.id && styles.radioSelected,
                ]}
              >
                {selectedId === a.id ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addressTitle}>
                  {a.title || a.recipientName || a.fullName || "آدرس"}
                </Text>
                <Text style={styles.addressText}>
                  {[a.province, a.city, a.addressLine ?? a.address]
                    .filter(Boolean)
                    .join(" - ")}
                </Text>
                {a.postalCode ? (
                  <Text style={styles.addressText}>کد پستی: {a.postalCode}</Text>
                ) : null}
                {a.phone ? (
                  <View style={styles.phoneRow}>
                    <Ionicons name="call-outline" size={12} color={colors.muted} />
                    <Text style={styles.phoneText}>{a.phone}</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          ))
        )}

        <Pressable
          style={styles.addBtn}
          onPress={() => setShowForm(true)}
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.brandLight} />
          <Text style={styles.addText}>افزودن آدرس جدید</Text>
        </Pressable>

        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          روش ارسال
        </Text>
        {deliveryMethods.map((d) => (
          <Pressable
            key={d.id}
            style={[
              styles.deliveryCard,
              selectedDelivery === d.id && styles.deliverySelected,
            ]}
            onPress={() => setSelectedDelivery(d.id)}
          >
            <View
              style={[
                styles.radio,
                selectedDelivery === d.id && styles.radioSelected,
              ]}
            >
              {selectedDelivery === d.id ? <View style={styles.radioDot} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deliveryName}>{d.name}</Text>
              {d.description ? (
                <Text style={styles.deliveryDesc}>{d.description}</Text>
              ) : null}
            </View>
            <Text style={styles.deliveryPrice}>
              {d.price === 0 ? "رایگان" : `${formatPrice(d.price)} تومان`}
            </Text>
          </Pressable>
        ))}

        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          روش پرداخت
        </Text>
        {paymentAccounts.map((p) => (
          <Pressable
            key={p.id}
            style={[
              styles.paymentCard,
              selectedPayment === p.id && styles.paymentSelected,
            ]}
            onPress={() => setSelectedPayment(p.id)}
          >
            <View
              style={[
                styles.radio,
                selectedPayment === p.id && styles.radioSelected,
              ]}
            >
              {selectedPayment === p.id ? <View style={styles.radioDot} /> : null}
            </View>
            <View style={styles.paymentIcon}>
              <Ionicons
                name={PAYMENT_ICONS[p.type] ?? "card-outline"}
                size={20}
                color={colors.brandLight}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.paymentName}>{PAYMENT_LABELS[p.type] ?? p.name}</Text>
              {p.bankName ? (
                <Text style={styles.paymentDetail}>{p.bankName}</Text>
              ) : null}
              {p.cardNumber ? (
                <Text style={styles.paymentDetail}>{p.cardNumber}</Text>
              ) : p.sheba ? (
                <Text style={styles.paymentDetail}>{p.sheba}</Text>
              ) : p.cryptoAddress ? (
                <Text style={styles.paymentDetail} numberOfLines={1}>{p.cryptoAddress}</Text>
              ) : null}
              {p.type !== "cash_on_delivery" ? (
                <View style={styles.receiptBadge}>
                  <Ionicons name="camera-outline" size={10} color={colors.warning} />
                  <Text style={styles.receiptText}>بارگذاری فیش الزامی است</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        ))}

        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          کد تخفیف
        </Text>
        <View style={styles.discountRow}>
          <TextInput
            style={styles.discountInput}
            placeholder="کد تخفیف را وارد کنید"
            placeholderTextColor={colors.muted}
            value={discountCode}
            onChangeText={setDiscountCode}
            onSubmitEditing={handleValidateDiscount}
          />
          <Pressable style={styles.discountBtn} onPress={handleValidateDiscount}>
            <Text style={styles.discountBtnText}>بررسی</Text>
          </Pressable>
        </View>
        {discountResult ? (
          <View
            style={[
              styles.discountResult,
              discountResult.valid ? styles.discountValid : styles.discountInvalid,
            ]}
          >
            <Ionicons
              name={discountResult.valid ? "checkmark-circle" : "close-circle"}
              size={16}
              color={discountResult.valid ? colors.success : colors.danger}
            />
            <Text
              style={[
                styles.discountResultText,
                { color: discountResult.valid ? colors.success : colors.danger },
              ]}
            >
              {discountResult.valid
                ? `${formatPrice(discountResult.discountAmount)} تومان تخفیف`
                : discountResult.message ?? "کد نامعتبر"}
            </Text>
          </View>
        ) : null}
      </Animated.View>

      <Animated.View
        style={[
          {
            opacity: summaryAnim.opacity,
            transform: [{ translateY: summaryAnim.translateY }],
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          خلاصه سفارش
        </Text>
        <View style={styles.summary}>
          {cart.items.map((item) => (
            <View key={item.product.id} style={styles.summaryRow}>
              <Text style={styles.summaryLabel} numberOfLines={1}>
                {item.product.name} × {item.quantity}
              </Text>
              <Text style={styles.summaryValue}>
                {formatPrice(Number(item.product.price) * item.quantity)}
              </Text>
            </View>
          ))}
          {discountResult?.valid && discountResult.discountAmount > 0 ? (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.success }]}>
                تخفیف
              </Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                {formatPrice(discountResult.discountAmount)}
              </Text>
            </View>
          ) : null}
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.summaryLabel}>مبلغ قابل پرداخت</Text>
            <Text style={[styles.summaryValue, { color: colors.brandLight }]}>
              {formatPrice(finalTotal)} تومان
            </Text>
          </View>
        </View>

        {error ? <ErrorState text={error} /> : null}

        <Pressable
          style={({ pressed }) => [
            pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
          ]}
          onPress={submit}
          disabled={submitting}
        >
          <LinearGradient
            colors={colors.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.submit, submitting && { opacity: 0.6 }, shadow.glow]}
          >
            {submitting ? (
              <View style={styles.submitContent}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.submitText}>در حال ثبت...</Text>
              </View>
            ) : (
              <View style={styles.submitContent}>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.submitText}>ثبت سفارش</Text>
              </View>
            )}
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </ScrollView>

    <BottomSheetModal
      visible={showForm}
      onClose={() => setShowForm(false)}
      title="افزودن آدرس جدید"
      icon="location-outline"
    >
      <Controller
        control={addressForm.control}
        name="fullName"
        rules={{ required: "نام و نام خانوادگی الزامی است" }}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <View style={styles.field}>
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
      <Pressable style={styles.saveBtn} onPress={() => saveAddress()}>
        <LinearGradient
          colors={colors.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.saveGradient}
        >
          <Ionicons name="save-outline" size={18} color="#fff" />
          <Text style={styles.saveText}>ذخیره آدرس</Text>
        </LinearGradient>
      </Pressable>
    </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { paddingBottom: 100 },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  address: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: 16,
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addressSelected: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  radioSelected: { borderColor: colors.brand },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.brand },
  addressTitle: { color: colors.text, fontWeight: "800", fontSize: 14, marginBottom: 4 },
  addressText: { color: colors.muted, marginTop: 2, lineHeight: 20, fontSize: 13 },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  phoneText: { color: colors.muted, fontSize: 12 },
  multiline: { height: 90, textAlignVertical: "top" },
  field: {
    marginBottom: spacing.md,
  },
  fieldRow: {
    flexDirection: "row",
    gap: 10,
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
  multilineWrap: {
    alignItems: "flex-start",
    paddingTop: 2,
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
  saveBtn: { borderRadius: radius.md, overflow: "hidden", ...shadow.glow },
  saveGradient: { paddingVertical: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  saveText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    paddingVertical: 15,
    marginHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
  },
  addText: { color: colors.brandLight, fontWeight: "700", fontSize: 14 },
  emptyAddress: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    paddingVertical: spacing.md,
  },
  deliveryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: 16,
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deliverySelected: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  deliveryName: { color: colors.text, fontWeight: "800", fontSize: 14 },
  deliveryDesc: { color: colors.muted, fontSize: 12, marginTop: 2 },
  deliveryPrice: { color: colors.brandLight, fontWeight: "800", fontSize: 13 },
  paymentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: 16,
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  paymentSelected: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  paymentIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  paymentName: { color: colors.text, fontWeight: "800", fontSize: 14 },
  paymentDetail: { color: colors.muted, fontSize: 12, marginTop: 2 },
  discountRow: { flexDirection: "row", paddingHorizontal: spacing.lg, gap: 8 },
  discountInput: {
    flex: 1,
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 13,
  },
  discountBtn: {
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  discountBtnText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  discountResult: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: 8,
    gap: 6,
  },
  discountValid: {},
  discountInvalid: {},
  discountResultText: { fontSize: 12, fontWeight: "700" },
  summary: {
    backgroundColor: colors.ink850,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  summaryLabel: { color: colors.muted, flex: 1, fontSize: 14 },
  summaryValue: { color: colors.text, fontWeight: "700", fontSize: 14 },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginBottom: 0 },
  submit: {
    borderRadius: radius.lg,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  submitContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  submitText: { color: "#fff", fontWeight: "900", fontSize: 16 },
  successHeader: {
    padding: spacing.xxl,
    alignItems: "center",
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  successTitle: { color: "#fff", fontSize: 24, fontWeight: "900", marginTop: 12 },
  successText: { color: "rgba(255,255,255,0.8)", fontSize: 14, marginTop: 6 },
  successContent: { padding: spacing.lg, gap: 12 },
  uploadReceiptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingVertical: 16,
  },
  uploadReceiptText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  viewOrderBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.ink850,
    borderRadius: radius.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  viewOrderText: { color: colors.brandLight, fontWeight: "700", fontSize: 14 },
  receiptBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(251,191,36,0.15)",
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
    alignSelf: "flex-start",
  },
  receiptText: {
    color: colors.warning,
    fontSize: 9,
    fontWeight: "700",
  },
});