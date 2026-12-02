import * as zod from "zod";
import {
  transactionCategorySchema,
  transactionTypeSchema,
} from "../transaction/transaction.schema.js";

const DEFAULT_SESSIONS_LIMIT = 20;
const MAX_SESSIONS_LIMIT = 50;
const DEFAULT_MESSAGES_LIMIT = 30;
const MAX_MESSAGES_LIMIT = 100;
const MAX_IMAGE_BASE64_LENGTH = 5_600_000;
const MAX_IMAGE_DECODED_BYTES = 4 * 1024 * 1024;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export const chatImageMediaTypeSchema = zod.enum(["image/jpeg", "image/png", "image/webp"]);

type ChatImageMediaType = zod.infer<typeof chatImageMediaTypeSchema>;

function HasValidImageSignature(buffer: Buffer, mediaType: ChatImageMediaType): boolean {
  if (mediaType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mediaType === "image/png") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

export const chatImageAttachmentSchema = zod
  .object({
    mediaType: chatImageMediaTypeSchema,
    base64: zod
      .string("Image data must be a base64 string")
      .transform((rawValue) => rawValue.replace(/\s+/g, ""))
      .pipe(
        zod
          .string()
          .min(100, "Image payload is too small")
          .max(MAX_IMAGE_BASE64_LENGTH, "Image payload exceeds 4 MB limit"),
      ),
  })
  .superRefine((attachment, context) => {
    if (!BASE64_PATTERN.test(attachment.base64)) {
      context.addIssue({
        code: "custom",
        message: "Image data must be valid base64",
        path: ["base64"],
      });
      return;
    }

    const decodedBuffer = Buffer.from(attachment.base64, "base64");
    if (decodedBuffer.byteLength === 0 || decodedBuffer.byteLength > MAX_IMAGE_DECODED_BYTES) {
      context.addIssue({
        code: "custom",
        message: "Image size must be at most 4 MB",
        path: ["base64"],
      });
      return;
    }

    if (!HasValidImageSignature(decodedBuffer, attachment.mediaType)) {
      context.addIssue({
        code: "custom",
        message: "Image content does not match the declared format",
        path: ["mediaType"],
      });
    }
  });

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
      .string("Message content must be a string")
      .trim()
      .max(2000, "Message content must be at most 2000 characters")
      .default(""),
    image: chatImageAttachmentSchema.optional(),
    clientDatetime: zod.iso
      .datetime({ offset: true, error: "Invalid clientDatetime ISO-8601 format with offset" })
      .optional(),
  })
  .refine((data) => Boolean(data.sessionId ?? data.walletId), {
    error: "Either sessionId or walletId is required",
    path: ["sessionId"],
  })
  .refine((data) => data.content.length > 0 || Boolean(data.image), {
    error: "Message content or an invoice image is required",
    path: ["content"],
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
export type ChatImageAttachment = zod.infer<typeof chatImageAttachmentSchema>;
export type SendChatMessageInput = zod.infer<typeof sendChatMessageSchema>;
export type QueryBreakdownItem = zod.infer<typeof queryBreakdownItemSchema>;
export type StoredChatArtifacts = zod.infer<typeof storedChatArtifactsSchema>;
