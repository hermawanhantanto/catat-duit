import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import { GetChatSessions } from "./chat.service.js";
import { getChatSessionsQuerySchema } from "./chat.validator.js";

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
