import { prisma } from "../../db/prisma.js";
import { type Prisma } from "../../generated/prisma/client.js";
import { SerializeTransaction } from "../transaction/transaction.helper.js";
import { type SerializedTransaction } from "../transaction/transaction.types.js";
import { type StoredChatArtifacts, storedChatArtifactsSchema } from "./chat.schema.js";
import {
  type ArtifactCollector,
  type ChatMessageArtifacts,
  type ChatMessageItem,
  type QuerySummaryArtifact,
  type StoredChatMessageRow,
} from "./chat.types.js";

export function BuildFinalArtifacts(collector: ArtifactCollector): ChatMessageArtifacts | null {
  const hasMutations =
    collector.loggedTransactions.length > 0 || collector.deletedTransactionIds.length > 0;

  if (hasMutations) {
    return {
      ...(collector.loggedTransactions.length > 0
        ? { transactions: collector.loggedTransactions }
        : {}),
      ...(collector.deletedTransactionIds.length > 0
        ? { deletedTransactionIds: collector.deletedTransactionIds }
        : {}),
    };
  }

  return collector.querySummary ? { summary: collector.querySummary } : null;
}

function SerializeSummaryToJson(summary: QuerySummaryArtifact): Prisma.InputJsonObject {
  return {
    label: summary.label,
    walletName: summary.walletName,
    type: summary.type,
    category: summary.category,
    dateFrom: summary.dateFrom,
    dateTo: summary.dateTo,
    totalCount: summary.totalCount,
    totalAmount: summary.totalAmount,
    breakdown: summary.breakdown.map((entry) => ({
      category: entry.category,
      count: entry.count,
      amount: entry.amount,
    })),
    transactionIds: summary.transactions.map((transaction) => transaction.id),
  };
}

export function SerializeArtifactsToJson(
  artifacts: ChatMessageArtifacts | null,
): Prisma.InputJsonObject | undefined {
  if (!artifacts) {
    return undefined;
  }

  return {
    ...(artifacts.transactions
      ? { transactionIds: artifacts.transactions.map((transaction) => transaction.id) }
      : {}),
    ...(artifacts.deletedTransactionIds
      ? { deletedTransactionIds: [...artifacts.deletedTransactionIds] }
      : {}),
    ...(artifacts.summary ? { summary: SerializeSummaryToJson(artifacts.summary) } : {}),
  };
}

function ParseStoredArtifacts(
  rawQueryResult: Prisma.JsonValue | null,
): StoredChatArtifacts | null {
  if (rawQueryResult === null) {
    return null;
  }

  const parsed = storedChatArtifactsSchema.safeParse(rawQueryResult);
  if (!parsed.success) {
    return null;
  }

  const { transactionIds, deletedTransactionIds, summary } = parsed.data;
  if (!transactionIds && !deletedTransactionIds && !summary) {
    return null;
  }

  return parsed.data;
}

function CollectReferencedTransactionIds(
  storedList: readonly (StoredChatArtifacts | null)[],
): string[] {
  const uniqueIds = new Set<string>();

  for (const stored of storedList) {
    if (!stored) {
      continue;
    }

    const combinedIds = [
      ...(stored.transactionIds ?? []),
      ...(stored.summary?.transactionIds ?? []),
    ];

    for (const transactionId of combinedIds) {
      uniqueIds.add(transactionId);
    }
  }

  return Array.from(uniqueIds);
}

async function FetchLiveTransactionsMap(
  userId: string,
  transactionIds: readonly string[],
): Promise<Map<string, SerializedTransaction>> {
  const liveMap = new Map<string, SerializedTransaction>();

  if (transactionIds.length === 0) {
    return liveMap;
  }

  const liveRows = await prisma.transaction.findMany({
    where: {
      userId,
      id: { in: [...transactionIds] },
    },
    select: {
      id: true,
      walletId: true,
      type: true,
      amount: true,
      category: true,
      note: true,
      occurredAt: true,
      deletedAt: true,
      wallet: {
        select: {
          name: true,
          type: true,
        },
      },
    },
  });

  for (const liveRow of liveRows) {
    liveMap.set(
      liveRow.id,
      SerializeTransaction({
        id: liveRow.id,
        walletId: liveRow.walletId,
        walletName: liveRow.wallet.name,
        walletType: liveRow.wallet.type,
        type: liveRow.type,
        amount: liveRow.amount,
        category: liveRow.category,
        note: liveRow.note,
        occurredAt: liveRow.occurredAt,
        deletedAt: liveRow.deletedAt,
      }),
    );
  }

  return liveMap;
}

function ResolveTransactionsByIds(
  transactionIds: readonly string[],
  liveMap: ReadonlyMap<string, SerializedTransaction>,
): SerializedTransaction[] {
  return transactionIds.flatMap((transactionId) => {
    const found = liveMap.get(transactionId);
    return found ? [found] : [];
  });
}

function HydrateSingleArtifact(
  stored: StoredChatArtifacts | null,
  liveMap: ReadonlyMap<string, SerializedTransaction>,
): ChatMessageArtifacts | null {
  if (!stored) {
    return null;
  }

  const resolvedTransactions = stored.transactionIds
    ? ResolveTransactionsByIds(stored.transactionIds, liveMap)
    : undefined;

  const resolvedSummary: QuerySummaryArtifact | undefined = stored.summary
    ? {
        label: stored.summary.label,
        walletName: stored.summary.walletName,
        type: stored.summary.type,
        category: stored.summary.category,
        dateFrom: stored.summary.dateFrom,
        dateTo: stored.summary.dateTo,
        totalCount: stored.summary.totalCount,
        totalAmount: stored.summary.totalAmount,
        breakdown: stored.summary.breakdown,
        transactions: ResolveTransactionsByIds(stored.summary.transactionIds, liveMap),
      }
    : undefined;

  const hasTransactions = resolvedTransactions !== undefined && resolvedTransactions.length > 0;
  const hasDeletedIds =
    stored.deletedTransactionIds !== undefined && stored.deletedTransactionIds.length > 0;

  if (!hasTransactions && !hasDeletedIds && !resolvedSummary) {
    return null;
  }

  return {
    ...(hasTransactions ? { transactions: resolvedTransactions } : {}),
    ...(hasDeletedIds ? { deletedTransactionIds: stored.deletedTransactionIds } : {}),
    ...(resolvedSummary ? { summary: resolvedSummary } : {}),
  };
}

export async function HydrateMessageArtifacts(
  userId: string,
  rawRows: readonly StoredChatMessageRow[],
): Promise<ChatMessageItem[]> {
  const storedList = rawRows.map((row) => ParseStoredArtifacts(row.queryResult));
  const referencedIds = CollectReferencedTransactionIds(storedList);
  const liveMap = await FetchLiveTransactionsMap(userId, referencedIds);

  return rawRows.map((row, index) => ({
    id: row.id,
    sessionId: row.sessionId,
    role: row.role,
    inputMode: row.inputMode,
    content: row.content,
    queryResult: HydrateSingleArtifact(storedList[index] ?? null, liveMap),
    createdAt: row.createdAt,
  }));
}
