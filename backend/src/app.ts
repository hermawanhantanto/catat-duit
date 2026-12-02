import cors from "cors";
import express from "express";
import helmet from "helmet";
import { authRouter } from "./features/auth/auth.route.js";
import { chatRouter } from "./features/chat/chat.route.js";
import { healthRouter } from "./features/health/health.route.js";
import { transactionRouter } from "./features/transaction/transaction.route.js";
import { walletRouter } from "./features/wallet/wallet.route.js";
import { ErrorMiddleware } from "./middleware/error.middleware.js";
import { NotFoundMiddleware } from "./middleware/not-found.middleware.js";
import {
  authRateLimiter,
  chatRateLimiter,
  globalRateLimiter,
} from "./middleware/rate-limit.middleware.js";
import { RequestLoggerMiddleware } from "./middleware/request-logger.middleware.js";

export const app = express();

app.set("json replacer", (key: string, value: unknown): unknown =>
  typeof value === "bigint" ? Number(value) : value,
);
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(RequestLoggerMiddleware);
app.use(globalRateLimiter);

app.use("/health", healthRouter);
app.use("/api/auth", authRateLimiter, authRouter);
app.use("/api/wallets", walletRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/chat/messages", chatRateLimiter);
app.use("/api/chat", chatRouter);

app.use(NotFoundMiddleware);
app.use(ErrorMiddleware);
