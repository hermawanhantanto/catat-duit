import { type Request, type Response } from "express";
import { SendError, SendSuccess } from "../../utils/response.js";
import { ValidateSchema } from "../../utils/validate.js";
import { LoginUser, RegisterUser } from "./auth.service.js";
import { loginSchema, registerSchema } from "./auth.validator.js";

export async function RegisterHandler(request: Request, response: Response): Promise<void> {
  const validationResult = ValidateSchema(registerSchema, request.body);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  const authResult = await RegisterUser(validationResult.data);

  SendSuccess(response, 201, "User registered successfully", authResult);
}

export async function LoginHandler(request: Request, response: Response): Promise<void> {
  const validationResult = ValidateSchema(loginSchema, request.body);

  if (!validationResult.success) {
    SendError(response, 400, "Validation failed", validationResult.errors);
    return;
  }

  const authResult = await LoginUser(validationResult.data);

  SendSuccess(response, 200, "User logged in successfully", authResult);
}
