import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { type QuerySummaryArtifact } from "@/api/transaction.api";
import { useAppTheme } from "@/hooks/use-theme";
import { FontFamilies, Motion, Radius, Space, Typography } from "@/theme/tokens";
import { GetCategoryLabel } from "@/utils/categories";
import { FormatIdr, FormatShortDate, FormatShortDateRange } from "@/utils/format";

const ENTER_EASING = Easing.bezier(0.16, 1, 0.3, 1);
const BAR_DURATION_MS = 420;
const MAX_SINGLE_CATEGORY_ITEMS = 4;

interface AnimatedProportionBarProps {
  readonly targetRatio: number;
  readonly index: number;
  readonly color: string;
}

function AnimatedProportionBar({ targetRatio, index, color }: AnimatedProportionBarProps) {
  const isReducedMotion = useReducedMotion();
  const clampedRatio = Math.max(0.06, Math.min(1, targetRatio));
  const widthProgress = useSharedValue(isReducedMotion ? clampedRatio : 0);

  useEffect(() => {
    if (isReducedMotion) {
      widthProgress.set(clampedRatio);
      return;
    }

    widthProgress.set(
      withDelay(
        90 + index * 55,
        withTiming(clampedRatio, {
          duration: BAR_DURATION_MS,
          easing: ENTER_EASING,
        }),
      ),
    );
  }, [clampedRatio, index, isReducedMotion, widthProgress]);

  const animatedBarStyle = useAnimatedStyle(() => {
    const percent = Math.round(widthProgress.get() * 1000) / 10;
    return {
      width: `${percent}%`,
    };
  });

  return (
    <Animated.View
      style={[
        styles.proportionBar,
        { backgroundColor: color },
        animatedBarStyle,
      ]}
    />
  );
}

export interface QuerySummaryCardProps {
  readonly summary: QuerySummaryArtifact;
  readonly isBalanceMasked: boolean;
}

export function QuerySummaryCard({ summary, isBalanceMasked }: QuerySummaryCardProps) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();

  const dateRangeLabel = FormatShortDateRange(summary.dateFrom, summary.dateTo);
  const headerMetaLabel = dateRangeLabel ?? summary.walletName;
  const isIncomeSummary = summary.type === "INCOME";
  const maxCategoryAmount = summary.breakdown.reduce(
    (highest, item) => (item.amount > highest ? item.amount : highest),
    1,
  );
  const countLabel =
    summary.totalCount === 1 ? "1 item" : `${summary.totalCount} items`;

  const visibleSubTransactions =
    summary.breakdown.length === 1 && summary.transactions.length > 1
      ? summary.transactions
          .filter((transaction) => !transaction.isDeleted)
          .slice(0, MAX_SINGLE_CATEGORY_ITEMS)
      : [];

  return (
    <Animated.View
      entering={
        isReducedMotion
          ? undefined
          : FadeInDown.duration(Motion.baseMs).easing(ENTER_EASING)
      }
      layout={
        isReducedMotion
          ? undefined
          : LinearTransition.duration(Motion.baseMs).easing(ENTER_EASING)
      }
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderSubtle,
        },
      ]}
    >
      <View style={styles.headerBlock}>
        <View style={styles.topRow}>
          <Text
            numberOfLines={1}
            style={[styles.labelText, { color: colors.inkSecondary }]}
          >
            {summary.label}
          </Text>
          <Text
            numberOfLines={1}
            style={[Typography.metaMono, { color: colors.inkMuted }]}
          >
            {headerMetaLabel}
          </Text>
        </View>

        <View style={styles.totalRow}>
          <Text
            numberOfLines={1}
            style={[
              Typography.summaryTotal,
              { color: isIncomeSummary ? colors.accent : colors.inkPrimary },
            ]}
          >
            {FormatIdr(summary.totalAmount, isBalanceMasked)}
          </Text>
          {summary.totalCount > 0 ? (
            <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>
              {countLabel}
            </Text>
          ) : null}
        </View>
      </View>

      {summary.breakdown.length > 0 ? (
        <View style={[styles.rowsSection, { borderTopColor: colors.borderSubtle }]}>
          {summary.breakdown.map((entry, rowIndex) => (
            <View key={entry.category} style={styles.breakdownRow}>
              <View style={styles.breakdownLine}>
                <View style={styles.breakdownNameWrap}>
                  <Text
                    numberOfLines={1}
                    style={[styles.breakdownName, { color: colors.inkPrimary }]}
                  >
                    {GetCategoryLabel(entry.category)}
                  </Text>
                  <Text style={[styles.breakdownCount, { color: colors.inkMuted }]}>
                    ({entry.count})
                  </Text>
                </View>

                <Text
                  numberOfLines={1}
                  style={[styles.breakdownAmount, { color: colors.inkPrimary }]}
                >
                  {FormatIdr(entry.amount, isBalanceMasked)}
                </Text>
              </View>

              <AnimatedProportionBar
                targetRatio={entry.amount / maxCategoryAmount}
                index={rowIndex}
                color={colors.accent}
              />
            </View>
          ))}

          {visibleSubTransactions.length > 0 ? (
            <View style={[styles.subItemsList, { borderTopColor: colors.borderSubtle }]}>
              {visibleSubTransactions.map((transaction) => (
                <View key={transaction.id} style={styles.subItemRow}>
                  <Text
                    numberOfLines={1}
                    style={[Typography.caption, styles.subItemNote, { color: colors.inkSecondary }]}
                  >
                    {transaction.note}
                  </Text>
                  <View style={styles.subItemRight}>
                    <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>
                      {FormatShortDate(transaction.occurredAt)}
                    </Text>
                    <Text
                      style={[
                        Typography.caption,
                        styles.subItemAmount,
                        { color: colors.inkPrimary },
                      ]}
                    >
                      {FormatIdr(transaction.amount, isBalanceMasked)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <View style={[styles.rowsSection, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[Typography.caption, { color: colors.inkMuted }]}>
            No matching transactions found for this query.
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: 15,
    gap: 14,
  },
  headerBlock: {
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  labelText: {
    flex: 1,
    fontFamily: FontFamilies.medium,
    fontSize: 12.5,
    lineHeight: 17,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  rowsSection: {
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  breakdownRow: {
    gap: 5,
  },
  breakdownLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  breakdownNameWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    minWidth: 0,
  },
  breakdownName: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
  breakdownCount: {
    fontFamily: FontFamilies.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  breakdownAmount: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ["tabular-nums"],
  },
  proportionBar: {
    height: 2,
    borderRadius: Radius.pill,
    opacity: 0.72,
  },
  subItemsList: {
    marginTop: 2,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  subItemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  subItemNote: {
    flex: 1,
  },
  subItemRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  subItemAmount: {
    fontFamily: FontFamilies.medium,
    fontVariant: ["tabular-nums"],
  },
});
