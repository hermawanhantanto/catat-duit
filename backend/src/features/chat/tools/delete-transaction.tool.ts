import { tool, type Tool } from "ai";
import { prisma } from "../../../db/prisma.js";
import { TransactionType } from "../../../generated/prisma/client.js";
import { type DeleteTransactionResult, type TransactionToolContext } from "./tool.types.js";
import {
  type DeleteTransactionInput,
  deleteTransactionInputSchema,
} from "./tool.validator.js";

export function CreateDeleteTransactionTool(
  context: TransactionToolContext,
): Tool<DeleteTransactionInput, DeleteTransactionResult> {
  return tool({
    description:
      "Soft-delete an existing transaction in the active wallet by its UUID and restore the wallet balance.",
    inputSchema: deleteTransactionInputSchema,
    execute: async ({ transactionId }): Promise<DeleteTransactionResult> => {
      const existing = await prisma.transaction.findFirst({
        where: {
          id: transactionId,
          userId: context.userId,
          walletId: context.walletId,
          deletedAt: null,
        },
        select: {
          id: true,
          type: true,
          amount: true,
        },
      });

      if (!existing) {
        return {
          success: false,
          error: "Transaction not found in the active wallet.",
        };
      }

      const balanceDelta =
        existing.type === TransactionType.INCOME ? -existing.amount : existing.amount;

      const updatedWalletBalance = await prisma.$transaction(async (transactionClient) => {
        await transactionClient.transaction.update({
          where: { id: existing.id },
          data: {
            deletedAt: new Date(),
          },
        });

        const updatedWallet = await transactionClient.wallet.update({
          where: { id: context.walletId },
          data: {
            balance: {
              increment: balanceDelta,
            },
          },
          select: { balance: true },
        });

        return Number(updatedWallet.balance);
      });

      return {
        success: true,
        deletedTransactionId: existing.id,
        walletBalance: updatedWalletBalance,
      };
    },
  });
}
