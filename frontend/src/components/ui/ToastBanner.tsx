import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeInDown, FadeOutDown, useReducedMotion } from "react-native-reanimated";
import { useAppTheme } from "@/hooks/use-theme";
import { Motion, Radius, Space, Typography } from "@/theme/tokens";

export interface ToastBannerProps {
  readonly message: string | null;
  readonly actionLabel?: string;
  readonly onActionPress?: () => void;
  readonly bottomOffset?: number;
}

export function ToastBanner({
  message,
  actionLabel,
  onActionPress,
  bottomOffset = Space.xl,
}: ToastBannerProps) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();

  if (!message) {
    return null;
  }

  return (
    <Animated.View
      entering={isReducedMotion ? undefined : FadeInDown.duration(Motion.fastMs)}
      exiting={isReducedMotion ? undefined : FadeOutDown.duration(Motion.fastMs)}
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          bottom: bottomOffset,
          backgroundColor: colors.inkPrimary,
          borderColor: colors.borderSubtle,
        },
      ]}
    >
      <Text style={[Typography.label, styles.messageText, { color: colors.onPrimary }]}>
        {message}
      </Text>
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text style={[Typography.label, { color: colors.toastAction }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: Space.md,
    right: Space.md,
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.sm,
  },
  messageText: {
    flex: 1,
  },
});
