import { type TextStyle } from "react-native";

export interface ThemeColors {
  readonly canvas: string;
  readonly surface: string;
  readonly surfaceInset: string;
  readonly surfaceHover: string;
  readonly surfaceFrosted: string;
  readonly inkPrimary: string;
  readonly inkSecondary: string;
  readonly inkMuted: string;
  readonly inkPlaceholder: string;
  readonly onPrimary: string;
  readonly borderSubtle: string;
  readonly borderStrong: string;
  readonly accent: string;
  readonly accentDeep: string;
  readonly accentSoft: string;
  readonly accentBorder: string;
  readonly onAccent: string;
  readonly danger: string;
  readonly dangerSoft: string;
  readonly dangerBorder: string;
  readonly toastAction: string;
}

export const Palette: { readonly light: ThemeColors; readonly dark: ThemeColors } = {
  light: {
    canvas: "#f8f8f9",
    surface: "#fdfdfe",
    surfaceInset: "#f1f1f4",
    surfaceHover: "#eaeaee",
    surfaceFrosted: "rgba(248, 248, 249, 0.84)",
    inkPrimary: "#141416",
    inkSecondary: "#52525b",
    inkMuted: "#666670",
    inkPlaceholder: "#6b6b75",
    onPrimary: "#fafafb",
    borderSubtle: "rgba(20, 20, 22, 0.08)",
    borderStrong: "rgba(20, 20, 22, 0.16)",
    accent: "#087f5b",
    accentDeep: "#06694b",
    accentSoft: "rgba(8, 127, 91, 0.10)",
    accentBorder: "rgba(8, 127, 91, 0.24)",
    onAccent: "#fafafb",
    danger: "#c92a2a",
    dangerSoft: "rgba(201, 42, 42, 0.09)",
    dangerBorder: "rgba(201, 42, 42, 0.24)",
    toastAction: "#4ade80",
  },
  dark: {
    canvas: "#0c0c0e",
    surface: "#151518",
    surfaceInset: "#1d1d21",
    surfaceHover: "#25252b",
    surfaceFrosted: "rgba(12, 12, 14, 0.82)",
    inkPrimary: "#f4f4f6",
    inkSecondary: "#a1a1aa",
    inkMuted: "#8f8f9b",
    inkPlaceholder: "#8a8a96",
    onPrimary: "#111113",
    borderSubtle: "rgba(255, 255, 255, 0.09)",
    borderStrong: "rgba(255, 255, 255, 0.18)",
    accent: "#22c58b",
    accentDeep: "#34d399",
    accentSoft: "rgba(34, 197, 139, 0.14)",
    accentBorder: "rgba(34, 197, 139, 0.30)",
    onAccent: "#111113",
    danger: "#f87171",
    dangerSoft: "rgba(248, 113, 113, 0.14)",
    dangerBorder: "rgba(248, 113, 113, 0.30)",
    toastAction: "#08744f",
  },
};

export const FontFamilies = {
  regular: "Geist_400Regular",
  medium: "Geist_500Medium",
  semiBold: "Geist_600SemiBold",
  monoRegular: "GeistMono_400Regular",
  monoMedium: "GeistMono_500Medium",
} as const;

export const Radius = {
  control: 10,
  card: 14,
  sheet: 20,
  pill: 9999,
} as const;

export const Space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  touchMin: 44,
} as const;

export const Motion = {
  fastMs: 140,
  baseMs: 220,
  slowMs: 360,
  pressScale: 0.97,
} as const;

// WHY: Weight-specific bundled font families avoid Android synthetic bold fallback
export const Typography: Record<string, TextStyle> = {
  balanceHero: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 32,
    lineHeight: 35,
    letterSpacing: -0.96,
    fontVariant: ["tabular-nums"],
  },
  screenTitle: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.84,
  },
  summaryTotal: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 26,
    lineHeight: 29,
    letterSpacing: -0.78,
    fontVariant: ["tabular-nums"],
  },
  headingMd: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.66,
  },
  navTitle: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.32,
  },
  bodyMd: {
    fontFamily: FontFamilies.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodyMdMedium: {
    fontFamily: FontFamilies.medium,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.15,
  },
  bodyMdStrong: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.22,
  },
  amountRow: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  bodySm: {
    fontFamily: FontFamilies.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodySmMedium: {
    fontFamily: FontFamilies.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  label: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  caption: {
    fontFamily: FontFamilies.regular,
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0,
  },
  metaMono: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11.5,
    lineHeight: 16,
    letterSpacing: 0,
  },
  badgeMicro: {
    fontFamily: FontFamilies.medium,
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0,
  },
};
