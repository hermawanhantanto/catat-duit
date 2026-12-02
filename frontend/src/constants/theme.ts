import "@/global.css";
import { Platform } from "react-native";
import { Palette } from "@/theme/tokens";

export const Colors = {
  light: {
    ...Palette.light,
    text: Palette.light.inkPrimary,
    background: Palette.light.canvas,
    backgroundElement: Palette.light.surfaceInset,
    backgroundSelected: Palette.light.surfaceHover,
    textSecondary: Palette.light.inkSecondary,
  },
  dark: {
    ...Palette.dark,
    text: Palette.dark.inkPrimary,
    background: Palette.dark.canvas,
    backgroundElement: Palette.dark.surfaceInset,
    backgroundSelected: Palette.dark.surfaceHover,
    textSecondary: Palette.dark.inkSecondary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: "Geist_400Regular",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "GeistMono_400Regular",
  },
  default: {
    sans: "Geist_400Regular",
    serif: "serif",
    rounded: "normal",
    mono: "GeistMono_400Regular",
  },
  web: {
    sans: "Geist_400Regular, system-ui, sans-serif",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "GeistMono_400Regular, var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
