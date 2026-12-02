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

export interface ListTransactionsSummary {
  totalExpense: number;
  totalIncome: number;
  netAmount: number;
  totalCount: number;
}

export interface ListTransactionsApiResult {
  transactions: SerializedTransaction[];
  summary: ListTransactionsSummary;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CreateTransactionApiResult {
  transaction: SerializedTransaction;
  walletBalance: number;
}

export interface UpdateTransactionApiResult {
  transaction: SerializedTransaction;
  walletBalance: number;
  previousWalletId?: string;
  previousWalletBalance?: number;
}

export interface DeleteTransactionApiResult {
  deletedTransactionId: string;
  walletBalance: number;
}

export interface RestoreTransactionApiResult {
  transaction: SerializedTransaction;
  walletBalance: number;
}
