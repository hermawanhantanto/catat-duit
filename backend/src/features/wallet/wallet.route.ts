import { Router } from "express";
import { AuthMiddleware } from "../../middleware/auth.middleware.js";
import {
  CreateWalletHandler,
  DeleteWalletHandler,
  GetWalletsByUserIdHandler,
} from "./wallet.handler.js";

export const walletRouter = Router();

walletRouter.use(AuthMiddleware);
walletRouter.get("/user/:userId", GetWalletsByUserIdHandler);
walletRouter.post("/", CreateWalletHandler);
walletRouter.delete("/:id", DeleteWalletHandler);
