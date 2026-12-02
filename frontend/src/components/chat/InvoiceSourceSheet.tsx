import { CameraIcon, ImageIcon, ShieldCheckIcon, XIcon } from "phosphor-react-native";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  SlideInDown,
  useReducedMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton44 } from "@/components/ui/ScreenHeader";
import { useAppTheme } from "@/hooks/use-theme";
import { Motion, Radius, Space, Typography } from "@/theme/tokens";
import { type InvoiceImageSource } from "@/utils/invoice-image";

const SHEET_EASING = Easing.bezier(0.16, 1, 0.3, 1);

export interface InvoiceSourceSheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly onSelectSource: (source: InvoiceImageSource) => void;
}

export function InvoiceSourceSheet({
  visible,
  onClose,
  onSelectSource,
}: InvoiceSourceSheetProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isReducedMotion = useReducedMotion();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {visible ? (
        <View style={styles.modalRoot}>
          <Animated.View
            entering={isReducedMotion ? undefined : FadeIn.duration(Motion.fastMs)}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={onClose}
              accessibilityLabel="Close scan invoice options"
            />
          </Animated.View>

          <Animated.View
            entering={
              isReducedMotion
                ? undefined
                : SlideInDown.duration(Motion.baseMs).easing(SHEET_EASING)
            }
            style={[
              styles.sheetSurface,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderSubtle,
                paddingBottom: Math.max(insets.bottom, Space.md) + Space.sm,
              },
            ]}
          >
            <View
              style={[styles.grabberHandle, { backgroundColor: colors.borderStrong }]}
            />

            <View style={styles.sheetHeader}>
              <Text style={[Typography.sectionHeading, { color: colors.inkPrimary }]}>
                Scan receipt or invoice
              </Text>
              <IconButton44
                icon={<XIcon size={18} color={colors.inkSecondary} weight="regular" />}
                onPress={onClose}
                accessibilityLabel="Close dialog"
              />
            </View>

            <View style={styles.optionList}>
              <Pressable
                onPress={() => onSelectSource("camera")}
                accessibilityRole="button"
                accessibilityLabel="Take photo with camera"
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed ? colors.surfaceHover : colors.surfaceInset,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <View
                  style={[styles.optionIconBadge, { backgroundColor: colors.accentSoft }]}
                >
                  <CameraIcon size={19} color={colors.accent} weight="regular" />
                </View>
                <View style={styles.optionCopy}>
                  <Text style={[Typography.bodyMdStrong, { color: colors.inkPrimary }]}>
                    Take photo
                  </Text>
                  <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                    Snap a printed receipt or bill directly
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => onSelectSource("library")}
                accessibilityRole="button"
                accessibilityLabel="Choose image from gallery"
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed ? colors.surfaceHover : colors.surfaceInset,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <View
                  style={[styles.optionIconBadge, { backgroundColor: colors.surface }]}
                >
                  <ImageIcon size={19} color={colors.inkPrimary} weight="regular" />
                </View>
                <View style={styles.optionCopy}>
                  <Text style={[Typography.bodyMdStrong, { color: colors.inkPrimary }]}>
                    Choose from gallery
                  </Text>
                  <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                    Pick an e-wallet screenshot or saved invoice
                  </Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.privacyRow}>
              <ShieldCheckIcon size={15} color={colors.inkMuted} weight="regular" />
              <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                Read once by AI and discarded immediately. Never stored.
              </Text>
            </View>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  modalBackdrop: {
    backgroundColor: "rgba(12, 12, 14, 0.44)",
  },
  sheetSurface: {
    width: "100%",
    maxWidth: 520,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingTop: Space.xs,
    paddingHorizontal: Space.lg,
    gap: Space.md,
  },
  grabberHandle: {
    width: 36,
    height: 4,
    borderRadius: Radius.pill,
    alignSelf: "center",
    marginBottom: Space.xxs,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionList: {
    gap: Space.xs,
  },
  optionRow: {
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
  },
  optionIconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 2,
  },
});
