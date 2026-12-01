import { tool, type Tool } from "ai";
import { prisma } from "../../../db/prisma.js";
import { type Prisma } from "../../../generated/prisma/client.js";
import { type QueryTransactionsResult, type TransactionToolContext } from "./tool.types.js";
import {
  type QueryTransactionsInput,
  queryTransactionsInputSchema,
} from "./tool.validator.js";

export function CreateQueryTransactionsTool(
  context: TransactionToolContext,
): Tool<QueryTransactionsInput, QueryTransactionsResult> {
  return tool({
    description:
      "Search and aggregate transactions in the active wallet by type, category, keyword, or date range. Use this to answer financial questions accurately or to find transaction IDs before updating or deleting.",
    inputSchema: queryTransactionsInputSchema,
    execute: async ({
      type,
      category,
      search,
      dateFrom,
      dateTo,
      limit,
    }): Promise<QueryTransactionsResult> => {
      const occurredAtFilter: Prisma.DateTimeFilter = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      };

      const whereClause: Prisma.TransactionWhereInput = {
        userId: context.userId,
        walletId: context.walletId,
        deletedAt: null,
        ...(type ? { type } : {}),
        ...(category ? { category } : {}),
        ...(search
          ? {
              note: {
                contains: search,
                mode: "insensitive",
              },
            }
          : {}),
        ...(dateFrom || dateTo ? { occurredAt: occurredAtFilter } : {}),
      };

      const [rows, aggregation] = await Promise.all([
        prisma.transaction.findMany({
          where: whereClause,
          orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
          take: limit,
          select: {
            id: true,
            walletId: true,
            type: true,
            amount: true,
            category: true,
            note: true,
            occurredAt: true,
          },
        }),
        
        prisma.transaction.aggregate({
          where: whereClause,
          _sum: { amount: true },
          _count: { _all: true },
        }),
      ]);

      return {
        success: true,
        totalCount: aggregation._count._all,
        totalAmount: Number(aggregation._sum.amount ?? 0n),
        transactions: rows.map((row) => ({
          id: row.id,
          walletId: row.walletId,
          walletName: context.walletName,
          type: row.type,
          amount: Number(row.amount),
          category: row.category,
          note: row.note,
          occurredAt: row.occurredAt.toISOString(),
        })),
      };
    },
  });
}
