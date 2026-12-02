import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/app-error.js";
import { type WalletResponse } from "./wallet.types.js";
import { type CreateWalletInput } from "./wallet.validator.js";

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
