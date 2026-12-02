import { router } from "expo-router";
import { ArrowLeftIcon } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiRequestError } from "@/api/client";
import {
  createWalletFormSchema,
  CreateUserWallet,
  type WalletType,
} from "@/api/wallet.api";
import { PrimaryButton } from "@/components/ui/Button";
import { IconButton44, ScreenHeader } from "@/components/ui/ScreenHeader";
import { TextField } from "@/components/ui/TextField";
import { ToastBanner } from "@/components/ui/ToastBanner";
import { WalletTypeIcon } from "@/components/ui/WalletTypeIcon";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useFinanceStore } from "@/store/finance.store";
import { FontFamilies, Motion, Radius, Space, Typography } from "@/theme/tokens";
import {
  FormatDigitsWithDots,
  FormatIdr,
  GetWalletTypeLabel,
  ParseFormattedIdr,
} from "@/utils/format";
import {
  TriggerLightImpact,
  TriggerSuccessNotification,
  TriggerWarningNotification,
} from "@/utils/haptics";

const MAX_WALLET_NAME_LENGTH = 50;
const TOAST_DURATION_MS = 3200;
const EASE_OUT_CURVE = Easing.bezier(0.16, 1, 0.3, 1);

const WALLET_TYPE_OPTIONS: readonly { readonly key: WalletType; readonly label: string }[] = [
  { key: "BANK", label: "Bank" },
  { key: "E_WALLET", label: "E-Wallet" },
  { key: "CASH", label: "Cash" },
  { key: "OTHER", label: "Other" },
];

const BALANCE_PRESETS: readonly { readonly label: string; readonly amount: number }[] = [
  { label: "+100rb", amount: 100_000 },
  { label: "+500rb", amount: 500_000 },
  { label: "+1jt", amount: 1_000_000 },
  { label: "+5jt", amount: 5_000_000 },
];

interface ToggleSwitchProps {
  readonly value: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}

function DefaultWalletSwitch({ value, disabled, onToggle }: ToggleSwitchProps) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();
  const thumbTranslateX = useSharedValue(value ? 19 : 0);

  useEffect(() => {
    const targetOffset = value ? 19 : 0;
    thumbTranslateX.set(
      isReducedMotion
        ? targetOffset
        : withTiming(targetOffset, {
            duration: Motion.baseMs,
            easing: EASE_OUT_CURVE,
          }),
    );
  }, [isReducedMotion, thumbTranslateX, value]);

  const animatedThumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbTranslateX.get() }],
  }));

  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel="Set as default wallet"
      style={[
        styles.switchTrack,
        {
          backgroundColor: value ? colors.accent : colors.surfaceHover,
          borderColor: value ? colors.accent : colors.borderSubtle,
          opacity: disabled ? 0.72 : 1,
        },
      ]}
    >
      <Animated.View style={[styles.switchThumb, animatedThumbStyle]} />
    </Pressable>
  );
}

export default function AddWalletScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const token = useAuthStore((state) => state.token);
  const SignOut = useAuthStore((state) => state.SignOut);

  const wallets = useFinanceStore((state) => state.wallets);
  const AddCreatedWallet = useFinanceStore((state) => state.AddCreatedWallet);

  const isFirstWallet = wallets.length === 0;

  const [walletName, setWalletName] = useState("");
  const [walletType, setWalletType] = useState<WalletType>("BANK");
  const [balanceDisplay, setBalanceDisplay] = useState("");
  const [isDefault, setIsDefault] = useState(isFirstWallet);
  const [isBalanceFocused, setIsBalanceFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);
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

  function HandleGoBack(): void {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/wallets");
  }

  function HandleWalletNameChange(nextValue: string): void {
    setWalletName(nextValue);
    if (nameError) {
      setNameError(null);
    }
  }

  function HandleSelectType(nextType: WalletType): void {
    void TriggerLightImpact();
    setWalletType(nextType);
  }

  function HandleBalanceChange(nextRawValue: string): void {
    setBalanceDisplay(FormatDigitsWithDots(nextRawValue));
    if (balanceError) {
      setBalanceError(null);
    }
  }

  function HandleAddPreset(deltaAmount: number): void {
    void TriggerLightImpact();
    const currentAmount = ParseFormattedIdr(balanceDisplay);
    const nextAmount = currentAmount + deltaAmount;
    setBalanceDisplay(FormatDigitsWithDots(String(nextAmount)));
    if (balanceError) {
      setBalanceError(null);
    }
  }

  function HandleToggleDefault(): void {
    if (isFirstWallet) {
      return;
    }

    void TriggerLightImpact();
    setIsDefault((previous) => !previous);
  }

  async function HandleSubmitCreateWallet(): Promise<void> {
    if (isSubmitting || !token) {
      return;
    }

    Keyboard.dismiss();

    const parsedBalance = ParseFormattedIdr(balanceDisplay);
    const effectiveDefault = isFirstWallet ? true : isDefault;

    const validation = createWalletFormSchema.safeParse({
      name: walletName,
      type: walletType,
      initialBalance: parsedBalance,
      isDefault: effectiveDefault,
    });

    if (!validation.success) {
      let nextNameError: string | null = null;
      let nextBalanceError: string | null = null;

      for (const issue of validation.error.issues) {
        const fieldName = issue.path[0];
        if (fieldName === "name" && !nextNameError) {
          nextNameError = issue.message;
        }
        if (fieldName === "initialBalance" && !nextBalanceError) {
          nextBalanceError = issue.message;
        }
      }

      setNameError(nextNameError);
      setBalanceError(nextBalanceError);
      void TriggerWarningNotification();
      return;
    }

    setIsSubmitting(true);
    setNameError(null);
    setBalanceError(null);

    try {
      const createdWallet = await CreateUserWallet(validation.data, token);
      AddCreatedWallet(createdWallet);
      void TriggerSuccessNotification();

      if (isFirstWallet) {
        router.replace("/");
        return;
      }

      if (router.canGoBack()) {
        router.back();
        return;
      }

      router.replace("/wallets");
    } catch (error: unknown) {
      void TriggerWarningNotification();

      if (error instanceof ApiRequestError) {
        if (error.statusCode === 401) {
          await SignOut();
          return;
        }

        if (error.code === "WALLET_NAME_EXISTS" || error.statusCode === 409) {
          setNameError("A wallet with this name already exists.");
          return;
        }

        if (error.fieldErrors.length > 0) {
          for (const issue of error.fieldErrors) {
            if (issue.field === "name") {
              setNameError(issue.message);
            }
            if (issue.field === "initialBalance") {
              setBalanceError(issue.message);
            }
          }
          return;
        }

        ShowToast(error.message);
      } else {
        ShowToast("Unable to create wallet right now. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const previewName = walletName.trim().length > 0 ? walletName.trim() : "Mandiri Livin";
  const previewBalance = ParseFormattedIdr(balanceDisplay);
  const effectiveDefaultFlag = isFirstWallet ? true : isDefault;

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <ScreenHeader
        title="Add wallet"
        leftSlot={
          <IconButton44
            icon={<ArrowLeftIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleGoBack}
            accessibilityLabel="Back to wallets"
          />
        }
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.contentColumn}>
            <View
              style={[
                styles.previewCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
              accessible={true}
              accessibilityLabel={`Wallet preview ${previewName}, ${FormatIdr(previewBalance)}`}
            >
              <View style={styles.previewLeft}>
                <View
                  style={[styles.previewIconWell, { backgroundColor: colors.accentSoft }]}
                >
                  <WalletTypeIcon type={walletType} size={19} color={colors.accent} />
                </View>

                <View style={styles.previewInfo}>
                  <View style={styles.previewNameRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        Typography.bodyMdStrong,
                        styles.previewNameText,
                        { color: colors.inkPrimary },
                      ]}
                    >
                      {previewName}
                    </Text>
                    {effectiveDefaultFlag ? (
                      <View
                        style={[styles.defaultChip, { backgroundColor: colors.accentSoft }]}
                      >
                        <Text style={[Typography.badgeMicro, { color: colors.accent }]}>
                          Default
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                    {GetWalletTypeLabel(walletType)} · IDR
                  </Text>
                </View>
              </View>

              <Text style={[Typography.amountRow, { color: colors.inkPrimary }]}>
                {FormatIdr(previewBalance)}
              </Text>
            </View>

            <View style={styles.nameFieldWrapper}>
              <Text style={[Typography.metaMono, styles.nameCounter, { color: colors.inkMuted }]}>
                {walletName.length}/{MAX_WALLET_NAME_LENGTH}
              </Text>
              <TextField
                label="Wallet name"
                value={walletName}
                onChangeText={HandleWalletNameChange}
                maxLength={MAX_WALLET_NAME_LENGTH}
                placeholder="e.g. Mandiri Livin, OVO, Kas Harian"
                autoCapitalize="words"
                returnKeyType="next"
                editable={!isSubmitting}
                helperText="Use a short name you naturally mention in chat."
                errorMessage={nameError}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>
                Wallet type
              </Text>
              <View style={styles.typeGrid}>
                {WALLET_TYPE_OPTIONS.map((option) => {
                  const isSelected = walletType === option.key;
                  return (
                    <Pressable
                      key={option.key}
                      onPress={() => HandleSelectType(option.key)}
                      disabled={isSubmitting}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.typeTile,
                        {
                          backgroundColor: colors.surface,
                          borderColor: isSelected
                            ? colors.inkPrimary
                            : colors.borderSubtle,
                          borderWidth: isSelected ? 1.5 : 1,
                        },
                      ]}
                    >
                      <WalletTypeIcon
                        type={option.key}
                        size={18}
                        color={isSelected ? colors.accent : colors.inkSecondary}
                      />
                      <Text
                        style={[
                          Typography.bodySmMedium,
                          { color: isSelected ? colors.inkPrimary : colors.inkSecondary },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>
                Initial balance
              </Text>

              <View
                style={[
                  styles.focusRing,
                  {
                    borderColor:
                      isBalanceFocused && !balanceError ? colors.accentSoft : "transparent",
                  },
                ]}
              >
                <View
                  style={[
                    styles.balanceShell,
                    {
                      backgroundColor: balanceError ? colors.dangerSoft : colors.surface,
                      borderColor: balanceError
                        ? colors.danger
                        : isBalanceFocused
                          ? colors.inkPrimary
                          : colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.currencyPrefix, { color: colors.inkMuted }]}>
                    Rp
                  </Text>
                  <TextInput
                    value={balanceDisplay}
                    onChangeText={HandleBalanceChange}
                    onFocus={() => setIsBalanceFocused(true)}
                    onBlur={() => setIsBalanceFocused(false)}
                    placeholder="0"
                    placeholderTextColor={colors.inkPlaceholder}
                    selectionColor={colors.accent}
                    cursorColor={colors.inkPrimary}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    editable={!isSubmitting}
                    style={[
                      Typography.bodyMdStrong,
                      styles.balanceInput,
                      { color: colors.inkPrimary },
                    ]}
                  />
                </View>
              </View>

              {balanceError ? (
                <Text style={[Typography.caption, { color: colors.danger }]}>
                  {balanceError}
                </Text>
              ) : null}

              <View style={styles.presetsRow}>
                {BALANCE_PRESETS.map((preset) => (
                  <Pressable
                    key={preset.label}
                    onPress={() => HandleAddPreset(preset.amount)}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${preset.label}`}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        backgroundColor: pressed
                          ? colors.surfaceHover
                          : colors.surfaceInset,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        Typography.caption,
                        styles.presetText,
                        { color: colors.inkSecondary },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View
              style={[
                styles.toggleCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.toggleCopy}>
                <Text style={[Typography.bodySmMedium, { color: colors.inkPrimary }]}>
                  Set as default wallet
                </Text>
                <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                  {isFirstWallet
                    ? "Your first wallet is automatically set as default."
                    : "Used automatically when opening a new chat."}
                </Text>
              </View>

              <DefaultWalletSwitch
                value={effectiveDefaultFlag}
                disabled={isFirstWallet || isSubmitting}
                onToggle={HandleToggleDefault}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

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
            label="Create wallet"
            loadingLabel="Creating wallet..."
            isLoading={isSubmitting}
            onPress={() => {
              void HandleSubmitCreateWallet();
            }}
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
  keyboardContainer: {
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
  previewCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Space.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  previewLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    minWidth: 0,
  },
  previewIconWell: {
    width: 40,
    height: 40,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  previewInfo: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  previewNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  previewNameText: {
    flexShrink: 1,
  },
  defaultChip: {
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: Radius.pill,
  },
  nameFieldWrapper: {
    position: "relative",
  },
  nameCounter: {
    position: "absolute",
    top: 1,
    right: 0,
    zIndex: 2,
  },
  fieldGroup: {
    gap: 8,
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Space.xs,
  },
  typeTile: {
    width: "48.8%",
    height: 52,
    borderRadius: Radius.control,
    paddingHorizontal: Space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  focusRing: {
    borderRadius: Radius.control + 2,
    borderWidth: 2,
  },
  balanceShell: {
    height: 46,
    borderRadius: Radius.control,
    borderWidth: 1,
    paddingHorizontal: Space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  currencyPrefix: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 15,
    lineHeight: 20,
  },
  balanceInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontVariant: ["tabular-nums"],
  },
  presetsRow: {
    flexDirection: "row",
    gap: 6,
  },
  presetChip: {
    flex: 1,
    height: 34,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  presetText: {
    fontFamily: FontFamilies.medium,
    fontVariant: ["tabular-nums"],
  },
  toggleCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  toggleCopy: {
    flex: 1,
    gap: 2,
  },
  switchTrack: {
    width: 46,
    height: 27,
    borderRadius: Radius.pill,
    borderWidth: 1,
    padding: 2,
    justifyContent: "center",
  },
  switchThumb: {
    width: 21,
    height: 21,
    borderRadius: Radius.pill,
    backgroundColor: "#fafafb",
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
