import { Router } from "express";
import { AuthMiddleware } from "../../middleware/auth.middleware.js";
import { GetChatSessionsHandler, SendChatMessageHandler } from "./chat.handler.js";

export const chatRouter = Router();

chatRouter.use(AuthMiddleware);
chatRouter.get("/sessions", GetChatSessionsHandler);
chatRouter.post("/messages", SendChatMessageHandler);
