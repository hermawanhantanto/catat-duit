import { type WalletType } from "../../generated/prisma/client.js";

export interface WalletResponse {
  id: string;
  name: string;
  type: WalletType;
  balance: number;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}
