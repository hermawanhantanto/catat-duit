import { tool, type Tool } from "ai";
import { prisma } from "../../../db/prisma.js";
import { TransactionType } from "../../../generated/prisma/client.js";
import { ResolveTransactionCategory } from "./tool.helper.js";
import { type TransactionToolContext, type UpdateTransactionResult } from "./tool.types.js";
import {
  type UpdateTransactionInput,
  updateTransactionInputSchema,
} from "./tool.validator.js";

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
          category: true,
          note: true,
          occurredAt: true,
        },
      });

      if (!existing) {
        return {
          success: false,
          error: "Transaction not found in the active wallet.",
        };
      }

      const nextType = type ?? existing.type;
      const nextAmount = amount !== undefined ? BigInt(amount) : existing.amount;
      const nextCategory = ResolveTransactionCategory(nextType, category ?? existing.category);
      const nextNote = note ?? existing.note;
      const nextOccurredAt = occurredAt ? new Date(occurredAt) : existing.occurredAt;

      const previousSignedAmount =
        existing.type === TransactionType.INCOME ? existing.amount : -existing.amount;
      const nextSignedAmount =
        nextType === TransactionType.INCOME ? nextAmount : -nextAmount;
      const balanceDelta = nextSignedAmount - previousSignedAmount;

      const { updatedTransaction, updatedWalletBalance } = await prisma.$transaction(
        async (transactionClient) => {
          const updated = await transactionClient.transaction.update({
            where: { id: existing.id },
            data: {
              type: nextType,
              amount: nextAmount,
              category: nextCategory,
              note: nextNote,
              occurredAt: nextOccurredAt,
            },
            select: {
              id: true,
              walletId: true,
              type: true,
              amount: true,
              category: true,
              note: true,
              occurredAt: true,
            },
          });

          const wallet =
            balanceDelta !== 0n
              ? await transactionClient.wallet.update({
                  where: { id: context.walletId },
                  data: {
                    balance: {
                      increment: balanceDelta,
                    },
                  },
                  select: { balance: true },
                })
              : await transactionClient.wallet.findUniqueOrThrow({
                  where: { id: context.walletId },
                  select: { balance: true },
                });

          return {
            updatedTransaction: updated,
            updatedWalletBalance: Number(wallet.balance),
          };
        },
      );

      return {
        success: true,
        walletBalance: updatedWalletBalance,
        transaction: {
          id: updatedTransaction.id,
          walletId: updatedTransaction.walletId,
          walletName: context.walletName,
          type: updatedTransaction.type,
          amount: Number(updatedTransaction.amount),
          category: updatedTransaction.category,
          note: updatedTransaction.note,
          occurredAt: updatedTransaction.occurredAt.toISOString(),
        },
      };
    },
  });
}
