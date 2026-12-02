import Svg, { Line, Path, Rect } from "react-native-svg";
import { useAppTheme } from "@/hooks/use-theme";

export interface BrandMarkProps {
  readonly size?: number;
}

export function BrandMark({ size = 28 }: BrandMarkProps) {
  const { colors } = useAppTheme();

  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden={true}>
      <Rect width={28} height={28} rx={8} fill={colors.inkPrimary} />
      <Path
        d="M17.8 10.6C16.9 9.6 15.6 9 14.1 9C11.3 9 9.2 11.2 9.2 14C9.2 16.8 11.3 19 14.1 19C15.6 19 16.9 18.4 17.8 17.4"
        stroke={colors.onPrimary}
        strokeWidth={2.3}
        strokeLinecap="round"
      />
      <Line
        x1={14}
        y1={14}
        x2={19.5}
        y2={14}
        stroke={colors.accent}
        strokeWidth={2.3}
        strokeLinecap="round"
      />
    </Svg>
  );
}
