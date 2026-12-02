import { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useAppTheme } from "@/hooks/use-theme";
import { Motion, Radius, Space, Typography } from "@/theme/tokens";
import { TriggerLightImpact } from "@/utils/haptics";

export interface ActionButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly isLoading?: boolean;
  readonly loadingLabel?: string;
  readonly leadingIcon?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly accessibilityLabel?: string;
}

const EASE_OUT_CURVE = Easing.bezier(0.16, 1, 0.3, 1);

function AnimatedPillButton({
  label,
  onPress,
  disabled = false,
  isLoading = false,
  loadingLabel,
  leadingIcon,
  style,
  accessibilityLabel,
  variant,
}: ActionButtonProps & { readonly variant: "primary" | "secondary" }) {
  const { colors } = useAppTheme();
  const isReducedMotion = useReducedMotion();
  const pressScale = useSharedValue(1);
  const isInactive = disabled || isLoading;

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  function HandlePressIn(): void {
    if (isInactive || isReducedMotion) {
      return;
    }

    pressScale.set(
      withTiming(Motion.pressScale, {
        duration: Motion.fastMs,
        easing: EASE_OUT_CURVE,
      }),
    );
  }

  function HandlePressOut(): void {
    if (isReducedMotion) {
      return;
    }

    pressScale.set(
      withTiming(1, {
        duration: Motion.fastMs,
        easing: EASE_OUT_CURVE,
      }),
    );
  }

  function HandlePress(): void {
    if (isInactive) {
      return;
    }

    void TriggerLightImpact();
    onPress();
  }

  const isPrimary = variant === "primary";
  const backgroundColor = isPrimary ? colors.inkPrimary : colors.surface;
  const textColor = isPrimary ? colors.onPrimary : colors.inkPrimary;
  const borderColor = isPrimary ? "transparent" : colors.borderStrong;
  const visibleText = isLoading && loadingLabel ? loadingLabel : label;

  return (
    <Animated.View style={[animatedContainerStyle, style]}>
      <Pressable
        onPress={HandlePress}
        onPressIn={HandlePressIn}
        onPressOut={HandlePressOut}
        disabled={isInactive}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? visibleText}
        accessibilityState={{ disabled: isInactive, busy: isLoading }}
        style={({ pressed }) => [
          styles.baseButton,
          isPrimary ? styles.primaryHeight : styles.secondaryHeight,
          {
            backgroundColor:
              !isPrimary && pressed && !isInactive ? colors.surfaceInset : backgroundColor,
            borderColor,
            borderWidth: isPrimary ? 0 : 1,
            opacity: isInactive ? 0.62 : pressed && isPrimary ? 0.92 : 1,
          },
        ]}
      >
        {isLoading ? (
          <View style={styles.loadingDotRow} accessible={false}>
            <View style={[styles.loadingDot, { backgroundColor: textColor, opacity: 0.45 }]} />
            <View style={[styles.loadingDot, { backgroundColor: textColor, opacity: 0.75 }]} />
            <View style={[styles.loadingDot, { backgroundColor: textColor, opacity: 1 }]} />
          </View>
        ) : (
          leadingIcon
        )}
        <Text
          numberOfLines={1}
          style={[
            isPrimary ? Typography.bodyMdMedium : Typography.bodySmMedium,
            { color: textColor },
          ]}
        >
          {visibleText}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function PrimaryButton(props: ActionButtonProps) {
  return <AnimatedPillButton {...props} variant="primary" />;
}

export function SecondaryButton(props: ActionButtonProps) {
  return <AnimatedPillButton {...props} variant="secondary" />;
}

const styles = StyleSheet.create({
  baseButton: {
    width: "100%",
    borderRadius: Radius.pill,
    paddingHorizontal: Space.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Space.xs,
  },
  primaryHeight: {
    height: 48,
  },
  secondaryHeight: {
    height: 46,
  },
  loadingDotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xxs,
  },
  loadingDot: {
    width: 5,
    height: 5,
    borderRadius: Radius.pill,
  },
});
