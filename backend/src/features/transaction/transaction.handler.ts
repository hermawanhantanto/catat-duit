import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import {
  DeleteTransactionById,
  RestoreTransactionById,
  UpdateTransactionById,
} from "./transaction.service.js";
import {
  patchTransactionBodySchema,
  transactionIdParamsSchema,
} from "./transaction.schema.js";

export async function UpdateTransactionHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const paramsValidation = ValidateSchema(transactionIdParamsSchema, request.params);
  if (!paramsValidation.success) {
    SendError(response, 400, "Validation failed", paramsValidation.errors);
    return;
  }

  const bodyValidation = ValidateSchema(patchTransactionBodySchema, request.body);
  if (!bodyValidation.success) {
    SendError(response, 400, "Validation failed", bodyValidation.errors);
    return;
  }

  const result = await UpdateTransactionById(
    request.userId,
    paramsValidation.data.id,
    bodyValidation.data,
  );

  SendSuccess(response, 200, "Transaction updated successfully", result);
}

export async function DeleteTransactionHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const paramsValidation = ValidateSchema(transactionIdParamsSchema, request.params);
  if (!paramsValidation.success) {
    SendError(response, 400, "Validation failed", paramsValidation.errors);
    return;
  }

  const result = await DeleteTransactionById(request.userId, paramsValidation.data.id);

  SendSuccess(response, 200, "Transaction deleted successfully", result);
}

export async function RestoreTransactionHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const paramsValidation = ValidateSchema(transactionIdParamsSchema, request.params);
  if (!paramsValidation.success) {
    SendError(response, 400, "Validation failed", paramsValidation.errors);
    return;
  }

  const result = await RestoreTransactionById(request.userId, paramsValidation.data.id);

  SendSuccess(response, 200, "Transaction restored successfully", result);
}
