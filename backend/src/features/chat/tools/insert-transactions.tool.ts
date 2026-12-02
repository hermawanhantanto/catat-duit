import { tool, type Tool } from "ai";
import { prisma } from "../../../db/prisma.js";
import {
  CalculateSignedAmount,
  ResolveTransactionCategory,
  SerializeTransaction,
} from "../../transaction/transaction.helper.js";
import { type SerializedTransaction } from "../../transaction/transaction.types.js";
import {
  type InsertTransactionsInput,
  insertTransactionsInputSchema,
} from "./tool.schema.js";
import {
  type InsertTransactionsResult,
  type TransactionToolContext,
} from "./tool.types.js";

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
        balanceDelta += CalculateSignedAmount(item.type, amountBigInt);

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

            results.push(
              SerializeTransaction({
                ...created,
                walletName: context.walletName,
                walletType: context.walletType,
              }),
            );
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

      context.collector.loggedTransactions.push(...createdTransactions);

      return {
        success: true,
        walletBalance: updatedWalletBalance,
        transactions: createdTransactions,
      };
    },
  });
}
