import { Router } from "express";
import { AuthMiddleware } from "../../middleware/auth.middleware.js";
import {
  DeleteChatSessionHandler,
  GetChatMessagesHandler,
  GetChatSessionsHandler,
  RestoreChatSessionHandler,
  SendChatMessageHandler,
  StreamChatMessageHandler,
} from "./chat.handler.js";

export const chatRouter = Router();

chatRouter.use(AuthMiddleware);
chatRouter.get("/sessions", GetChatSessionsHandler);
chatRouter.get("/sessions/:sessionId/messages", GetChatMessagesHandler);
chatRouter.delete("/sessions/:sessionId", DeleteChatSessionHandler);
chatRouter.post("/sessions/:sessionId/restore", RestoreChatSessionHandler);
chatRouter.post("/messages", SendChatMessageHandler);
chatRouter.post("/messages/stream", StreamChatMessageHandler);
