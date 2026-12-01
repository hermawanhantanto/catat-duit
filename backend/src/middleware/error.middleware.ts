import { type NextFunction, type Request, type Response } from "express";
import { AppError } from "../utils/app-error.js";
import { SendError } from "../utils/response.js";

function IsMalformedJsonError(error: unknown): boolean {
  return error instanceof SyntaxError && "status" in error && error.status === 400;
}

export function ErrorMiddleware(
  error: unknown,
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    SendError(response, error.statusCode, error.message, {
      code: error.code,
    });
    return;
  }

  if (IsMalformedJsonError(error)) {
    SendError(response, 400, "Invalid JSON payload", {
      code: "INVALID_JSON",
    });
    return;
  }

  console.error(`${request.method} ${request.path}`, error);
  SendError(response, 500, "Internal server error", {
    code: "INTERNAL_SERVER_ERROR",
  });
}
