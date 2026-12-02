import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/app-error.js";
import { type CreateWalletInput } from "./wallet.schema.js";
import { type DeleteWalletResult, type WalletResponse } from "./wallet.types.js";

const walletSelect = {
  id: true,
  name: true,
  type: true,
  balance: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function GetWalletsByUserId(userId: string): Promise<WalletResponse[]> {
  return prisma.wallet.findMany({
    where: {
      userId,
      deletedAt: null,
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: walletSelect,
  });
}

export async function CreateWallet(
  userId: string,
  input: CreateWalletInput,
): Promise<WalletResponse> {
  const existingDuplicate = await prisma.wallet.findFirst({
    where: {
      userId,
      deletedAt: null,
      name: {
        equals: input.name,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });

  if (existingDuplicate) {
    throw new AppError("Wallet with this name already exists", 409, "WALLET_NAME_EXISTS");
  }

  const activeWalletCount = await prisma.wallet.count({
    where: {
      userId,
      deletedAt: null,
    },
  });

  const shouldBeDefault = activeWalletCount === 0 ? true : (input.isDefault ?? false);

  return prisma.$transaction(async (transactionClient) => {
    if (shouldBeDefault && activeWalletCount > 0) {
      await transactionClient.wallet.updateMany({
        where: {
          userId,
          deletedAt: null,
          isDefault: true,
        },
        data: {
          isDefault: false,
        },
      });
    }

    return transactionClient.wallet.create({
      data: {
        userId,
        name: input.name,
        type: input.type,
        balance: BigInt(input.initialBalance),
        isDefault: shouldBeDefault,
      },
      select: walletSelect,
    });
  });
}

export async function DeleteWalletById(
  userId: string,
  walletId: string,
): Promise<DeleteWalletResult> {
  return prisma.$transaction(async (transactionClient) => {
    const existing = await transactionClient.wallet.findFirst({
      where: {
        id: walletId,
        userId,
        deletedAt: null,
      },
      select: {
        id: true,
        isDefault: true,
      },
    });

    if (!existing) {
      throw new AppError("Wallet not found", 404, "WALLET_NOT_FOUND");
    }

    const now = new Date();

    const updateResult = await transactionClient.wallet.updateMany({
      where: {
        id: existing.id,
        userId,
        deletedAt: null,
      },
      data: {
        deletedAt: now,
        isDefault: false,
      },
    });

    if (updateResult.count === 0) {
      throw new AppError("Wallet not found", 404, "WALLET_NOT_FOUND");
    }

    await transactionClient.chatSession.updateMany({
      where: {
        userId,
        walletId: existing.id,
        deletedAt: null,
      },
      data: {
        deletedAt: now,
      },
    });

    let promotedDefaultWalletId: string | null = null;

    if (existing.isDefault) {
      const nextDefaultCandidate = await transactionClient.wallet.findFirst({
        where: {
          userId,
          deletedAt: null,
        },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });

      if (nextDefaultCandidate) {
        await transactionClient.wallet.update({
          where: { id: nextDefaultCandidate.id },
          data: { isDefault: true },
        });
        promotedDefaultWalletId = nextDefaultCandidate.id;
      }
    }

    return {
      deletedWalletId: existing.id,
      promotedDefaultWalletId,
    };
  });
}
