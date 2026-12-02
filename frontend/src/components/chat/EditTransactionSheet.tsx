import { WarningCircleIcon, XIcon } from "phosphor-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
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
  FadeIn,
  SlideInDown,
  useReducedMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  type PatchTransactionPayload,
  type SerializedTransaction,
} from "@/api/transaction.api";
import { PrimaryButton } from "@/components/ui/Button";
import { IconButton44 } from "@/components/ui/ScreenHeader";
import { TextField } from "@/components/ui/TextField";
import { useAppTheme } from "@/hooks/use-theme";
import { FontFamilies, Motion, Radius, Space, Typography } from "@/theme/tokens";
import {
  CategoryIcon,
  GetCategoriesForType,
  GetDefaultCategoryForType,
  type TransactionCategory,
  type TransactionType,
} from "@/utils/categories";
import { FormatDigitsWithDots, ParseFormattedIdr } from "@/utils/format";
import { TriggerLightImpact } from "@/utils/haptics";

const ENTER_EASING = Easing.bezier(0.16, 1, 0.3, 1);

export interface EditTransactionSheetProps {
  readonly transaction: SerializedTransaction;
  readonly isSaving: boolean;
  readonly errorMessage: string | null;
  readonly onClose: () => void;
  readonly onSave: (
    transactionId: string,
    patch: PatchTransactionPayload,
  ) => Promise<void>;
}

export function EditTransactionSheet({
  transaction,
  isSaving,
  errorMessage,
  onClose,
  onSave,
}: EditTransactionSheetProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();

  const [type, setType] = useState<TransactionType>(transaction.type);
  const [note, setNote] = useState(transaction.note);
  const [amountInput, setAmountInput] = useState(
    FormatDigitsWithDots(String(Math.round(Math.abs(transaction.amount)))),
  );
  const [category, setCategory] = useState<TransactionCategory>(transaction.category);
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const availableCategories = GetCategoriesForType(type);
  const displayedError = localError ?? errorMessage;

  function HandleSelectType(nextType: TransactionType): void {
    if (nextType === type || isSaving) {
      return;
    }

    void TriggerLightImpact();
    setType(nextType);
    setLocalError(null);

    const matchingCategories = GetCategoriesForType(nextType);
    const hasMatchingCategory = matchingCategories.some((item) => item.value === category);
    if (!hasMatchingCategory) {
      setCategory(GetDefaultCategoryForType(nextType));
    }
  }

  function HandleAmountChange(rawText: string): void {
    setAmountInput(FormatDigitsWithDots(rawText));
    if (localError) {
      setLocalError(null);
    }
  }

  async function HandleSubmit(): Promise<void> {
    if (isSaving) {
      return;
    }

    const trimmedNote = note.trim();
    if (trimmedNote.length === 0) {
      setLocalError("Please enter a short description for this transaction.");
      return;
    }

    const parsedAmount = ParseFormattedIdr(amountInput);
    if (parsedAmount <= 0) {
      setLocalError("Amount must be greater than Rp 0.");
      return;
    }

    const hasChanges =
      type !== transaction.type ||
      parsedAmount !== transaction.amount ||
      category !== transaction.category ||
      trimmedNote !== transaction.note;

    if (!hasChanges) {
      onClose();
      return;
    }

    setLocalError(null);
    await onSave(transaction.id, {
      type,
      amount: parsedAmount,
      category,
      note: trimmedNote,
    });
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (!isSaving) {
          onClose();
        }
      }}
    >
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Animated.View
          entering={isReducedMotion ? undefined : FadeIn.duration(Motion.fastMs)}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        >
          <Pressable
            style={styles.backdropPressable}
            onPress={() => {
              if (!isSaving) {
                onClose();
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Close edit transaction sheet"
          />
        </Animated.View>

        <Animated.View
          entering={
            isReducedMotion
              ? undefined
              : SlideInDown.duration(Motion.baseMs).easing(ENTER_EASING)
          }
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom, Space.md) + Space.xs,
            },
          ]}
        >
          <View style={styles.grabberWrap}>
            <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
          </View>

          <View style={styles.headerRow}>
            <View style={styles.headerTextWrap}>
              <Text style={[Typography.navTitle, { color: colors.inkPrimary }]}>
                Edit transaction
              </Text>
              <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                {transaction.walletName}
              </Text>
            </View>
            <IconButton44
              icon={<XIcon size={18} color={colors.inkPrimary} weight="regular" />}
              onPress={onClose}
              disabled={isSaving}
              accessibilityLabel="Close edit sheet"
            />
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formContent}
          >
            <View style={styles.fieldGroup}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>Type</Text>
              <View style={[styles.segmentedTrack, { backgroundColor: colors.surfaceInset }]}>
                <Pressable
                  onPress={() => HandleSelectType("EXPENSE")}
                  disabled={isSaving}
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === "EXPENSE" }}
                  style={[
                    styles.segmentedOption,
                    type === "EXPENSE"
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
                      {
                        color: type === "EXPENSE" ? colors.inkPrimary : colors.inkSecondary,
                      },
                    ]}
                  >
                    Expense
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => HandleSelectType("INCOME")}
                  disabled={isSaving}
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === "INCOME" }}
                  style={[
                    styles.segmentedOption,
                    type === "INCOME"
                      ? {
                          backgroundColor: colors.accentSoft,
                          borderColor: colors.accentBorder,
                          borderWidth: 1,
                        }
                      : undefined,
                  ]}
                >
                  <Text
                    style={[
                      Typography.label,
                      {
                        color: type === "INCOME" ? colors.accent : colors.inkSecondary,
                      },
                    ]}
                  >
                    Income
                  </Text>
                </Pressable>
              </View>
            </View>

            <TextField
              label="Description"
              value={note}
              onChangeText={(value) => {
                setNote(value);
                if (localError) {
                  setLocalError(null);
                }
              }}
              placeholder="e.g. Kopi susu, Parkir, Gajian"
              maxLength={200}
              editable={!isSaving}
              returnKeyType="next"
            />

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
                    onChangeText={HandleAmountChange}
                    onFocus={() => setIsAmountFocused(true)}
                    onBlur={() => setIsAmountFocused(false)}
                    placeholder="0"
                    placeholderTextColor={colors.inkPlaceholder}
                    selectionColor={colors.accent}
                    cursorColor={colors.inkPrimary}
                    keyboardType="number-pad"
                    editable={!isSaving}
                    style={[styles.amountTextInput, { color: colors.inkPrimary }]}
                  />
                </View>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>Category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScrollContent}
              >
                {availableCategories.map((option) => {
                  const isSelected = option.value === category;
                  const chipBg = isSelected
                    ? type === "INCOME"
                      ? colors.accent
                      : colors.inkPrimary
                    : colors.surfaceInset;
                  const chipColor = isSelected
                    ? type === "INCOME"
                      ? colors.onAccent
                      : colors.onPrimary
                    : colors.inkSecondary;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        if (isSaving) {
                          return;
                        }
                        void TriggerLightImpact();
                        setCategory(option.value);
                      }}
                      disabled={isSaving}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: chipBg,
                          borderColor: isSelected ? "transparent" : colors.borderSubtle,
                        },
                      ]}
                    >
                      <CategoryIcon
                        category={option.value}
                        size={15}
                        color={chipColor}
                      />
                      <Text style={[Typography.label, { color: chipColor }]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {displayedError ? (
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
                  {displayedError}
                </Text>
              </View>
            ) : null}

            <View style={styles.submitWrap}>
              <PrimaryButton
                label="Save changes"
                loadingLabel="Saving..."
                isLoading={isSaving}
                onPress={() => {
                  void HandleSubmit();
                }}
              />
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    backgroundColor: "rgba(12, 12, 14, 0.48)",
  },
  backdropPressable: {
    flex: 1,
  },
  sheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "88%",
    alignSelf: "center",
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: Space.md,
  },
  grabberWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: Radius.pill,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: Space.sm,
  },
  headerTextWrap: {
    gap: 2,
  },
  formContent: {
    gap: Space.md,
    paddingBottom: Space.xs,
  },
  fieldGroup: {
    gap: 6,
  },
  segmentedTrack: {
    flexDirection: "row",
    padding: 4,
    borderRadius: Radius.control,
    gap: 4,
  },
  segmentedOption: {
    flex: 1,
    height: 38,
    borderRadius: Radius.control - 2,
    alignItems: "center",
    justifyContent: "center",
  },
  amountFocusRing: {
    borderRadius: Radius.control + 2,
    borderWidth: 2,
  },
  amountShell: {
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
    fontSize: 14,
    lineHeight: 20,
  },
  amountTextInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontFamily: FontFamilies.semiBold,
    fontSize: 16,
    lineHeight: 22,
    fontVariant: ["tabular-nums"],
  },
  categoryScrollContent: {
    gap: Space.xs,
    paddingVertical: 2,
  },
  categoryChip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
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
  submitWrap: {
    paddingTop: Space.xxs,
  },
});
