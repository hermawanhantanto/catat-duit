import { type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { SendError } from "../utils/response.js";

const ONE_MINUTE_MS = 60 * 1000;
const FIFTEEN_MINUTES_MS = 15 * ONE_MINUTE_MS;

function CreateRateLimiter(
  windowMs: number,
  limit: number,
  message: string,
): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (request, response) => {
      SendError(response, 429, message, {
        code: "RATE_LIMIT_EXCEEDED",
        path: request.path,
      });
    },
  });
}

export const globalRateLimiter = CreateRateLimiter(
  FIFTEEN_MINUTES_MS,
  300,
  "Too many requests, please try again later",
);

export const authRateLimiter = CreateRateLimiter(
  FIFTEEN_MINUTES_MS,
  20,
  "Too many authentication attempts, please try again later",
);

export const chatRateLimiter = CreateRateLimiter(
  ONE_MINUTE_MS,
  20,
  "Too many chat messages, please slow down",
);
