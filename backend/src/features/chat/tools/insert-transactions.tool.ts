import { tool, type Tool } from "ai";
import { prisma } from "../../../db/prisma.js";
import { TransactionType } from "../../../generated/prisma/client.js";
import { ResolveTransactionCategory } from "./tool.helper.js";
import {
  type InsertTransactionsResult,
  type SerializedTransaction,
  type TransactionToolContext,
} from "./tool.types.js";
import {
  type InsertTransactionsInput,
  insertTransactionsInputSchema,
} from "./tool.validator.js";

export function CreateInsertTransactionsTool(
  context: TransactionToolContext,
): Tool<InsertTransactionsInput, InsertTransactionsResult> {
  return tool({
    description:
      "Record one or more EXPENSE or INCOME transactions in IDR into the active wallet and update its balance.",
    inputSchema: insertTransactionsInputSchema,
    execute: async ({ items }): Promise<InsertTransactionsResult> => {
      let balanceDelta = 0n;

      const resolvedItems = items.map((item) => {
        const amountBigInt = BigInt(item.amount);
        balanceDelta += item.type === TransactionType.INCOME ? amountBigInt : -amountBigInt;

        return {
          type: item.type,
          amount: amountBigInt,
          category: ResolveTransactionCategory(item.type, item.category),
          note: item.note,
          occurredAt: item.occurredAt ? new Date(item.occurredAt) : new Date(),
        };
      });

      const { createdTransactions, updatedWalletBalance } = await prisma.$transaction(
        async (transactionClient) => {
          const results: SerializedTransaction[] = [];

          for (const resolvedItem of resolvedItems) {
            const created = await transactionClient.transaction.create({
              data: {
                userId: context.userId,
                walletId: context.walletId,
                type: resolvedItem.type,
                amount: resolvedItem.amount,
                category: resolvedItem.category,
                note: resolvedItem.note,
                occurredAt: resolvedItem.occurredAt,
                sourceMessageId: context.sourceMessageId,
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

            results.push({
              id: created.id,
              walletId: created.walletId,
              walletName: context.walletName,
              type: created.type,
              amount: Number(created.amount),
              category: created.category,
              note: created.note,
              occurredAt: created.occurredAt.toISOString(),
            });
          }

          const updatedWallet = await transactionClient.wallet.update({
            where: { id: context.walletId },
            data: {
              balance: {
                increment: balanceDelta,
              },
            },
            select: { balance: true },
          });

          return {
            createdTransactions: results,
            updatedWalletBalance: Number(updatedWallet.balance),
          };
        },
      );

      return {
        success: true,
        walletBalance: updatedWalletBalance,
        transactions: createdTransactions,
      };
    },
  });
}
