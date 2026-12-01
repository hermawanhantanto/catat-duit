import express from "express";
import { authRouter } from "./features/auth/auth.route.js";
import { chatRouter } from "./features/chat/chat.route.js";
import { healthRouter } from "./features/health/health.route.js";
import { walletRouter } from "./features/wallet/wallet.route.js";
import { ErrorMiddleware } from "./middleware/error.middleware.js";

export const app = express();

app.use(express.json());

app.use("/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/wallets", walletRouter);
app.use("/api/chat", chatRouter);

app.use(ErrorMiddleware);
