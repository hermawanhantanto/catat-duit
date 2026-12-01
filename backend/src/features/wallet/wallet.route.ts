import { Router } from "express";
import { AuthMiddleware } from "../../middleware/auth.middleware.js";
import { CreateWalletHandler } from "./wallet.handler.js";

export const walletRouter = Router();

walletRouter.use(AuthMiddleware);
walletRouter.post("/", CreateWalletHandler);
