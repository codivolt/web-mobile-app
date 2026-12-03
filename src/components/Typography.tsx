import React from "react";
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type TextProps,
  type TextInputProps,
} from "react-native";

import { colors, fonts } from "../theme";

type FontKey = keyof typeof fonts;

function pickFamily(weight?: string | number, explicit?: FontKey): string {
  if (explicit) return fonts[explicit];
  const w = Number(weight) || 400;
  if (w >= 800) return fonts.extra;
  if (w >= 700) return fonts.bold;
  if (w >= 600) return fonts.semi;
  if (w >= 500) return fonts.medium;
  if (w <= 300) return fonts.light;
  return fonts.regular;
}

export function Text({
  style,
  weight,
  display,
  ...props
}: TextProps & { weight?: FontKey; display?: boolean }) {
  const flat = StyleSheet.flatten(style) as { fontWeight?: string | number } | undefined;
  const family = display ? fonts.display : pickFamily(flat?.fontWeight, weight);
  return (
    <RNText
      {...props}
      style={[{ fontFamily: family, color: colors.text }, style]}
    />
  );
}

export function TextInput({
  style,
  weight,
  ...props
}: TextInputProps & { weight?: FontKey }) {
  const flat = StyleSheet.flatten(style) as { fontWeight?: string | number } | undefined;
  const family = pickFamily(flat?.fontWeight, weight);
  return (
    <RNTextInput
      {...props}
      placeholderTextColor={props.placeholderTextColor ?? colors.faint}
      style={[
        {
          fontFamily: family,
          color: colors.text,
          textAlign: "right",
          writingDirection: "rtl",
        },
        style,
      ]}
    />
  );
}
