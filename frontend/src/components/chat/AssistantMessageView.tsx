import { SparkleIcon } from "phosphor-react-native";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useAppTheme } from "@/hooks/use-theme";
import { FontFamilies, Radius, Space, Typography } from "@/theme/tokens";
import { FormatMessageTime } from "@/utils/format";

interface TextSegment {
  readonly text: string;
  readonly isBold: boolean;
}

function ParseBoldSegments(line: string): readonly TextSegment[] {
  const segments: TextSegment[] = [];
  const boldPattern = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match = boldPattern.exec(line);

  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: line.slice(lastIndex, match.index), isBold: false });
    }
    segments.push({ text: match[1], isBold: true });
    lastIndex = match.index + match[0].length;
    match = boldPattern.exec(line);
  }

  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex), isBold: false });
  }

  return segments.length > 0 ? segments : [{ text: line, isBold: false }];
}

export interface AssistantMessageViewProps {
  readonly content: string;
  readonly createdAt: string;
}

export function AssistantMessageView({ content, createdAt }: AssistantMessageViewProps) {
  const { colors } = useAppTheme();
  const lines = content
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line, index, allLines) => line.length > 0 || (index > 0 && allLines[index - 1].length > 0));

  const timeLabel = FormatMessageTime(createdAt);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={[styles.sparkleBadge, { backgroundColor: colors.accentSoft }]}>
          <SparkleIcon size={12} color={colors.accent} weight="fill" />
        </View>
        <Text style={[Typography.label, { color: colors.inkSecondary }]}>CatatDuit</Text>
        {timeLabel ? (
          <Text style={[Typography.metaMono, { color: colors.inkMuted }]}>{timeLabel}</Text>
        ) : null}
      </View>

      <View style={styles.bodyStack}>
        {lines.map((rawLine, lineIndex) => {
          if (rawLine.length === 0) {
            return <View key={`spacer-${lineIndex}`} style={styles.paragraphGap} />;
          }

          const isBullet = /^[-*•]\s+/.test(rawLine);
          const cleanLine = isBullet ? rawLine.replace(/^[-*•]\s+/, "") : rawLine;
          const segments = ParseBoldSegments(cleanLine);

          return (
            <View
              key={`line-${lineIndex}`}
              style={isBullet ? styles.bulletRow : styles.plainLineRow}
            >
              {isBullet ? (
                <Text style={[styles.bulletMarker, { color: colors.accent }]}>•</Text>
              ) : null}
              <Text style={[styles.replyText, { color: colors.inkPrimary }]}>
                {segments.map((segment, segmentIndex) => (
                  <Text
                    key={`seg-${lineIndex}-${segmentIndex}`}
                    style={segment.isBold ? styles.boldSpan : undefined}
                  >
                    {segment.text}
                  </Text>
                ))}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function PulsingDot({ delayMs, color }: { readonly delayMs: number; readonly color: string }) {
  const isReducedMotion = useReducedMotion();
  const dotOpacity = useSharedValue(0.35);

  useEffect(() => {
    if (isReducedMotion) {
      dotOpacity.set(0.75);
      return;
    }

    dotOpacity.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 420 }),
            withTiming(0.28, { duration: 420 }),
          ),
          -1,
          false,
        ),
      ),
    );
  }, [delayMs, dotOpacity, isReducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.get(),
  }));

  return <Animated.View style={[styles.thinkingDot, { backgroundColor: color }, animatedStyle]} />;
}

export function AssistantThinkingView() {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={[styles.sparkleBadge, { backgroundColor: colors.accentSoft }]}>
          <SparkleIcon size={12} color={colors.accent} weight="fill" />
        </View>
        <Text style={[Typography.label, { color: colors.inkSecondary }]}>CatatDuit</Text>
      </View>

      <View style={styles.thinkingRow}>
        <PulsingDot delayMs={0} color={colors.accent} />
        <PulsingDot delayMs={140} color={colors.accent} />
        <PulsingDot delayMs={280} color={colors.accent} />
        <Text style={[Typography.caption, { color: colors.inkMuted }]}>Processing...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: Space.xs,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.xs,
  },
  sparkleBadge: {
    width: 24,
    height: 24,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyStack: {
    gap: 5,
    paddingLeft: 2,
  },
  paragraphGap: {
    height: 4,
  },
  plainLineRow: {
    flexDirection: "row",
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Space.xs,
    paddingLeft: 2,
  },
  bulletMarker: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 15,
    lineHeight: 22,
  },
  replyText: {
    flex: 1,
    fontFamily: FontFamilies.regular,
    fontSize: 14.5,
    lineHeight: 22,
    fontVariant: ["tabular-nums"],
  },
  boldSpan: {
    fontFamily: FontFamilies.semiBold,
    fontVariant: ["tabular-nums"],
  },
  thinkingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 2,
    paddingVertical: 4,
  },
  thinkingDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
  },
});
