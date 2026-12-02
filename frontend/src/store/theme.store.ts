import { create } from "zustand";
import {
  GetStoredThemePreference,
  SaveStoredThemePreference,
  type ThemePreference,
} from "@/utils/secure-storage";

interface ThemeStoreState {
  readonly preference: ThemePreference;
  readonly isHydrated: boolean;
  readonly HydrateTheme: () => Promise<void>;
  readonly SetPreference: (preference: ThemePreference) => Promise<void>;
}

export const useThemeStore = create<ThemeStoreState>()((set) => ({
  preference: "system",
  isHydrated: false,

  HydrateTheme: async () => {
    const storedPreference = await GetStoredThemePreference();
    set({
      preference: storedPreference,
      isHydrated: true,
    });
  },

  SetPreference: async (preference: ThemePreference) => {
    set({ preference });
    await SaveStoredThemePreference(preference);
  },
}));
