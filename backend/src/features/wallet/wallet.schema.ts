import * as zod from "zod";
import { WalletType } from "../../generated/prisma/client.js";

const MAX_INITIAL_BALANCE = 100_000_000_000;

export const createWalletSchema = zod.object({
  name: zod
    .string("Wallet name is required")
    .trim()
    .min(1, "Wallet name is required")
    .max(50, "Wallet name must be at most 50 characters"),
  type: zod.enum(WalletType, "Invalid wallet type").default(WalletType.CASH),
  initialBalance: zod
    .number("Initial balance must be a number")
    .int("Initial balance must be a whole IDR integer")
    .min(0, "Initial balance cannot be negative")
    .max(MAX_INITIAL_BALANCE, "Initial balance exceeds maximum allowed amount")
    .default(0),
  isDefault: zod.boolean("isDefault must be a boolean").optional(),
});

export type CreateWalletInput = zod.infer<typeof createWalletSchema>;

export const getWalletsByUserIdParamsSchema = zod.object({
  userId: zod.uuid("Invalid userId"),
});

export const walletIdParamsSchema = zod.object({
  id: zod.uuid("Invalid wallet ID"),
});

export type GetWalletsByUserIdParams = zod.infer<typeof getWalletsByUserIdParamsSchema>;
export type WalletIdParams = zod.infer<typeof walletIdParamsSchema>;
