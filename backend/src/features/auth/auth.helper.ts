import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { Prisma } from "../../generated/prisma/client.js";
import { type AuthTokenPayload } from "./auth.types.js";

export function SignAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresInSeconds,
  });
}

export function IsUniqueEmailConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
