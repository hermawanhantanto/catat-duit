import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import {
  createTransactionBodySchema,
  listTransactionsQuerySchema,
  patchTransactionBodySchema,
  transactionIdParamsSchema,
} from "./transaction.schema.js";
import {
  CreateTransaction,
  DeleteTransactionById,
  GetTransactions,
  RestoreTransactionById,
  UpdateTransactionById,
} from "./transaction.service.js";

export async function GetTransactionsHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const queryValidation = ValidateSchema(listTransactionsQuerySchema, request.query);
  if (!queryValidation.success) {
    SendError(response, 400, "Validation failed", queryValidation.errors);
    return;
  }

  const result = await GetTransactions(request.userId, queryValidation.data);

  SendSuccess(response, 200, "Transactions retrieved successfully", result);
}

export async function CreateTransactionHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const bodyValidation = ValidateSchema(createTransactionBodySchema, request.body);
  if (!bodyValidation.success) {
    SendError(response, 400, "Validation failed", bodyValidation.errors);
    return;
  }

  const result = await CreateTransaction(request.userId, bodyValidation.data);

  SendSuccess(response, 201, "Transaction created successfully", result);
}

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
