import { type NextFunction, type Request, type Response } from "express";
import { AppError } from "../utils/app-error.js";
import { VerifyAuthToken } from "../utils/jwt.js";

function ExtractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) {
    return null;
  }

  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    return null;
  }

  return token;
}

export function AuthMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const token = ExtractBearerToken(request.headers.authorization);

  if (!token) {
    next(new AppError("Missing or invalid authorization token", 401, "UNAUTHORIZED"));
    return;
  }

  try {
    const payload = VerifyAuthToken(token);
    request.userId = payload.sub;
    request.userEmail = payload.email;
    next();
  } catch (error: unknown) {
    next(error);
  }
}
