import * as zod from "zod";
import { SendJsonRequest } from "@/api/client";
import { chatMessageArtifactsSchema } from "@/api/transaction.api";

export const chatRoleSchema = zod.enum(["USER", "ASSISTANT", "SYSTEM"]);
export const chatInputModeSchema = zod.enum(["TEXT", "VOICE"]);

export const chatSessionItemSchema = zod.object({
  id: zod.string().min(1),
  walletId: zod.string().min(1),
  title: zod.string().nullable(),
  createdAt: zod.string().min(1),
  updatedAt: zod.string().min(1),
});

export const listChatSessionsResultSchema = zod.object({
  sessions: zod.array(chatSessionItemSchema),
  nextCursor: zod.string().nullable(),
  hasMore: zod.boolean(),
});

export const chatMessageItemSchema = zod.object({
  id: zod.string().min(1),
  sessionId: zod.string().min(1),
  role: chatRoleSchema,
  inputMode: chatInputModeSchema,
  content: zod.string(),
  queryResult: chatMessageArtifactsSchema.nullable().optional(),
  createdAt: zod.string().min(1),
});

export const listChatMessagesResultSchema = zod.object({
  session: chatSessionItemSchema,
  messages: zod.array(chatMessageItemSchema),
  nextCursor: zod.string().nullable(),
  hasMore: zod.boolean(),
});

export const sendChatMessageResultSchema = zod.object({
  session: chatSessionItemSchema,
  userMessage: chatMessageItemSchema,
  assistantMessage: chatMessageItemSchema,
  walletBalance: zod.number(),
});

export type ChatSessionItem = zod.infer<typeof chatSessionItemSchema>;
export type ListChatSessionsResult = zod.infer<typeof listChatSessionsResultSchema>;
export type ChatMessageItem = zod.infer<typeof chatMessageItemSchema>;
export type ListChatMessagesResult = zod.infer<typeof listChatMessagesResultSchema>;
export type SendChatMessageResult = zod.infer<typeof sendChatMessageResultSchema>;

export interface FetchChatSessionsParams {
  readonly token: string;
  readonly walletId?: string;
  readonly cursor?: string;
  readonly limit?: number;
}

export async function FetchChatSessions(
  params: FetchChatSessionsParams,
): Promise<ListChatSessionsResult> {
  const queryParts: string[] = [];

  if (params.walletId) {
    queryParts.push(`walletId=${encodeURIComponent(params.walletId)}`);
  }
  if (params.cursor) {
    queryParts.push(`cursor=${encodeURIComponent(params.cursor)}`);
  }
  if (params.limit !== undefined) {
    queryParts.push(`limit=${encodeURIComponent(String(params.limit))}`);
  }

  const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

  return SendJsonRequest({
    path: `/api/chat/sessions${queryString}`,
    method: "GET",
    token: params.token,
    dataSchema: listChatSessionsResultSchema,
  });
}

export interface FetchChatMessagesParams {
  readonly token: string;
  readonly sessionId: string;
  readonly cursor?: string;
  readonly limit?: number;
}

export async function FetchChatMessages(
  params: FetchChatMessagesParams,
): Promise<ListChatMessagesResult> {
  const queryParts: string[] = [];

  if (params.cursor) {
    queryParts.push(`cursor=${encodeURIComponent(params.cursor)}`);
  }
  if (params.limit !== undefined) {
    queryParts.push(`limit=${encodeURIComponent(String(params.limit))}`);
  }

  const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

  return SendJsonRequest({
    path: `/api/chat/sessions/${encodeURIComponent(params.sessionId)}/messages${queryString}`,
    method: "GET",
    token: params.token,
    dataSchema: listChatMessagesResultSchema,
  });
}

export interface SendChatMessageParams {
  readonly token: string;
  readonly sessionId?: string;
  readonly walletId?: string;
  readonly content: string;
  readonly clientDatetime: string;
}

export async function SendChatMessageRequest(
  params: SendChatMessageParams,
): Promise<SendChatMessageResult> {
  return SendJsonRequest({
    path: "/api/chat/messages",
    method: "POST",
    token: params.token,
    body: {
      ...(params.sessionId ? { sessionId: params.sessionId } : {}),
      ...(params.walletId ? { walletId: params.walletId } : {}),
      content: params.content,
      clientDatetime: params.clientDatetime,
    },
    dataSchema: sendChatMessageResultSchema,
  });
}
