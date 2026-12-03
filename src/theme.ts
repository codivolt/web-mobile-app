// Design tokens mirrored from the web storefront (web/src/app/globals.css)
// so the app and the site share one visual language.

export const splash = {
  cyan: "#67e8f9",
  yellow: "#fde68a",
  lime: "#d9f99d",
  violet: "#c4b5fd",
  orange: "#fdba74",
  red: "#fca5a5",
  pink: "#f9a8d4",
};

export const acid = {
  magenta: "#ec1e79",
  red: "#e30613",
  orange: "#f47c20",
  yellow: "#ffe100",
  lime: "#8cc63f",
  cyan: "#00a0e3",
  blue: "#2b3990",
  violet: "#8a2be2",
};

export const paintColors = [
  acid.magenta,
  acid.orange,
  acid.yellow,
  acid.lime,
  acid.cyan,
  acid.violet,
] as const;

export const colors = {
  // ink scale
  ink950: "#0b0b12",
  ink900: "#0f0f18",
  ink850: "#12121c",
  ink800: "#151520",
  ink700: "#1c1c2a",
  ink600: "#242433",

  border: "rgba(255,255,255,0.10)",
  borderStrong: "rgba(255,255,255,0.16)",

  // stone scale (inverted for the dark theme)
  text: "#f8f8fc",
  textDim: "#dedee8",
  muted: "#b0b0c0",
  faint: "#9a9aab",

  // brand: magenta splash + gradient toward splash orange
  brand: "#f4547f",
  brandLight: "#ff7a9e",
  brandSoft: "rgba(244,84,127,0.15)",
  brandGradient: ["#f4547f", "#ff7a9e", "#fdba74"] as const,
  paintGradient: paintColors,
  splashGradient: paintColors,
  bannerGradient: ["#151520", "#1c1c2a"] as const,

  cream: "#f7f0df",

  acidMagenta: acid.magenta,
  acidRed: acid.red,
  acidOrange: acid.orange,
  acidYellow: acid.yellow,
  acidLime: acid.lime,
  acidCyan: acid.cyan,
  acidBlue: acid.blue,
  acidViolet: acid.violet,

  danger: "#fda4af",
  success: "#6ee7b7",
  warning: "#fcd34d",

  // glass surfaces
  glass: "rgba(15,15,24,0.28)",
  glassStrong: "rgba(15,15,24,0.42)",
  glassHighlight: "rgba(255,255,255,0.12)",
};

// Category/tile gradients built from the logo's acid splashes.
export const tileGradients: readonly (readonly [string, string])[] = [
  [acid.magenta, acid.orange],
  [acid.cyan, acid.violet],
  [acid.yellow, acid.orange],
  [acid.lime, acid.cyan],
  [acid.violet, acid.magenta],
  [acid.orange, acid.yellow],
  [acid.cyan, acid.lime],
  [acid.magenta, acid.violet],
];

export const fonts = {
  light: "Vazirmatn_300Light",
  regular: "Vazirmatn_400Regular",
  medium: "Vazirmatn_500Medium",
  semi: "Vazirmatn_600SemiBold",
  bold: "Vazirmatn_700Bold",
  extra: "Vazirmatn_800ExtraBold",
  black: "Vazirmatn_900Black",
  // display face used by web headings (font-display)
  display: "Lalezar_400Regular",
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  glow: {
    shadowColor: colors.brand,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};
