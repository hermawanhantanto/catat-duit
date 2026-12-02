import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import {
  getChatMessagesParamsSchema,
  getChatMessagesQuerySchema,
  getChatSessionsQuerySchema,
  sendChatMessageSchema,
  sessionIdParamsSchema,
} from "./chat.schema.js";
import {
  DeleteChatSessionById,
  GetChatMessages,
  GetChatSessions,
  RestoreChatSessionById,
  SendChatMessage,
  StreamChatMessage,
} from "./chat.service.js";

function WriteSseEvent(response: Response, eventName: string, payload: unknown): void {
  if (response.writableEnded) {
    return;
  }

  const serialized = JSON.stringify(payload, (key: string, value: unknown): unknown =>
    typeof value === "bigint" ? Number(value) : value,
  );
  response.write(`event: ${eventName}\ndata: ${serialized}\n\n`);
}

export async function GetChatSessionsHandler(request: Request, response: Response): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const validationResult = ValidateSchema(getChatSessionsQuerySchema, request.query);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  const result = await GetChatSessions(request.userId, validationResult.data);

  SendSuccess(response, 200, "Chat sessions retrieved successfully", result);
}

export async function GetChatMessagesHandler(request: Request, response: Response): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const paramsValidation = ValidateSchema(getChatMessagesParamsSchema, request.params);

  if (!paramsValidation.success) {
    SendError(response, 400, "Validation failed", paramsValidation.errors);
    return;
  }

  const queryValidation = ValidateSchema(getChatMessagesQuerySchema, request.query);

  if (!queryValidation.success) {
    SendError(response, 400, "Validation failed", queryValidation.errors);
    return;
  }

  const result = await GetChatMessages(
    request.userId,
    paramsValidation.data.sessionId,
    queryValidation.data,
  );

  SendSuccess(response, 200, "Chat messages retrieved successfully", result);
}

export async function SendChatMessageHandler(request: Request, response: Response): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const validationResult = ValidateSchema(sendChatMessageSchema, request.body);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  const result = await SendChatMessage(request.userId, validationResult.data);

  SendSuccess(response, 200, "Chat message processed successfully", result);
}

export async function StreamChatMessageHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const validationResult = ValidateSchema(sendChatMessageSchema, request.body);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  const abortController = new AbortController();

  // WHY: Listen on response close (not request close) so POST body completion does not abort the SSE stream
  response.on("close", () => {
    if (!response.writableEnded) {
      abortController.abort();
    }
  });

  try {
    const result = await StreamChatMessage(
      request.userId,
      validationResult.data,
      {
        onReady: () => {
          response.setHeader("Content-Type", "text/event-stream; charset=utf-8");
          response.setHeader("Cache-Control", "no-cache, no-transform");
          response.setHeader("Connection", "keep-alive");
          response.setHeader("X-Accel-Buffering", "no");
          response.flushHeaders();
          WriteSseEvent(response, "status", {
            label: validationResult.data.image ? "Reading invoice..." : "Thinking...",
          });
        },
        onStatus: (label) => {
          WriteSseEvent(response, "status", { label });
        },
        onTextDelta: (text) => {
          WriteSseEvent(response, "delta", { text });
        },
      },
      abortController.signal,
    );

    if (result && !response.writableEnded) {
      WriteSseEvent(response, "done", result);
    }

    if (!response.writableEnded) {
      response.end();
    }
  } catch (error: unknown) {
    if (!response.headersSent) {
      throw error;
    }

    if (!abortController.signal.aborted && !response.writableEnded) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to stream assistant response.";
      WriteSseEvent(response, "error", { message: errorMessage });
    }

    if (!response.writableEnded) {
      response.end();
    }
  }
}

export async function DeleteChatSessionHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const paramsValidation = ValidateSchema(sessionIdParamsSchema, request.params);
  if (!paramsValidation.success) {
    SendError(response, 400, "Validation failed", paramsValidation.errors);
    return;
  }

  const result = await DeleteChatSessionById(request.userId, paramsValidation.data.sessionId);

  SendSuccess(response, 200, "Chat session deleted successfully", result);
}

export async function RestoreChatSessionHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const paramsValidation = ValidateSchema(sessionIdParamsSchema, request.params);
  if (!paramsValidation.success) {
    SendError(response, 400, "Validation failed", paramsValidation.errors);
    return;
  }

  const session = await RestoreChatSessionById(request.userId, paramsValidation.data.sessionId);

  SendSuccess(response, 200, "Chat session restored successfully", session);
}
