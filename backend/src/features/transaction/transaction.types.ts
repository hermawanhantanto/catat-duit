import {
  type TransactionCategory,
  type TransactionType,
  type WalletType,
} from "../../generated/prisma/client.js";

export interface SerializedTransaction {
  id: string;
  walletId: string;
  walletName: string;
  walletType: WalletType;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string;
  occurredAt: string;
  isDeleted: boolean;
}

export interface RawTransactionRecord {
  id: string;
  walletId: string;
  walletName: string;
  walletType: WalletType;
  type: TransactionType;
  amount: bigint;
  category: TransactionCategory;
  note: string;
  occurredAt: Date;
  deletedAt?: Date | null;
}

export interface TransactionMutationScope {
  walletId?: string;
}

export interface UpdateTransactionApiResult {
  transaction: SerializedTransaction;
  walletBalance: number;
}

export interface DeleteTransactionApiResult {
  deletedTransactionId: string;
  walletBalance: number;
}

export interface RestoreTransactionApiResult {
  transaction: SerializedTransaction;
  walletBalance: number;
}
