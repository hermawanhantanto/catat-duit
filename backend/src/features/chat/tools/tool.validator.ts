import * as zod from "zod";
import { TransactionCategory, TransactionType } from "../../../generated/prisma/client.js";

const MAX_AMOUNT_IDR = 100_000_000_000;
const MAX_ITEMS_PER_CALL = 20;
const DEFAULT_QUERY_LIMIT = 10;
const MAX_QUERY_LIMIT = 50;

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

export const queryTransactionsInputSchema = zod.object({
  type: zod.enum(TransactionType).optional().describe("Filter by EXPENSE or INCOME."),
  category: zod
    .enum(TransactionCategory)
    .optional()
    .describe("Filter by a specific transaction category."),
  search: zod
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .describe("Case-insensitive keyword to search in transaction notes."),
  dateFrom: zod
    .iso
    .datetime({ offset: true })
    .optional()
    .describe("Inclusive start ISO-8601 timestamp with timezone offset."),
  dateTo: zod
    .iso
    .datetime({ offset: true })
    .optional()
    .describe("Inclusive end ISO-8601 timestamp with timezone offset."),
  limit: zod
    .number()
    .int()
    .min(1)
    .max(MAX_QUERY_LIMIT)
    .default(DEFAULT_QUERY_LIMIT)
    .describe("Maximum number of transaction rows to return (1-50)."),
});

export type QueryTransactionsInput = zod.infer<typeof queryTransactionsInputSchema>;

export const updateTransactionInputSchema = zod.object({
  transactionId: zod
    .uuid()
    .describe("UUID of the existing transaction to update."),
  type: zod
    .enum(TransactionType)
    .optional()
    .describe("Updated transaction type: EXPENSE or INCOME."),
  amount: zod
    .number()
    .int()
    .positive()
    .max(MAX_AMOUNT_IDR)
    .optional()
    .describe("Updated whole Indonesian Rupiah (IDR) positive integer amount."),
  category: zod
    .enum(TransactionCategory)
    .optional()
    .describe("Updated transaction category matching the transaction type."),
  note: zod
    .string()
    .trim()
    .min(1)
    .max(200)
    .optional()
    .describe("Updated short human-readable description of the transaction."),
  occurredAt: zod
    .iso
    .datetime({ offset: true })
    .optional()
    .describe("Updated ISO-8601 timestamp with timezone offset."),
});

export type UpdateTransactionInput = zod.infer<typeof updateTransactionInputSchema>;

export const deleteTransactionInputSchema = zod.object({
  transactionId: zod
    .uuid()
    .describe("UUID of the existing transaction to delete."),
});

export type DeleteTransactionInput = zod.infer<typeof deleteTransactionInputSchema>;
