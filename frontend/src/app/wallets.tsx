import { router } from "expo-router";
import {
  ArrowLeftIcon,
  CaretRightIcon,
  EyeIcon,
  EyeSlashIcon,
  PlusIcon,
  WalletIcon,
} from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiRequestError } from "@/api/client";
import { type WalletType } from "@/api/wallet.api";
import { PrimaryButton } from "@/components/ui/Button";
import { IconButton44, ScreenHeader } from "@/components/ui/ScreenHeader";
import { ToastBanner } from "@/components/ui/ToastBanner";
import { WalletTypeIcon } from "@/components/ui/WalletTypeIcon";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useFinanceStore } from "@/store/finance.store";
import { Radius, Space, Typography } from "@/theme/tokens";
import { FormatIdr, GetWalletTypeLabel } from "@/utils/format";
import { TriggerLightImpact, TriggerMediumImpact } from "@/utils/haptics";

type WalletFilterKey = "ALL" | WalletType;

const WALLET_FILTERS: readonly { readonly key: WalletFilterKey; readonly label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "BANK", label: "Bank" },
  { key: "E_WALLET", label: "E-Wallet" },
  { key: "CASH", label: "Cash" },
  { key: "OTHER", label: "Other" },
];

const TOAST_DURATION_MS = 3000;

export default function ListWalletScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const SignOut = useAuthStore((state) => state.SignOut);

  const wallets = useFinanceStore((state) => state.wallets);
  const sessions = useFinanceStore((state) => state.sessions);
  const activeWalletId = useFinanceStore((state) => state.activeWalletId);
  const isBalanceMasked = useFinanceStore((state) => state.isBalanceMasked);
  const RefreshWallets = useFinanceStore((state) => state.RefreshWallets);
  const SelectActiveWallet = useFinanceStore((state) => state.SelectActiveWallet);
  const ToggleBalanceMask = useFinanceStore((state) => state.ToggleBalanceMask);

  const [selectedFilter, setSelectedFilter] = useState<WalletFilterKey>("ALL");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function ShowToast(message: string): void {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, TOAST_DURATION_MS);
  }

  async function HandleRefresh(): Promise<void> {
    if (!user || !token || isRefreshing) {
      return;
    }

    setIsRefreshing(true);
    try {
      await RefreshWallets(user.id, token);
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      const message =
        error instanceof Error ? error.message : "Unable to refresh wallets.";
      ShowToast(message);
    } finally {
      setIsRefreshing(false);
    }
  }

  function HandleGoBack(): void {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/");
  }

  function HandleOpenAddWallet(): void {
    router.push("/create-wallet");
  }

  function HandleSelectWallet(walletId: string): void {
    void TriggerMediumImpact();
    SelectActiveWallet(walletId);
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/");
  }

  function HandleToggleMask(): void {
    void TriggerLightImpact();
    ToggleBalanceMask();
  }

  function HandleSelectFilter(filterKey: WalletFilterKey): void {
    void TriggerLightImpact();
    setSelectedFilter(filterKey);
  }

  const totalBalance = wallets.reduce((accumulator, wallet) => accumulator + wallet.balance, 0);
  const filteredWallets =
    selectedFilter === "ALL"
      ? wallets
      : wallets.filter((wallet) => wallet.type === selectedFilter);

  const sessionCountByWallet = new Map<string, number>();
  for (const session of sessions) {
    const previousCount = sessionCountByWallet.get(session.walletId) ?? 0;
    sessionCountByWallet.set(session.walletId, previousCount + 1);
  }

  const walletWord = wallets.length === 1 ? "wallet" : "wallets";

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <ScreenHeader
        title="Wallets"
        leftSlot={
          <IconButton44
            icon={<ArrowLeftIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleGoBack}
            accessibilityLabel="Back to chat"
          />
        }
        rightSlot={
          <IconButton44
            icon={<PlusIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleOpenAddWallet}
            accessibilityLabel="Add wallet"
          />
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void HandleRefresh();
            }}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.contentColumn}>
          <View style={styles.balanceHeroBlock}>
            <View style={styles.balanceLabelRow}>
              <Text style={[Typography.label, { color: colors.inkSecondary }]}>
                Total balance
              </Text>
              <Pressable
                onPress={HandleToggleMask}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={isBalanceMasked ? "Show balances" : "Hide balances"}
                style={({ pressed }) => [
                  styles.maskPill,
                  {
                    backgroundColor: pressed ? colors.surfaceHover : colors.surfaceInset,
                  },
                ]}
              >
                {isBalanceMasked ? (
                  <EyeIcon size={14} color={colors.inkSecondary} weight="regular" />
                ) : (
                  <EyeSlashIcon size={14} color={colors.inkSecondary} weight="regular" />
                )}
                <Text style={[Typography.caption, { color: colors.inkSecondary }]}>
                  {isBalanceMasked ? "Show" : "Hide"}
                </Text>
              </Pressable>
            </View>

            <Text style={[Typography.balanceHero, { color: colors.inkPrimary }]}>
              {FormatIdr(totalBalance, isBalanceMasked)}
            </Text>

            <Text style={[Typography.caption, { color: colors.inkMuted }]}>
              {wallets.length} active {walletWord} in IDR
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {WALLET_FILTERS.map((filterItem) => {
              const isSelected = selectedFilter === filterItem.key;
              return (
                <Pressable
                  key={filterItem.key}
                  onPress={() => HandleSelectFilter(filterItem.key)}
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
                    {filterItem.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredWallets.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[styles.emptyIconWell, { backgroundColor: colors.surfaceInset }]}
              >
                <WalletIcon size={22} color={colors.inkMuted} weight="regular" />
              </View>
              <Text style={[Typography.bodyMdStrong, { color: colors.inkPrimary }]}>
                {wallets.length === 0 ? "No wallets yet" : "No wallets in this category"}
              </Text>
              <Text
                style={[
                  Typography.bodySm,
                  styles.emptyDescription,
                  { color: colors.inkSecondary },
                ]}
              >
                {wallets.length === 0
                  ? "Add your first bank, e-wallet, or cash wallet to start tracking in chat."
                  : "Switch filter to All or add a new wallet."}
              </Text>
            </View>
          ) : (
            <View style={styles.walletList}>
              {filteredWallets.map((wallet) => {
                const isActive = wallet.id === activeWalletId;
                const chatCount = sessionCountByWallet.get(wallet.id) ?? 0;
                const chatWord = chatCount === 1 ? "chat" : "chats";

                return (
                  <Pressable
                    key={wallet.id}
                    onPress={() => HandleSelectWallet(wallet.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${wallet.name}, ${FormatIdr(wallet.balance, isBalanceMasked)}`}
                    style={({ pressed }) => [
                      styles.walletCard,
                      {
                        backgroundColor: pressed ? colors.surfaceInset : colors.surface,
                        borderColor: isActive ? colors.accent : colors.borderSubtle,
                        borderWidth: isActive ? 1.5 : 1,
                      },
                    ]}
                  >
                    <View style={styles.walletLeft}>
                      <View
                        style={[
                          styles.walletIconBadge,
                          {
                            backgroundColor: isActive
                              ? colors.accentSoft
                              : colors.surfaceInset,
                          },
                        ]}
                      >
                        <WalletTypeIcon
                          type={wallet.type}
                          size={19}
                          color={isActive ? colors.accent : colors.inkPrimary}
                        />
                      </View>

                      <View style={styles.walletInfo}>
                        <View style={styles.walletNameRow}>
                          <Text
                            numberOfLines={1}
                            style={[
                              Typography.bodyMdStrong,
                              styles.walletNameText,
                              { color: colors.inkPrimary },
                            ]}
                          >
                            {wallet.name}
                          </Text>
                          {wallet.isDefault ? (
                            <View
                              style={[
                                styles.defaultChip,
                                { backgroundColor: colors.accentSoft },
                              ]}
                            >
                              <Text
                                style={[
                                  Typography.badgeMicro,
                                  { color: colors.accent },
                                ]}
                              >
                                Default
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                          {GetWalletTypeLabel(wallet.type)} · {chatCount} {chatWord}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.walletRight}>
                      <Text style={[Typography.amountRow, { color: colors.inkPrimary }]}>
                        {FormatIdr(wallet.balance, isBalanceMasked)}
                      </Text>
                      <CaretRightIcon size={15} color={colors.inkMuted} weight="regular" />
                    </View>
                  </Pressable>
                );
              })}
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
            paddingBottom: Math.max(insets.bottom, Space.md) + Space.xs,
          },
        ]}
      >
        <View style={styles.bottomBarInner}>
          <PrimaryButton
            label="Add wallet"
            onPress={HandleOpenAddWallet}
            leadingIcon={<PlusIcon size={17} color={colors.onPrimary} weight="regular" />}
          />
        </View>
      </View>

      <ToastBanner
        message={toastMessage}
        bottomOffset={Math.max(insets.bottom, Space.md) + 74}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Space.md,
    paddingTop: Space.lg,
    paddingBottom: Space.xxl,
    alignItems: "center",
  },
  contentColumn: {
    width: "100%",
    maxWidth: 520,
    gap: Space.lg,
  },
  balanceHeroBlock: {
    paddingHorizontal: Space.xxs,
    gap: 6,
  },
  balanceLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  maskPill: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
    paddingBottom: 2,
  },
  filterPill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  walletList: {
    gap: 10,
  },
  walletCard: {
    borderRadius: Radius.card,
    paddingVertical: 15,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  walletLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    minWidth: 0,
  },
  walletIconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  walletInfo: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  walletNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  walletNameText: {
    flexShrink: 1,
  },
  defaultChip: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: Radius.pill,
  },
  walletRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  emptyCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Space.xl,
    alignItems: "center",
    gap: Space.xs,
  },
  emptyIconWell: {
    width: 44,
    height: 44,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Space.xxs,
  },
  emptyDescription: {
    textAlign: "center",
    maxWidth: 280,
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingTop: Space.sm,
    paddingHorizontal: Space.md,
    alignItems: "center",
  },
  bottomBarInner: {
    width: "100%",
    maxWidth: 520,
  },
});
