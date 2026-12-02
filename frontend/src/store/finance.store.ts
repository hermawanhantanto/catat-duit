import { create } from "zustand";
import {
  FetchChatSessions,
  type ChatSessionItem,
  type ListChatSessionsResult,
} from "@/api/chat.api";
import { ApiRequestError } from "@/api/client";
import { type SerializedTransaction } from "@/api/transaction.api";
import { FetchUserWallets, type WalletItem } from "@/api/wallet.api";

interface FinanceStoreState {
  readonly wallets: readonly WalletItem[];
  readonly activeWalletId: string | null;
  readonly sessions: readonly ChatSessionItem[];
  readonly sessionsNextCursor: string | null;
  readonly sessionsHasMore: boolean;
  readonly activeSessionId: string | null;
  readonly isBalanceMasked: boolean;
  readonly isBootstrapping: boolean;
  readonly isBootstrapped: boolean;
  readonly bootstrapStepIndex: number;
  readonly bootstrapError: string | null;
  readonly editingLedgerTransaction: SerializedTransaction | null;
  readonly ledgerRevision: number;
  readonly BootstrapUserData: (
    userId: string,
    token: string,
  ) => Promise<{ readonly unauthorized: boolean }>;
  readonly RefreshWallets: (userId: string, token: string) => Promise<void>;
  readonly AddCreatedWallet: (wallet: WalletItem) => void;
  readonly RemoveWallet: (walletId: string, promotedDefaultWalletId: string | null) => void;
  readonly SelectActiveWallet: (walletId: string) => void;
  readonly UpdateWalletBalance: (walletId: string, nextBalance: number) => void;
  readonly ToggleBalanceMask: () => void;
  readonly SetSessionsResult: (result: ListChatSessionsResult, append?: boolean) => void;
  readonly UpsertSession: (session: ChatSessionItem) => void;
  readonly RemoveSession: (sessionId: string) => void;
  readonly SelectActiveSession: (session: ChatSessionItem) => void;
  readonly StartNewChatSession: () => void;
  readonly SetEditingLedgerTransaction: (transaction: SerializedTransaction | null) => void;
  readonly BumpLedgerRevision: () => void;
  readonly ResetFinanceState: () => void;
}

function PickDefaultWalletId(
  wallets: readonly WalletItem[],
  currentWalletId: string | null,
): string | null {
  if (wallets.length === 0) {
    return null;
  }

  if (currentWalletId && wallets.some((wallet) => wallet.id === currentWalletId)) {
    return currentWalletId;
  }

  const defaultWallet = wallets.find((wallet) => wallet.isDefault);
  return defaultWallet ? defaultWallet.id : wallets[0].id;
}

function PickLatestSessionForWallet(
  sessions: readonly ChatSessionItem[],
  walletId: string | null,
): string | null {
  if (!walletId) {
    return null;
  }

  const matchingSession = sessions.find((session) => session.walletId === walletId);
  return matchingSession ? matchingSession.id : null;
}

export const useFinanceStore = create<FinanceStoreState>()((set, get) => ({
  wallets: [],
  activeWalletId: null,
  sessions: [],
  sessionsNextCursor: null,
  sessionsHasMore: false,
  activeSessionId: null,
  isBalanceMasked: false,
  isBootstrapping: false,
  isBootstrapped: false,
  bootstrapStepIndex: 0,
  bootstrapError: null,
  editingLedgerTransaction: null,
  ledgerRevision: 0,

  BootstrapUserData: async (userId: string, token: string) => {
    set({
      isBootstrapping: true,
      bootstrapStepIndex: 0,
      bootstrapError: null,
    });

    try {
      set({ bootstrapStepIndex: 1 });
      const wallets = await FetchUserWallets(userId, token);

      set({
        wallets,
        bootstrapStepIndex: 2,
      });

      const sessionsResult = await FetchChatSessions({
        token,
        limit: 30,
      });

      const resolvedWalletId = PickDefaultWalletId(wallets, get().activeWalletId);
      const currentSessionId = get().activeSessionId;
      const hasValidCurrentSession =
        currentSessionId !== null &&
        sessionsResult.sessions.some(
          (session) => session.id === currentSessionId && session.walletId === resolvedWalletId,
        );

      const resolvedSessionId = hasValidCurrentSession
        ? currentSessionId
        : PickLatestSessionForWallet(sessionsResult.sessions, resolvedWalletId);

      set({
        wallets,
        activeWalletId: resolvedWalletId,
        sessions: sessionsResult.sessions,
        sessionsNextCursor: sessionsResult.nextCursor,
        sessionsHasMore: sessionsResult.hasMore,
        activeSessionId: resolvedSessionId,
        isBootstrapping: false,
        isBootstrapped: true,
        bootstrapStepIndex: 2,
        bootstrapError: null,
      });

      return { unauthorized: false };
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        set({
          isBootstrapping: false,
          isBootstrapped: false,
          bootstrapError: null,
        });
        return { unauthorized: true };
      }

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to sync your wallets right now.";

      set({
        isBootstrapping: false,
        isBootstrapped: false,
        bootstrapError: errorMessage,
      });

      return { unauthorized: false };
    }
  },

  RefreshWallets: async (userId: string, token: string) => {
    const wallets = await FetchUserWallets(userId, token);
    const resolvedWalletId = PickDefaultWalletId(wallets, get().activeWalletId);

    set({
      wallets,
      activeWalletId: resolvedWalletId,
    });
  },

  AddCreatedWallet: (createdWallet: WalletItem) => {
    set((state) => {
      const normalizedExisting = createdWallet.isDefault
        ? state.wallets.map((wallet) => ({ ...wallet, isDefault: false }))
        : [...state.wallets];

      const nextWallets = [createdWallet, ...normalizedExisting];

      return {
        wallets: nextWallets,
        activeWalletId: createdWallet.id,
        activeSessionId: null,
      };
    });
  },

  RemoveWallet: (walletId: string, promotedDefaultWalletId: string | null) => {
    set((state) => {
      const remainingWallets = state.wallets
        .filter((wallet) => wallet.id !== walletId)
        .map((wallet) =>
          promotedDefaultWalletId && wallet.id === promotedDefaultWalletId
            ? { ...wallet, isDefault: true }
            : wallet,
        );
      const remainingSessions = state.sessions.filter(
        (session) => session.walletId !== walletId,
      );

      const wasActiveWallet = state.activeWalletId === walletId;
      const nextActiveWalletId = wasActiveWallet
        ? PickDefaultWalletId(remainingWallets, promotedDefaultWalletId)
        : state.activeWalletId;
      const nextActiveSessionId =
        wasActiveWallet ||
        !remainingSessions.some((session) => session.id === state.activeSessionId)
          ? PickLatestSessionForWallet(remainingSessions, nextActiveWalletId)
          : state.activeSessionId;

      return {
        wallets: remainingWallets,
        sessions: remainingSessions,
        activeWalletId: nextActiveWalletId,
        activeSessionId: nextActiveSessionId,
        ledgerRevision: state.ledgerRevision + 1,
      };
    });
  },

  SelectActiveWallet: (walletId: string) => {
    set((state) => {
      const nextSessionId = PickLatestSessionForWallet(state.sessions, walletId);
      return {
        activeWalletId: walletId,
        activeSessionId: nextSessionId,
      };
    });
  },

  UpdateWalletBalance: (walletId: string, nextBalance: number) => {
    set((state) => ({
      wallets: state.wallets.map((wallet) =>
        wallet.id === walletId ? { ...wallet, balance: nextBalance } : wallet,
      ),
    }));
  },

  ToggleBalanceMask: () => {
    set((state) => ({
      isBalanceMasked: !state.isBalanceMasked,
    }));
  },

  SetSessionsResult: (result: ListChatSessionsResult, append = false) => {
    set((state) => {
      if (!append) {
        return {
          sessions: result.sessions,
          sessionsNextCursor: result.nextCursor,
          sessionsHasMore: result.hasMore,
        };
      }

      const existingIds = new Set(state.sessions.map((session) => session.id));
      const uniqueIncoming = result.sessions.filter((session) => !existingIds.has(session.id));

      return {
        sessions: [...state.sessions, ...uniqueIncoming],
        sessionsNextCursor: result.nextCursor,
        sessionsHasMore: result.hasMore,
      };
    });
  },

  UpsertSession: (updatedSession: ChatSessionItem) => {
    set((state) => {
      const remaining = state.sessions.filter((session) => session.id !== updatedSession.id);
      return {
        sessions: [updatedSession, ...remaining],
        activeSessionId: updatedSession.id,
        activeWalletId: updatedSession.walletId,
      };
    });
  },

  RemoveSession: (sessionId: string) => {
    set((state) => ({
      sessions: state.sessions.filter((session) => session.id !== sessionId),
      activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId,
    }));
  },

  SelectActiveSession: (session: ChatSessionItem) => {
    set({
      activeSessionId: session.id,
      activeWalletId: session.walletId,
    });
  },

  StartNewChatSession: () => {
    set({
      activeSessionId: null,
    });
  },

  SetEditingLedgerTransaction: (transaction: SerializedTransaction | null) => {
    set({
      editingLedgerTransaction: transaction,
    });
  },

  BumpLedgerRevision: () => {
    set((state) => ({
      ledgerRevision: state.ledgerRevision + 1,
    }));
  },

  ResetFinanceState: () => {
    set({
      wallets: [],
      activeWalletId: null,
      sessions: [],
      sessionsNextCursor: null,
      sessionsHasMore: false,
      activeSessionId: null,
      isBalanceMasked: false,
      isBootstrapping: false,
      isBootstrapped: false,
      bootstrapStepIndex: 0,
      bootstrapError: null,
      editingLedgerTransaction: null,
      ledgerRevision: 0,
    });
  },
}));
