import { router } from "expo-router";
import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  FunnelSimpleIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  WalletIcon,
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
import { ApiRequestError } from "@/api/client";
import {
  DeleteTransactionRequest,
  FetchTransactions,
  RestoreTransactionRequest,
  type ListTransactionsSummary,
  type SerializedTransaction,
} from "@/api/transaction.api";
import { TransactionLedgerCard } from "@/components/chat/TransactionLedgerCard";
import {
  FilterTransactionsSheet,
  type AppliedLedgerFilters,
} from "@/components/transactions/FilterTransactionsSheet";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Button";
import { IconButton44, ScreenHeader } from "@/components/ui/ScreenHeader";
import { ToastBanner } from "@/components/ui/ToastBanner";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useFinanceStore } from "@/store/finance.store";
import { FontFamilies, Radius, Space, Typography } from "@/theme/tokens";
import {
  GetCategoriesForType,
  GetCategoryLabel,
  type TransactionCategory,
  type TransactionType,
} from "@/utils/categories";
import {
  BuildLocalDayEndIso,
  BuildLocalDayStartIso,
  FormatDatePresetLabel,
  FormatDateRangeMono,
  GetLocalDateKey,
  GetPresetDateBounds,
  type DateRangePreset,
} from "@/utils/date-range";
import { FormatDateDivider, FormatIdr } from "@/utils/format";
import {
  TriggerLightImpact,
  TriggerSuccessNotification,
  TriggerWarningNotification,
} from "@/utils/haptics";

const SEARCH_DEBOUNCE_MS = 260;
const TOAST_DURATION_MS = 3200;
const TOAST_UNDO_DURATION_MS = 5500;
const INITIAL_PRESET: DateRangePreset = "30D";

interface ToastState {
  readonly message: string;
  readonly actionLabel?: string;
  readonly onActionPress?: () => void;
}

interface LedgerListState {
  readonly queryKey: string;
  readonly items: readonly SerializedTransaction[];
  readonly summary: ListTransactionsSummary;
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  readonly errorMessage: string | null;
}

const EMPTY_SUMMARY: ListTransactionsSummary = {
  totalExpense: 0,
  totalIncome: 0,
  netAmount: 0,
  totalCount: 0,
};

const TYPE_OPTIONS: readonly { readonly key: TransactionType | "ALL"; readonly label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "EXPENSE", label: "Expense" },
  { key: "INCOME", label: "Income" },
];

export default function TransactionsScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const token = useAuthStore((state) => state.token);
  const SignOut = useAuthStore((state) => state.SignOut);

  const wallets = useFinanceStore((state) => state.wallets);
  const isBalanceMasked = useFinanceStore((state) => state.isBalanceMasked);
  const ledgerRevision = useFinanceStore((state) => state.ledgerRevision);
  const UpdateWalletBalance = useFinanceStore((state) => state.UpdateWalletBalance);
  const SetEditingLedgerTransaction = useFinanceStore(
    (state) => state.SetEditingLedgerTransaction,
  );
  const BumpLedgerRevision = useFinanceStore((state) => state.BumpLedgerRevision);

  const initialBounds = useMemo(() => GetPresetDateBounds(INITIAL_PRESET), []);

  const [walletFilterId, setWalletFilterId] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "ALL">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<TransactionCategory | "ALL">("ALL");
  const [datePreset, setDatePreset] = useState<DateRangePreset>(INITIAL_PRESET);
  const [dateFrom, setDateFrom] = useState<string>(initialBounds.dateFrom);
  const [dateTo, setDateTo] = useState<string>(initialBounds.dateTo);
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [deletingTransactionId, setDeletingTransactionId] = useState<string | null>(null);
  const [toastState, setToastState] = useState<ToastState | null>(null);
  const [manualReloadCount, setManualReloadCount] = useState(0);

  const [ledgerState, setLedgerState] = useState<LedgerListState>({
    queryKey: "",
    items: [],
    summary: EMPTY_SUMMARY,
    nextCursor: null,
    hasMore: false,
    errorMessage: null,
  });

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const debounceHandle = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(debounceHandle);
    };
  }, [searchInput]);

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

  const effectiveDateFromIso = useMemo(
    () => (datePreset === "ALL" || !dateFrom ? undefined : BuildLocalDayStartIso(dateFrom) ?? undefined),
    [dateFrom, datePreset],
  );
  const effectiveDateToIso = useMemo(
    () => (datePreset === "ALL" || !dateTo ? undefined : BuildLocalDayEndIso(dateTo) ?? undefined),
    [datePreset, dateTo],
  );

  const activeQueryKey = `${walletFilterId}|${typeFilter}|${categoryFilter}|${effectiveDateFromIso ?? ""}|${effectiveDateToIso ?? ""}|${debouncedSearch}|${ledgerRevision}|${manualReloadCount}`;

  useEffect(() => {
    if (!token) {
      return;
    }

    let isCancelled = false;

    async function LoadLedger(): Promise<void> {
      if (!token) {
        return;
      }

      try {
        const result = await FetchTransactions({
          token,
          walletId: walletFilterId === "ALL" ? undefined : walletFilterId,
          type: typeFilter === "ALL" ? undefined : typeFilter,
          category: categoryFilter === "ALL" ? undefined : categoryFilter,
          search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
          dateFrom: effectiveDateFromIso,
          dateTo: effectiveDateToIso,
          limit: 30,
        });

        if (isCancelled) {
          return;
        }

        setLedgerState({
          queryKey: activeQueryKey,
          items: result.transactions,
          summary: result.summary,
          nextCursor: result.nextCursor,
          hasMore: result.hasMore,
          errorMessage: null,
        });
      } catch (error: unknown) {
        if (isCancelled) {
          return;
        }

        if (error instanceof ApiRequestError && error.statusCode === 401) {
          await SignOut();
          return;
        }

        setLedgerState({
          queryKey: activeQueryKey,
          items: [],
          summary: EMPTY_SUMMARY,
          nextCursor: null,
          hasMore: false,
          errorMessage:
            error instanceof Error ? error.message : "Unable to load transactions.",
        });
      } finally {
        if (!isCancelled) {
          setIsRefreshing(false);
        }
      }
    }

    void LoadLedger();

    return () => {
      isCancelled = true;
    };
  }, [
    SignOut,
    activeQueryKey,
    categoryFilter,
    debouncedSearch,
    effectiveDateFromIso,
    effectiveDateToIso,
    token,
    typeFilter,
    walletFilterId,
  ]);

  const isLoading = ledgerState.queryKey !== activeQueryKey;

  async function HandleLoadMore(): Promise<void> {
    if (!token || !ledgerState.nextCursor || isLoadingMore || isLoading) {
      return;
    }

    setIsLoadingMore(true);
    try {
      const result = await FetchTransactions({
        token,
        walletId: walletFilterId === "ALL" ? undefined : walletFilterId,
        type: typeFilter === "ALL" ? undefined : typeFilter,
        category: categoryFilter === "ALL" ? undefined : categoryFilter,
        search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
        dateFrom: effectiveDateFromIso,
        dateTo: effectiveDateToIso,
        cursor: ledgerState.nextCursor,
        limit: 30,
      });

      setLedgerState((current) => {
        if (current.queryKey !== activeQueryKey) {
          return current;
        }

        const existingIds = new Set(current.items.map((item) => item.id));
        const uniqueNext = result.transactions.filter((item) => !existingIds.has(item.id));
        return {
          ...current,
          items: [...current.items, ...uniqueNext],
          summary: result.summary,
          nextCursor: result.nextCursor,
          hasMore: result.hasMore,
        };
      });
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      ShowToast("Unable to load more transactions.");
    } finally {
      setIsLoadingMore(false);
    }
  }

  function HandleRefresh(): void {
    setIsRefreshing(true);
    setManualReloadCount((count) => count + 1);
  }

  function HandleSelectType(nextType: TransactionType | "ALL"): void {
    void TriggerLightImpact();
    setTypeFilter(nextType);

    if (nextType !== "ALL" && categoryFilter !== "ALL") {
      const validCategories = GetCategoriesForType(nextType);
      const isStillValid = validCategories.some((item) => item.value === categoryFilter);
      if (!isStillValid) {
        setCategoryFilter("ALL");
      }
    }
  }

  function HandleApplyFilters(nextFilters: AppliedLedgerFilters): void {
    setDatePreset(nextFilters.datePreset);
    setDateFrom(nextFilters.dateFrom);
    setDateTo(nextFilters.dateTo);
    setCategoryFilter(nextFilters.category);
    setIsFilterSheetOpen(false);
  }

  function HandleResetFilters(): void {
    void TriggerLightImpact();
    const defaultBounds = GetPresetDateBounds(INITIAL_PRESET);
    setWalletFilterId("ALL");
    setTypeFilter("ALL");
    setCategoryFilter("ALL");
    setDatePreset(INITIAL_PRESET);
    setDateFrom(defaultBounds.dateFrom);
    setDateTo(defaultBounds.dateTo);
    setSearchInput("");
    setDebouncedSearch("");
    setIsFilterSheetOpen(false);
  }

  function HandleOpenAddTransaction(): void {
    void TriggerLightImpact();
    SetEditingLedgerTransaction(null);
    router.push("/add-transaction");
  }

  function HandleEditTransaction(transaction: SerializedTransaction): void {
    SetEditingLedgerTransaction(transaction);
    router.push("/add-transaction");
  }

  async function HandleRestoreTransaction(transaction: SerializedTransaction): Promise<void> {
    if (!token) {
      return;
    }

    DismissToast();

    try {
      const result = await RestoreTransactionRequest(token, transaction.id);
      UpdateWalletBalance(result.transaction.walletId, result.walletBalance);
      setLedgerState((current) => {
        const nextItems = current.items.map((item) =>
          item.id === result.transaction.id ? result.transaction : item,
        );
        const deltaExpense = result.transaction.type === "EXPENSE" ? result.transaction.amount : 0;
        const deltaIncome = result.transaction.type === "INCOME" ? result.transaction.amount : 0;
        const nextExpense = current.summary.totalExpense + deltaExpense;
        const nextIncome = current.summary.totalIncome + deltaIncome;

        return {
          ...current,
          items: nextItems,
          summary: {
            totalExpense: nextExpense,
            totalIncome: nextIncome,
            netAmount: nextIncome - nextExpense,
            totalCount: current.summary.totalCount + 1,
          },
        };
      });
      BumpLedgerRevision();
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
      UpdateWalletBalance(transaction.walletId, result.walletBalance);
      setLedgerState((current) => {
        const nextItems = current.items.map((item) =>
          item.id === transaction.id ? { ...item, isDeleted: true } : item,
        );
        const deltaExpense = transaction.type === "EXPENSE" ? transaction.amount : 0;
        const deltaIncome = transaction.type === "INCOME" ? transaction.amount : 0;
        const nextExpense = Math.max(0, current.summary.totalExpense - deltaExpense);
        const nextIncome = Math.max(0, current.summary.totalIncome - deltaIncome);

        return {
          ...current,
          items: nextItems,
          summary: {
            totalExpense: nextExpense,
            totalIncome: nextIncome,
            netAmount: nextIncome - nextExpense,
            totalCount: Math.max(0, current.summary.totalCount - 1),
          },
        };
      });
      void TriggerSuccessNotification();
      ShowToast(`Deleted "${transaction.note}".`, {
        actionLabel: "Undo",
        onActionPress: () => {
          void HandleRestoreTransaction(transaction);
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

  function HandleGoBack(): void {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/");
  }

  const groupedTransactions = useMemo(() => {
    const groups: {
      readonly dateKey: string;
      readonly heading: string;
      readonly dayNet: number;
      readonly items: SerializedTransaction[];
    }[] = [];
    const groupMap = new Map<string, (typeof groups)[number]>();

    for (const transaction of ledgerState.items) {
      const dateKey = GetLocalDateKey(transaction.occurredAt);
      const existingGroup = groupMap.get(dateKey);
      const signedDelta = transaction.isDeleted
        ? 0
        : transaction.type === "INCOME"
          ? transaction.amount
          : -transaction.amount;

      if (existingGroup) {
        existingGroup.items.push(transaction);
        const updatedGroup = {
          ...existingGroup,
          dayNet: existingGroup.dayNet + signedDelta,
        };
        groupMap.set(dateKey, updatedGroup);
        const idx = groups.findIndex((entry) => entry.dateKey === dateKey);
        if (idx >= 0) {
          groups[idx] = updatedGroup;
        }
      } else {
        const nextGroup = {
          dateKey,
          heading: FormatDateDivider(transaction.occurredAt),
          dayNet: signedDelta,
          items: [transaction],
        };
        groupMap.set(dateKey, nextGroup);
        groups.push(nextGroup);
      }
    }

    return groups;
  }, [ledgerState.items]);

  const activeWalletLabel =
    walletFilterId === "ALL"
      ? "All wallets"
      : wallets.find((wallet) => wallet.id === walletFilterId)?.name ?? "Wallet";
  const hasActiveAdvancedFilters = categoryFilter !== "ALL" || datePreset !== "ALL";
  const showRemovableChips =
    categoryFilter !== "ALL" ||
    datePreset === "CUSTOM" ||
    datePreset === "TODAY" ||
    datePreset === "7D";
  const dateRangePillLabel = FormatDatePresetLabel(datePreset, dateFrom, dateTo);
  const dateRangeMonoLabel = FormatDateRangeMono(datePreset, dateFrom, dateTo);
  const netSign = ledgerState.summary.netAmount >= 0 ? "+" : "-";

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <ScreenHeader
        title="Transactions"
        leftSlot={
          <IconButton44
            icon={<ArrowLeftIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleGoBack}
            accessibilityLabel="Back"
          />
        }
        rightSlot={
          <View style={styles.filterHeaderBtnWrap}>
            <IconButton44
              icon={
                <SlidersHorizontalIcon
                  size={20}
                  color={colors.inkPrimary}
                  weight="regular"
                />
              }
              onPress={() => {
                void TriggerLightImpact();
                setIsFilterSheetOpen(true);
              }}
              accessibilityLabel="Filter transactions"
            />
            {hasActiveAdvancedFilters ? (
              <View
                pointerEvents="none"
                style={[
                  styles.filterHeaderDot,
                  {
                    backgroundColor: colors.accent,
                    borderColor: colors.canvas,
                  },
                ]}
              />
            ) : null}
          </View>
        }
      />

      <View
        style={[
          styles.controlsBar,
          {
            backgroundColor: colors.canvas,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <View style={styles.controlsInner}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.walletFilterRow}
          >
            <Pressable
              onPress={() => {
                void TriggerLightImpact();
                setWalletFilterId("ALL");
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: walletFilterId === "ALL" }}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    walletFilterId === "ALL" ? colors.inkPrimary : colors.surface,
                  borderColor:
                    walletFilterId === "ALL" ? colors.inkPrimary : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  Typography.label,
                  {
                    color:
                      walletFilterId === "ALL" ? colors.onPrimary : colors.inkSecondary,
                  },
                ]}
              >
                All wallets
              </Text>
            </Pressable>

            {wallets.map((wallet) => {
              const isSelected = walletFilterId === wallet.id;
              return (
                <Pressable
                  key={wallet.id}
                  onPress={() => {
                    void TriggerLightImpact();
                    setWalletFilterId(wallet.id);
                  }}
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

          <View style={styles.searchDateRow}>
            <View
              style={[
                styles.searchShell,
                { backgroundColor: colors.surfaceInset },
              ]}
            >
              <MagnifyingGlassIcon size={15} color={colors.inkMuted} weight="regular" />
              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Search notes..."
                placeholderTextColor={colors.inkPlaceholder}
                selectionColor={colors.accent}
                cursorColor={colors.inkPrimary}
                returnKeyType="search"
                style={[Typography.bodySm, styles.searchInput, { color: colors.inkPrimary }]}
              />
              {searchInput.length > 0 ? (
                <Pressable
                  onPress={() => setSearchInput("")}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                >
                  <XIcon size={14} color={colors.inkMuted} weight="regular" />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              onPress={() => {
                void TriggerLightImpact();
                setIsFilterSheetOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Date range ${dateRangePillLabel}`}
              style={({ pressed }) => [
                styles.dateTriggerBtn,
                {
                  backgroundColor:
                    datePreset !== "ALL"
                      ? colors.accentSoft
                      : pressed
                        ? colors.surfaceInset
                        : colors.surface,
                  borderColor:
                    datePreset !== "ALL" ? colors.accentBorder : colors.borderSubtle,
                },
              ]}
            >
              <CalendarBlankIcon
                size={15}
                color={datePreset !== "ALL" ? colors.accent : colors.inkSecondary}
                weight="regular"
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.dateTriggerText,
                  { color: datePreset !== "ALL" ? colors.accent : colors.inkSecondary },
                ]}
              >
                {dateRangePillLabel}
              </Text>
            </Pressable>
          </View>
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
            onRefresh={HandleRefresh}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.contentColumn}>
          <View
            style={[
              styles.cashflowCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.cashflowTopRow}>
              <View style={styles.cashflowScope}>
                <WalletIcon size={14} color={colors.inkMuted} weight="regular" />
                <Text
                  numberOfLines={1}
                  style={[styles.cashflowScopeText, { color: colors.inkSecondary }]}
                >
                  {activeWalletLabel}
                </Text>
              </View>
              <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>
                {dateRangeMonoLabel} · {ledgerState.summary.totalCount}
              </Text>
            </View>

            <View
              style={[styles.cashflowSplitRow, { borderTopColor: colors.borderSubtle }]}
            >
              <View style={styles.cashflowCol}>
                <Text style={[Typography.caption, { color: colors.inkMuted }]}>Expense</Text>
                <Text
                  numberOfLines={1}
                  style={[styles.cashflowValue, { color: colors.inkPrimary }]}
                >
                  {isBalanceMasked
                    ? "-Rp •••••••"
                    : `-${FormatIdr(ledgerState.summary.totalExpense)}`}
                </Text>
              </View>

              <View
                style={[styles.cashflowDivider, { backgroundColor: colors.borderSubtle }]}
              />

              <View style={styles.cashflowCol}>
                <Text style={[Typography.caption, { color: colors.inkMuted }]}>Income</Text>
                <Text
                  numberOfLines={1}
                  style={[styles.cashflowValue, { color: colors.accent }]}
                >
                  {isBalanceMasked
                    ? "+Rp •••••••"
                    : `+${FormatIdr(ledgerState.summary.totalIncome)}`}
                </Text>
              </View>
            </View>

            <View style={[styles.cashflowNetRow, { borderTopColor: colors.borderSubtle }]}>
              <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                Net cashflow
              </Text>
              <Text
                style={[
                  styles.cashflowNetVal,
                  {
                    color:
                      ledgerState.summary.netAmount >= 0
                        ? colors.accent
                        : colors.inkPrimary,
                  },
                ]}
              >
                {isBalanceMasked
                  ? `${netSign}Rp •••••••`
                  : `${netSign}${FormatIdr(Math.abs(ledgerState.summary.netAmount))}`}
              </Text>
            </View>
          </View>

          <View
            style={[styles.typeStripTrack, { backgroundColor: colors.surfaceInset }]}
            accessibilityRole="tablist"
          >
            {TYPE_OPTIONS.map((option) => {
              const isSelected = typeFilter === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => HandleSelectType(option.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.typeStripBtn,
                    isSelected
                      ? {
                          backgroundColor: colors.surface,
                          borderColor: colors.borderSubtle,
                          borderWidth: 1,
                        }
                      : undefined,
                  ]}
                >
                  <Text
                    style={[
                      Typography.label,
                      { color: isSelected ? colors.inkPrimary : colors.inkSecondary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {showRemovableChips ? (
            <View style={styles.activeChipsBar}>
              {categoryFilter !== "ALL" ? (
                <Pressable
                  onPress={() => {
                    void TriggerLightImpact();
                    setCategoryFilter("ALL");
                  }}
                  style={[
                    styles.activeFilterChip,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.accentBorder,
                    },
                  ]}
                >
                  <Text style={[styles.activeChipText, { color: colors.accent }]}>
                    {GetCategoryLabel(categoryFilter)}
                  </Text>
                  <XIcon size={11} color={colors.accent} weight="regular" />
                </Pressable>
              ) : null}

              {datePreset === "CUSTOM" || datePreset === "TODAY" || datePreset === "7D" ? (
                <Pressable
                  onPress={() => {
                    void TriggerLightImpact();
                    const resetBounds = GetPresetDateBounds(INITIAL_PRESET);
                    setDatePreset(INITIAL_PRESET);
                    setDateFrom(resetBounds.dateFrom);
                    setDateTo(resetBounds.dateTo);
                  }}
                  style={[
                    styles.activeFilterChip,
                    {
                      backgroundColor: colors.accentSoft,
                      borderColor: colors.accentBorder,
                    },
                  ]}
                >
                  <Text style={[Typography.metaMono, { color: colors.accent }]}>
                    {dateRangeMonoLabel}
                  </Text>
                  <XIcon size={11} color={colors.accent} weight="regular" />
                </Pressable>
              ) : null}

              <Pressable onPress={HandleResetFilters} hitSlop={8}>
                <Text style={[Typography.caption, { color: colors.inkMuted }]}>Clear all</Text>
              </Pressable>
            </View>
          ) : null}

          {isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                Loading transactions...
              </Text>
            </View>
          ) : ledgerState.errorMessage ? (
            <View style={styles.centerState}>
              <Text style={[Typography.bodySm, { color: colors.danger, textAlign: "center" }]}>
                {ledgerState.errorMessage}
              </Text>
              <View style={styles.stateButtonWrap}>
                <SecondaryButton label="Retry" onPress={HandleRefresh} />
              </View>
            </View>
          ) : groupedTransactions.length === 0 ? (
            <View style={styles.centerState}>
              <FunnelSimpleIcon size={26} color={colors.inkMuted} weight="regular" />
              <Text style={[Typography.bodyMdStrong, { color: colors.inkPrimary }]}>
                No transactions found
              </Text>
              <Text
                style={[
                  Typography.bodySm,
                  styles.emptySubtext,
                  { color: colors.inkSecondary },
                ]}
              >
                Try widening the date range, switching wallet, or clearing active filters.
              </Text>
              <View style={styles.stateButtonWrap}>
                <SecondaryButton label="Reset filters" onPress={HandleResetFilters} />
              </View>
            </View>
          ) : (
            <View style={styles.groupsStack}>
              {groupedTransactions.map((group) => {
                const daySign = group.dayNet > 0 ? "+" : group.dayNet < 0 ? "-" : "";
                return (
                  <View key={group.dateKey} style={styles.dateGroup}>
                    <View style={styles.dateGroupHeader}>
                      <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                        {group.heading}
                      </Text>
                      <Text
                        style={[
                          Typography.metaMono,
                          styles.tabularMono,
                          { color: colors.inkMuted },
                        ]}
                      >
                        {isBalanceMasked
                          ? `${daySign}Rp •••••••`
                          : `${daySign}${FormatIdr(Math.abs(group.dayNet))}`}
                      </Text>
                    </View>

                    <View style={styles.cardStack}>
                      {group.items.map((transaction, itemIndex) => (
                        <TransactionLedgerCard
                          key={transaction.id}
                          transaction={transaction}
                          index={itemIndex}
                          isBalanceMasked={isBalanceMasked}
                          isDeleting={deletingTransactionId === transaction.id}
                          onEdit={HandleEditTransaction}
                          onDelete={(target) => {
                            void HandleDeleteTransaction(target);
                          }}
                        />
                      ))}
                    </View>
                  </View>
                );
              })}

              {ledgerState.hasMore ? (
                <View style={styles.loadMoreWrap}>
                  <Pressable
                    onPress={() => {
                      void HandleLoadMore();
                    }}
                    disabled={isLoadingMore}
                    style={[
                      styles.loadMorePill,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[Typography.caption, { color: colors.inkSecondary }]}>
                      {isLoadingMore ? "Loading more..." : "Load more transactions"}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.canvas,
            borderTopColor: colors.borderSubtle,
            paddingBottom: Math.max(insets.bottom, Space.sm) + Space.xs,
          },
        ]}
      >
        <View style={styles.bottomBarInner}>
          <PrimaryButton
            label="Add transaction"
            onPress={HandleOpenAddTransaction}
            disabled={wallets.length === 0}
            leadingIcon={<PlusIcon size={17} color={colors.onPrimary} weight="regular" />}
          />
        </View>
      </View>

      {isFilterSheetOpen ? (
        <FilterTransactionsSheet
          key={`${datePreset}-${dateFrom}-${dateTo}-${categoryFilter}`}
          initialDatePreset={datePreset}
          initialDateFrom={dateFrom}
          initialDateTo={dateTo}
          initialCategory={categoryFilter}
          activeTypeFilter={typeFilter}
          onClose={() => setIsFilterSheetOpen(false)}
          onApply={HandleApplyFilters}
          onReset={HandleResetFilters}
        />
      ) : null}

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
  filterHeaderBtnWrap: {
    position: "relative",
  },
  filterHeaderDot: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
  },
  controlsBar: {
    borderBottomWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: Space.md,
    alignItems: "center",
  },
  controlsInner: {
    width: "100%",
    maxWidth: 640,
    gap: 9,
  },
  walletFilterRow: {
    gap: Space.xs,
  },
  filterPill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  searchShell: {
    flex: 1,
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
  dateTriggerBtn: {
    height: 40,
    paddingHorizontal: 11,
    borderRadius: Radius.control,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 150,
  },
  dateTriggerText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
    flexShrink: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Space.md,
    paddingTop: Space.md,
    paddingBottom: Space.xl,
    alignItems: "center",
  },
  contentColumn: {
    width: "100%",
    maxWidth: 640,
    gap: 14,
  },
  cashflowCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 10,
  },
  cashflowTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  cashflowScope: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  cashflowScopeText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12.5,
    lineHeight: 17,
    flexShrink: 1,
  },
  cashflowSplitRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 10,
    borderTopWidth: 1,
    gap: Space.sm,
  },
  cashflowCol: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  cashflowDivider: {
    width: 1,
    height: 30,
  },
  cashflowValue: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  cashflowNetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 1,
  },
  cashflowNetVal: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ["tabular-nums"],
  },
  typeStripTrack: {
    flexDirection: "row",
    padding: 4,
    borderRadius: Radius.card,
    gap: 4,
  },
  typeStripBtn: {
    flex: 1,
    height: 34,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  activeChipsBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  activeFilterChip: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  activeChipText: {
    fontFamily: FontFamilies.medium,
    fontSize: 11.5,
    lineHeight: 15,
  },
  centerState: {
    paddingVertical: 40,
    paddingHorizontal: Space.lg,
    alignItems: "center",
    gap: Space.xs,
  },
  emptySubtext: {
    textAlign: "center",
    maxWidth: 260,
  },
  stateButtonWrap: {
    marginTop: Space.xs,
    width: 160,
  },
  groupsStack: {
    gap: 16,
  },
  dateGroup: {
    gap: Space.xs,
  },
  dateGroupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  tabularMono: {
    fontVariant: ["tabular-nums"],
  },
  cardStack: {
    gap: Space.xs,
  },
  loadMoreWrap: {
    alignItems: "center",
    paddingTop: Space.xs,
  },
  loadMorePill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingTop: Space.sm,
    paddingHorizontal: Space.md,
    alignItems: "center",
  },
  bottomBarInner: {
    width: "100%",
    maxWidth: 640,
  },
});
