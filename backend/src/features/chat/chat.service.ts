import { type ModelMessage } from "ai";
import { prisma } from "../../db/prisma.js";
import { ChatInputMode, ChatRole } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/app-error.js";
import { GenerateSessionTitle, RunFinanceAgent } from "./chat.agent.js";
import {
  type ChatSessionItem,
  type ListChatMessagesResult,
  type ListChatSessionsResult,
  type SendChatMessageResult,
} from "./chat.types.js";
import {
  type GetChatMessagesQuery,
  type GetChatSessionsQuery,
  type SendChatMessageInput,
} from "./chat.validator.js";

const RECENT_HISTORY_LIMIT = 10;

export async function GetChatSessions(
  userId: string,
  query: GetChatSessionsQuery,
): Promise<ListChatSessionsResult> {
  const rows = await prisma.chatSession.findMany({
    where: {
      userId,
      ...(query.walletId ? { walletId: query.walletId } : {}),
      deletedAt: null,
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    select: {
      id: true,
      walletId: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const hasMore = rows.length > query.limit;
  const sessions = hasMore ? rows.slice(0, query.limit) : rows;
  const lastSession = sessions.at(-1);
  const nextCursor = hasMore && lastSession ? lastSession.id : null;

  return {
    sessions,
    nextCursor,
    hasMore,
  };
}

export async function GetChatMessages(
  userId: string,
  sessionId: string,
  query: GetChatMessagesQuery,
): Promise<ListChatMessagesResult> {
  const session = await prisma.chatSession.findFirst({
    where: {
      id: sessionId,
      userId,
      deletedAt: null,
      wallet: { deletedAt: null },
    },
    select: {
      id: true,
      walletId: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!session) {
    throw new AppError("Chat session not found", 404, "CHAT_SESSION_NOT_FOUND");
  }

  const rows = await prisma.chatMessage.findMany({
    where: {
      sessionId,
      deletedAt: null,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    select: {
      id: true,
      sessionId: true,
      role: true,
      inputMode: true,
      content: true,
      createdAt: true,
    },
  });

  const hasMore = rows.length > query.limit;
  const messages = hasMore ? rows.slice(0, query.limit) : rows;
  const lastMessage = messages.at(-1);
  const nextCursor = hasMore && lastMessage ? lastMessage.id : null;

  return {
    session,
    messages,
    nextCursor,
    hasMore,
  };
}

interface ResolvedSession {
  session: ChatSessionItem;
  isNewSession: boolean;
  walletName: string;
  walletBalance: number;
}

async function ResolveOrCreateSession(
  userId: string,
  input: SendChatMessageInput,
): Promise<ResolvedSession> {
  if (input.sessionId) {
    const existingSession = await prisma.chatSession.findFirst({
      where: {
        id: input.sessionId,
        userId,
        deletedAt: null,
        wallet: { deletedAt: null },
      },
      select: {
        id: true,
        walletId: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        wallet: {
          select: {
            name: true,
            balance: true,
          },
        },
      },
    });

    if (!existingSession) {
      throw new AppError("Chat session not found", 404, "CHAT_SESSION_NOT_FOUND");
    }

    return {
      session: {
        id: existingSession.id,
        walletId: existingSession.walletId,
        title: existingSession.title,
        createdAt: existingSession.createdAt,
        updatedAt: existingSession.updatedAt,
      },
      isNewSession: false,
      walletName: existingSession.wallet.name,
      walletBalance: Number(existingSession.wallet.balance),
    };
  }

  if (!input.walletId) {
    throw new AppError("walletId is required when creating a new chat session", 400, "WALLET_ID_REQUIRED");
  }

  const wallet = await prisma.wallet.findFirst({
    where: {
      id: input.walletId,
      userId,
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      balance: true,
    },
  });

  if (!wallet) {
    throw new AppError("Wallet not found", 404, "WALLET_NOT_FOUND");
  }

  const createdSession = await prisma.chatSession.create({
    data: {
      userId,
      walletId: wallet.id,
      title: null,
    },
    select: {
      id: true,
      walletId: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    session: createdSession,
    isNewSession: true,
    walletName: wallet.name,
    walletBalance: Number(wallet.balance),
  };
}

export async function SendChatMessage(
  userId: string,
  input: SendChatMessageInput,
): Promise<SendChatMessageResult> {
  const { session, isNewSession, walletName, walletBalance } = await ResolveOrCreateSession(
    userId,
    input,
  );

  const userMessage = await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      role: ChatRole.USER,
      inputMode: ChatInputMode.TEXT,
      content: input.content,
    },
    select: {
      id: true,
      sessionId: true,
      role: true,
      inputMode: true,
      content: true,
      createdAt: true,
    },
  });

  const recentMessages = await prisma.chatMessage.findMany({
    where: {
      sessionId: session.id,
      deletedAt: null,
      role: {
        in: [ChatRole.USER, ChatRole.ASSISTANT],
      },
    },
    orderBy: { createdAt: "desc" },
    take: RECENT_HISTORY_LIMIT,
    select: {
      role: true,
      content: true,
    },
  });

  const conversationHistory: ModelMessage[] = recentMessages.reverse().map((message) => ({
    role: message.role === ChatRole.USER ? "user" : "assistant",
    content: message.content,
  }));

  const [assistantReply, generatedTitle] = await Promise.all([
    RunFinanceAgent({
      context: {
        userId,
        walletId: session.walletId,
        walletName,
        sourceMessageId: userMessage.id,
      },
      walletBalance,
      currentDatetime: input.clientDatetime ?? new Date().toISOString(),
      messages: conversationHistory,
    }),
    isNewSession ? GenerateSessionTitle(input.content) : Promise.resolve(null),
  ]);

  const [assistantMessage, updatedSession, latestWallet] = await Promise.all([
    prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: ChatRole.ASSISTANT,
        inputMode: ChatInputMode.TEXT,
        content: assistantReply,
      },
      select: {
        id: true,
        sessionId: true,
        role: true,
        inputMode: true,
        content: true,
        createdAt: true,
      },
    }),

    prisma.chatSession.update({
      where: { id: session.id },
      data: {
        updatedAt: new Date(),
        ...(generatedTitle ? { title: generatedTitle } : {}),
      },
      select: {
        id: true,
        walletId: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

    prisma.wallet.findUniqueOrThrow({
      where: { id: session.walletId },
      select: { balance: true },
    }),
  ]);

  return {
    session: updatedSession,
    userMessage,
    assistantMessage,
    walletBalance: Number(latestWallet.balance),
  };
}
