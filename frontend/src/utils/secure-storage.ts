import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import * as zod from "zod";

const AUTH_SESSION_STORAGE_KEY = "catatduit.auth.session.v1";
const THEME_PREFERENCE_STORAGE_KEY = "catatduit.theme.preference.v1";

export const themePreferenceSchema = zod.enum(["system", "light", "dark"]);
export type ThemePreference = zod.infer<typeof themePreferenceSchema>;

export const storedAuthUserSchema = zod.object({
  id: zod.string().min(1),
  email: zod.email(),
  name: zod.string().min(1),
  createdAt: zod.string().min(1),
});

export const storedAuthSessionSchema = zod.object({
  token: zod.string().min(1),
  user: storedAuthUserSchema,
});

export type StoredAuthUser = zod.infer<typeof storedAuthUserSchema>;
export type StoredAuthSession = zod.infer<typeof storedAuthSessionSchema>;

async function ReadRawItem(storageKey: string): Promise<string | null> {
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || !window.localStorage) {
      return null;
    }

    return window.localStorage.getItem(storageKey);
  }

  return SecureStore.getItemAsync(storageKey);
}

async function WriteRawItem(storageKey: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(storageKey, value);
    }
    return;
  }

  await SecureStore.setItemAsync(storageKey, value);
}

async function RemoveRawItem(storageKey: string): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(storageKey);
    }
    return;
  }

  await SecureStore.deleteItemAsync(storageKey);
}

export async function GetStoredAuthSession(): Promise<StoredAuthSession | null> {
  try {
    const rawValue = await ReadRawItem(AUTH_SESSION_STORAGE_KEY);
    if (!rawValue) {
      return null;
    }

    const parsedJson: unknown = JSON.parse(rawValue);
    const validation = storedAuthSessionSchema.safeParse(parsedJson);

    if (!validation.success) {
      await RemoveRawItem(AUTH_SESSION_STORAGE_KEY);
      return null;
    }

    return validation.data;
  } catch {
    return null;
  }
}

export async function SaveStoredAuthSession(session: StoredAuthSession): Promise<void> {
  await WriteRawItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export async function ClearStoredAuthSession(): Promise<void> {
  try {
    await RemoveRawItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    return;
  }
}

export async function GetStoredThemePreference(): Promise<ThemePreference> {
  try {
    const rawValue = await ReadRawItem(THEME_PREFERENCE_STORAGE_KEY);
    if (!rawValue) {
      return "system";
    }

    const validation = themePreferenceSchema.safeParse(rawValue);
    return validation.success ? validation.data : "system";
  } catch {
    return "system";
  }
}

export async function SaveStoredThemePreference(
  preference: ThemePreference,
): Promise<void> {
  try {
    await WriteRawItem(THEME_PREFERENCE_STORAGE_KEY, preference);
  } catch {
    return;
  }
}
