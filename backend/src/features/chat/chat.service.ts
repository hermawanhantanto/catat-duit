import { prisma } from "../../db/prisma.js";
import { type ListChatSessionsResult } from "./chat.types.js";
import { type GetChatSessionsQuery } from "./chat.validator.js";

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
