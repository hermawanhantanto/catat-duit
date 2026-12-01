import { Router } from "express";
import { RegisterHandler } from "./auth.handler.js";

export const authRouter = Router();

authRouter.post("/register", RegisterHandler);
