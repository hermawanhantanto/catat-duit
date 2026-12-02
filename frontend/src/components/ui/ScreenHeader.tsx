import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "@/hooks/use-theme";
import { Radius, Space, Typography } from "@/theme/tokens";
import { TriggerLightImpact } from "@/utils/haptics";

export interface IconButton44Props {
  readonly icon: ReactNode;
  readonly onPress: () => void;
  readonly accessibilityLabel: string;
  readonly disabled?: boolean;
}

export function IconButton44({
  icon,
  onPress,
  accessibilityLabel,
  disabled = false,
}: IconButton44Props) {
  const { colors } = useAppTheme();

  function HandlePress(): void {
    if (disabled) {
      return;
    }

    void TriggerLightImpact();
    onPress();
  }

  return (
    <Pressable
      onPress={HandlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconButton,
        {
          backgroundColor: pressed && !disabled ? colors.surfaceInset : "transparent",
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      {icon}
    </Pressable>
  );
}

export interface ScreenHeaderProps {
  readonly title?: string;
  readonly leftSlot?: ReactNode;
  readonly centerSlot?: ReactNode;
  readonly rightSlot?: ReactNode;
}

export function ScreenHeader({
  title,
  leftSlot,
  centerSlot,
  rightSlot,
}: ScreenHeaderProps) {
  const { colors, scheme } = useAppTheme();
  const canUseGlass = isLiquidGlassAvailable();

  const innerContent = (
    <View style={styles.row}>
      <View style={styles.sideSlot}>{leftSlot ?? <View style={styles.spacer} />}</View>

      <View style={styles.centerSlot}>
        {centerSlot ??
          (title ? (
            <Text
              numberOfLines={1}
              style={[Typography.navTitle, { color: colors.inkPrimary }]}
            >
              {title}
            </Text>
          ) : null)}
      </View>

      <View style={[styles.sideSlot, styles.rightAlign]}>
        {rightSlot ?? <View style={styles.spacer} />}
      </View>
    </View>
  );

  if (canUseGlass) {
    return (
      <GlassView
        colorScheme={scheme}
        glassEffectStyle="regular"
        tintColor={colors.surfaceFrosted}
        style={[styles.container, { borderBottomColor: colors.borderSubtle }]}
      >
        {innerContent}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceFrosted,
          borderBottomColor: colors.borderSubtle,
        },
      ]}
    >
      {innerContent}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 54,
    paddingHorizontal: Space.sm,
    borderBottomWidth: 1,
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  sideSlot: {
    minWidth: Space.touchMin,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  rightAlign: {
    alignItems: "flex-end",
  },
  centerSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  spacer: {
    width: Space.touchMin,
    height: Space.touchMin,
  },
  iconButton: {
    width: Space.touchMin,
    height: Space.touchMin,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
