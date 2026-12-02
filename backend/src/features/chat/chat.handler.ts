import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import { GetChatMessages, GetChatSessions, SendChatMessage } from "./chat.service.js";
import {
  getChatMessagesParamsSchema,
  getChatMessagesQuerySchema,
  getChatSessionsQuerySchema,
  sendChatMessageSchema,
} from "./chat.validator.js";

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
