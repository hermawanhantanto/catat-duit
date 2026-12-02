import * as zod from "zod";
import { TransactionCategory, TransactionType } from "../../generated/prisma/client.js";

export const MAX_TRANSACTION_AMOUNT_IDR = 100_000_000_000;
const DEFAULT_LIST_LIMIT = 30;
const MAX_LIST_LIMIT = 100;

export const transactionTypeSchema = zod.enum(TransactionType);
export const transactionCategorySchema = zod.enum(TransactionCategory);
export const transactionAmountSchema = zod
  .number()
  .int()
  .positive()
  .max(MAX_TRANSACTION_AMOUNT_IDR);
export const transactionNoteSchema = zod.string().trim().min(1).max(200);
export const transactionOccurredAtSchema = zod.iso.datetime({ offset: true });

export const transactionIdParamsSchema = zod.object({
  id: zod.uuid("Invalid transaction ID"),
});

export const listTransactionsQuerySchema = zod.object({
  walletId: zod.uuid("Invalid walletId").optional(),
  type: transactionTypeSchema.optional(),
  category: transactionCategorySchema.optional(),
  search: zod.string().trim().min(1).max(100).optional(),
  dateFrom: transactionOccurredAtSchema.optional(),
  dateTo: transactionOccurredAtSchema.optional(),
  cursor: zod.uuid("Invalid cursor").optional(),
  limit: zod.coerce
    .number("Limit must be a number")
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(MAX_LIST_LIMIT, `Limit must be at most ${String(MAX_LIST_LIMIT)}`)
    .default(DEFAULT_LIST_LIMIT),
});

export const createTransactionBodySchema = zod.object({
  walletId: zod.uuid("Invalid walletId"),
  type: transactionTypeSchema,
  amount: transactionAmountSchema,
  category: transactionCategorySchema,
  note: transactionNoteSchema,
  occurredAt: transactionOccurredAtSchema.optional(),
});

export const patchTransactionBodySchema = zod
  .object({
    walletId: zod.uuid("Invalid walletId").optional(),
    type: transactionTypeSchema.optional(),
    amount: transactionAmountSchema.optional(),
    category: transactionCategorySchema.optional(),
    note: transactionNoteSchema.optional(),
    occurredAt: transactionOccurredAtSchema.optional(),
  })
  .refine(
    (body) =>
      body.walletId !== undefined ||
      body.type !== undefined ||
      body.amount !== undefined ||
      body.category !== undefined ||
      body.note !== undefined ||
      body.occurredAt !== undefined,
    {
      error: "At least one field must be provided to update a transaction",
    },
  );

export type TransactionIdParams = zod.infer<typeof transactionIdParamsSchema>;
export type ListTransactionsQuery = zod.infer<typeof listTransactionsQuerySchema>;
export type CreateTransactionBody = zod.infer<typeof createTransactionBodySchema>;
export type PatchTransactionBody = zod.infer<typeof patchTransactionBodySchema>;
