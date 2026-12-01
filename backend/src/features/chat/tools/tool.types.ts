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

export type UpdateTransactionResult =
  | {
      success: true;
      walletBalance: number;
      transaction: SerializedTransaction;
    }
  | {
      success: false;
      error: string;
    };

export type DeleteTransactionResult =
  | {
      success: true;
      deletedTransactionId: string;
      walletBalance: number;
    }
  | {
      success: false;
      error: string;
    };
