import * as zod from "zod";
import { SendJsonRequest } from "@/api/client";

const MAX_INITIAL_BALANCE = 100_000_000_000;

export const walletTypeSchema = zod.enum(["CASH", "BANK", "E_WALLET", "OTHER"]);
export type WalletType = zod.infer<typeof walletTypeSchema>;

export const walletItemSchema = zod.object({
  id: zod.string().min(1),
  name: zod.string().min(1),
  type: walletTypeSchema,
  balance: zod.number(),
  isDefault: zod.boolean(),
  createdAt: zod.string().min(1),
  updatedAt: zod.string().min(1),
});

export type WalletItem = zod.infer<typeof walletItemSchema>;

const walletListSchema = zod.array(walletItemSchema);

const deleteWalletResultSchema = zod.object({
  deletedWalletId: zod.string().min(1),
  promotedDefaultWalletId: zod.string().nullable(),
});

export type DeleteWalletResult = zod.infer<typeof deleteWalletResultSchema>;

export const createWalletFormSchema = zod.object({
  name: zod
    .string()
    .trim()
    .min(1, "Wallet name is required.")
    .max(50, "Wallet name must be at most 50 characters."),
  type: walletTypeSchema,
  initialBalance: zod
    .number()
    .int("Initial balance must be a whole IDR integer.")
    .min(0, "Initial balance cannot be negative.")
    .max(MAX_INITIAL_BALANCE, "Initial balance exceeds maximum allowed amount."),
  isDefault: zod.boolean().optional(),
});

export type CreateWalletFormInput = zod.infer<typeof createWalletFormSchema>;

export async function FetchUserWallets(
  userId: string,
  token: string,
): Promise<WalletItem[]> {
  return SendJsonRequest({
    path: `/api/wallets/user/${encodeURIComponent(userId)}`,
    method: "GET",
    token,
    dataSchema: walletListSchema,
  });
}

export async function CreateUserWallet(
  input: CreateWalletFormInput,
  token: string,
): Promise<WalletItem> {
  return SendJsonRequest({
    path: "/api/wallets",
    method: "POST",
    token,
    body: {
      name: input.name,
      type: input.type,
      initialBalance: input.initialBalance,
      ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
    },
    dataSchema: walletItemSchema,
  });
}

export async function DeleteWalletRequest(
  walletId: string,
  token: string,
): Promise<DeleteWalletResult> {
  return SendJsonRequest({
    path: `/api/wallets/${encodeURIComponent(walletId)}`,
    method: "DELETE",
    token,
    dataSchema: deleteWalletResultSchema,
  });
}
