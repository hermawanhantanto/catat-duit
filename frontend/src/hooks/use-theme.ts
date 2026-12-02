import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useThemeStore } from "@/store/theme.store";
import { Palette, type ThemeColors } from "@/theme/tokens";
import { type ThemePreference } from "@/utils/secure-storage";

export type ColorSchemeMode = "light" | "dark";

export interface AppTheme {
  readonly colors: ThemeColors;
  readonly scheme: ColorSchemeMode;
  readonly isDark: boolean;
  readonly preference: ThemePreference;
  readonly SetPreference: (preference: ThemePreference) => Promise<void>;
  readonly ToggleTheme: () => Promise<void>;
}

function ResolveColorScheme(
  preference: ThemePreference,
  systemScheme: string | null | undefined,
): ColorSchemeMode {
  if (preference === "light" || preference === "dark") {
    return preference;
  }

  return systemScheme === "dark" ? "dark" : "light";
}

export function useTheme() {
  const systemScheme = useColorScheme();
  const preference = useThemeStore((state) => state.preference);
  const scheme = ResolveColorScheme(preference, systemScheme);

  return Colors[scheme];
}

export function useAppTheme(): AppTheme {
  const systemScheme = useColorScheme();
  const preference = useThemeStore((state) => state.preference);
  const SetPreference = useThemeStore((state) => state.SetPreference);
  const scheme = ResolveColorScheme(preference, systemScheme);

  async function ToggleTheme(): Promise<void> {
    const nextScheme: ThemePreference = scheme === "dark" ? "light" : "dark";
    await SetPreference(nextScheme);
  }

  return {
    colors: Palette[scheme],
    scheme,
    isDark: scheme === "dark",
    preference,
    SetPreference,
    ToggleTheme,
  };
}
