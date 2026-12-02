import { MonitorIcon, MoonIcon, SunIcon } from "phosphor-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "@/hooks/use-theme";
import { Radius, Space, Typography } from "@/theme/tokens";
import { TriggerLightImpact } from "@/utils/haptics";
import { type ThemePreference } from "@/utils/secure-storage";

const THEME_OPTIONS: readonly { readonly key: ThemePreference; readonly label: string }[] = [
  { key: "system", label: "System" },
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
];

export function ThemeToggleButton() {
  const { colors, isDark, ToggleTheme } = useAppTheme();

  function HandlePress(): void {
    void TriggerLightImpact();
    void ToggleTheme();
  }

  return (
    <Pressable
      onPress={HandlePress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={isDark ? "Switch to light theme" : "Switch to dark theme"}
      style={({ pressed }) => [
        styles.togglePill,
        {
          backgroundColor: pressed ? colors.surfaceInset : colors.surface,
          borderColor: colors.borderSubtle,
        },
      ]}
    >
      {isDark ? (
        <SunIcon size={15} color={colors.inkPrimary} weight="regular" />
      ) : (
        <MoonIcon size={15} color={colors.inkPrimary} weight="regular" />
      )}
      <Text style={[Typography.label, { color: colors.inkPrimary }]}>
        {isDark ? "Light" : "Dark"}
      </Text>
    </Pressable>
  );
}

export function ThemeSegmentedControl() {
  const { colors, preference, SetPreference } = useAppTheme();

  function HandleSelect(nextPreference: ThemePreference): void {
    if (nextPreference === preference) {
      return;
    }

    void TriggerLightImpact();
    void SetPreference(nextPreference);
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="App appearance"
      style={[
        styles.segmentedTrack,
        {
          backgroundColor: colors.surfaceInset,
          borderColor: colors.borderSubtle,
        },
      ]}
    >
      {THEME_OPTIONS.map((option) => {
        const isSelected = preference === option.key;
        const iconColor = isSelected ? colors.inkPrimary : colors.inkMuted;

        return (
          <Pressable
            key={option.key}
            onPress={() => HandleSelect(option.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${option.label} theme`}
            style={[
              styles.segmentedOption,
              isSelected
                ? {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    borderWidth: 1,
                  }
                : null,
            ]}
          >
            {option.key === "system" ? (
              <MonitorIcon size={14} color={iconColor} weight="regular" />
            ) : option.key === "light" ? (
              <SunIcon size={14} color={iconColor} weight="regular" />
            ) : (
              <MoonIcon size={14} color={iconColor} weight="regular" />
            )}
            <Text
              style={[
                Typography.caption,
                { color: isSelected ? colors.inkPrimary : colors.inkSecondary },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  togglePill: {
    height: 36,
    paddingHorizontal: Space.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  segmentedTrack: {
    flexDirection: "row",
    alignItems: "center",
    padding: 3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    gap: 2,
  },
  segmentedOption: {
    flex: 1,
    height: 34,
    borderRadius: Radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
});
