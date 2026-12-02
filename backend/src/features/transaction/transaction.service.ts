import { prisma } from "../../db/prisma.js";
import { type Prisma, TransactionType } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/app-error.js";
import {
  CalculateSignedAmount,
  ResolveTransactionCategory,
  SerializeTransaction,
} from "./transaction.helper.js";
import {
  type CreateTransactionBody,
  type ListTransactionsQuery,
  type PatchTransactionBody,
} from "./transaction.schema.js";
import {
  type CreateTransactionApiResult,
  type DeleteTransactionApiResult,
  type ListTransactionsApiResult,
  type RestoreTransactionApiResult,
  type TransactionMutationScope,
  type UpdateTransactionApiResult,
} from "./transaction.types.js";

export async function GetTransactions(
  userId: string,
  query: ListTransactionsQuery,
): Promise<ListTransactionsApiResult> {
  if (query.walletId) {
    const wallet = await prisma.wallet.findFirst({
      where: {
        id: query.walletId,
        userId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!wallet) {
      throw new AppError("Wallet not found", 404, "WALLET_NOT_FOUND");
    }
  }

  const occurredAtFilter: Prisma.DateTimeFilter = {
    ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
    ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
  };

  const whereClause: Prisma.TransactionWhereInput = {
    userId,
    deletedAt: null,
    wallet: { deletedAt: null },
    ...(query.walletId ? { walletId: query.walletId } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.search
      ? {
          note: {
            contains: query.search,
            mode: "insensitive",
          },
        }
      : {}),
    ...(query.dateFrom || query.dateTo ? { occurredAt: occurredAtFilter } : {}),
  };

  const [rows, groupedByType] = await Promise.all([
    prisma.transaction.findMany({
      where: whereClause,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      select: {
        id: true,
        walletId: true,
        type: true,
        amount: true,
        category: true,
        note: true,
        occurredAt: true,
        deletedAt: true,
        wallet: {
          select: {
            name: true,
            type: true,
          },
        },
      },
    }),

    prisma.transaction.groupBy({
      by: ["type"],
      where: whereClause,
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const hasMore = rows.length > query.limit;
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
  const transactions = pageRows.map((row) =>
    SerializeTransaction({
      id: row.id,
      walletId: row.walletId,
      walletName: row.wallet.name,
      walletType: row.wallet.type,
      type: row.type,
      amount: row.amount,
      category: row.category,
      note: row.note,
      occurredAt: row.occurredAt,
      deletedAt: row.deletedAt,
    }),
  );

  let totalExpense = 0;
  let totalIncome = 0;
  let totalCount = 0;

  for (const group of groupedByType) {
    const sumAmount = Number(group._sum.amount ?? 0n);
    totalCount += group._count._all;
    if (group.type === TransactionType.INCOME) {
      totalIncome += sumAmount;
    } else {
      totalExpense += sumAmount;
    }
  }

  const lastTransaction = transactions.at(-1);
  const nextCursor = hasMore && lastTransaction ? lastTransaction.id : null;

  return {
    transactions,
    summary: {
      totalExpense,
      totalIncome,
      netAmount: totalIncome - totalExpense,
      totalCount,
    },
    nextCursor,
    hasMore,
  };
}

export async function CreateTransaction(
  userId: string,
  input: CreateTransactionBody,
): Promise<CreateTransactionApiResult> {
  return prisma.$transaction(async (transactionClient) => {
    const wallet = await transactionClient.wallet.findFirst({
      where: {
        id: input.walletId,
        userId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        type: true,
      },
    });

    if (!wallet) {
      throw new AppError("Wallet not found", 404, "WALLET_NOT_FOUND");
    }

    const amountBigInt = BigInt(input.amount);
    const resolvedCategory = ResolveTransactionCategory(input.type, input.category);
    const occurredAt = input.occurredAt ? new Date(input.occurredAt) : new Date();
    const balanceDelta = CalculateSignedAmount(input.type, amountBigInt);

    const created = await transactionClient.transaction.create({
      data: {
        userId,
        walletId: wallet.id,
        type: input.type,
        amount: amountBigInt,
        category: resolvedCategory,
        note: input.note,
        occurredAt,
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

    const updatedWallet = await transactionClient.wallet.update({
      where: { id: wallet.id },
      data: {
        balance: {
          increment: balanceDelta,
        },
      },
      select: { balance: true },
    });

    return {
      transaction: SerializeTransaction({
        ...created,
        walletName: wallet.name,
        walletType: wallet.type,
      }),
      walletBalance: Number(updatedWallet.balance),
    };
  });
}

export async function UpdateTransactionById(
  userId: string,
  transactionId: string,
  patch: PatchTransactionBody,
  scope?: TransactionMutationScope,
): Promise<UpdateTransactionApiResult> {
  return prisma.$transaction(async (transactionClient) => {
    const existing = await transactionClient.transaction.findFirst({
      where: {
        id: transactionId,
        userId,
        ...(scope?.walletId ? { walletId: scope.walletId } : {}),
        deletedAt: null,
        wallet: { deletedAt: null },
      },
      select: {
        id: true,
        walletId: true,
        type: true,
        amount: true,
        category: true,
        note: true,
        occurredAt: true,
        wallet: {
          select: {
            name: true,
            type: true,
          },
        },
      },
    });

    if (!existing) {
      throw new AppError("Transaction not found", 404, "TRANSACTION_NOT_FOUND");
    }

    const nextWalletId = patch.walletId ?? existing.walletId;
    const isWalletChanged = nextWalletId !== existing.walletId;
    let targetWalletMeta = existing.wallet;

    if (isWalletChanged) {
      const targetWallet = await transactionClient.wallet.findFirst({
        where: {
          id: nextWalletId,
          userId,
          deletedAt: null,
        },
        select: {
          name: true,
          type: true,
        },
      });

      if (!targetWallet) {
        throw new AppError("Target wallet not found", 404, "WALLET_NOT_FOUND");
      }

      targetWalletMeta = targetWallet;
    }

    const nextType = patch.type ?? existing.type;
    const nextAmount = patch.amount !== undefined ? BigInt(patch.amount) : existing.amount;
    const nextCategory = ResolveTransactionCategory(nextType, patch.category ?? existing.category);
    const nextNote = patch.note ?? existing.note;
    const nextOccurredAt = patch.occurredAt ? new Date(patch.occurredAt) : existing.occurredAt;

    const updated = await transactionClient.transaction.update({
      where: { id: existing.id },
      data: {
        walletId: nextWalletId,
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

    const previousSigned = CalculateSignedAmount(existing.type, existing.amount);
    const nextSigned = CalculateSignedAmount(nextType, nextAmount);

    if (isWalletChanged) {
      const [previousWallet, nextWallet] = await Promise.all([
        transactionClient.wallet.update({
          where: { id: existing.walletId },
          data: {
            balance: {
              increment: -previousSigned,
            },
          },
          select: { balance: true },
        }),
        transactionClient.wallet.update({
          where: { id: nextWalletId },
          data: {
            balance: {
              increment: nextSigned,
            },
          },
          select: { balance: true },
        }),
      ]);

      return {
        transaction: SerializeTransaction({
          ...updated,
          walletName: targetWalletMeta.name,
          walletType: targetWalletMeta.type,
        }),
        walletBalance: Number(nextWallet.balance),
        previousWalletId: existing.walletId,
        previousWalletBalance: Number(previousWallet.balance),
      };
    }

    const balanceDelta = nextSigned - previousSigned;

    const wallet =
      balanceDelta !== 0n
        ? await transactionClient.wallet.update({
            where: { id: existing.walletId },
            data: {
              balance: {
                increment: balanceDelta,
              },
            },
            select: { balance: true },
          })
        : await transactionClient.wallet.findUniqueOrThrow({
            where: { id: existing.walletId },
            select: { balance: true },
          });

    return {
      transaction: SerializeTransaction({
        ...updated,
        walletName: existing.wallet.name,
        walletType: existing.wallet.type,
      }),
      walletBalance: Number(wallet.balance),
    };
  });
}

export async function DeleteTransactionById(
  userId: string,
  transactionId: string,
  scope?: TransactionMutationScope,
): Promise<DeleteTransactionApiResult> {
  return prisma.$transaction(async (transactionClient) => {
    const existing = await transactionClient.transaction.findFirst({
      where: {
        id: transactionId,
        userId,
        ...(scope?.walletId ? { walletId: scope.walletId } : {}),
        deletedAt: null,
        wallet: { deletedAt: null },
      },
      select: {
        id: true,
        walletId: true,
        type: true,
        amount: true,
      },
    });

    if (!existing) {
      throw new AppError("Transaction not found", 404, "TRANSACTION_NOT_FOUND");
    }

    const updateResult = await transactionClient.transaction.updateMany({
      where: {
        id: existing.id,
        userId,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    if (updateResult.count === 0) {
      throw new AppError("Transaction not found", 404, "TRANSACTION_NOT_FOUND");
    }

    const balanceDelta = -CalculateSignedAmount(existing.type, existing.amount);

    const updatedWallet = await transactionClient.wallet.update({
      where: { id: existing.walletId },
      data: {
        balance: {
          increment: balanceDelta,
        },
      },
      select: { balance: true },
    });

    return {
      deletedTransactionId: existing.id,
      walletBalance: Number(updatedWallet.balance),
    };
  });
}

export async function RestoreTransactionById(
  userId: string,
  transactionId: string,
): Promise<RestoreTransactionApiResult> {
  return prisma.$transaction(async (transactionClient) => {
    const existing = await transactionClient.transaction.findFirst({
      where: {
        id: transactionId,
        userId,
        deletedAt: { not: null },
        wallet: { deletedAt: null },
      },
      select: {
        id: true,
        walletId: true,
        type: true,
        amount: true,
        category: true,
        note: true,
        occurredAt: true,
        wallet: {
          select: {
            name: true,
            type: true,
          },
        },
      },
    });

    if (!existing) {
      throw new AppError("Deleted transaction not found", 404, "TRANSACTION_NOT_FOUND");
    }

    const restoreResult = await transactionClient.transaction.updateMany({
      where: {
        id: existing.id,
        userId,
        deletedAt: { not: null },
      },
      data: {
        deletedAt: null,
      },
    });

    if (restoreResult.count === 0) {
      throw new AppError("Deleted transaction not found", 404, "TRANSACTION_NOT_FOUND");
    }

    const balanceDelta = CalculateSignedAmount(existing.type, existing.amount);

    const updatedWallet = await transactionClient.wallet.update({
      where: { id: existing.walletId },
      data: {
        balance: {
          increment: balanceDelta,
        },
      },
      select: { balance: true },
    });

    return {
      transaction: SerializeTransaction({
        ...existing,
        walletName: existing.wallet.name,
        walletType: existing.wallet.type,
      }),
      walletBalance: Number(updatedWallet.balance),
    };
  });
}
