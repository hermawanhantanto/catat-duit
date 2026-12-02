import * as zod from "zod";
import { TransactionCategory, TransactionType } from "../../generated/prisma/client.js";

export const MAX_TRANSACTION_AMOUNT_IDR = 100_000_000_000;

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

export const patchTransactionBodySchema = zod
  .object({
    type: transactionTypeSchema.optional(),
    amount: transactionAmountSchema.optional(),
    category: transactionCategorySchema.optional(),
    note: transactionNoteSchema.optional(),
    occurredAt: transactionOccurredAtSchema.optional(),
  })
  .refine(
    (body) =>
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
export type PatchTransactionBody = zod.infer<typeof patchTransactionBodySchema>;
