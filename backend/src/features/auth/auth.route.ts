import { Router } from "express";
import { LoginHandler, RegisterHandler } from "./auth.handler.js";

export const authRouter = Router();

authRouter.post("/register", RegisterHandler);
authRouter.post("/login", LoginHandler);
