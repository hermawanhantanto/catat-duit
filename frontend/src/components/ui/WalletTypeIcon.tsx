import {
  BankIcon,
  DeviceMobileIcon,
  MoneyIcon,
  SquaresFourIcon,
} from "phosphor-react-native";
import { type WalletType } from "@/api/wallet.api";

export interface WalletTypeIconProps {
  readonly type: WalletType;
  readonly size?: number;
  readonly color: string;
}

export function WalletTypeIcon({ type, size = 19, color }: WalletTypeIconProps) {
  switch (type) {
    case "BANK":
      return <BankIcon size={size} color={color} weight="regular" />;
    case "E_WALLET":
      return <DeviceMobileIcon size={size} color={color} weight="regular" />;
    case "CASH":
      return <MoneyIcon size={size} color={color} weight="regular" />;
    default:
      return <SquaresFourIcon size={size} color={color} weight="regular" />;
  }
}
