import { tool, type Tool } from "ai";
import { prisma } from "../../../db/prisma.js";
import {
  type Prisma,
  type TransactionCategory,
  TransactionType,
} from "../../../generated/prisma/client.js";
import {
  CATEGORY_DISPLAY_LABELS,
  SerializeTransaction,
} from "../../transaction/transaction.helper.js";
import { type QueryBreakdownItem } from "../chat.schema.js";
import {
  type QueryTransactionsInput,
  queryTransactionsInputSchema,
} from "./tool.schema.js";
import {
  type QueryTransactionsResult,
  type TransactionToolContext,
} from "./tool.types.js";

function BuildSummaryLabel(
  type: TransactionType | undefined,
  category: TransactionCategory | undefined,
  search: string | undefined,
): string {
  if (category) {
    return CATEGORY_DISPLAY_LABELS[category];
  }

  if (search) {
    return `Search: ${search}`;
  }

  if (type === TransactionType.INCOME) {
    return "Income Summary";
  }

  if (type === TransactionType.EXPENSE) {
    return "Expense Summary";
  }

  return "Transaction Summary";
}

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

      const [rows, aggregation, groupedByCategory] = await Promise.all([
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

        prisma.transaction.groupBy({
          by: ["category"],
          where: whereClause,
          _sum: { amount: true },
          _count: { _all: true },
          orderBy: {
            _sum: {
              amount: "desc",
            },
          },
          take: 5,
        }),
      ]);

      const serializedTransactions = rows.map((row) =>
        SerializeTransaction({
          ...row,
          walletName: context.walletName,
          walletType: context.walletType,
        }),
      );

      const breakdown: QueryBreakdownItem[] = groupedByCategory.map((group) => ({
        category: group.category,
        count: group._count._all,
        amount: Number(group._sum.amount ?? 0n),
      }));

      const totalCount = aggregation._count._all;
      const totalAmount = Number(aggregation._sum.amount ?? 0n);

      context.collector.querySummary = {
        label: BuildSummaryLabel(type, category, search),
        walletName: context.walletName,
        type: type ?? null,
        category: category ?? null,
        dateFrom: dateFrom ?? null,
        dateTo: dateTo ?? null,
        totalCount,
        totalAmount,
        breakdown,
        transactions: serializedTransactions.slice(0, 5),
      };

      return {
        success: true,
        totalCount,
        totalAmount,
        breakdown,
        transactions: serializedTransactions,
      };
    },
  });
}
