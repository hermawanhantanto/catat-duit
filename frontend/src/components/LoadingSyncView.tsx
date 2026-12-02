import { WarningCircleIcon } from "phosphor-react-native";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrandMark } from "@/components/ui/BrandMark";
import { PrimaryButton } from "@/components/ui/Button";
import { useAppTheme } from "@/hooks/use-theme";
import { Motion, Radius, Space, Typography } from "@/theme/tokens";

export interface LoadingSyncViewProps {
  readonly stepIndex: number;
  readonly walletCount?: number;
  readonly errorMessage?: string | null;
  readonly onRetry?: () => void;
  readonly onSignOut?: () => void;
}

const EASE_OUT_CURVE = Easing.bezier(0.16, 1, 0.3, 1);

function GetStepMetadata(
  stepIndex: number,
  walletCount: number,
): { readonly label: string; readonly progressRatio: number } {
  if (stepIndex <= 0) {
    return { label: "Verifying secure session", progressRatio: 0.34 };
  }

  if (stepIndex === 1) {
    const syncLabel =
      walletCount > 0 ? `Syncing ${walletCount} wallets` : "Syncing wallets";
    return { label: syncLabel, progressRatio: 0.68 };
  }

  return { label: "Preparing your ledger", progressRatio: 1 };
}

export function LoadingSyncView({
  stepIndex,
  walletCount = 0,
  errorMessage = null,
  onRetry,
  onSignOut,
}: LoadingSyncViewProps) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();

  const haloScale = useSharedValue(0.96);
  const haloOpacity = useSharedValue(0.65);
  const skeletonOpacity = useSharedValue(0.62);
  const progressWidth = useSharedValue(0.34);

  const stepMeta = GetStepMetadata(stepIndex, walletCount);

  useEffect(() => {
    progressWidth.set(
      isReducedMotion
        ? stepMeta.progressRatio
        : withTiming(stepMeta.progressRatio, {
            duration: Motion.slowMs,
            easing: EASE_OUT_CURVE,
          }),
    );
  }, [isReducedMotion, progressWidth, stepMeta.progressRatio]);

  useEffect(() => {
    if (isReducedMotion || errorMessage) {
      haloScale.set(1);
      haloOpacity.set(0.45);
      skeletonOpacity.set(0.72);
      return;
    }

    haloScale.set(
      withRepeat(
        withSequence(
          withTiming(1.06, { duration: 1100, easing: EASE_OUT_CURVE }),
          withTiming(0.96, { duration: 1100, easing: EASE_OUT_CURVE }),
        ),
        -1,
        false,
      ),
    );

    haloOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.22, { duration: 1100, easing: EASE_OUT_CURVE }),
          withTiming(0.7, { duration: 1100, easing: EASE_OUT_CURVE }),
        ),
        -1,
        false,
      ),
    );

    skeletonOpacity.set(
      withRepeat(
        withSequence(
          withTiming(0.45, { duration: 900 }),
          withTiming(0.78, { duration: 900 }),
        ),
        -1,
        false,
      ),
    );
  }, [errorMessage, haloOpacity, haloScale, isReducedMotion, skeletonOpacity]);

  const animatedHaloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.get(),
    transform: [{ scale: haloScale.get() }],
  }));

  const animatedProgressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progressWidth.get() * 100)}%`,
  }));

  const animatedSkeletonStyle = useAnimatedStyle(() => ({
    opacity: skeletonOpacity.get(),
  }));

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <View style={styles.contentColumn}>
        <View style={styles.heroBlock}>
          <View style={styles.markWrapper}>
            <Animated.View
              style={[
                styles.haloRing,
                { borderColor: errorMessage ? colors.dangerBorder : colors.accentBorder },
                animatedHaloStyle,
              ]}
            />
            <View
              style={[
                styles.markCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <BrandMark size={36} />
            </View>
          </View>

          <Text style={[Typography.headingMd, { color: colors.inkPrimary }]}>CatatDuit</Text>

          {errorMessage ? (
            <View style={styles.errorBlock}>
              <View style={styles.errorLine}>
                <WarningCircleIcon size={16} color={colors.danger} weight="regular" />
                <Text style={[Typography.bodySm, { color: colors.danger }]}>
                  {errorMessage}
                </Text>
              </View>
              {onRetry ? (
                <View style={styles.errorActions}>
                  <PrimaryButton label="Retry sync" onPress={onRetry} />
                  {onSignOut ? (
                    <Pressable
                      onPress={onSignOut}
                      hitSlop={12}
                      accessibilityRole="button"
                      accessibilityLabel="Log out"
                      style={styles.signOutLink}
                    >
                      <Text style={[Typography.label, { color: colors.inkSecondary }]}>
                        Log out
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : (
            <View style={styles.progressBlock}>
              <Text style={[Typography.label, { color: colors.inkSecondary }]}>
                {stepMeta.label}
              </Text>
              <View
                style={[styles.hairlineTrack, { backgroundColor: colors.borderSubtle }]}
              >
                <Animated.View
                  style={[
                    styles.hairlineFill,
                    { backgroundColor: colors.accent },
                    animatedProgressStyle,
                  ]}
                />
              </View>
            </View>
          )}
        </View>

        <Animated.View
          style={[
            styles.skeletonCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderSubtle,
            },
            animatedSkeletonStyle,
          ]}
          accessible={false}
        >
          <View style={styles.skeletonRow}>
            <View
              style={[styles.skeletonIcon, { backgroundColor: colors.surfaceInset }]}
            />
            <View style={styles.skeletonLines}>
              <View
                style={[
                  styles.skeletonBar,
                  { width: "58%", backgroundColor: colors.surfaceInset },
                ]}
              />
              <View
                style={[
                  styles.skeletonBarSmall,
                  { width: "34%", backgroundColor: colors.surfaceInset },
                ]}
              />
            </View>
            <View
              style={[
                styles.skeletonBar,
                { width: 64, backgroundColor: colors.surfaceInset },
              ]}
            />
          </View>

          <View style={styles.skeletonRow}>
            <View
              style={[styles.skeletonIcon, { backgroundColor: colors.surfaceInset }]}
            />
            <View style={styles.skeletonLines}>
              <View
                style={[
                  styles.skeletonBar,
                  { width: "46%", backgroundColor: colors.surfaceInset },
                ]}
              />
              <View
                style={[
                  styles.skeletonBarSmall,
                  { width: "28%", backgroundColor: colors.surfaceInset },
                ]}
              />
            </View>
            <View
              style={[
                styles.skeletonBar,
                { width: 52, backgroundColor: colors.surfaceInset },
              ]}
            />
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.xl,
  },
  contentColumn: {
    flex: 1,
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
    justifyContent: "space-between",
  },
  heroBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },
  markWrapper: {
    width: 84,
    height: 84,
    alignItems: "center",
    justifyContent: "center",
  },
  haloRing: {
    position: "absolute",
    width: 84,
    height: 84,
    borderRadius: Radius.sheet,
    borderWidth: 1,
  },
  markCard: {
    width: 72,
    height: 72,
    borderRadius: Radius.sheet,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  progressBlock: {
    width: 204,
    alignItems: "center",
    gap: 10,
  },
  hairlineTrack: {
    width: "100%",
    height: 2,
    borderRadius: Radius.pill,
    overflow: "hidden",
  },
  hairlineFill: {
    height: "100%",
    borderRadius: Radius.pill,
  },
  errorBlock: {
    width: "100%",
    maxWidth: 300,
    alignItems: "center",
    gap: Space.md,
  },
  errorLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  errorActions: {
    width: "100%",
    alignItems: "center",
    gap: Space.sm,
  },
  signOutLink: {
    paddingVertical: Space.xs,
    paddingHorizontal: Space.sm,
  },
  skeletonCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Space.md,
    gap: 12,
  },
  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
  },
  skeletonIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.control,
  },
  skeletonLines: {
    flex: 1,
    gap: 6,
  },
  skeletonBar: {
    height: 10,
    borderRadius: Radius.pill,
  },
  skeletonBarSmall: {
    height: 8,
    borderRadius: Radius.pill,
  },
});
