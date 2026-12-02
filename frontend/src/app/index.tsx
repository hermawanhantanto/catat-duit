import { Image } from "expo-image";
import { router } from "expo-router";
import {
  ArrowUpIcon,
  CameraIcon,
  CaretDownIcon,
  NotePencilIcon,
  PlusIcon,
  ReceiptIcon,
  SidebarSimpleIcon,
  StopIcon,
  WifiSlashIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FetchChatMessages,
  StreamChatMessageRequest,
  type ChatMessageItem,
} from "@/api/chat.api";
import { ApiRequestError } from "@/api/client";
import {
  DeleteTransactionRequest,
  RestoreTransactionRequest,
  UpdateTransactionRequest,
  type PatchTransactionPayload,
  type SerializedTransaction,
} from "@/api/transaction.api";
import {
  AssistantMessageView,
  AssistantThinkingView,
} from "@/components/chat/AssistantMessageView";
import { EditTransactionSheet } from "@/components/chat/EditTransactionSheet";
import { InvoiceSourceSheet } from "@/components/chat/InvoiceSourceSheet";
import { LoadingSyncView } from "@/components/LoadingSyncView";
import { BrandMark } from "@/components/ui/BrandMark";
import { PrimaryButton } from "@/components/ui/Button";
import { IconButton44, ScreenHeader } from "@/components/ui/ScreenHeader";
import { ToastBanner } from "@/components/ui/ToastBanner";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useFinanceStore } from "@/store/finance.store";
import { FontFamilies, Radius, Space, Typography } from "@/theme/tokens";
import {
  FormatDateDivider,
  FormatIdr,
  FormatLocalIsoDatetime,
  FormatMessageTime,
} from "@/utils/format";
import {
  TriggerLightImpact,
  TriggerSuccessNotification,
  TriggerWarningNotification,
} from "@/utils/haptics";
import {
  ParseInvoiceMessageContent,
  PickInvoiceImage,
  type InvoiceImageSource,
  type PreparedInvoiceImage,
} from "@/utils/invoice-image";

const STARTER_PROMPTS = [
  "Beli kopi susu 25rb",
  "Gajian 10jt hari ini",
  "Makan siang 32rb",
  "Pengeluaran minggu ini berapa?",
] as const;

const TOAST_DURATION_MS = 3200;
const TOAST_UNDO_DURATION_MS = 5500;

interface ToastState {
  readonly message: string;
  readonly actionLabel?: string;
  readonly onActionPress?: () => void;
}

interface ShowToastOptions {
  readonly actionLabel?: string;
  readonly onActionPress?: () => void;
  readonly durationMs?: number;
}

interface FailedRetryPayload {
  readonly content: string;
  readonly image: PreparedInvoiceImage | null;
}

function PatchTransactionInMessages(
  messages: readonly ChatMessageItem[],
  updatedTransaction: SerializedTransaction,
): readonly ChatMessageItem[] {
  return messages.map((message) => {
    const queryResult = message.queryResult;
    if (!queryResult) {
      return message;
    }

    let didChange = false;

    const nextTransactions = queryResult.transactions?.map((item) => {
      if (item.id !== updatedTransaction.id) {
        return item;
      }
      didChange = true;
      return updatedTransaction;
    });

    const nextSummary = queryResult.summary
      ? {
          ...queryResult.summary,
          transactions: queryResult.summary.transactions.map((item) => {
            if (item.id !== updatedTransaction.id) {
              return item;
            }
            didChange = true;
            return updatedTransaction;
          }),
        }
      : undefined;

    if (!didChange) {
      return message;
    }

    return {
      ...message,
      queryResult: {
        ...queryResult,
        ...(nextTransactions ? { transactions: nextTransactions } : {}),
        ...(nextSummary ? { summary: nextSummary } : {}),
      },
    };
  });
}

function SetTransactionsDeletedInMessages(
  messages: readonly ChatMessageItem[],
  transactionIds: readonly string[],
  isDeleted: boolean,
): readonly ChatMessageItem[] {
  if (transactionIds.length === 0) {
    return messages;
  }

  const targetIds = new Set(transactionIds);

  return messages.map((message) => {
    const queryResult = message.queryResult;
    if (!queryResult) {
      return message;
    }

    let didChange = false;

    const nextTransactions = queryResult.transactions?.map((item) => {
      if (!targetIds.has(item.id) || item.isDeleted === isDeleted) {
        return item;
      }
      didChange = true;
      return { ...item, isDeleted };
    });

    const nextSummary = queryResult.summary
      ? {
          ...queryResult.summary,
          transactions: queryResult.summary.transactions.map((item) => {
            if (!targetIds.has(item.id) || item.isDeleted === isDeleted) {
              return item;
            }
            didChange = true;
            return { ...item, isDeleted };
          }),
        }
      : undefined;

    if (!didChange) {
      return message;
    }

    return {
      ...message,
      queryResult: {
        ...queryResult,
        ...(nextTransactions ? { transactions: nextTransactions } : {}),
        ...(nextSummary ? { summary: nextSummary } : {}),
      },
    };
  });
}

const BOTTOM_STICK_THRESHOLD_PX = 80;
const SCROLL_UP_DETECT_PX = 12;

interface StreamingProgressState {
  readonly statusLabel: string;
  readonly text: string;
}

type StreamEntry =
  | { readonly kind: "divider"; readonly id: string; readonly label: string }
  | { readonly kind: "message"; readonly id: string; readonly message: ChatMessageItem }
  | { readonly kind: "thinking"; readonly id: string; readonly statusLabel: string }
  | { readonly kind: "streaming"; readonly id: string; readonly content: string };

function BuildStreamEntries(
  messages: readonly ChatMessageItem[],
  streamingState: StreamingProgressState | null,
): readonly StreamEntry[] {
  const entries: StreamEntry[] = [];
  let lastDividerLabel = "";

  for (const message of messages) {
    const dividerLabel = FormatDateDivider(message.createdAt);
    if (dividerLabel !== lastDividerLabel) {
      entries.push({
        kind: "divider",
        id: `divider-${dividerLabel}`,
        label: dividerLabel,
      });
      lastDividerLabel = dividerLabel;
    }

    entries.push({
      kind: "message",
      id: message.id,
      message,
    });
  }

  if (streamingState !== null) {
    if (streamingState.text.length > 0) {
      entries.push({
        kind: "streaming",
        id: "assistant-streaming",
        content: streamingState.text,
      });
    } else {
      entries.push({
        kind: "thinking",
        id: "assistant-thinking",
        statusLabel: streamingState.statusLabel,
      });
    }
  }

  return entries;
}

export default function HomeChatScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const SignOut = useAuthStore((state) => state.SignOut);

  const wallets = useFinanceStore((state) => state.wallets);
  const activeWalletId = useFinanceStore((state) => state.activeWalletId);
  const activeSessionId = useFinanceStore((state) => state.activeSessionId);
  const isBalanceMasked = useFinanceStore((state) => state.isBalanceMasked);
  const isBootstrapped = useFinanceStore((state) => state.isBootstrapped);
  const isBootstrapping = useFinanceStore((state) => state.isBootstrapping);
  const bootstrapStepIndex = useFinanceStore((state) => state.bootstrapStepIndex);
  const bootstrapError = useFinanceStore((state) => state.bootstrapError);
  const BootstrapUserData = useFinanceStore((state) => state.BootstrapUserData);
  const UpdateWalletBalance = useFinanceStore((state) => state.UpdateWalletBalance);
  const UpsertSession = useFinanceStore((state) => state.UpsertSession);
  const StartNewChatSession = useFinanceStore((state) => state.StartNewChatSession);
  const BumpLedgerRevision = useFinanceStore((state) => state.BumpLedgerRevision);

  const activeWallet = useMemo(
    () => wallets.find((wallet) => wallet.id === activeWalletId) ?? wallets[0] ?? null,
    [activeWalletId, wallets],
  );

  const [messagesState, setMessagesState] = useState<{
    readonly sessionId: string | null;
    readonly items: readonly ChatMessageItem[];
    readonly nextCursor: string | null;
    readonly hasMore: boolean;
  }>({
    sessionId: null,
    items: [],
    nextCursor: null,
    hasMore: false,
  });
  const [isLoadingEarlier, setIsLoadingEarlier] = useState(false);
  const [streamingState, setStreamingState] = useState<StreamingProgressState | null>(null);
  const [draftText, setDraftText] = useState("");
  const [pendingInvoiceImage, setPendingInvoiceImage] = useState<PreparedInvoiceImage | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isSourceSheetOpen, setIsSourceSheetOpen] = useState(false);
  const [failedRetryPayload, setFailedRetryPayload] = useState<FailedRetryPayload | null>(null);
  const [failedRetryReason, setFailedRetryReason] = useState<string | null>(null);
  const [toastState, setToastState] = useState<ToastState | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<SerializedTransaction | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deletingTransactionId, setDeletingTransactionId] = useState<string | null>(null);

  const listRef = useRef<FlatList<StreamEntry> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const streamAbortControllerRef = useRef<AbortController | null>(null);
  const shouldStickToBottomRef = useRef<boolean>(true);
  const lastScrollOffsetYRef = useRef<number>(0);
  const lastContentHeightRef = useRef<number>(0);
  const viewportHeightRef = useRef<number>(0);

  const isSending = streamingState !== null;

  const ScrollListToBottom = useCallback((animated: boolean): void => {
    const measuredHeight = lastContentHeightRef.current;
    const viewportHeight = viewportHeightRef.current;
    if (measuredHeight > 0 && viewportHeight > 0) {
      const targetOffset = Math.max(0, measuredHeight - viewportHeight);
      listRef.current?.scrollToOffset({ offset: targetOffset, animated });
      return;
    }

    listRef.current?.scrollToEnd({ animated });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      streamAbortControllerRef.current?.abort();
    };
  }, []);

  const DismissToast = useCallback((): void => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastState(null);
  }, []);

  const ShowToast = useCallback((message: string, options?: ShowToastOptions): void => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    setToastState({
      message,
      actionLabel: options?.actionLabel,
      onActionPress: options?.onActionPress,
    });

    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
      toastTimerRef.current = null;
    }, options?.durationMs ?? TOAST_DURATION_MS);
  }, []);

  const RunBootstrap = useCallback(async (): Promise<void> => {
    if (!user || !token) {
      return;
    }

    const result = await BootstrapUserData(user.id, token);
    if (result.unauthorized) {
      await SignOut();
    }
  }, [BootstrapUserData, SignOut, token, user]);

  useEffect(() => {
    if (!isBootstrapped && !isBootstrapping && !bootstrapError && user && token) {
      void RunBootstrap();
    }
  }, [RunBootstrap, bootstrapError, isBootstrapped, isBootstrapping, token, user]);

  const isSessionAlreadyLoaded =
    activeSessionId !== null && messagesState.sessionId === activeSessionId;

  useEffect(() => {
    if (!isBootstrapped || !token || !activeSessionId || isSessionAlreadyLoaded) {
      return;
    }

    let isCancelled = false;

    async function LoadSessionHistory(): Promise<void> {
      if (!token || !activeSessionId) {
        return;
      }

      try {
        const result = await FetchChatMessages({
          token,
          sessionId: activeSessionId,
          limit: 30,
        });

        if (isCancelled) {
          return;
        }

        // WHY: Backend returns messages newest-first for cursor pagination; reverse for chronological display
        const chronological = [...result.messages].reverse();
        shouldStickToBottomRef.current = true;
        lastScrollOffsetYRef.current = 0;
        lastContentHeightRef.current = 0;
        setMessagesState({
          sessionId: activeSessionId,
          items: chronological,
          nextCursor: result.nextCursor,
          hasMore: result.hasMore,
        });
      } catch (error: unknown) {
        if (isCancelled) {
          return;
        }

        if (error instanceof ApiRequestError && error.statusCode === 401) {
          await SignOut();
          return;
        }

        if (error instanceof ApiRequestError && error.statusCode === 404) {
          StartNewChatSession();
          return;
        }

        setMessagesState({
          sessionId: activeSessionId,
          items: [],
          nextCursor: null,
          hasMore: false,
        });

        const errorText =
          error instanceof Error ? error.message : "Unable to load chat messages.";
        ShowToast(errorText);
      }
    }

    void LoadSessionHistory();

    return () => {
      isCancelled = true;
    };
  }, [
    ShowToast,
    SignOut,
    StartNewChatSession,
    activeSessionId,
    isBootstrapped,
    isSessionAlreadyLoaded,
    token,
  ]);

  const isLoadingMessages = activeSessionId !== null && !isSessionAlreadyLoaded;
  const visibleMessages =
    activeSessionId === null
      ? messagesState.sessionId === null
        ? messagesState.items
        : []
      : isSessionAlreadyLoaded
        ? messagesState.items
        : [];
  const messagesNextCursor = isSessionAlreadyLoaded ? messagesState.nextCursor : null;
  const messagesHasMore = isSessionAlreadyLoaded ? messagesState.hasMore : false;

  async function HandleLoadEarlierMessages(): Promise<void> {
    if (!token || !activeSessionId || !messagesNextCursor || isLoadingEarlier) {
      return;
    }

    shouldStickToBottomRef.current = false;
    setIsLoadingEarlier(true);
    try {
      const result = await FetchChatMessages({
        token,
        sessionId: activeSessionId,
        cursor: messagesNextCursor,
        limit: 30,
      });

      const olderChronological = [...result.messages].reverse();
      setMessagesState((current) => {
        if (current.sessionId !== activeSessionId) {
          return current;
        }

        const existingIds = new Set(current.items.map((item) => item.id));
        const uniqueOlder = olderChronological.filter((item) => !existingIds.has(item.id));
        return {
          sessionId: current.sessionId,
          items: [...uniqueOlder, ...current.items],
          nextCursor: result.nextCursor,
          hasMore: result.hasMore,
        };
      });
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      ShowToast("Unable to load earlier messages.");
    } finally {
      setIsLoadingEarlier(false);
    }
  }

  function HandleStopStreaming(): void {
    void TriggerLightImpact();
    streamAbortControllerRef.current?.abort();
  }

  function HandleOpenInvoicePicker(): void {
    if (isSending || isPreparingImage) {
      return;
    }

    void TriggerLightImpact();
    setIsSourceSheetOpen(true);
  }

  async function HandleSelectInvoiceSource(source: InvoiceImageSource): Promise<void> {
    setIsSourceSheetOpen(false);
    if (isSending || isPreparingImage) {
      return;
    }

    setIsPreparingImage(true);
    try {
      const prepared = await PickInvoiceImage(source);
      if (!prepared) {
        return;
      }

      void TriggerLightImpact();
      setPendingInvoiceImage(prepared);
      setFailedRetryPayload(null);
      setFailedRetryReason(null);
    } catch (error: unknown) {
      void TriggerWarningNotification();
      const message =
        error instanceof Error ? error.message : "Unable to load invoice image.";
      ShowToast(message);
    } finally {
      setIsPreparingImage(false);
    }
  }

  function HandleRemovePendingInvoice(): void {
    void TriggerLightImpact();
    setPendingInvoiceImage(null);
  }

  async function SubmitMessageContent(
    rawContent: string,
    overrideImage?: PreparedInvoiceImage | null,
  ): Promise<void> {
    const trimmed = rawContent.trim();
    const attachedImage =
      overrideImage !== undefined ? overrideImage : pendingInvoiceImage;

    if ((!trimmed && !attachedImage) || !token || !activeWallet || isSending || isPreparingImage) {
      return;
    }

    void TriggerLightImpact();
    shouldStickToBottomRef.current = true;
    setDraftText("");
    setPendingInvoiceImage(null);
    setFailedRetryPayload(null);
    setFailedRetryReason(null);
    setStreamingState({
      statusLabel: attachedImage ? "Reading invoice..." : "Thinking...",
      text: "",
    });

    const abortController = new AbortController();
    streamAbortControllerRef.current = abortController;

    const optimisticContent = attachedImage
      ? trimmed.length > 0
        ? `[Invoice] ${trimmed}`
        : "[Invoice]"
      : trimmed;

    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticMessage: ChatMessageItem = {
      id: optimisticId,
      sessionId: activeSessionId ?? "pending-session",
      role: "USER",
      inputMode: "TEXT",
      content: optimisticContent,
      createdAt: new Date().toISOString(),
    };

    const targetSessionBeforeSend = activeSessionId;
    setMessagesState((previous) => ({
      sessionId: targetSessionBeforeSend,
      items:
        previous.sessionId === targetSessionBeforeSend
          ? [...previous.items, optimisticMessage]
          : [optimisticMessage],
      nextCursor:
        previous.sessionId === targetSessionBeforeSend ? previous.nextCursor : null,
      hasMore: previous.sessionId === targetSessionBeforeSend ? previous.hasMore : false,
    }));

    requestAnimationFrame(() => {
      if (shouldStickToBottomRef.current) {
        ScrollListToBottom(false);
      }
    });

    try {
      const result = await StreamChatMessageRequest({
        token,
        sessionId: activeSessionId ?? undefined,
        walletId: activeSessionId ? undefined : activeWallet.id,
        content: trimmed,
        image: attachedImage
          ? {
              base64: attachedImage.base64,
              mediaType: attachedImage.mediaType,
            }
          : undefined,
        clientDatetime: FormatLocalIsoDatetime(),
        signal: abortController.signal,
        onStatus: (label) => {
          setStreamingState((current) =>
            current ? { ...current, statusLabel: label } : { statusLabel: label, text: "" },
          );
        },
        onTextDelta: (deltaText) => {
          setStreamingState((current) => ({
            statusLabel: current?.statusLabel ?? "Responding...",
            text: `${current?.text ?? ""}${deltaText}`,
          }));
        },
      });

      if (!result) {
        setMessagesState((previous) => ({
          ...previous,
          items: previous.items.filter((item) => item.id !== optimisticId),
        }));
        setDraftText(trimmed);
        setPendingInvoiceImage(attachedImage);
        ShowToast("Generation stopped.");
        return;
      }

      setMessagesState((previous) => {
        const baseItems =
          previous.sessionId === targetSessionBeforeSend ? previous.items : [];
        let syncedPrevious = baseItems.filter((item) => item.id !== optimisticId);

        const assistantArtifacts = result.assistantMessage.queryResult;
        if (assistantArtifacts?.deletedTransactionIds?.length) {
          syncedPrevious = [
            ...SetTransactionsDeletedInMessages(
              syncedPrevious,
              assistantArtifacts.deletedTransactionIds,
              true,
            ),
          ];
        }
        if (assistantArtifacts?.transactions?.length) {
          for (const touchedTransaction of assistantArtifacts.transactions) {
            syncedPrevious = [
              ...PatchTransactionInMessages(syncedPrevious, touchedTransaction),
            ];
          }
        }

        return {
          sessionId: result.session.id,
          items: [...syncedPrevious, result.userMessage, result.assistantMessage],
          nextCursor: previous.nextCursor,
          hasMore: previous.hasMore,
        };
      });

      shouldStickToBottomRef.current = true;
      UpdateWalletBalance(result.session.walletId, result.walletBalance);
      UpsertSession(result.session);
      if (
        result.assistantMessage.queryResult?.transactions?.length ||
        result.assistantMessage.queryResult?.deletedTransactionIds?.length
      ) {
        BumpLedgerRevision();
      }
      void TriggerSuccessNotification();

      requestAnimationFrame(() => {
        if (shouldStickToBottomRef.current) {
          ScrollListToBottom(false);
        }
      });
    } catch (error: unknown) {
      void TriggerWarningNotification();
      setMessagesState((previous) => ({
        ...previous,
        items: previous.items.filter((item) => item.id !== optimisticId),
      }));

      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      setDraftText(trimmed);
      setPendingInvoiceImage(attachedImage);
      setFailedRetryPayload({ content: trimmed, image: attachedImage });
      setFailedRetryReason(
        error instanceof Error
          ? error.message
          : "No connection. Draft preserved.",
      );
    } finally {
      if (streamAbortControllerRef.current === abortController) {
        streamAbortControllerRef.current = null;
      }
      setStreamingState(null);
    }
  }

  function HandleEditTransaction(transaction: SerializedTransaction): void {
    setEditError(null);
    setEditingTransaction(transaction);
  }

  async function HandleSaveTransactionEdit(
    transactionId: string,
    patch: PatchTransactionPayload,
  ): Promise<void> {
    if (!token || isSavingEdit) {
      return;
    }

    setIsSavingEdit(true);
    setEditError(null);

    try {
      const result = await UpdateTransactionRequest(token, transactionId, patch);
      setMessagesState((previous) => ({
        ...previous,
        items: PatchTransactionInMessages(previous.items, result.transaction),
      }));
      UpdateWalletBalance(result.transaction.walletId, result.walletBalance);
      setEditingTransaction(null);
      void TriggerSuccessNotification();
      ShowToast("Transaction updated.");
    } catch (error: unknown) {
      void TriggerWarningNotification();
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        setEditingTransaction(null);
        await SignOut();
        return;
      }

      setEditError(
        error instanceof Error ? error.message : "Unable to update transaction.",
      );
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function HandleRestoreTransaction(transactionId: string): Promise<void> {
    if (!token) {
      return;
    }

    DismissToast();

    try {
      const result = await RestoreTransactionRequest(token, transactionId);
      setMessagesState((previous) => ({
        ...previous,
        items: PatchTransactionInMessages(previous.items, result.transaction),
      }));
      UpdateWalletBalance(result.transaction.walletId, result.walletBalance);
      void TriggerSuccessNotification();
      ShowToast("Transaction restored.");
    } catch (error: unknown) {
      void TriggerWarningNotification();
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      ShowToast(
        error instanceof Error ? error.message : "Unable to restore transaction.",
      );
    }
  }

  async function HandleDeleteTransaction(transaction: SerializedTransaction): Promise<void> {
    if (!token || deletingTransactionId !== null) {
      return;
    }

    setDeletingTransactionId(transaction.id);

    try {
      const result = await DeleteTransactionRequest(token, transaction.id);
      setMessagesState((previous) => ({
        ...previous,
        items: SetTransactionsDeletedInMessages(previous.items, [transaction.id], true),
      }));
      UpdateWalletBalance(transaction.walletId, result.walletBalance);
      void TriggerSuccessNotification();
      ShowToast(`Deleted "${transaction.note}".`, {
        actionLabel: "Undo",
        onActionPress: () => {
          void HandleRestoreTransaction(transaction.id);
        },
        durationMs: TOAST_UNDO_DURATION_MS,
      });
    } catch (error: unknown) {
      void TriggerWarningNotification();
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      ShowToast(
        error instanceof Error ? error.message : "Unable to delete transaction.",
      );
    } finally {
      setDeletingTransactionId(null);
    }
  }

  function HandleStartNewChat(): void {
    shouldStickToBottomRef.current = true;
    lastScrollOffsetYRef.current = 0;
    lastContentHeightRef.current = 0;
    setFailedRetryPayload(null);
    setFailedRetryReason(null);
    setDraftText("");
    setPendingInvoiceImage(null);
    setMessagesState({
      sessionId: null,
      items: [],
      nextCursor: null,
      hasMore: false,
    });
    StartNewChatSession();
    ShowToast("Started a fresh chat.");
  }

  if (!isBootstrapped) {
    return (
      <LoadingSyncView
        stepIndex={bootstrapStepIndex}
        walletCount={wallets.length}
        errorMessage={bootstrapError}
        onRetry={() => {
          void RunBootstrap();
        }}
        onSignOut={() => {
          void SignOut();
        }}
      />
    );
  }

  const streamEntries = BuildStreamEntries(visibleMessages, streamingState);
  const canSend = (draftText.trim().length > 0 || pendingInvoiceImage !== null) && !isPreparingImage;

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <ScreenHeader
        leftSlot={
          <IconButton44
            icon={<SidebarSimpleIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={() => router.push("/sessions")}
            accessibilityLabel="Open chat sessions"
          />
        }
        centerSlot={
          <Pressable
            onPress={() => {
              void TriggerLightImpact();
              router.push(activeWallet ? "/wallets" : "/create-wallet");
            }}
            accessibilityRole="button"
            accessibilityLabel={
              activeWallet
                ? `Active wallet ${activeWallet.name}, balance ${FormatIdr(activeWallet.balance, isBalanceMasked)}`
                : "Add your first wallet"
            }
            style={({ pressed }) => [
              styles.walletSwitcherPill,
              {
                backgroundColor: pressed ? colors.surfaceInset : colors.surface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            {activeWallet ? (
              <>
                <Text
                  numberOfLines={1}
                  style={[styles.switcherName, { color: colors.inkPrimary }]}
                >
                  {activeWallet.name}
                </Text>
                <View
                  style={[styles.switcherSep, { backgroundColor: colors.borderStrong }]}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.switcherBalance, { color: colors.inkSecondary }]}
                >
                  {FormatIdr(activeWallet.balance, isBalanceMasked)}
                </Text>
                <CaretDownIcon size={13} color={colors.inkMuted} weight="regular" />
              </>
            ) : (
              <>
                <PlusIcon size={14} color={colors.accent} weight="regular" />
                <Text style={[styles.switcherName, { color: colors.inkPrimary }]}>
                  Add wallet
                </Text>
              </>
            )}
          </Pressable>
        }
        rightSlot={
          <IconButton44
            icon={<NotePencilIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleStartNewChat}
            disabled={!activeWallet || isSending}
            accessibilityLabel="Start new chat"
          />
        }
      />

      {failedRetryReason ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.retryBanner,
            {
              backgroundColor: colors.dangerSoft,
              borderBottomColor: colors.dangerBorder,
            },
          ]}
        >
          <View style={styles.retryBannerLeft}>
            <WifiSlashIcon size={16} color={colors.danger} weight="regular" />
            <Text
              numberOfLines={2}
              style={[Typography.caption, styles.retryBannerText, { color: colors.danger }]}
            >
              {failedRetryReason}
            </Text>
          </View>
          {failedRetryPayload ? (
            <Pressable
              onPress={() => {
                void SubmitMessageContent(
                  failedRetryPayload.content,
                  failedRetryPayload.image,
                );
              }}
              accessibilityRole="button"
              accessibilityLabel="Retry sending message"
              style={[
                styles.retryPillBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: colors.inkPrimary }]}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {!activeWallet ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyInner}>
              <BrandMark size={40} />
              <Text
                style={[
                  Typography.headingMd,
                  styles.centeredText,
                  { color: colors.inkPrimary },
                ]}
              >
                Create your first wallet
              </Text>
              <Text
                style={[
                  Typography.bodySm,
                  styles.centeredText,
                  styles.emptySubtitle,
                  { color: colors.inkSecondary },
                ]}
              >
                Add a bank, e-wallet, or cash wallet so CatatDuit knows where to record your transactions.
              </Text>
              <View style={styles.emptyPrimaryAction}>
                <PrimaryButton
                  label="Add wallet"
                  onPress={() => router.push("/create-wallet")}
                  leadingIcon={
                    <PlusIcon size={17} color={colors.onPrimary} weight="regular" />
                  }
                />
              </View>
            </View>
          </View>
        ) : isLoadingMessages ? (
          <View style={styles.centerLoader}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[Typography.caption, { color: colors.inkMuted }]}>
              Loading conversation...
            </Text>
          </View>
        ) : streamEntries.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyInner}>
              <BrandMark size={38} />
              <Text
                style={[
                  Typography.headingMd,
                  styles.centeredText,
                  { color: colors.inkPrimary },
                ]}
              >
                What did you spend or earn?
              </Text>
              <Text
                style={[
                  Typography.bodySm,
                  styles.centeredText,
                  styles.emptySubtitle,
                  { color: colors.inkSecondary },
                ]}
              >
                Type naturally in Bahasa Indonesia or English. Logged straight to {activeWallet.name}.
              </Text>

              <View style={styles.starterChipsWrap}>
                <Pressable
                  onPress={HandleOpenInvoicePicker}
                  accessibilityRole="button"
                  accessibilityLabel="Scan invoice or receipt"
                  style={({ pressed }) => [
                    styles.starterChip,
                    styles.starterChipIconRow,
                    {
                      backgroundColor: pressed ? colors.accentSoft : colors.surface,
                      borderColor: colors.accentBorder,
                    },
                  ]}
                >
                  <CameraIcon size={14} color={colors.accent} weight="regular" />
                  <Text style={[Typography.label, { color: colors.accent }]}>
                    Scan invoice
                  </Text>
                </Pressable>
                {STARTER_PROMPTS.map((promptText) => (
                  <Pressable
                    key={promptText}
                    onPress={() => {
                      void SubmitMessageContent(promptText);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={promptText}
                    style={({ pressed }) => [
                      styles.starterChip,
                      {
                        backgroundColor: pressed ? colors.surfaceInset : colors.surface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[Typography.label, { color: colors.inkPrimary }]}>
                      {promptText}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={streamEntries}
            keyExtractor={(item) => item.id}
            style={styles.messageList}
            contentContainerStyle={styles.messageListContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(scrollEvent) => {
              const offsetY = scrollEvent.nativeEvent.contentOffset.y;
              const viewportHeight = scrollEvent.nativeEvent.layoutMeasurement.height;
              const contentHeight = scrollEvent.nativeEvent.contentSize.height;
              const distanceFromBottom = contentHeight - (offsetY + viewportHeight);

              if (
                offsetY < lastScrollOffsetYRef.current - SCROLL_UP_DETECT_PX &&
                distanceFromBottom > BOTTOM_STICK_THRESHOLD_PX
              ) {
                shouldStickToBottomRef.current = false;
              } else if (distanceFromBottom <= BOTTOM_STICK_THRESHOLD_PX) {
                shouldStickToBottomRef.current = true;
              }

              lastScrollOffsetYRef.current = offsetY;
            }}
            onContentSizeChange={(contentWidth, contentHeight) => {
              if (contentWidth >= 0 && contentHeight > 0) {
                lastContentHeightRef.current = contentHeight;
                if (shouldStickToBottomRef.current) {
                  ScrollListToBottom(false);
                }
              }
            }}
            onLayout={(layoutEvent) => {
              viewportHeightRef.current = layoutEvent.nativeEvent.layout.height;
              if (shouldStickToBottomRef.current && lastContentHeightRef.current > 0) {
                ScrollListToBottom(false);
              }
            }}
            ListHeaderComponent={
              messagesHasMore ? (
                <View style={styles.loadEarlierWrap}>
                  <Pressable
                    onPress={() => {
                      void HandleLoadEarlierMessages();
                    }}
                    disabled={isLoadingEarlier}
                    style={[
                      styles.loadEarlierPill,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[Typography.caption, { color: colors.inkSecondary }]}>
                      {isLoadingEarlier ? "Loading earlier..." : "Load earlier messages"}
                    </Text>
                  </Pressable>
                </View>
              ) : undefined
            }
            renderItem={({ item }) => {
              if (item.kind === "divider") {
                return (
                  <Text
                    style={[
                      Typography.caption,
                      styles.dateDivider,
                      { color: colors.inkMuted },
                    ]}
                  >
                    {item.label}
                  </Text>
                );
              }

              if (item.kind === "thinking") {
                return <AssistantThinkingView statusLabel={item.statusLabel} />;
              }

              if (item.kind === "streaming") {
                return (
                  <AssistantMessageView
                    content={item.content}
                    createdAt=""
                    isStreaming
                    isBalanceMasked={isBalanceMasked}
                  />
                );
              }

              const { message } = item;

              if (message.role === "USER") {
                const parsedUserMessage = ParseInvoiceMessageContent(message.content);
                return (
                  <View style={styles.userMessageRow}>
                    <View
                      style={[
                        styles.userBubble,
                        { backgroundColor: colors.inkPrimary },
                      ]}
                    >
                      {parsedUserMessage.hasInvoice ? (
                        <View style={styles.invoiceBubbleBadgeRow}>
                          <ReceiptIcon
                            size={14}
                            color={colors.onPrimary}
                            weight="regular"
                          />
                          <Text
                            style={[
                              Typography.caption,
                              styles.invoiceBubbleBadgeText,
                              { color: colors.onPrimary },
                            ]}
                          >
                            Invoice scanned
                          </Text>
                        </View>
                      ) : null}
                      {parsedUserMessage.caption.length > 0 ? (
                        <Text style={[styles.userBubbleText, { color: colors.onPrimary }]}>
                          {parsedUserMessage.caption}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>
                      {FormatMessageTime(message.createdAt)}
                    </Text>
                  </View>
                );
              }

              return (
                <AssistantMessageView
                  content={message.content}
                  createdAt={message.createdAt}
                  queryResult={message.queryResult}
                  isBalanceMasked={isBalanceMasked}
                  deletingTransactionId={deletingTransactionId}
                  onEditTransaction={HandleEditTransaction}
                  onDeleteTransaction={(targetTransaction) => {
                    void HandleDeleteTransaction(targetTransaction);
                  }}
                />
              );
            }}
          />
        )}

        {activeWallet ? (
          <View
            style={[
              styles.composerDock,
              {
                backgroundColor: colors.surfaceFrosted,
                borderTopColor: colors.borderSubtle,
                paddingBottom: Math.max(insets.bottom, Space.sm) + Space.xs,
              },
            ]}
          >
            <View style={styles.composerInner}>
              {isPreparingImage || pendingInvoiceImage ? (
                <View
                  style={[
                    styles.invoicePreviewBar,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  {isPreparingImage ? (
                    <View style={styles.invoicePreviewLeft}>
                      <ActivityIndicator size="small" color={colors.accent} />
                      <Text style={[Typography.bodySm, { color: colors.inkSecondary }]}>
                        Preparing invoice...
                      </Text>
                    </View>
                  ) : pendingInvoiceImage ? (
                    <>
                      <View style={styles.invoicePreviewLeft}>
                        <Image
                          source={{ uri: pendingInvoiceImage.previewUri }}
                          contentFit="cover"
                          style={[
                            styles.invoiceThumb,
                            { borderColor: colors.borderSubtle },
                          ]}
                        />
                        <View style={styles.invoicePreviewCopy}>
                          <Text
                            numberOfLines={1}
                            style={[Typography.bodySmMedium, { color: colors.inkPrimary }]}
                          >
                            Invoice ready
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[Typography.caption, { color: colors.inkMuted }]}
                          >
                            {pendingInvoiceImage.sizeKb} KB · Read once, not stored
                          </Text>
                        </View>
                      </View>
                      <Pressable
                        onPress={HandleRemovePendingInvoice}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel="Remove attached invoice"
                        style={({ pressed }) => [
                          styles.invoiceRemoveBtn,
                          {
                            backgroundColor: pressed
                              ? colors.surfaceHover
                              : colors.surfaceInset,
                          },
                        ]}
                      >
                        <XIcon size={14} color={colors.inkSecondary} weight="regular" />
                      </Pressable>
                    </>
                  ) : null}
                </View>
              ) : null}

              <View
                style={[
                  styles.composerPill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <Pressable
                  onPress={HandleOpenInvoicePicker}
                  disabled={isSending || isPreparingImage}
                  accessibilityRole="button"
                  accessibilityLabel="Scan receipt or invoice"
                  style={({ pressed }) => [
                    styles.composerAttachBtn,
                    {
                      backgroundColor: pendingInvoiceImage
                        ? colors.accentSoft
                        : pressed
                          ? colors.surfaceInset
                          : "transparent",
                      opacity: isSending || isPreparingImage ? 0.45 : 1,
                    },
                  ]}
                >
                  <CameraIcon
                    size={19}
                    color={pendingInvoiceImage ? colors.accent : colors.inkSecondary}
                    weight="regular"
                  />
                </Pressable>

                <TextInput
                  value={draftText}
                  onChangeText={setDraftText}
                  placeholder={
                    pendingInvoiceImage
                      ? "Add a note (optional)..."
                      : "Log expense, income, or ask..."
                  }
                  placeholderTextColor={colors.inkPlaceholder}
                  selectionColor={colors.accent}
                  cursorColor={colors.inkPrimary}
                  multiline
                  maxLength={2000}
                  editable={!isSending}
                  style={[
                    Typography.bodyMd,
                    styles.composerInput,
                    { color: colors.inkPrimary },
                  ]}
                />

                {isSending ? (
                  <Pressable
                    onPress={HandleStopStreaming}
                    accessibilityRole="button"
                    accessibilityLabel="Stop generating"
                    style={({ pressed }) => [
                      styles.composerCircleBtn,
                      {
                        backgroundColor: colors.inkPrimary,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <StopIcon size={16} color={colors.onPrimary} weight="fill" />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => {
                      void SubmitMessageContent(draftText);
                    }}
                    disabled={!canSend}
                    accessibilityRole="button"
                    accessibilityLabel="Send message"
                    style={({ pressed }) => [
                      styles.composerCircleBtn,
                      {
                        backgroundColor: canSend ? colors.inkPrimary : colors.surfaceInset,
                        opacity: pressed && canSend ? 0.88 : 1,
                      },
                    ]}
                  >
                    <ArrowUpIcon
                      size={18}
                      color={canSend ? colors.onPrimary : colors.inkMuted}
                      weight="regular"
                    />
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {editingTransaction ? (
        <EditTransactionSheet
          key={editingTransaction.id}
          transaction={editingTransaction}
          isSaving={isSavingEdit}
          errorMessage={editError}
          onClose={() => {
            setEditingTransaction(null);
            setEditError(null);
          }}
          onSave={HandleSaveTransactionEdit}
        />
      ) : null}

      <InvoiceSourceSheet
        visible={isSourceSheetOpen}
        onClose={() => setIsSourceSheetOpen(false)}
        onSelectSource={(source) => {
          void HandleSelectInvoiceSource(source);
        }}
      />

      <ToastBanner
        message={toastState?.message ?? null}
        actionLabel={toastState?.actionLabel}
        onActionPress={toastState?.onActionPress}
        bottomOffset={Math.max(insets.bottom, Space.sm) + 74}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  walletSwitcherPill: {
    height: 36,
    maxWidth: 248,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  switcherName: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 13.5,
    lineHeight: 18,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  switcherSep: {
    width: 1,
    height: 12,
  },
  switcherBalance: {
    fontFamily: FontFamilies.medium,
    fontSize: 12.5,
    lineHeight: 16,
    fontVariant: ["tabular-nums"],
  },
  retryBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
    paddingVertical: 10,
    paddingHorizontal: Space.md,
    borderBottomWidth: 1,
  },
  retryBannerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  retryBannerText: {
    flex: 1,
  },
  retryPillBtn: {
    height: 28,
    paddingHorizontal: 11,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  centerLoader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Space.xs,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Space.xl,
  },
  emptyInner: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    gap: Space.sm,
  },
  centeredText: {
    textAlign: "center",
  },
  emptySubtitle: {
    maxWidth: 290,
  },
  emptyPrimaryAction: {
    width: "100%",
    marginTop: Space.sm,
  },
  starterChipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Space.xs,
    marginTop: Space.sm,
  },
  starterChip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  starterChipIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingHorizontal: Space.md,
    paddingTop: Space.md,
    paddingBottom: Space.xl,
    gap: 18,
  },
  loadEarlierWrap: {
    alignItems: "center",
    paddingBottom: Space.xs,
  },
  loadEarlierPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  dateDivider: {
    textAlign: "center",
    paddingVertical: 2,
  },
  userMessageRow: {
    alignItems: "flex-end",
    gap: 4,
  },
  userBubble: {
    maxWidth: "82%",
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 6,
    gap: 6,
  },
  invoiceBubbleBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  invoiceBubbleBadgeText: {
    fontFamily: FontFamilies.medium,
  },
  userBubbleText: {
    fontFamily: FontFamilies.regular,
    fontSize: 14.5,
    lineHeight: 21,
  },
  composerDock: {
    borderTopWidth: 1,
    paddingTop: 10,
    paddingHorizontal: Space.sm,
    alignItems: "center",
  },
  composerInner: {
    width: "100%",
    maxWidth: 640,
    gap: Space.xs,
  },
  invoicePreviewBar: {
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  invoicePreviewLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  invoiceThumb: {
    width: 44,
    height: 44,
    borderRadius: Radius.control,
    borderWidth: 1,
  },
  invoicePreviewCopy: {
    flex: 1,
    gap: 1,
    minWidth: 0,
  },
  invoiceRemoveBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  composerPill: {
    minHeight: 48,
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 5,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Space.xs,
  },
  composerAttachBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  composerInput: {
    flex: 1,
    minHeight: 38,
    maxHeight: 112,
    paddingTop: Platform.OS === "ios" ? 9 : 7,
    paddingBottom: Platform.OS === "ios" ? 9 : 7,
  },
  composerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
