import { useSyncExternalStore } from "react";
import { useColorScheme as useRNColorScheme } from "react-native";

function SubscribeHydration(): () => void {
  return () => {};
}

function GetClientHydratedSnapshot(): boolean {
  return true;
}

function GetServerHydratedSnapshot(): boolean {
  return false;
}

// WHY: Static web rendering defaults to light until client hydration resolves system preference
export function useColorScheme() {
  const hasHydrated = useSyncExternalStore(
    SubscribeHydration,
    GetClientHydratedSnapshot,
    GetServerHydratedSnapshot,
  );

  const colorScheme = useRNColorScheme();

  if (hasHydrated) {
    return colorScheme;
  }

  return "light";
}
