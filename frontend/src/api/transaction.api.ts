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

const listTransactionsSummarySchema = zod.object({
  totalExpense: zod.number(),
  totalIncome: zod.number(),
  netAmount: zod.number(),
  totalCount: zod.number(),
});

const listTransactionsResultSchema = zod.object({
  transactions: zod.array(serializedTransactionSchema),
  summary: listTransactionsSummarySchema,
  nextCursor: zod.string().nullable(),
  hasMore: zod.boolean(),
});

const createTransactionResultSchema = zod.object({
  transaction: serializedTransactionSchema,
  walletBalance: zod.number(),
});

const updateTransactionResultSchema = zod.object({
  transaction: serializedTransactionSchema,
  walletBalance: zod.number(),
  previousWalletId: zod.string().optional(),
  previousWalletBalance: zod.number().optional(),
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
export type ListTransactionsSummary = zod.infer<typeof listTransactionsSummarySchema>;
export type ListTransactionsResult = zod.infer<typeof listTransactionsResultSchema>;
export type CreateTransactionResult = zod.infer<typeof createTransactionResultSchema>;
export type UpdateTransactionResult = zod.infer<typeof updateTransactionResultSchema>;
export type DeleteTransactionResult = zod.infer<typeof deleteTransactionResultSchema>;
export type RestoreTransactionResult = zod.infer<typeof restoreTransactionResultSchema>;

export interface FetchTransactionsParams {
  readonly token: string;
  readonly walletId?: string;
  readonly type?: zod.infer<typeof transactionTypeSchema>;
  readonly category?: zod.infer<typeof transactionCategorySchema>;
  readonly search?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly cursor?: string;
  readonly limit?: number;
}

export interface CreateTransactionPayload {
  readonly walletId: string;
  readonly type: zod.infer<typeof transactionTypeSchema>;
  readonly amount: number;
  readonly category: zod.infer<typeof transactionCategorySchema>;
  readonly note: string;
  readonly occurredAt?: string;
}

export interface PatchTransactionPayload {
  readonly walletId?: string;
  readonly type?: zod.infer<typeof transactionTypeSchema>;
  readonly amount?: number;
  readonly category?: zod.infer<typeof transactionCategorySchema>;
  readonly note?: string;
  readonly occurredAt?: string;
}

export async function FetchTransactions(
  params: FetchTransactionsParams,
): Promise<ListTransactionsResult> {
  const queryParts: string[] = [];

  if (params.walletId) {
    queryParts.push(`walletId=${encodeURIComponent(params.walletId)}`);
  }
  if (params.type) {
    queryParts.push(`type=${encodeURIComponent(params.type)}`);
  }
  if (params.category) {
    queryParts.push(`category=${encodeURIComponent(params.category)}`);
  }
  if (params.search && params.search.trim().length > 0) {
    queryParts.push(`search=${encodeURIComponent(params.search.trim())}`);
  }
  if (params.dateFrom) {
    queryParts.push(`dateFrom=${encodeURIComponent(params.dateFrom)}`);
  }
  if (params.dateTo) {
    queryParts.push(`dateTo=${encodeURIComponent(params.dateTo)}`);
  }
  if (params.cursor) {
    queryParts.push(`cursor=${encodeURIComponent(params.cursor)}`);
  }
  if (params.limit !== undefined) {
    queryParts.push(`limit=${encodeURIComponent(String(params.limit))}`);
  }

  const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

  return SendJsonRequest({
    path: `/api/transactions${queryString}`,
    method: "GET",
    token: params.token,
    dataSchema: listTransactionsResultSchema,
  });
}

export async function CreateTransactionRequest(
  token: string,
  payload: CreateTransactionPayload,
): Promise<CreateTransactionResult> {
  return SendJsonRequest({
    path: "/api/transactions",
    method: "POST",
    token,
    body: {
      walletId: payload.walletId,
      type: payload.type,
      amount: payload.amount,
      category: payload.category,
      note: payload.note,
      ...(payload.occurredAt !== undefined ? { occurredAt: payload.occurredAt } : {}),
    },
    dataSchema: createTransactionResultSchema,
  });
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
      ...(patch.walletId !== undefined ? { walletId: patch.walletId } : {}),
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
