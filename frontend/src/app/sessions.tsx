import { router } from "expo-router";
import {
  ArrowLeftIcon,
  ChatCircleTextIcon,
  MagnifyingGlassIcon,
  NotePencilIcon,
  SignOutIcon,
  TrashIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DeleteChatSessionRequest,
  FetchChatSessions,
  RestoreChatSessionRequest,
  type ChatSessionItem,
} from "@/api/chat.api";
import { ApiRequestError } from "@/api/client";
import { IconButton44, ScreenHeader } from "@/components/ui/ScreenHeader";
import { ThemeSegmentedControl } from "@/components/ui/ThemeSwitcher";
import { ToastBanner } from "@/components/ui/ToastBanner";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useFinanceStore } from "@/store/finance.store";
import { FontFamilies, Radius, Space, Typography } from "@/theme/tokens";
import {
  FormatRelativeUpdatedAt,
  GetTimelineGroup,
  GetUserInitials,
  type TimelineGroupLabel,
} from "@/utils/format";
import {
  TriggerLightImpact,
  TriggerMediumImpact,
  TriggerSuccessNotification,
  TriggerWarningNotification,
} from "@/utils/haptics";

const TIMELINE_ORDER: readonly TimelineGroupLabel[] = [
  "Today",
  "Yesterday",
  "Earlier This Week",
  "Older",
];

const TOAST_DURATION_MS = 3000;
const TOAST_UNDO_DURATION_MS = 5500;

interface ToastState {
  readonly message: string;
  readonly actionLabel?: string;
  readonly onActionPress?: () => void;
}

export default function ChatSessionListScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const SignOut = useAuthStore((state) => state.SignOut);

  const wallets = useFinanceStore((state) => state.wallets);
  const storedSessions = useFinanceStore((state) => state.sessions);
  const activeSessionId = useFinanceStore((state) => state.activeSessionId);
  const SetSessionsResult = useFinanceStore((state) => state.SetSessionsResult);
  const SelectActiveSession = useFinanceStore((state) => state.SelectActiveSession);
  const StartNewChatSession = useFinanceStore((state) => state.StartNewChatSession);
  const RemoveSession = useFinanceStore((state) => state.RemoveSession);

  const [selectedWalletFilter, setSelectedWalletFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sessionsViewState, setSessionsViewState] = useState<{
    readonly filterKey: string | null;
    readonly items: readonly ChatSessionItem[];
    readonly nextCursor: string | null;
    readonly hasMore: boolean;
  }>({
    filterKey: null,
    items: storedSessions,
    nextCursor: null,
    hasMore: false,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [toastState, setToastState] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const DismissToast = useCallback((): void => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastState(null);
  }, []);

  const ShowToast = useCallback(
    (
      message: string,
      options?: {
        readonly actionLabel?: string;
        readonly onActionPress?: () => void;
        readonly durationMs?: number;
      },
    ): void => {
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
    },
    [],
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    let isCancelled = false;

    async function LoadInitialForFilter(): Promise<void> {
      if (!token) {
        return;
      }

      try {
        const result = await FetchChatSessions({
          token,
          walletId: selectedWalletFilter === "ALL" ? undefined : selectedWalletFilter,
          limit: 25,
        });

        if (isCancelled) {
          return;
        }

        if (selectedWalletFilter === "ALL") {
          SetSessionsResult(result, false);
        }

        setSessionsViewState({
          filterKey: selectedWalletFilter,
          items: result.sessions,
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

        setSessionsViewState((previous) => ({
          ...previous,
          filterKey: selectedWalletFilter,
        }));

        const message =
          error instanceof Error ? error.message : "Unable to load chat sessions.";
        ShowToast(message);
      }
    }

    void LoadInitialForFilter();

    return () => {
      isCancelled = true;
    };
  }, [SetSessionsResult, ShowToast, SignOut, selectedWalletFilter, token]);

  async function HandleManualFetch(options: {
    readonly refresh?: boolean;
    readonly cursor?: string;
  }): Promise<void> {
    if (!token) {
      return;
    }

    if (options.cursor) {
      setIsLoadingMore(true);
    } else if (options.refresh) {
      setIsRefreshing(true);
    }

    try {
      const result = await FetchChatSessions({
        token,
        walletId: selectedWalletFilter === "ALL" ? undefined : selectedWalletFilter,
        cursor: options.cursor,
        limit: 25,
      });

      if (selectedWalletFilter === "ALL") {
        SetSessionsResult(result, Boolean(options.cursor));
      }

      setSessionsViewState((previous) => {
        if (!options.cursor) {
          return {
            filterKey: selectedWalletFilter,
            items: result.sessions,
            nextCursor: result.nextCursor,
            hasMore: result.hasMore,
          };
        }

        const existingIds = new Set(previous.items.map((session) => session.id));
        const uniqueIncoming = result.sessions.filter(
          (session) => !existingIds.has(session.id),
        );
        return {
          filterKey: selectedWalletFilter,
          items: [...previous.items, ...uniqueIncoming],
          nextCursor: result.nextCursor,
          hasMore: result.hasMore,
        };
      });
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      const message =
        error instanceof Error ? error.message : "Unable to load chat sessions.";
      ShowToast(message);
    } finally {
      setIsRefreshing(false);
      setIsLoadingMore(false);
    }
  }

  const isLoading = sessionsViewState.filterKey !== selectedWalletFilter;
  const displayedSessions = sessionsViewState.items;
  const nextCursor = sessionsViewState.nextCursor;
  const hasMore = sessionsViewState.hasMore;

  function HandleGoBack(): void {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/");
  }

  function HandleCreateNewChat(): void {
    StartNewChatSession();
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/");
  }

  function HandleOpenSession(session: ChatSessionItem): void {
    void TriggerMediumImpact();
    SelectActiveSession(session);
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/");
  }

  function HandleSelectWalletFilter(walletFilterKey: string): void {
    void TriggerLightImpact();
    setSelectedWalletFilter(walletFilterKey);
  }

  async function HandleRestoreSession(sessionId: string): Promise<void> {
    if (!token) {
      return;
    }

    DismissToast();

    try {
      const restored = await RestoreChatSessionRequest(sessionId, token);
      setSessionsViewState((previous) => {
        const withoutDuplicate = previous.items.filter((item) => item.id !== restored.id);
        const matchesCurrentFilter =
          selectedWalletFilter === "ALL" || restored.walletId === selectedWalletFilter;
        const nextItems = matchesCurrentFilter
          ? [restored, ...withoutDuplicate].sort((first, second) =>
              second.updatedAt.localeCompare(first.updatedAt),
            )
          : withoutDuplicate;
        return {
          ...previous,
          items: nextItems,
        };
      });
      void TriggerSuccessNotification();
      ShowToast("Session restored.");
      void HandleManualFetch({});
    } catch (error: unknown) {
      void TriggerWarningNotification();
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      ShowToast(error instanceof Error ? error.message : "Unable to restore session.");
    }
  }

  async function HandleDeleteSession(session: ChatSessionItem): Promise<void> {
    if (!token || deletingSessionId !== null) {
      return;
    }

    void TriggerLightImpact();
    setDeletingSessionId(session.id);

    try {
      await DeleteChatSessionRequest(session.id, token);
      RemoveSession(session.id);
      setSessionsViewState((previous) => ({
        ...previous,
        items: previous.items.filter((item) => item.id !== session.id),
      }));
      void TriggerSuccessNotification();
      ShowToast("Session deleted. Transactions remain saved.", {
        actionLabel: "Undo",
        onActionPress: () => {
          void HandleRestoreSession(session.id);
        },
        durationMs: TOAST_UNDO_DURATION_MS,
      });
    } catch (error: unknown) {
      void TriggerWarningNotification();
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      ShowToast(error instanceof Error ? error.message : "Unable to delete session.");
    } finally {
      setDeletingSessionId(null);
    }
  }

  const walletNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const wallet of wallets) {
      map.set(wallet.id, wallet.name);
    }
    return map;
  }, [wallets]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSessions = useMemo(() => {
    if (!normalizedQuery) {
      return displayedSessions;
    }

    return displayedSessions.filter((session) => {
      const titleText = (session.title ?? "Untitled chat").toLowerCase();
      const walletName = (walletNameMap.get(session.walletId) ?? "").toLowerCase();
      return titleText.includes(normalizedQuery) || walletName.includes(normalizedQuery);
    });
  }, [displayedSessions, normalizedQuery, walletNameMap]);

  const groupedSessions = useMemo(() => {
    const buckets = new Map<TimelineGroupLabel, ChatSessionItem[]>();
    for (const label of TIMELINE_ORDER) {
      buckets.set(label, []);
    }

    for (const session of filteredSessions) {
      const group = GetTimelineGroup(session.updatedAt);
      const list = buckets.get(group);
      if (list) {
        list.push(session);
      }
    }

    return TIMELINE_ORDER.map((label) => ({
      label,
      items: buckets.get(label) ?? [],
    })).filter((group) => group.items.length > 0);
  }, [filteredSessions]);

  const userName = user?.name ?? "CatatDuit User";
  const userEmail = user?.email ?? "";

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <ScreenHeader
        title="Chat Sessions"
        leftSlot={
          <IconButton44
            icon={<ArrowLeftIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleGoBack}
            accessibilityLabel="Back to chat"
          />
        }
        rightSlot={
          <IconButton44
            icon={<NotePencilIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleCreateNewChat}
            accessibilityLabel="Start new chat session"
          />
        }
      />

      <View style={[styles.controlsStrip, { borderBottomColor: colors.borderSubtle }]}>
        <View style={styles.controlsInner}>
          <View
            style={[styles.searchShell, { backgroundColor: colors.surfaceInset }]}
          >
            <MagnifyingGlassIcon size={16} color={colors.inkMuted} weight="regular" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search sessions..."
              placeholderTextColor={colors.inkPlaceholder}
              selectionColor={colors.accent}
              cursorColor={colors.inkPrimary}
              returnKeyType="search"
              style={[Typography.bodySm, styles.searchInput, { color: colors.inkPrimary }]}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                onPress={() => setSearchQuery("")}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <XIcon size={15} color={colors.inkMuted} weight="regular" />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Pressable
              onPress={() => HandleSelectWalletFilter("ALL")}
              accessibilityRole="tab"
              accessibilityState={{ selected: selectedWalletFilter === "ALL" }}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    selectedWalletFilter === "ALL" ? colors.inkPrimary : colors.surface,
                  borderColor:
                    selectedWalletFilter === "ALL"
                      ? colors.inkPrimary
                      : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  Typography.label,
                  {
                    color:
                      selectedWalletFilter === "ALL"
                        ? colors.onPrimary
                        : colors.inkSecondary,
                  },
                ]}
              >
                All wallets
              </Text>
            </Pressable>

            {wallets.map((wallet) => {
              const isSelected = selectedWalletFilter === wallet.id;
              return (
                <Pressable
                  key={wallet.id}
                  onPress={() => HandleSelectWalletFilter(wallet.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: isSelected ? colors.inkPrimary : colors.surface,
                      borderColor: isSelected ? colors.inkPrimary : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      Typography.label,
                      { color: isSelected ? colors.onPrimary : colors.inkSecondary },
                    ]}
                  >
                    {wallet.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void HandleManualFetch({ refresh: true });
            }}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.contentColumn}>
          {isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                Loading sessions...
              </Text>
            </View>
          ) : groupedSessions.length === 0 ? (
            <View style={styles.centerState}>
              <ChatCircleTextIcon size={28} color={colors.inkMuted} weight="regular" />
              <Text style={[Typography.bodySm, { color: colors.inkSecondary }]}>
                {searchQuery.trim().length > 0
                  ? "No sessions match your search."
                  : "No chat sessions yet for this wallet."}
              </Text>
            </View>
          ) : (
            groupedSessions.map((group) => (
              <View key={group.label} style={styles.sessionGroup}>
                <Text
                  style={[
                    Typography.caption,
                    styles.groupHeader,
                    { color: colors.inkMuted },
                  ]}
                >
                  {group.label}
                </Text>

                {group.items.map((session) => {
                  const isCurrent = session.id === activeSessionId;
                  const isDeletingThis = deletingSessionId === session.id;
                  const linkedWalletName = walletNameMap.get(session.walletId) ?? "Wallet";
                  const sessionTitle = session.title?.trim() || "Untitled chat";

                  return (
                    <View
                      key={session.id}
                      style={[
                        styles.sessionRowCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: isCurrent ? colors.accent : colors.borderSubtle,
                          borderWidth: isCurrent ? 1.5 : 1,
                          opacity: isDeletingThis ? 0.5 : 1,
                        },
                      ]}
                    >
                      <Pressable
                        onPress={() => HandleOpenSession(session)}
                        disabled={isDeletingThis}
                        accessibilityRole="button"
                        accessibilityLabel={`${sessionTitle}, ${linkedWalletName}`}
                        style={({ pressed }) => [
                          styles.sessionRowMainBtn,
                          { opacity: pressed ? 0.72 : 1 },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.sessionTitle,
                            { color: colors.inkPrimary },
                          ]}
                        >
                          {sessionTitle}
                        </Text>

                        <View style={styles.sessionMetaRow}>
                          <View
                            style={[
                              styles.walletPillTag,
                              { backgroundColor: colors.surfaceInset },
                            ]}
                          >
                            <Text
                              style={[
                                Typography.badgeMicro,
                                { color: colors.inkSecondary },
                              ]}
                            >
                              {linkedWalletName}
                            </Text>
                          </View>

                          <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>
                            {FormatRelativeUpdatedAt(session.updatedAt)}
                          </Text>
                        </View>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          void HandleDeleteSession(session);
                        }}
                        disabled={deletingSessionId !== null}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${sessionTitle}`}
                        style={({ pressed }) => [
                          styles.sessionDeleteBtn,
                          {
                            backgroundColor: pressed ? colors.dangerSoft : "transparent",
                          },
                        ]}
                      >
                        {({ pressed }) => (
                          <TrashIcon
                            size={16}
                            color={pressed ? colors.danger : colors.inkMuted}
                            weight="regular"
                          />
                        )}
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ))
          )}

          {hasMore && nextCursor && !isLoading ? (
            <Pressable
              onPress={() => {
                void HandleManualFetch({ cursor: nextCursor });
              }}
              disabled={isLoadingMore}
              style={[
                styles.loadMoreBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Text style={[Typography.label, { color: colors.inkSecondary }]}>
                {isLoadingMore ? "Loading more..." : "Load more sessions"}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.borderSubtle,
            paddingBottom: Math.max(insets.bottom, Space.sm) + Space.xs,
          },
        ]}
      >
        <View style={styles.footerStack}>
          <View style={styles.appearanceRow}>
            <Text style={[Typography.caption, { color: colors.inkMuted }]}>Appearance</Text>
            <ThemeSegmentedControl />
          </View>

          <View style={[styles.footerDivider, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.footerInner}>
            <View style={styles.profileLeft}>
              <View
                style={[styles.avatarCircle, { backgroundColor: colors.inkPrimary }]}
                accessible={false}
              >
                <Text style={[styles.avatarText, { color: colors.onPrimary }]}>
                  {GetUserInitials(userName)}
                </Text>
              </View>

              <View style={styles.profileInfo}>
                <Text
                  numberOfLines={1}
                  style={[styles.profileName, { color: colors.inkPrimary }]}
                >
                  {userName}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[Typography.caption, { color: colors.inkMuted }]}
                >
                  {userEmail}
                </Text>
              </View>
            </View>

            <IconButton44
              icon={<SignOutIcon size={20} color={colors.inkPrimary} weight="regular" />}
              onPress={() => {
                void SignOut();
              }}
              accessibilityLabel="Log out"
            />
          </View>
        </View>
      </View>

      <ToastBanner
        message={toastState?.message ?? null}
        actionLabel={toastState?.actionLabel}
        onActionPress={toastState?.onActionPress}
        bottomOffset={Math.max(insets.bottom, Space.sm) + 148}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  controlsStrip: {
    paddingHorizontal: Space.md,
    paddingTop: Space.sm,
    paddingBottom: 10,
    borderBottomWidth: 1,
    alignItems: "center",
  },
  controlsInner: {
    width: "100%",
    maxWidth: 520,
    gap: 10,
  },
  searchShell: {
    height: 40,
    borderRadius: Radius.control,
    paddingHorizontal: Space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
  },
  filterPill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Space.md,
    paddingTop: 14,
    paddingBottom: Space.xxl,
    alignItems: "center",
  },
  contentColumn: {
    width: "100%",
    maxWidth: 520,
    gap: 18,
  },
  centerState: {
    paddingVertical: 48,
    alignItems: "center",
    gap: Space.xs,
  },
  sessionGroup: {
    gap: 6,
  },
  groupHeader: {
    fontFamily: FontFamilies.medium,
    paddingHorizontal: Space.xxs,
  },
  sessionRowCard: {
    borderRadius: Radius.card,
    paddingVertical: 12,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  sessionRowMainBtn: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  sessionDeleteBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  sessionTitle: {
    fontFamily: FontFamilies.medium,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  sessionMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  walletPillTag: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: Radius.pill,
  },
  loadMoreBtn: {
    height: 40,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: Space.sm,
    paddingHorizontal: Space.md,
    alignItems: "center",
  },
  footerStack: {
    width: "100%",
    maxWidth: 520,
    gap: Space.sm,
  },
  appearanceRow: {
    gap: 6,
  },
  footerDivider: {
    height: 1,
    width: "100%",
  },
  footerInner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  profileLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 13,
    lineHeight: 16,
  },
  profileInfo: {
    flex: 1,
    gap: 1,
    minWidth: 0,
  },
  profileName: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 13.5,
    lineHeight: 17,
  },
});
