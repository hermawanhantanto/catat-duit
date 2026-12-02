import { tool, type Tool } from "ai";
import { AppError } from "../../../utils/app-error.js";
import { DeleteTransactionById } from "../../transaction/transaction.service.js";
import {
  type DeleteTransactionInput,
  deleteTransactionInputSchema,
} from "./tool.schema.js";
import {
  type DeleteTransactionResult,
  type TransactionToolContext,
} from "./tool.types.js";

export function CreateDeleteTransactionTool(
  context: TransactionToolContext,
): Tool<DeleteTransactionInput, DeleteTransactionResult> {
  return tool({
    description:
      "Soft-delete an existing transaction in the active wallet by its UUID and restore the wallet balance.",
    inputSchema: deleteTransactionInputSchema,
    execute: async ({ transactionId }): Promise<DeleteTransactionResult> => {
      try {
        const result = await DeleteTransactionById(context.userId, transactionId, {
          walletId: context.walletId,
        });

        context.collector.deletedTransactionIds.push(result.deletedTransactionId);

        return {
          success: true,
          deletedTransactionId: result.deletedTransactionId,
          walletBalance: result.walletBalance,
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
