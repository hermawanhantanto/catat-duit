import { WarningCircleIcon } from "phosphor-react-native";
import { type ComponentRef, type ReactNode, type RefObject, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useAppTheme } from "@/hooks/use-theme";
import { Radius, Space, Typography } from "@/theme/tokens";

export type TextInputInstance = ComponentRef<typeof TextInput>;

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  readonly label: string;
  readonly inputRef?: RefObject<TextInputInstance | null>;
  readonly leadingIcon?: ReactNode;
  readonly trailingAccessory?: ReactNode;
  readonly rightActionLabel?: string;
  readonly onRightActionPress?: () => void;
  readonly helperText?: string;
  readonly errorMessage?: string | null;
  readonly isHighlightedError?: boolean;
}

export function TextField({
  label,
  inputRef,
  leadingIcon,
  trailingAccessory,
  rightActionLabel,
  onRightActionPress,
  helperText,
  errorMessage,
  isHighlightedError = false,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const { colors } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);

  const hasErrorMessage = Boolean(errorMessage && errorMessage.trim().length > 0);
  const hasErrorState = hasErrorMessage || isHighlightedError;

  const borderColor = hasErrorState
    ? colors.danger
    : isFocused
      ? colors.inkPrimary
      : colors.borderStrong;

  const backgroundColor = hasErrorState ? colors.dangerSoft : colors.surface;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[Typography.label, { color: colors.inkPrimary }]}>{label}</Text>
        {rightActionLabel && onRightActionPress ? (
          <Pressable
            onPress={onRightActionPress}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={rightActionLabel}
          >
            {({ pressed }) => (
              <Text
                style={[
                  Typography.label,
                  { color: pressed ? colors.accentDeep : colors.accent },
                ]}
              >
                {rightActionLabel}
              </Text>
            )}
          </Pressable>
        ) : null}
      </View>

      <View
        style={[
          styles.focusRing,
          {
            borderColor: isFocused && !hasErrorState ? colors.accentSoft : "transparent",
          },
        ]}
      >
        <View
          style={[
            styles.inputShell,
            {
              backgroundColor,
              borderColor,
            },
          ]}
        >
          {leadingIcon ? <View style={styles.leadingSlot}>{leadingIcon}</View> : null}

          <TextInput
            ref={inputRef}
            placeholderTextColor={colors.inkPlaceholder}
            selectionColor={colors.accent}
            cursorColor={colors.inkPrimary}
            onFocus={(event) => {
              setIsFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setIsFocused(false);
              onBlur?.(event);
            }}
            style={[Typography.bodyMd, styles.textInput, { color: colors.inkPrimary }]}
            {...inputProps}
          />

          {trailingAccessory ? (
            <View style={styles.trailingSlot}>{trailingAccessory}</View>
          ) : null}
        </View>
      </View>

      {hasErrorMessage ? (
        <View style={styles.errorRow} accessibilityRole="alert">
          <WarningCircleIcon size={14} color={colors.danger} weight="regular" />
          <Text style={[Typography.caption, styles.errorText, { color: colors.danger }]}>
            {errorMessage}
          </Text>
        </View>
      ) : helperText ? (
        <Text style={[Typography.caption, { color: colors.inkMuted }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Space.xs,
  },
  focusRing: {
    borderRadius: Radius.control + 2,
    borderWidth: 2,
  },
  inputShell: {
    height: 46,
    borderRadius: Radius.control,
    borderWidth: 1,
    paddingHorizontal: Space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  leadingSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  textInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
  },
  trailingSlot: {
    alignItems: "center",
    justifyContent: "center",
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  errorText: {
    flex: 1,
  },
});
