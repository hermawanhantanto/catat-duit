import { PencilSimpleIcon, TrashIcon } from "phosphor-react-native";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { type SerializedTransaction } from "@/api/transaction.api";
import { WalletTypeIcon } from "@/components/ui/WalletTypeIcon";
import { useAppTheme } from "@/hooks/use-theme";
import { FontFamilies, Motion, Radius, Space, Typography } from "@/theme/tokens";
import { CategoryIcon, GetCategoryLabel } from "@/utils/categories";
import { FormatIdr, FormatMessageTime } from "@/utils/format";
import { TriggerLightImpact } from "@/utils/haptics";

const ENTER_EASING = Easing.bezier(0.16, 1, 0.3, 1);
const STAGGER_STEP_MS = 70;
const MAX_STAGGER_INDEX = 6;

export interface TransactionLedgerCardProps {
  readonly transaction: SerializedTransaction;
  readonly index: number;
  readonly isBalanceMasked: boolean;
  readonly isDeleting?: boolean;
  readonly onEdit: (transaction: SerializedTransaction) => void;
  readonly onDelete: (transaction: SerializedTransaction) => void;
}

export function TransactionLedgerCard({
  transaction,
  index,
  isBalanceMasked,
  isDeleting = false,
  onEdit,
  onDelete,
}: TransactionLedgerCardProps) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();
  const cardOpacity = useSharedValue(transaction.isDeleted ? 0.48 : 1);

  useEffect(() => {
    const targetOpacity = transaction.isDeleted ? 0.48 : 1;
    if (isReducedMotion) {
      cardOpacity.set(targetOpacity);
      return;
    }

    cardOpacity.set(
      withTiming(targetOpacity, {
        duration: Motion.baseMs,
        easing: ENTER_EASING,
      }),
    );
  }, [cardOpacity, isReducedMotion, transaction.isDeleted]);

  const animatedOpacityStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.get(),
  }));

  const isIncome = transaction.type === "INCOME";
  const signPrefix = isIncome ? "+" : "-";
  const formattedAmount = isBalanceMasked
    ? `${signPrefix}Rp •••••••`
    : `${signPrefix}${FormatIdr(Math.abs(transaction.amount))}`;
  const categoryLabel = GetCategoryLabel(transaction.category);
  const timeLabel = FormatMessageTime(transaction.occurredAt);
  const enterDelayMs = Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS;

  return (
    <Animated.View
      entering={
        isReducedMotion
          ? undefined
          : FadeInDown.delay(enterDelayMs).duration(Motion.baseMs).easing(ENTER_EASING)
      }
      layout={
        isReducedMotion
          ? undefined
          : LinearTransition.duration(Motion.baseMs).easing(ENTER_EASING)
      }
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderSubtle,
          },
          animatedOpacityStyle,
        ]}
      >
      <View style={styles.mainRow}>
        <View style={styles.leftGroup}>
          <View
            style={[
              styles.categoryIconBox,
              {
                backgroundColor: isIncome ? colors.accentSoft : colors.surfaceInset,
              },
            ]}
          >
            <CategoryIcon
              category={transaction.category}
              note={transaction.note}
              size={18}
              color={isIncome ? colors.accent : colors.inkPrimary}
            />
          </View>

          <View style={styles.infoColumn}>
            <Text
              numberOfLines={1}
              style={[
                styles.noteText,
                {
                  color: colors.inkPrimary,
                  textDecorationLine: transaction.isDeleted ? "line-through" : "none",
                },
              ]}
            >
              {transaction.note}
            </Text>

            <View style={styles.metaRow}>
              <Text
                numberOfLines={1}
                style={[Typography.caption, styles.categoryText, { color: colors.inkMuted }]}
              >
                {categoryLabel}
              </Text>
              {timeLabel ? (
                <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>{timeLabel}</Text>
              ) : null}
            </View>
          </View>
        </View>

        <Text
          numberOfLines={1}
          style={[
            Typography.amountRow,
            { color: isIncome ? colors.accent : colors.inkPrimary },
          ]}
        >
          {formattedAmount}
        </Text>
      </View>

      <View style={[styles.footerRow, { borderTopColor: colors.borderSubtle }]}>
        <View style={[styles.walletTag, { backgroundColor: colors.surfaceInset }]}>
          <WalletTypeIcon
            type={transaction.walletType}
            size={12}
            color={colors.inkSecondary}
          />
          <Text
            numberOfLines={1}
            style={[styles.walletTagText, { color: colors.inkSecondary }]}
          >
            {transaction.walletName}
          </Text>
        </View>

        {transaction.isDeleted ? (
          <Text style={[Typography.caption, { color: colors.inkMuted }]}>Deleted</Text>
        ) : (
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => {
                void TriggerLightImpact();
                onEdit(transaction);
              }}
              disabled={isDeleting}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${transaction.note}`}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: pressed ? colors.surfaceInset : "transparent",
                  opacity: isDeleting ? 0.45 : 1,
                },
              ]}
            >
              {({ pressed }) => (
                <>
                  <PencilSimpleIcon
                    size={13}
                    color={pressed ? colors.inkPrimary : colors.inkSecondary}
                    weight="regular"
                  />
                  <Text
                    style={[
                      styles.actionText,
                      { color: pressed ? colors.inkPrimary : colors.inkSecondary },
                    ]}
                  >
                    Edit
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                void TriggerLightImpact();
                onDelete(transaction);
              }}
              disabled={isDeleting}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${transaction.note}`}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: pressed ? colors.dangerSoft : "transparent",
                  opacity: isDeleting ? 0.45 : 1,
                },
              ]}
            >
              {({ pressed }) => (
                <>
                  <TrashIcon
                    size={13}
                    color={pressed ? colors.danger : colors.inkSecondary}
                    weight="regular"
                  />
                  <Text
                    style={[
                      styles.actionText,
                      { color: pressed ? colors.danger : colors.inkSecondary },
                    ]}
                  >
                    {isDeleting ? "Deleting..." : "Delete"}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 10,
  },
  mainRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  leftGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minWidth: 0,
  },
  categoryIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  infoColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  noteText: {
    fontFamily: FontFamilies.medium,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryText: {
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.xs,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  walletTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radius.pill,
    maxWidth: "52%",
  },
  walletTagText: {
    fontFamily: FontFamilies.regular,
    fontSize: 11.5,
    lineHeight: 15,
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionButton: {
    height: 28,
    paddingHorizontal: 9,
    borderRadius: Radius.control,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
  },
});
