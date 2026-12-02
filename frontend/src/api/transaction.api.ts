import * as zod from "zod";
import { SendJsonRequest } from "@/api/client";
import { walletTypeSchema } from "@/api/wallet.api";

export const transactionTypeSchema = zod.enum(["EXPENSE", "INCOME"]);

export const transactionCategorySchema = zod.enum([
  "FOODS_DRINKS",
  "GROCERIES",
  "TRANSPORT",
  "BILLS_UTILITIES",
  "SHOPPING",
  "HEALTH",
  "ENTERTAINMENT",
  "SUBSCRIPTIONS",
  "OTHER_EXPENSE",
  "SALARY",
  "FREELANCE",
  "BONUS_GIFT",
  "REFUND",
  "OTHER_INCOME",
]);

export const serializedTransactionSchema = zod.object({
  id: zod.string().min(1),
  walletId: zod.string().min(1),
  walletName: zod.string().min(1),
  walletType: walletTypeSchema,
  type: transactionTypeSchema,
  amount: zod.number(),
  category: transactionCategorySchema,
  note: zod.string(),
  occurredAt: zod.string().min(1),
  isDeleted: zod.boolean().default(false),
});

export const queryBreakdownItemSchema = zod.object({
  category: transactionCategorySchema,
  count: zod.number(),
  amount: zod.number(),
});

export const querySummaryArtifactSchema = zod.object({
  label: zod.string(),
  walletName: zod.string(),
  type: transactionTypeSchema.nullable(),
  category: transactionCategorySchema.nullable(),
  dateFrom: zod.string().nullable(),
  dateTo: zod.string().nullable(),
  totalCount: zod.number(),
  totalAmount: zod.number(),
  breakdown: zod.array(queryBreakdownItemSchema),
  transactions: zod.array(serializedTransactionSchema),
});

export const chatMessageArtifactsSchema = zod.object({
  transactions: zod.array(serializedTransactionSchema).optional(),
  deletedTransactionIds: zod.array(zod.string()).optional(),
  summary: querySummaryArtifactSchema.optional(),
});

const updateTransactionResultSchema = zod.object({
  transaction: serializedTransactionSchema,
  walletBalance: zod.number(),
});

const deleteTransactionResultSchema = zod.object({
  deletedTransactionId: zod.string().min(1),
  walletBalance: zod.number(),
});

const restoreTransactionResultSchema = zod.object({
  transaction: serializedTransactionSchema,
  walletBalance: zod.number(),
});

export type SerializedTransaction = zod.infer<typeof serializedTransactionSchema>;
export type QueryBreakdownItem = zod.infer<typeof queryBreakdownItemSchema>;
export type QuerySummaryArtifact = zod.infer<typeof querySummaryArtifactSchema>;
export type ChatMessageArtifacts = zod.infer<typeof chatMessageArtifactsSchema>;
export type UpdateTransactionResult = zod.infer<typeof updateTransactionResultSchema>;
export type DeleteTransactionResult = zod.infer<typeof deleteTransactionResultSchema>;
export type RestoreTransactionResult = zod.infer<typeof restoreTransactionResultSchema>;

export interface PatchTransactionPayload {
  readonly type?: zod.infer<typeof transactionTypeSchema>;
  readonly amount?: number;
  readonly category?: zod.infer<typeof transactionCategorySchema>;
  readonly note?: string;
  readonly occurredAt?: string;
}

export async function UpdateTransactionRequest(
  token: string,
  transactionId: string,
  patch: PatchTransactionPayload,
): Promise<UpdateTransactionResult> {
  return SendJsonRequest({
    path: `/api/transactions/${encodeURIComponent(transactionId)}`,
    method: "PATCH",
    token,
    body: {
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.note !== undefined ? { note: patch.note } : {}),
      ...(patch.occurredAt !== undefined ? { occurredAt: patch.occurredAt } : {}),
    },
    dataSchema: updateTransactionResultSchema,
  });
}

export async function DeleteTransactionRequest(
  token: string,
  transactionId: string,
): Promise<DeleteTransactionResult> {
  return SendJsonRequest({
    path: `/api/transactions/${encodeURIComponent(transactionId)}`,
    method: "DELETE",
    token,
    dataSchema: deleteTransactionResultSchema,
  });
}

export async function RestoreTransactionRequest(
  token: string,
  transactionId: string,
): Promise<RestoreTransactionResult> {
  return SendJsonRequest({
    path: `/api/transactions/${encodeURIComponent(transactionId)}/restore`,
    method: "POST",
    token,
    dataSchema: restoreTransactionResultSchema,
  });
}
