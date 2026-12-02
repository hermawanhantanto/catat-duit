import { router } from "expo-router";
import {
  ArrowDownLeftIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  WarningCircleIcon,
} from "phosphor-react-native";
import { useState } from "react";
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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiRequestError } from "@/api/client";
import {
  CreateTransactionRequest,
  UpdateTransactionRequest,
} from "@/api/transaction.api";
import { PrimaryButton } from "@/components/ui/Button";
import { IconButton44, ScreenHeader } from "@/components/ui/ScreenHeader";
import { WalletTypeIcon } from "@/components/ui/WalletTypeIcon";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { useFinanceStore } from "@/store/finance.store";
import { FontFamilies, Radius, Space, Typography } from "@/theme/tokens";
import {
  CategoryIcon,
  GetCategoriesForType,
  GetDefaultCategoryForType,
  type TransactionCategory,
  type TransactionType,
} from "@/utils/categories";
import {
  BuildLocalOccurredAtIso,
  FormatDateInputValue,
  FormatTimeInputValue,
} from "@/utils/date-range";
import {
  FormatDigitsWithDots,
  FormatIdr,
  ParseFormattedIdr,
} from "@/utils/format";
import {
  TriggerLightImpact,
  TriggerSuccessNotification,
  TriggerWarningNotification,
} from "@/utils/haptics";

const MAX_NOTE_LENGTH = 200;

const EXPENSE_PRESETS: readonly { readonly label: string; readonly amount: number }[] = [
  { label: "+10rb", amount: 10_000 },
  { label: "+25rb", amount: 25_000 },
  { label: "+50rb", amount: 50_000 },
  { label: "+100rb", amount: 100_000 },
];

const INCOME_PRESETS: readonly { readonly label: string; readonly amount: number }[] = [
  { label: "+500rb", amount: 500_000 },
  { label: "+1jt", amount: 1_000_000 },
  { label: "+5jt", amount: 5_000_000 },
  { label: "+10jt", amount: 10_000_000 },
];

export default function AddTransactionScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const token = useAuthStore((state) => state.token);
  const SignOut = useAuthStore((state) => state.SignOut);

  const wallets = useFinanceStore((state) => state.wallets);
  const activeWalletId = useFinanceStore((state) => state.activeWalletId);
  const editingTransaction = useFinanceStore((state) => state.editingLedgerTransaction);
  const UpdateWalletBalance = useFinanceStore((state) => state.UpdateWalletBalance);
  const SetEditingLedgerTransaction = useFinanceStore(
    (state) => state.SetEditingLedgerTransaction,
  );
  const BumpLedgerRevision = useFinanceStore((state) => state.BumpLedgerRevision);

  const isEditing = editingTransaction !== null;
  const initialOccurredDate = editingTransaction
    ? new Date(editingTransaction.occurredAt)
    : new Date();
  const safeInitialDate = Number.isNaN(initialOccurredDate.getTime())
    ? new Date()
    : initialOccurredDate;
  const fallbackWalletId = activeWalletId ?? wallets[0]?.id ?? "";

  const [type, setType] = useState<TransactionType>(
    editingTransaction ? editingTransaction.type : "EXPENSE",
  );
  const [amountInput, setAmountInput] = useState<string>(
    editingTransaction
      ? FormatDigitsWithDots(String(Math.round(Math.abs(editingTransaction.amount))))
      : "",
  );
  const [selectedWalletId, setSelectedWalletId] = useState<string>(
    editingTransaction ? editingTransaction.walletId : fallbackWalletId,
  );
  const [category, setCategory] = useState<TransactionCategory>(
    editingTransaction ? editingTransaction.category : "FOODS_DRINKS",
  );
  const [note, setNote] = useState<string>(editingTransaction ? editingTransaction.note : "");
  const [dateInput, setDateInput] = useState<string>(FormatDateInputValue(safeInitialDate));
  const [timeInput, setTimeInput] = useState<string>(FormatTimeInputValue(safeInitialDate));
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedWallet =
    wallets.find((wallet) => wallet.id === selectedWalletId) ?? wallets[0] ?? null;
  const availableCategories = GetCategoriesForType(type);
  const activePresets = type === "INCOME" ? INCOME_PRESETS : EXPENSE_PRESETS;

  function HandleGoBack(): void {
    SetEditingLedgerTransaction(null);
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/transactions");
  }

  function HandleSelectType(nextType: TransactionType): void {
    if (nextType === type || isSubmitting) {
      return;
    }

    void TriggerLightImpact();
    setType(nextType);
    setFormError(null);

    const nextCategories = GetCategoriesForType(nextType);
    if (!nextCategories.some((item) => item.value === category)) {
      setCategory(nextCategories[0]?.value ?? GetDefaultCategoryForType(nextType));
    }
  }

  function HandleAddPreset(presetAmount: number): void {
    if (isSubmitting) {
      return;
    }

    void TriggerLightImpact();
    const currentAmount = ParseFormattedIdr(amountInput);
    const nextAmount = currentAmount + presetAmount;
    setAmountInput(FormatDigitsWithDots(String(nextAmount)));
    if (formError) {
      setFormError(null);
    }
  }

  async function HandleSubmit(): Promise<void> {
    if (!token || isSubmitting) {
      return;
    }

    Keyboard.dismiss();

    const parsedAmount = ParseFormattedIdr(amountInput);
    if (parsedAmount <= 0) {
      void TriggerWarningNotification();
      setFormError("Amount must be greater than Rp 0.");
      return;
    }

    if (!selectedWallet) {
      void TriggerWarningNotification();
      setFormError("Please select a wallet.");
      return;
    }

    const trimmedNote = note.trim();
    if (trimmedNote.length === 0) {
      void TriggerWarningNotification();
      setFormError("Please enter a short description for this transaction.");
      return;
    }

    const occurredAtIso = BuildLocalOccurredAtIso(dateInput, timeInput);
    if (!occurredAtIso) {
      void TriggerWarningNotification();
      setFormError("Use YYYY-MM-DD for Date and HH:MM for Time.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingTransaction) {
        const result = await UpdateTransactionRequest(token, editingTransaction.id, {
          walletId: selectedWallet.id,
          type,
          amount: parsedAmount,
          category,
          note: trimmedNote,
          occurredAt: occurredAtIso,
        });

        UpdateWalletBalance(result.transaction.walletId, result.walletBalance);
        if (result.previousWalletId && result.previousWalletBalance !== undefined) {
          UpdateWalletBalance(result.previousWalletId, result.previousWalletBalance);
        }
      } else {
        const result = await CreateTransactionRequest(token, {
          walletId: selectedWallet.id,
          type,
          amount: parsedAmount,
          category,
          note: trimmedNote,
          occurredAt: occurredAtIso,
        });

        UpdateWalletBalance(result.transaction.walletId, result.walletBalance);
      }

      BumpLedgerRevision();
      SetEditingLedgerTransaction(null);
      void TriggerSuccessNotification();

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/transactions");
      }
    } catch (error: unknown) {
      void TriggerWarningNotification();
      if (error instanceof ApiRequestError && error.statusCode === 401) {
        await SignOut();
        return;
      }

      setFormError(
        error instanceof Error ? error.message : "Unable to save transaction.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <ScreenHeader
        title={isEditing ? "Edit transaction" : "Add transaction"}
        leftSlot={
          <IconButton44
            icon={<ArrowLeftIcon size={20} color={colors.inkPrimary} weight="regular" />}
            onPress={HandleGoBack}
            disabled={isSubmitting}
            accessibilityLabel="Back to transactions"
          />
        }
      />

      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formColumn}>
            <View
              style={[styles.typeToggleTrack, { backgroundColor: colors.surfaceInset }]}
              accessibilityRole="tablist"
            >
              <Pressable
                onPress={() => HandleSelectType("EXPENSE")}
                disabled={isSubmitting}
                accessibilityRole="tab"
                accessibilityState={{ selected: type === "EXPENSE" }}
                style={[
                  styles.typeOption,
                  type === "EXPENSE"
                    ? {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderSubtle,
                        borderWidth: 1,
                      }
                    : undefined,
                ]}
              >
                <ArrowUpRightIcon
                  size={15}
                  color={type === "EXPENSE" ? colors.inkPrimary : colors.inkSecondary}
                  weight="regular"
                />
                <Text
                  style={[
                    Typography.label,
                    { color: type === "EXPENSE" ? colors.inkPrimary : colors.inkSecondary },
                  ]}
                >
                  Expense
                </Text>
              </Pressable>

              <Pressable
                onPress={() => HandleSelectType("INCOME")}
                disabled={isSubmitting}
                accessibilityRole="tab"
                accessibilityState={{ selected: type === "INCOME" }}
                style={[
                  styles.typeOption,
                  type === "INCOME"
                    ? {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.accentBorder,
                        borderWidth: 1,
                      }
                    : undefined,
                ]}
              >
                <ArrowDownLeftIcon
                  size={15}
                  color={type === "INCOME" ? colors.accent : colors.inkSecondary}
                  weight="regular"
                />
                <Text
                  style={[
                    Typography.label,
                    { color: type === "INCOME" ? colors.accent : colors.inkSecondary },
                  ]}
                >
                  Income
                </Text>
              </Pressable>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>Amount (IDR)</Text>
              <View
                style={[
                  styles.amountFocusRing,
                  {
                    borderColor: isAmountFocused ? colors.accentSoft : "transparent",
                  },
                ]}
              >
                <View
                  style={[
                    styles.amountShell,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isAmountFocused ? colors.inkPrimary : colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.currencyPrefix, { color: colors.inkMuted }]}>Rp</Text>
                  <TextInput
                    value={amountInput}
                    onChangeText={(raw) => {
                      setAmountInput(FormatDigitsWithDots(raw));
                      if (formError) {
                        setFormError(null);
                      }
                    }}
                    onFocus={() => setIsAmountFocused(true)}
                    onBlur={() => setIsAmountFocused(false)}
                    placeholder="0"
                    placeholderTextColor={colors.inkPlaceholder}
                    selectionColor={colors.accent}
                    cursorColor={colors.inkPrimary}
                    keyboardType="number-pad"
                    editable={!isSubmitting}
                    style={[styles.amountInput, { color: colors.inkPrimary }]}
                  />
                </View>
              </View>

              <View style={styles.presetsRow}>
                {activePresets.map((preset) => (
                  <Pressable
                    key={preset.label}
                    onPress={() => HandleAddPreset(preset.amount)}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${preset.label}`}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        backgroundColor: pressed ? colors.surfaceInset : colors.surface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[Typography.caption, { color: colors.inkSecondary }]}>
                      {preset.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[Typography.label, { color: colors.inkPrimary }]}>Wallet</Text>
                {selectedWallet ? (
                  <Text
                    style={[
                      Typography.metaMono,
                      styles.tabularMono,
                      { color: colors.inkMuted },
                    ]}
                  >
                    Bal {FormatIdr(selectedWallet.balance)}
                  </Text>
                ) : null}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.walletChipRow}
              >
                {wallets.map((wallet) => {
                  const isSelected = selectedWallet?.id === wallet.id;
                  return (
                    <Pressable
                      key={wallet.id}
                      onPress={() => {
                        if (isSubmitting) {
                          return;
                        }
                        void TriggerLightImpact();
                        setSelectedWalletId(wallet.id);
                      }}
                      disabled={isSubmitting}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.walletChip,
                        {
                          backgroundColor: colors.surface,
                          borderColor: isSelected ? colors.inkPrimary : colors.borderSubtle,
                          borderWidth: isSelected ? 1.5 : 1,
                        },
                      ]}
                    >
                      <WalletTypeIcon
                        type={wallet.type}
                        size={15}
                        color={isSelected ? colors.accent : colors.inkSecondary}
                      />
                      <Text
                        style={[
                          Typography.label,
                          { color: isSelected ? colors.inkPrimary : colors.inkSecondary },
                        ]}
                      >
                        {wallet.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>Category</Text>
              <View style={styles.categoryGrid}>
                {availableCategories.map((option) => {
                  const isSelected = option.value === category;
                  const isIncomeSelected = isSelected && type === "INCOME";
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        if (isSubmitting) {
                          return;
                        }
                        void TriggerLightImpact();
                        setCategory(option.value);
                      }}
                      disabled={isSubmitting}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.categoryTile,
                        {
                          backgroundColor: isIncomeSelected
                            ? colors.accentSoft
                            : colors.surface,
                          borderColor: isIncomeSelected
                            ? colors.accent
                            : isSelected
                              ? colors.inkPrimary
                              : colors.borderSubtle,
                          borderWidth: isSelected ? 1.5 : 1,
                        },
                      ]}
                    >
                      <CategoryIcon
                        category={option.value}
                        size={18}
                        color={
                          isIncomeSelected
                            ? colors.accent
                            : isSelected
                              ? colors.inkPrimary
                              : colors.inkMuted
                        }
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.categoryTileLabel,
                          {
                            color: isIncomeSelected
                              ? colors.accent
                              : isSelected
                                ? colors.inkPrimary
                                : colors.inkSecondary,
                          },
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
              <View style={styles.labelRow}>
                <Text style={[Typography.label, { color: colors.inkPrimary }]}>Note</Text>
                <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>
                  {note.length}/{MAX_NOTE_LENGTH}
                </Text>
              </View>
              <View
                style={[
                  styles.amountFocusRing,
                  {
                    borderColor: isNoteFocused ? colors.accentSoft : "transparent",
                  },
                ]}
              >
                <View
                  style={[
                    styles.noteShell,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isNoteFocused ? colors.inkPrimary : colors.borderStrong,
                    },
                  ]}
                >
                  <TextInput
                    value={note}
                    onChangeText={(value) => {
                      setNote(value);
                      if (formError) {
                        setFormError(null);
                      }
                    }}
                    onFocus={() => setIsNoteFocused(true)}
                    onBlur={() => setIsNoteFocused(false)}
                    placeholder="e.g. Kopi susu, Parkir, Gajian"
                    placeholderTextColor={colors.inkPlaceholder}
                    selectionColor={colors.accent}
                    cursorColor={colors.inkPrimary}
                    maxLength={MAX_NOTE_LENGTH}
                    editable={!isSubmitting}
                    returnKeyType="done"
                    style={[Typography.bodyMd, styles.noteInput, { color: colors.inkPrimary }]}
                  />
                </View>
              </View>
            </View>

            <View style={styles.dateTimeRow}>
              <View style={styles.dateTimeCol}>
                <Text style={[Typography.label, { color: colors.inkPrimary }]}>Date</Text>
                <View
                  style={[
                    styles.monoInputShell,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <TextInput
                    value={dateInput}
                    onChangeText={(value) => {
                      setDateInput(value);
                      if (formError) {
                        setFormError(null);
                      }
                    }}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.inkPlaceholder}
                    selectionColor={colors.accent}
                    cursorColor={colors.inkPrimary}
                    maxLength={10}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    style={[styles.monoInputText, { color: colors.inkPrimary }]}
                  />
                </View>
              </View>

              <View style={styles.dateTimeCol}>
                <Text style={[Typography.label, { color: colors.inkPrimary }]}>Time</Text>
                <View
                  style={[
                    styles.monoInputShell,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <TextInput
                    value={timeInput}
                    onChangeText={(value) => {
                      setTimeInput(value);
                      if (formError) {
                        setFormError(null);
                      }
                    }}
                    placeholder="HH:MM"
                    placeholderTextColor={colors.inkPlaceholder}
                    selectionColor={colors.accent}
                    cursorColor={colors.inkPrimary}
                    maxLength={5}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    style={[styles.monoInputText, { color: colors.inkPrimary }]}
                  />
                </View>
              </View>
            </View>

            {formError ? (
              <View
                accessibilityRole="alert"
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <WarningCircleIcon size={15} color={colors.danger} weight="regular" />
                <Text style={[Typography.caption, styles.errorText, { color: colors.danger }]}>
                  {formError}
                </Text>
              </View>
            ) : null}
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
              label={isEditing ? "Update transaction" : "Save transaction"}
              loadingLabel="Saving..."
              isLoading={isSubmitting}
              onPress={() => {
                void HandleSubmit();
              }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardWrap: {
    flex: 1,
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
  formColumn: {
    width: "100%",
    maxWidth: 640,
    gap: 18,
  },
  typeToggleTrack: {
    flexDirection: "row",
    padding: 4,
    borderRadius: Radius.card,
    gap: 4,
  },
  typeOption: {
    flex: 1,
    height: 38,
    borderRadius: Radius.control,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  tabularMono: {
    fontVariant: ["tabular-nums"],
  },
  amountFocusRing: {
    borderRadius: Radius.control + 2,
    borderWidth: 2,
  },
  amountShell: {
    height: 54,
    borderRadius: Radius.control,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  currencyPrefix: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 15,
    lineHeight: 20,
  },
  amountInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontFamily: FontFamilies.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  presetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Space.xs,
    paddingTop: 2,
  },
  presetChip: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  walletChipRow: {
    gap: Space.xs,
    paddingVertical: 2,
  },
  walletChip: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: Radius.control,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Space.xs,
  },
  categoryTile: {
    width: "31.5%",
    minHeight: 62,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  categoryTileLabel: {
    fontFamily: FontFamilies.medium,
    fontSize: 11.5,
    lineHeight: 15,
    textAlign: "center",
  },
  noteShell: {
    height: 46,
    borderRadius: Radius.control,
    borderWidth: 1,
    paddingHorizontal: Space.sm,
    justifyContent: "center",
  },
  noteInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
  },
  dateTimeRow: {
    flexDirection: "row",
    gap: Space.sm,
  },
  dateTimeCol: {
    flex: 1,
    gap: 6,
  },
  monoInputShell: {
    height: 44,
    borderRadius: Radius.control,
    borderWidth: 1,
    paddingHorizontal: Space.sm,
    justifyContent: "center",
  },
  monoInputText: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 13,
    lineHeight: 18,
    paddingVertical: 0,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: Radius.control,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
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
