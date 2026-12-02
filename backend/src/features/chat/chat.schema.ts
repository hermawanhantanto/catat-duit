import * as zod from "zod";
import {
  transactionCategorySchema,
  transactionTypeSchema,
} from "../transaction/transaction.schema.js";

const DEFAULT_SESSIONS_LIMIT = 20;
const MAX_SESSIONS_LIMIT = 50;
const DEFAULT_MESSAGES_LIMIT = 30;
const MAX_MESSAGES_LIMIT = 100;

export const getChatSessionsQuerySchema = zod.object({
  walletId: zod.uuid("Invalid walletId").optional(),
  cursor: zod.uuid("Invalid cursor").optional(),
  limit: zod.coerce
    .number("Limit must be a number")
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(MAX_SESSIONS_LIMIT, `Limit must be at most ${String(MAX_SESSIONS_LIMIT)}`)
    .default(DEFAULT_SESSIONS_LIMIT),
});

export const getChatMessagesParamsSchema = zod.object({
  sessionId: zod.uuid("Invalid sessionId"),
});

export const sessionIdParamsSchema = getChatMessagesParamsSchema;

export const getChatMessagesQuerySchema = zod.object({
  cursor: zod.uuid("Invalid cursor").optional(),
  limit: zod.coerce
    .number("Limit must be a number")
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(MAX_MESSAGES_LIMIT, `Limit must be at most ${String(MAX_MESSAGES_LIMIT)}`)
    .default(DEFAULT_MESSAGES_LIMIT),
});

export const sendChatMessageSchema = zod
  .object({
    sessionId: zod.uuid("Invalid sessionId").optional(),
    walletId: zod.uuid("Invalid walletId").optional(),
    content: zod
      .string("Message content is required")
      .trim()
      .min(1, "Message content cannot be empty")
      .max(2000, "Message content must be at most 2000 characters"),
    clientDatetime: zod.iso
      .datetime({ offset: true, error: "Invalid clientDatetime ISO-8601 format with offset" })
      .optional(),
  })
  .refine((data) => Boolean(data.sessionId ?? data.walletId), {
    error: "Either sessionId or walletId is required",
    path: ["sessionId"],
  });

export const queryBreakdownItemSchema = zod.object({
  category: transactionCategorySchema,
  count: zod.number(),
  amount: zod.number(),
});

export const storedQuerySummarySchema = zod.object({
  label: zod.string(),
  walletName: zod.string(),
  type: transactionTypeSchema.nullable(),
  category: transactionCategorySchema.nullable(),
  dateFrom: zod.string().nullable(),
  dateTo: zod.string().nullable(),
  totalCount: zod.number(),
  totalAmount: zod.number(),
  breakdown: zod.array(queryBreakdownItemSchema),
  transactionIds: zod.array(zod.string()),
});

export const storedChatArtifactsSchema = zod.object({
  transactionIds: zod.array(zod.string()).optional(),
  deletedTransactionIds: zod.array(zod.string()).optional(),
  summary: storedQuerySummarySchema.optional(),
});

export type GetChatSessionsQuery = zod.infer<typeof getChatSessionsQuerySchema>;
export type GetChatMessagesParams = zod.infer<typeof getChatMessagesParamsSchema>;
export type GetChatMessagesQuery = zod.infer<typeof getChatMessagesQuerySchema>;
export type SendChatMessageInput = zod.infer<typeof sendChatMessageSchema>;
export type QueryBreakdownItem = zod.infer<typeof queryBreakdownItemSchema>;
export type StoredChatArtifacts = zod.infer<typeof storedChatArtifactsSchema>;
