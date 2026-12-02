import { Router } from "express";
import { AuthMiddleware } from "../../middleware/auth.middleware.js";
import {
  DeleteTransactionHandler,
  RestoreTransactionHandler,
  UpdateTransactionHandler,
} from "./transaction.handler.js";

export const transactionRouter = Router();

transactionRouter.use(AuthMiddleware);
transactionRouter.patch("/:id", UpdateTransactionHandler);
transactionRouter.delete("/:id", DeleteTransactionHandler);
transactionRouter.post("/:id/restore", RestoreTransactionHandler);
