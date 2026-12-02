import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
} from "@expo-google-fonts/geist";
import {
  GeistMono_400Regular,
  GeistMono_500Medium,
} from "@expo-google-fonts/geist-mono";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useThemeStore } from "@/store/theme.store";
import { Palette } from "@/theme/tokens";

void SplashScreen.preventAutoHideAsync();

const CATATDUIT_LIGHT_NAV_THEME = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Palette.light.accent,
    background: Palette.light.canvas,
    card: Palette.light.surface,
    text: Palette.light.inkPrimary,
    border: Palette.light.borderSubtle,
    notification: Palette.light.accent,
  },
};

const CATATDUIT_DARK_NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Palette.dark.accent,
    background: Palette.dark.canvas,
    card: Palette.dark.surface,
    text: Palette.dark.inkPrimary,
    border: Palette.dark.borderSubtle,
    notification: Palette.dark.accent,
  },
};

export default function RootLayout() {
  const { isDark, scheme, colors } = useAppTheme();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isAuthHydrated = useAuthStore((state) => state.isHydrated);
  const HydrateSession = useAuthStore((state) => state.HydrateSession);
  const isThemeHydrated = useThemeStore((state) => state.isHydrated);
  const HydrateTheme = useThemeStore((state) => state.HydrateTheme);

  const [areFontsLoaded, fontLoadError] = useFonts({
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    GeistMono_400Regular,
    GeistMono_500Medium,
  });

  useEffect(() => {
    void HydrateSession();
    void HydrateTheme();
  }, [HydrateSession, HydrateTheme]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.canvas).catch(() => undefined);

    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.style.colorScheme = scheme;
      document.body.style.backgroundColor = colors.canvas;
    }
  }, [colors.canvas, scheme]);

  const isAppReady =
    (areFontsLoaded || Boolean(fontLoadError)) && isAuthHydrated && isThemeHydrated;

  useEffect(() => {
    if (isAppReady) {
      void SplashScreen.hideAsync();
    }
  }, [isAppReady]);

  if (!isAppReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider value={isDark ? CATATDUIT_DARK_NAV_THEME : CATATDUIT_LIGHT_NAV_THEME}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Protected guard={isAuthenticated} redirectTo="/login">
            <Stack.Screen name="index" />
            <Stack.Screen name="wallets" />
            <Stack.Screen name="create-wallet" />
            <Stack.Screen name="sessions" />
            <Stack.Screen name="transactions" />
            <Stack.Screen name="add-transaction" />
          </Stack.Protected>

          <Stack.Protected guard={!isAuthenticated} redirectTo="/">
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
