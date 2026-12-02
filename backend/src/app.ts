import cors from "cors";
import express from "express";
import {
  contentSecurityPolicy,
  crossOriginOpenerPolicy,
  crossOriginResourcePolicy,
  originAgentCluster,
  referrerPolicy,
  strictTransportSecurity,
  xContentTypeOptions,
  xDnsPrefetchControl,
  xDownloadOptions,
  xFrameOptions,
  xPermittedCrossDomainPolicies,
  xPoweredBy,
} from "helmet";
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

// WHY: Vercel and cloud reverse proxies set X-Forwarded-For; trust first proxy hop for express-rate-limit
app.set("trust proxy", 1);
app.set("json replacer", (key: string, value: unknown): unknown =>
  typeof value === "bigint" ? Number(value) : value,
);
// WHY: Use Helmet named exports to avoid TS default-export interop mismatch in Vercel's ESM builder
app.use(contentSecurityPolicy());
app.use(crossOriginOpenerPolicy());
app.use(crossOriginResourcePolicy());
app.use(originAgentCluster());
app.use(referrerPolicy());
app.use(strictTransportSecurity());
app.use(xContentTypeOptions());
app.use(xDnsPrefetchControl());
app.use(xDownloadOptions());
app.use(xFrameOptions());
app.use(xPermittedCrossDomainPolicies());
app.use(xPoweredBy());
app.use(cors());
app.use(RequestLoggerMiddleware);
app.use(globalRateLimiter);
// WHY: Only chat message routes accept inline ephemeral invoice images (up to 6MB base64 JSON); keep all other routes at 100kb
app.use("/api/chat/messages", express.json({ limit: "6mb" }), chatRateLimiter);
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

app.use("/health", healthRouter);
app.use("/api/auth", authRateLimiter, authRouter);
app.use("/api/wallets", walletRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/chat", chatRouter);

app.use(NotFoundMiddleware);
app.use(ErrorMiddleware);

export default app;
