import * as zod from "zod";
import {
  transactionAmountSchema,
  transactionCategorySchema,
  transactionNoteSchema,
  transactionOccurredAtSchema,
  transactionTypeSchema,
} from "../../transaction/transaction.schema.js";

const MAX_ITEMS_PER_CALL = 20;
const DEFAULT_QUERY_LIMIT = 10;
const MAX_QUERY_LIMIT = 50;

const insertTransactionItemSchema = zod.object({
  type: transactionTypeSchema.describe("Transaction type: EXPENSE or INCOME."),
  amount: transactionAmountSchema.describe(
    "Whole Indonesian Rupiah (IDR) positive integer amount.",
  ),
  category: transactionCategorySchema.describe(
    "Transaction category matching the transaction type.",
  ),
  note: transactionNoteSchema.describe("Short human-readable description of the transaction."),
  occurredAt: transactionOccurredAtSchema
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

export const queryTransactionsInputSchema = zod.object({
  type: transactionTypeSchema.optional().describe("Filter by EXPENSE or INCOME."),
  category: transactionCategorySchema
    .optional()
    .describe("Filter by a specific transaction category."),
  search: zod
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .describe("Case-insensitive keyword to search in transaction notes."),
  dateFrom: transactionOccurredAtSchema
    .optional()
    .describe("Inclusive start ISO-8601 timestamp with timezone offset."),
  dateTo: transactionOccurredAtSchema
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

export const updateTransactionInputSchema = zod.object({
  transactionId: zod.uuid().describe("UUID of the existing transaction to update."),
  type: transactionTypeSchema.optional().describe("Updated transaction type: EXPENSE or INCOME."),
  amount: transactionAmountSchema
    .optional()
    .describe("Updated whole Indonesian Rupiah (IDR) positive integer amount."),
  category: transactionCategorySchema
    .optional()
    .describe("Updated transaction category matching the transaction type."),
  note: transactionNoteSchema
    .optional()
    .describe("Updated short human-readable description of the transaction."),
  occurredAt: transactionOccurredAtSchema
    .optional()
    .describe("Updated ISO-8601 timestamp with timezone offset."),
});

export const deleteTransactionInputSchema = zod.object({
  transactionId: zod.uuid().describe("UUID of the existing transaction to delete."),
});

export type InsertTransactionsInput = zod.infer<typeof insertTransactionsInputSchema>;
export type QueryTransactionsInput = zod.infer<typeof queryTransactionsInputSchema>;
export type UpdateTransactionInput = zod.infer<typeof updateTransactionInputSchema>;
export type DeleteTransactionInput = zod.infer<typeof deleteTransactionInputSchema>;
