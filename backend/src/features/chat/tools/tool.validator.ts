import * as zod from "zod";
import { TransactionCategory, TransactionType } from "../../../generated/prisma/client.js";

const MAX_AMOUNT_IDR = 100_000_000_000;
const MAX_ITEMS_PER_CALL = 20;

const insertTransactionItemSchema = zod.object({
  type: zod.enum(TransactionType).describe("Transaction type: EXPENSE or INCOME."),
  amount: zod
    .number()
    .int()
    .positive()
    .max(MAX_AMOUNT_IDR)
    .describe("Whole Indonesian Rupiah (IDR) positive integer amount."),
  category: zod
    .enum(TransactionCategory)
    .describe("Transaction category matching the transaction type."),
  note: zod
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("Short human-readable description of the transaction."),
  occurredAt: zod
    .iso
    .datetime({ offset: true })
    .optional()
    .describe(
      "ISO-8601 timestamp with timezone offset when the transaction occurred. Defaults to now.",
    ),
});

export const insertTransactionsInputSchema = zod.object({
  items: zod
    .array(insertTransactionItemSchema)
    .min(1)
    .max(MAX_ITEMS_PER_CALL)
    .describe("One or more transactions to record into the active wallet."),
});

export type InsertTransactionsInput = zod.infer<typeof insertTransactionsInputSchema>;
