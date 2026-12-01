import {
  type TransactionCategory,
  type TransactionType,
} from "../../../generated/prisma/client.js";

export interface TransactionToolContext {
  userId: string;
  walletId: string;
  walletName: string;
  sourceMessageId: string;
}

export interface SerializedTransaction {
  id: string;
  walletId: string;
  walletName: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string;
  occurredAt: string;
}

export interface InsertTransactionsResult {
  success: true;
  walletBalance: number;
  transactions: SerializedTransaction[];
}

export interface QueryTransactionsResult {
  success: true;
  totalCount: number;
  totalAmount: number;
  transactions: SerializedTransaction[];
}
