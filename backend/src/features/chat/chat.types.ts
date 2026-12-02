import { type ModelMessage } from "ai";
import {
  type ChatInputMode,
  type ChatRole,
  type Prisma,
  type TransactionCategory,
  type TransactionType,
  type WalletType,
} from "../../generated/prisma/client.js";
import { type SerializedTransaction } from "../transaction/transaction.types.js";
import { type QueryBreakdownItem } from "./chat.schema.js";

export interface QuerySummaryArtifact {
  label: string;
  walletName: string;
  type: TransactionType | null;
  category: TransactionCategory | null;
  dateFrom: string | null;
  dateTo: string | null;
  totalCount: number;
  totalAmount: number;
  breakdown: QueryBreakdownItem[];
  transactions: SerializedTransaction[];
}

export interface ChatMessageArtifacts {
  transactions?: SerializedTransaction[];
  deletedTransactionIds?: string[];
  summary?: QuerySummaryArtifact;
}

export interface ChatSessionItem {
  id: string;
  walletId: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResolvedSession {
  session: ChatSessionItem;
  isNewSession: boolean;
  walletName: string;
  walletType: WalletType;
  walletBalance: number;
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
  queryResult: ChatMessageArtifacts | null;
  createdAt: Date;
}

export interface StoredChatMessageRow {
  id: string;
  sessionId: string;
  role: ChatRole;
  inputMode: ChatInputMode;
  content: string;
  queryResult: Prisma.JsonValue | null;
  createdAt: Date;
}

export interface ArtifactCollector {
  loggedTransactions: SerializedTransaction[];
  deletedTransactionIds: string[];
  querySummary: QuerySummaryArtifact | null;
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

export interface DeleteChatSessionResult {
  deletedSessionId: string;
}

export interface FinanceAgentParams {
  userId: string;
  walletId: string;
  walletName: string;
  walletType: WalletType;
  sourceMessageId: string;
  walletBalance: number;
  currentDatetime: string;
  messages: ModelMessage[];
  hasImage?: boolean;
}

export interface FinanceAgentOutput {
  replyText: string;
  artifacts: ChatMessageArtifacts | null;
}

export interface StreamFinanceAgentCallbacks {
  onStatus: (label: string) => void;
  onTextDelta: (text: string) => void;
}

export interface PreparedChatTurn {
  resolvedSession: ResolvedSession;
  userMessageRow: Omit<ChatMessageItem, "queryResult">;
  conversationHistory: ModelMessage[];
}

export interface StreamChatMessageCallbacks {
  onReady: () => void;
  onStatus: (label: string) => void;
  onTextDelta: (text: string) => void;
}
