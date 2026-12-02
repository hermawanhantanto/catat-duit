import { type WalletType } from "../../generated/prisma/client.js";

export interface WalletResponse {
  id: string;
  name: string;
  type: WalletType;
  balance: bigint;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeleteWalletResult {
  deletedWalletId: string;
  promotedDefaultWalletId: string | null;
}
