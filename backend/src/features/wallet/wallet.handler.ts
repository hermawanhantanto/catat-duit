import { type Request, type Response } from "express";
import { AppError } from "../../utils/app-error.js";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import { CreateWallet } from "./wallet.service.js";
import { createWalletSchema } from "./wallet.validator.js";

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
