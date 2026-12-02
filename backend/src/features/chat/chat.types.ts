import { type ModelMessage } from "ai";
import { type ChatInputMode, type ChatRole } from "../../generated/prisma/client.js";
import { type TransactionToolContext } from "./tools/tool.types.js";

export interface ChatSessionItem {
  id: string;
  walletId: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListChatSessionsResult {
  sessions: ChatSessionItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ChatMessageItem {
  id: string;
  sessionId: string;
  role: ChatRole;
  inputMode: ChatInputMode;
  content: string;
  createdAt: Date;
}

export interface ListChatMessagesResult {
  session: ChatSessionItem;
  messages: ChatMessageItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface SendChatMessageResult {
  session: ChatSessionItem;
  userMessage: ChatMessageItem;
  assistantMessage: ChatMessageItem;
  walletBalance: number;
}

export interface FinanceAgentParams {
  context: TransactionToolContext;
  walletBalance: number;
  currentDatetime: string;
  messages: ModelMessage[];
}
