import { type WalletType } from "../../../generated/prisma/client.js";
import { type SerializedTransaction } from "../../transaction/transaction.types.js";
import { type QueryBreakdownItem } from "../chat.schema.js";
import { type ArtifactCollector } from "../chat.types.js";

export interface TransactionToolContext {
  userId: string;
  walletId: string;
  walletName: string;
  walletType: WalletType;
  sourceMessageId: string;
  collector: ArtifactCollector;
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
  breakdown: QueryBreakdownItem[];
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
