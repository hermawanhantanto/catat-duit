import jwt from "jsonwebtoken";
import * as zod from "zod";
import { env } from "../config/env.js";
import { AppError } from "./app-error.js";

export interface AuthTokenPayload {
  sub: string;
  email: string;
}

const authTokenPayloadSchema = zod.object({
  sub: zod.string().min(1),
  email: zod.email(),
});

export function SignAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresInSeconds,
  });
}

export function VerifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    });
    const parsed = authTokenPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      throw new AppError("Invalid authentication token", 401, "INVALID_TOKEN");
    }

    return parsed.data;
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError("Authentication token has expired", 401, "TOKEN_EXPIRED");
    }

    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError("Invalid authentication token", 401, "INVALID_TOKEN");
    }

    throw error;
  }
}
