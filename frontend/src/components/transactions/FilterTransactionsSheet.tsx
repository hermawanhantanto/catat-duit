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
import { PrimaryButton, SecondaryButton } from "@/components/ui/Button";
import { IconButton44 } from "@/components/ui/ScreenHeader";
import { useAppTheme } from "@/hooks/use-theme";
import { FontFamilies, Motion, Radius, Space, Typography } from "@/theme/tokens";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type TransactionCategory,
  type TransactionType,
} from "@/utils/categories";
import {
  GetPresetDateBounds,
  ParseDateInputValue,
  type DateRangePreset,
} from "@/utils/date-range";
import { TriggerLightImpact } from "@/utils/haptics";

const ENTER_EASING = Easing.bezier(0.16, 1, 0.3, 1);

const DATE_PRESET_OPTIONS: readonly { readonly key: DateRangePreset; readonly label: string }[] = [
  { key: "TODAY", label: "Today" },
  { key: "7D", label: "Last 7 days" },
  { key: "MONTH", label: "This month" },
  { key: "30D", label: "Last 30 days" },
  { key: "ALL", label: "All time" },
  { key: "CUSTOM", label: "Custom" },
];

export interface AppliedLedgerFilters {
  readonly datePreset: DateRangePreset;
  readonly dateFrom: string;
  readonly dateTo: string;
  readonly category: TransactionCategory | "ALL";
}

export interface FilterTransactionsSheetProps {
  readonly initialDatePreset: DateRangePreset;
  readonly initialDateFrom: string;
  readonly initialDateTo: string;
  readonly initialCategory: TransactionCategory | "ALL";
  readonly activeTypeFilter: TransactionType | "ALL";
  readonly onClose: () => void;
  readonly onApply: (filters: AppliedLedgerFilters) => void;
  readonly onReset: () => void;
}

export function FilterTransactionsSheet({
  initialDatePreset,
  initialDateFrom,
  initialDateTo,
  initialCategory,
  activeTypeFilter,
  onClose,
  onApply,
  onReset,
}: FilterTransactionsSheetProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();

  const [datePreset, setDatePreset] = useState<DateRangePreset>(initialDatePreset);
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);
  const [category, setCategory] = useState<TransactionCategory | "ALL">(initialCategory);
  const [validationError, setValidationError] = useState<string | null>(null);

  const visibleCategories =
    activeTypeFilter === "INCOME"
      ? INCOME_CATEGORIES
      : activeTypeFilter === "EXPENSE"
        ? EXPENSE_CATEGORIES
        : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  function HandleSelectPreset(nextPreset: DateRangePreset): void {
    void TriggerLightImpact();
    setDatePreset(nextPreset);
    setValidationError(null);

    if (nextPreset !== "CUSTOM") {
      const bounds = GetPresetDateBounds(nextPreset);
      setDateFrom(bounds.dateFrom);
      setDateTo(bounds.dateTo);
    }
  }

  function HandleApply(): void {
    const trimmedFrom = dateFrom.trim();
    const trimmedTo = dateTo.trim();

    if (trimmedFrom.length > 0 && !ParseDateInputValue(trimmedFrom)) {
      setValidationError("From date must use YYYY-MM-DD format (e.g. 2026-11-01).");
      return;
    }

    if (trimmedTo.length > 0 && !ParseDateInputValue(trimmedTo)) {
      setValidationError("To date must use YYYY-MM-DD format (e.g. 2026-12-02).");
      return;
    }

    if (trimmedFrom.length > 0 && trimmedTo.length > 0 && trimmedFrom > trimmedTo) {
      setValidationError("From date cannot be later than To date.");
      return;
    }

    setValidationError(null);
    onApply({
      datePreset,
      dateFrom: trimmedFrom,
      dateTo: trimmedTo,
      category,
    });
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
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
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close filter sheet"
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
              backgroundColor: colors.canvas,
              borderColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom, Space.md) + Space.xs,
            },
          ]}
        >
          <View style={styles.grabberWrap}>
            <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
          </View>

          <View style={styles.headerRow}>
            <Text style={[Typography.navTitle, { color: colors.inkPrimary }]}>
              Filter transactions
            </Text>
            <IconButton44
              icon={<XIcon size={18} color={colors.inkPrimary} weight="regular" />}
              onPress={onClose}
              accessibilityLabel="Close filters"
            />
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.sectionBlock}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>Date range</Text>
              <View style={styles.chipWrap}>
                {DATE_PRESET_OPTIONS.map((option) => {
                  const isSelected = datePreset === option.key;
                  return (
                    <Pressable
                      key={option.key}
                      onPress={() => HandleSelectPreset(option.key)}
                      accessibilityRole="button"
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
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.dateInputsRow}>
                <View style={styles.dateInputCol}>
                  <Text style={[Typography.label, { color: colors.inkPrimary }]}>From</Text>
                  <View
                    style={[
                      styles.dateInputShell,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <TextInput
                      value={dateFrom}
                      onChangeText={(value) => {
                        setDateFrom(value);
                        setDatePreset("CUSTOM");
                        if (validationError) {
                          setValidationError(null);
                        }
                      }}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.inkPlaceholder}
                      selectionColor={colors.accent}
                      cursorColor={colors.inkPrimary}
                      maxLength={10}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[styles.dateInputText, { color: colors.inkPrimary }]}
                    />
                  </View>
                </View>

                <View style={styles.dateInputCol}>
                  <Text style={[Typography.label, { color: colors.inkPrimary }]}>To</Text>
                  <View
                    style={[
                      styles.dateInputShell,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <TextInput
                      value={dateTo}
                      onChangeText={(value) => {
                        setDateTo(value);
                        setDatePreset("CUSTOM");
                        if (validationError) {
                          setValidationError(null);
                        }
                      }}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.inkPlaceholder}
                      selectionColor={colors.accent}
                      cursorColor={colors.inkPrimary}
                      maxLength={10}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[styles.dateInputText, { color: colors.inkPrimary }]}
                    />
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.sectionBlock}>
              <Text style={[Typography.label, { color: colors.inkPrimary }]}>Category</Text>
              <View style={styles.chipWrap}>
                <Pressable
                  onPress={() => {
                    void TriggerLightImpact();
                    setCategory("ALL");
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === "ALL" }}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: category === "ALL" ? colors.inkPrimary : colors.surface,
                      borderColor: category === "ALL" ? colors.inkPrimary : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      Typography.label,
                      { color: category === "ALL" ? colors.onPrimary : colors.inkSecondary },
                    ]}
                  >
                    All categories
                  </Text>
                </Pressable>

                {visibleCategories.map((option) => {
                  const isSelected = category === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        void TriggerLightImpact();
                        setCategory(option.value);
                      }}
                      accessibilityRole="button"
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
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {validationError ? (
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
                  {validationError}
                </Text>
              </View>
            ) : null}

            <View style={styles.footerRow}>
              <View style={styles.resetCol}>
                <SecondaryButton label="Reset" onPress={onReset} />
              </View>
              <View style={styles.applyCol}>
                <PrimaryButton label="Apply filters" onPress={HandleApply} />
              </View>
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
    maxHeight: "86%",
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
  scrollContent: {
    gap: Space.lg,
    paddingBottom: Space.xs,
  },
  sectionBlock: {
    gap: Space.xs,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Space.xs,
  },
  filterPill: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dateInputsRow: {
    flexDirection: "row",
    gap: Space.sm,
    paddingTop: Space.xxs,
  },
  dateInputCol: {
    flex: 1,
    gap: 6,
  },
  dateInputShell: {
    height: 44,
    borderRadius: Radius.control,
    borderWidth: 1,
    paddingHorizontal: Space.sm,
    justifyContent: "center",
  },
  dateInputText: {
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
  footerRow: {
    flexDirection: "row",
    gap: Space.sm,
    paddingTop: Space.xxs,
  },
  resetCol: {
    flex: 1,
  },
  applyCol: {
    flex: 1.5,
  },
});
