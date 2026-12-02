import { tool, type Tool } from "ai";
import { AppError } from "../../../utils/app-error.js";
import { UpdateTransactionById } from "../../transaction/transaction.service.js";
import {
  type UpdateTransactionInput,
  updateTransactionInputSchema,
} from "./tool.schema.js";
import {
  type TransactionToolContext,
  type UpdateTransactionResult,
} from "./tool.types.js";

export function CreateUpdateTransactionTool(
  context: TransactionToolContext,
): Tool<UpdateTransactionInput, UpdateTransactionResult> {
  return tool({
    description:
      "Update an existing transaction in the active wallet by its UUID and automatically adjust the wallet balance.",
    inputSchema: updateTransactionInputSchema,
    execute: async ({
      transactionId,
      type,
      amount,
      category,
      note,
      occurredAt,
    }): Promise<UpdateTransactionResult> => {
      if (
        type === undefined &&
        amount === undefined &&
        category === undefined &&
        note === undefined &&
        occurredAt === undefined
      ) {
        return {
          success: false,
          error: "Provide at least one field to update.",
        };
      }

      try {
        const result = await UpdateTransactionById(
          context.userId,
          transactionId,
          { type, amount, category, note, occurredAt },
          { walletId: context.walletId },
        );

        const existingIndex = context.collector.loggedTransactions.findIndex(
          (item) => item.id === result.transaction.id,
        );
        if (existingIndex >= 0) {
          context.collector.loggedTransactions[existingIndex] = result.transaction;
        } else {
          context.collector.loggedTransactions.push(result.transaction);
        }

        return {
          success: true,
          walletBalance: result.walletBalance,
          transaction: result.transaction,
        };
      } catch (error: unknown) {
        if (error instanceof AppError && error.statusCode === 404) {
          return {
            success: false,
            error: "Transaction not found in the active wallet.",
          };
        }

        throw error;
      }
    },
  });
}
