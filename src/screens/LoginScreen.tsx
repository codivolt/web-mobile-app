import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { AcidBackground } from "../components/AcidBackground";
import { GlassPanel } from "../components/GlassPanel";
import { Text, TextInput } from "../components/Typography";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { colors, radius, spacing } from "../theme";

const LOGO = require("../../assets/rollchi-logo.webp");

export function LoginScreen() {
  const { sendCode, verifyCode } = useAuth();
  const { showToast } = useToast();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSend = async () => {
    setError(null);
    if (phone.trim().length < 10) {
      setError("شماره موبایل معتبر نیست");
      return;
    }
    setBusy(true);
    try {
      const res = await sendCode(phone.trim());
      if (__DEV__ && res?.devCode) {
        showToast({
          message: `کد تایید (dev): ${res.devCode}`,
          type: "info",
          duration: 8000,
        });
      }
      setStep("code");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onVerify = async () => {
    setError(null);
    setBusy(true);
    try {
      await verifyCode(phone.trim(), code.trim());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <AcidBackground />

      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.brand}>
          <View style={styles.logoRing}>
            <Image source={LOGO} style={styles.logo} />
          </View>
          <Text display style={styles.brandName}>
            رولچی
          </Text>
          <Text style={styles.brandTagline}>ROLL YOUR OWN</Text>
        </View>

        <GlassPanel strong style={styles.card}>
          <View style={styles.cardHead}>
            <Text display style={styles.cardTitle}>
              {step === "phone" ? "ورود به رولچی" : "کد تایید"}
            </Text>
            <Text style={styles.cardSubtitle}>
              {step === "phone"
                ? "شماره موبایلت را وارد کن تا کد تایید بفرستیم"
                : `کد ۶ رقمی ارسال‌شده به ${phone}`}
            </Text>
          </View>

          {step === "phone" ? (
            <>
              <Text style={styles.label}>شماره موبایل</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="call-outline" size={18} color={colors.faint} />
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="09xxxxxxxxx"
                  keyboardType="phone-pad"
                  maxLength={11}
                  returnKeyType="go"
                  onSubmitEditing={onSend}
                />
              </View>

              <PrimaryButton
                label="دریافت کد"
                busy={busy}
                onPress={onSend}
              />
            </>
          ) : (
            <>
              <Text style={styles.label}>کد تایید</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="key-outline" size={18} color={colors.faint} />
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  value={code}
                  onChangeText={setCode}
                  placeholder="۱۲۳۴۵۶"
                  keyboardType="number-pad"
                  maxLength={6}
                  returnKeyType="go"
                  onSubmitEditing={onVerify}
                />
              </View>

              <View style={styles.codeDots}>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <View
                    key={index}
                    style={[
                      styles.codeDot,
                      code.length > index && styles.codeDotActive,
                    ]}
                  />
                ))}
              </View>

              <PrimaryButton
                label="تایید و ورود"
                busy={busy}
                onPress={onVerify}
              />

              <Pressable style={styles.linkBtn} onPress={() => setStep("phone")}>
                <Ionicons name="arrow-back" size={14} color={colors.brandLight} />
                <Text style={styles.link}>تغییر شماره</Text>
              </Pressable>
            </>
          )}

          {error ? (
            <View style={styles.errorWrap}>
              <Ionicons name="alert-circle" size={16} color={colors.danger} />
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : null}
        </GlassPanel>

        <Text style={styles.footnote}>
          با ورود، قوانین و شرایط استفاده از رولچی را می‌پذیرم
        </Text>
      </KeyboardAvoidingView>
    </View>
  );
}

function PrimaryButton({
  label,
  busy,
  onPress,
}: {
  label: string;
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.button, busy && { opacity: 0.7 }]}
      onPress={onPress}
      disabled={busy}
    >
      <LinearGradient
        colors={colors.brandGradient}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 0 }}
        style={styles.buttonGradient}
      >
        {busy ? (
          <View style={styles.buttonContent}>
            <Ionicons name="hourglass-outline" size={18} color={colors.ink950} />
            <Text style={styles.buttonText}>کمی صبر کنید...</Text>
          </View>
        ) : (
          <Text style={styles.buttonText}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink950 },
  inner: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: "center",
    zIndex: 1,
  },
  brand: { alignItems: "center", marginBottom: spacing.xl },
  logoRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
    backgroundColor: colors.ink900,
  },
  logo: { width: "100%", height: "100%" },
  brandName: { color: colors.text, fontSize: 40, marginTop: spacing.md, lineHeight: 48 },
  brandTagline: {
    color: colors.faint,
    fontSize: 10,
    letterSpacing: 3,
    marginTop: 2,
    fontWeight: "600",
  },
  card: { padding: spacing.xl },
  cardHead: { marginBottom: spacing.lg },
  cardTitle: { color: colors.text, fontSize: 26, lineHeight: 34 },
  cardSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 20,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    marginBottom: spacing.lg,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  codeInput: { letterSpacing: 6, textAlign: "center" },
  codeDots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: spacing.lg,
  },
  codeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.ink600,
  },
  codeDotActive: { backgroundColor: colors.brand },
  button: { borderRadius: radius.md, overflow: "hidden" },
  buttonGradient: {
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  buttonText: { color: colors.ink950, fontWeight: "800", fontSize: 14 },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    gap: 6,
  },
  link: { color: colors.brandLight, fontWeight: "700", fontSize: 12 },
  errorWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    gap: 6,
  },
  error: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  footnote: {
    color: colors.faint,
    fontSize: 11,
    textAlign: "center",
    marginTop: spacing.xl,
  },
});
