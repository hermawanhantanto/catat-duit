import { fetch as ExpoFetch } from "expo/fetch";
import * as zod from "zod";
import { ApiRequestError, GetApiBaseUrl, SendJsonRequest } from "@/api/client";
import { chatMessageArtifactsSchema } from "@/api/transaction.api";

const STREAM_INACTIVITY_TIMEOUT_MS = 60_000;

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

const streamStatusEventSchema = zod.object({
  label: zod.string(),
});

const streamDeltaEventSchema = zod.object({
  text: zod.string(),
});

const streamErrorEventSchema = zod.object({
  message: zod.string(),
});

const deleteChatSessionResultSchema = zod.object({
  deletedSessionId: zod.string().min(1),
});

const errorEnvelopeSchema = zod.object({
  message: zod.string(),
});

export type ChatSessionItem = zod.infer<typeof chatSessionItemSchema>;
export type ListChatSessionsResult = zod.infer<typeof listChatSessionsResultSchema>;
export type ChatMessageItem = zod.infer<typeof chatMessageItemSchema>;
export type ListChatMessagesResult = zod.infer<typeof listChatMessagesResultSchema>;
export type SendChatMessageResult = zod.infer<typeof sendChatMessageResultSchema>;
export type DeleteChatSessionResult = zod.infer<typeof deleteChatSessionResultSchema>;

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

export async function DeleteChatSessionRequest(
  sessionId: string,
  token: string,
): Promise<DeleteChatSessionResult> {
  return SendJsonRequest({
    path: `/api/chat/sessions/${encodeURIComponent(sessionId)}`,
    method: "DELETE",
    token,
    dataSchema: deleteChatSessionResultSchema,
  });
}

export async function RestoreChatSessionRequest(
  sessionId: string,
  token: string,
): Promise<ChatSessionItem> {
  return SendJsonRequest({
    path: `/api/chat/sessions/${encodeURIComponent(sessionId)}/restore`,
    method: "POST",
    token,
    dataSchema: chatSessionItemSchema,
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

export type ChatImageMediaType = "image/jpeg" | "image/png" | "image/webp";

export interface ChatImageAttachmentPayload {
  readonly base64: string;
  readonly mediaType: ChatImageMediaType;
}

export interface SendChatMessageParams {
  readonly token: string;
  readonly sessionId?: string;
  readonly walletId?: string;
  readonly content: string;
  readonly image?: ChatImageAttachmentPayload;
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
      ...(params.image ? { image: params.image } : {}),
      clientDatetime: params.clientDatetime,
    },
    dataSchema: sendChatMessageResultSchema,
  });
}

export interface StreamChatMessageParams extends SendChatMessageParams {
  readonly signal?: AbortSignal;
  readonly onStatus?: (label: string) => void;
  readonly onTextDelta?: (text: string) => void;
}

interface ParsedSseEvent {
  readonly eventName: string;
  readonly data: string;
}

function ParseSseBlock(rawBlock: string): ParsedSseEvent | null {
  const lines = rawBlock.split("\n");
  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) {
    return null;
  }

  return {
    eventName,
    data: dataLines.join("\n"),
  };
}

function DispatchSseEvent(
  event: ParsedSseEvent,
  params: StreamChatMessageParams,
): SendChatMessageResult | null {
  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(event.data);
  } catch {
    return null;
  }

  switch (event.eventName) {
    case "status": {
      const parsed = streamStatusEventSchema.safeParse(parsedJson);
      if (parsed.success) {
        params.onStatus?.(parsed.data.label);
      }
      return null;
    }
    case "delta": {
      const parsed = streamDeltaEventSchema.safeParse(parsedJson);
      if (parsed.success) {
        params.onTextDelta?.(parsed.data.text);
      }
      return null;
    }
    case "done": {
      const parsed = sendChatMessageResultSchema.safeParse(parsedJson);
      if (!parsed.success) {
        throw new ApiRequestError(
          "Server stream payload did not match expected contract.",
          500,
          "INVALID_STREAM_CONTRACT",
        );
      }
      return parsed.data;
    }
    case "error": {
      const parsed = streamErrorEventSchema.safeParse(parsedJson);
      throw new ApiRequestError(
        parsed.success ? parsed.data.message : "Failed to stream assistant response.",
        500,
        "STREAM_ERROR",
      );
    }
    default:
      return null;
  }
}

function ProcessSseBuffer(
  buffer: string,
  params: StreamChatMessageParams,
): { readonly remaining: string; readonly finalResult: SendChatMessageResult | null } {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const remaining = blocks.pop() ?? "";
  let finalResult: SendChatMessageResult | null = null;

  for (const block of blocks) {
    const trimmed = block.trim();
    if (trimmed.length === 0) {
      continue;
    }

    const parsedEvent = ParseSseBlock(trimmed);
    if (!parsedEvent) {
      continue;
    }

    const maybeDone = DispatchSseEvent(parsedEvent, params);
    if (maybeDone) {
      finalResult = maybeDone;
    }
  }

  return { remaining, finalResult };
}

export async function StreamChatMessageRequest(
  params: StreamChatMessageParams,
): Promise<SendChatMessageResult | null> {
  const requestController = new AbortController();
  let didTimeout = false;

  const HandleExternalAbort = (): void => {
    requestController.abort();
  };

  if (params.signal) {
    if (params.signal.aborted) {
      return null;
    }
    params.signal.addEventListener("abort", HandleExternalAbort, { once: true });
  }

  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

  const ResetInactivityTimeout = (): void => {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
    timeoutHandle = setTimeout(() => {
      didTimeout = true;
      requestController.abort();
    }, STREAM_INACTIVITY_TIMEOUT_MS);
  };

  ResetInactivityTimeout();

  try {
    const response = await ExpoFetch(`${GetApiBaseUrl()}/api/chat/messages/stream`, {
      method: "POST",
      headers: {
        Accept: "text/event-stream",
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.token}`,
      },
      body: JSON.stringify({
        ...(params.sessionId ? { sessionId: params.sessionId } : {}),
        ...(params.walletId ? { walletId: params.walletId } : {}),
        content: params.content,
        ...(params.image ? { image: params.image } : {}),
        clientDatetime: params.clientDatetime,
      }),
      signal: requestController.signal,
    });

    if (!response.ok) {
      const errorBodyText = await response.text();
      let errorMessage = "Request failed. Please try again.";

      if (errorBodyText.length > 0) {
        try {
          const parsedBody: unknown = JSON.parse(errorBodyText);
          const validated = errorEnvelopeSchema.safeParse(parsedBody);
          if (validated.success) {
            errorMessage = validated.data.message;
          }
        } catch {
          // WHY: Fall back to generic message when error body is not JSON
        }
      }

      throw new ApiRequestError(errorMessage, response.status, "HTTP_ERROR");
    }

    if (!response.body) {
      const fullPayload = await response.text();
      const { finalResult } = ProcessSseBuffer(`${fullPayload}\n\n`, params);
      if (!finalResult) {
        throw new ApiRequestError("Stream ended unexpectedly.", 500, "INCOMPLETE_STREAM");
      }
      return finalResult;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = "";
    let finalResult: SendChatMessageResult | null = null;

    while (true) {
      const { done, value } = await reader.read();
      ResetInactivityTimeout();

      if (done) {
        sseBuffer += decoder.decode();
        const processedTail = ProcessSseBuffer(`${sseBuffer}\n\n`, params);
        if (processedTail.finalResult) {
          finalResult = processedTail.finalResult;
        }
        break;
      }

      sseBuffer += decoder.decode(value, { stream: true });
      const processed = ProcessSseBuffer(sseBuffer, params);
      sseBuffer = processed.remaining;
      if (processed.finalResult) {
        finalResult = processed.finalResult;
      }
    }

    if (params.signal?.aborted) {
      return null;
    }

    if (!finalResult) {
      throw new ApiRequestError("Stream ended before completion.", 500, "INCOMPLETE_STREAM");
    }

    return finalResult;
  } catch (error: unknown) {
    if (params.signal?.aborted) {
      return null;
    }

    if (error instanceof ApiRequestError) {
      throw error;
    }

    if (didTimeout) {
      throw new ApiRequestError(
        "Connection timed out while streaming. Please try again.",
        0,
        "NETWORK_TIMEOUT",
      );
    }

    throw new ApiRequestError(
      "Unable to reach CatatDuit server. Check your connection.",
      0,
      "NETWORK_ERROR",
    );
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
    if (params.signal) {
      params.signal.removeEventListener("abort", HandleExternalAbort);
    }
  }
}
