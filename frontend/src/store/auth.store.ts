import { create } from "zustand";
import { useFinanceStore } from "@/store/finance.store";
import {
  ClearStoredAuthSession,
  GetStoredAuthSession,
  SaveStoredAuthSession,
  type StoredAuthSession,
  type StoredAuthUser,
} from "@/utils/secure-storage";

interface AuthStoreState {
  readonly user: StoredAuthUser | null;
  readonly token: string | null;
  readonly isAuthenticated: boolean;
  readonly isHydrated: boolean;
  readonly HydrateSession: () => Promise<void>;
  readonly SetSession: (session: StoredAuthSession) => Promise<void>;
  readonly SignOut: () => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>()((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isHydrated: false,

  HydrateSession: async () => {
    const storedSession = await GetStoredAuthSession();

    if (storedSession) {
      set({
        user: storedSession.user,
        token: storedSession.token,
        isAuthenticated: true,
        isHydrated: true,
      });
      return;
    }

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  },

  SetSession: async (session: StoredAuthSession) => {
    await SaveStoredAuthSession(session);

    set({
      user: session.user,
      token: session.token,
      isAuthenticated: true,
      isHydrated: true,
    });
  },

  SignOut: async () => {
    await ClearStoredAuthSession();
    useFinanceStore.getState().ResetFinanceState();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  },
}));
