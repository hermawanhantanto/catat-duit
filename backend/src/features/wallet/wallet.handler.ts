import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import { CreateWallet, GetWalletsByUserId } from "./wallet.service.js";
import { createWalletSchema, getWalletsByUserIdParamsSchema } from "./wallet.validator.js";

export async function GetWalletsByUserIdHandler(
  request: Request,
  response: Response,
): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const validationResult = ValidateSchema(getWalletsByUserIdParamsSchema, request.params);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  if (validationResult.data.userId !== request.userId) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }

  const wallets = await GetWalletsByUserId(validationResult.data.userId);

  SendSuccess(response, 200, "Wallets retrieved successfully", wallets);
}

export async function CreateWalletHandler(request: Request, response: Response): Promise<void> {
  if (!request.userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  const validationResult = ValidateSchema(createWalletSchema, request.body);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  const wallet = await CreateWallet(request.userId, validationResult.data);

  SendSuccess(response, 201, "Wallet created successfully", wallet);
}
