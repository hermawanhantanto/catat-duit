import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/app-error.js";
import {
  CalculateSignedAmount,
  ResolveTransactionCategory,
  SerializeTransaction,
} from "./transaction.helper.js";
import { type PatchTransactionBody } from "./transaction.schema.js";
import {
  type DeleteTransactionApiResult,
  type RestoreTransactionApiResult,
  type TransactionMutationScope,
  type UpdateTransactionApiResult,
} from "./transaction.types.js";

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

    const nextType = patch.type ?? existing.type;
    const nextAmount = patch.amount !== undefined ? BigInt(patch.amount) : existing.amount;
    const nextCategory = ResolveTransactionCategory(nextType, patch.category ?? existing.category);
    const nextNote = patch.note ?? existing.note;
    const nextOccurredAt = patch.occurredAt ? new Date(patch.occurredAt) : existing.occurredAt;

    const balanceDelta =
      CalculateSignedAmount(nextType, nextAmount) -
      CalculateSignedAmount(existing.type, existing.amount);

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
