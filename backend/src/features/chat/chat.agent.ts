import { generateText, isStepCount, streamText, type ToolSet } from "ai";
import { GetAiModel, GetAiVisionModel } from "../../config/ai.js";
import { BuildFinalArtifacts } from "./chat.artifact.js";
import {
  type ArtifactCollector,
  type FinanceAgentOutput,
  type FinanceAgentParams,
  type StreamFinanceAgentCallbacks,
} from "./chat.types.js";
import { CreateDeleteTransactionTool } from "./tools/delete-transaction.tool.js";
import { CreateInsertTransactionsTool } from "./tools/insert-transactions.tool.js";
import { CreateQueryTransactionsTool } from "./tools/query-transactions.tool.js";
import { type TransactionToolContext } from "./tools/tool.types.js";
import { CreateUpdateTransactionTool } from "./tools/update-transaction.tool.js";

const MAX_AGENT_STEPS = 5;
const MAX_TITLE_OUTPUT_TOKENS = 24;
const MAX_SESSION_TITLE_LENGTH = 60;
const FALLBACK_REPLY_TEXT =
  "Maaf, saya belum bisa memproses permintaan tersebut. Bisa diulangi dengan lebih jelas?";

const TOOL_STATUS_LABELS: Record<string, string> = {
  insertTransactions: "Logging transactions...",
  queryTransactions: "Checking your transactions...",
  updateTransaction: "Updating transaction...",
  deleteTransaction: "Deleting transaction...",
};

function BuildFallbackSessionTitle(content: string): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  if (normalized.length <= MAX_SESSION_TITLE_LENGTH) {
    return normalized;
  }

  return `${normalized.slice(0, MAX_SESSION_TITLE_LENGTH - 3)}...`;
}

export async function GenerateSessionTitle(firstMessage: string): Promise<string> {
  try {
    // WHY: DeepSeek V4 models enable thinking by default, which can consume the 24-token budget before emitting a title
    const result = await generateText({
      model: GetAiModel(),
      instructions:
        "Generate a concise 2 to 5 word chat title summarizing the user's personal finance message in the same language. Output only the plain title with no quotes, punctuation, or markdown.",
      prompt: firstMessage,
      maxOutputTokens: MAX_TITLE_OUTPUT_TOKENS,
      providerOptions: {
        deepseek: {
          thinking: {
            type: "disabled",
          },
        },
      },
    });

    const cleanedTitle = result.text.replace(/^["'`]+|["'`]+$/g, "").replace(/\s+/g, " ").trim();
    if (cleanedTitle.length === 0) {
      return BuildFallbackSessionTitle(firstMessage);
    }

    return cleanedTitle.slice(0, MAX_SESSION_TITLE_LENGTH);
  } catch {
    return BuildFallbackSessionTitle(firstMessage);
  }
}

function BuildSystemPrompt(
  walletName: string,
  walletBalance: number,
  currentDatetime: string,
): string {
  return [
    "You are CatatDuit, a concise bilingual (Bahasa Indonesia & English) personal finance assistant.",
    `Active wallet: "${walletName}" (current balance: Rp ${walletBalance.toLocaleString("id-ID")}).`,
    `Current local datetime: ${currentDatetime}.`,
    "Currency is strictly Indonesian Rupiah (IDR) in whole integers (e.g., 7.5k = 7500, 25rb = 25000, 1.5jt = 1500000, goceng = 5000, ceban = 10000).",
    "Rules:",
    "1. Reply in the same language the user used (Bahasa Indonesia, English, or mixed), concise and friendly.",
    "2. Never guess or invent missing amounts. If a required detail like the amount is missing or ambiguous, ask a short follow-up question without calling any mutation tool.",
    "3. Only call insertTransactions once the user's intent and amount(s) are clear. Support logging multiple items in one call.",
    "4. To update or delete a transaction, call queryTransactions first to locate the exact transaction UUID. If multiple transactions match ambiguously, ask the user to clarify.",
    "5. For spending/income questions, always call queryTransactions and report the exact numbers returned by the tool. Never calculate totals from memory.",
    "6. UI Cards Rule: The mobile app automatically renders rich Transaction Cards and Summary Cards right below your reply whenever you call insertTransactions, updateTransaction, deleteTransaction, or queryTransactions. Therefore, keep your text reply to ONE crisp sentence (e.g. 'Logged 2 expenses to GoPay.' or 'Tercatat 2 pengeluaran di GoPay.') without repeating bullet lists of items already shown in the cards.",
    "7. Invoice & Receipt Images: When the user attaches an invoice or receipt image, inspect the merchant name, transaction date/time, line items, discounts, tax/service fees, and final grand total paid in IDR. Respect any user note (for example split bills or logging only specific items). Default to logging the final grand total as a single clean transaction with a clear note (such as '<Merchant> - <brief items>' or '<Merchant>') unless the user explicitly asks to itemize each line separately. Use the receipt date if clearly printed; otherwise fall back to current local datetime. Never invent unreadable amounts—if the image is not a receipt or the total is illegible, ask a short clarifying question instead of calling insertTransactions.",
  ].join("\n");
}

function CreateEmptyCollector(): ArtifactCollector {
  return {
    loggedTransactions: [],
    deletedTransactionIds: [],
    querySummary: null,
  };
}

function CreateAgentTools(params: FinanceAgentParams, collector: ArtifactCollector): ToolSet {
  const toolContext: TransactionToolContext = {
    userId: params.userId,
    walletId: params.walletId,
    walletName: params.walletName,
    walletType: params.walletType,
    sourceMessageId: params.sourceMessageId,
    collector,
  };

  return {
    insertTransactions: CreateInsertTransactionsTool(toolContext),
    queryTransactions: CreateQueryTransactionsTool(toolContext),
    updateTransaction: CreateUpdateTransactionTool(toolContext),
    deleteTransaction: CreateDeleteTransactionTool(toolContext),
  };
}

export async function RunFinanceAgent(params: FinanceAgentParams): Promise<FinanceAgentOutput> {
  const collector = CreateEmptyCollector();
  const model = params.hasImage ? GetAiVisionModel() : GetAiModel();

  const result = await generateText({
    model,
    instructions: BuildSystemPrompt(
      params.walletName,
      params.walletBalance,
      params.currentDatetime,
    ),
    messages: params.messages,
    tools: CreateAgentTools(params, collector),
    stopWhen: isStepCount(MAX_AGENT_STEPS),
  });

  const replyText = result.text.trim();

  return {
    replyText: replyText.length > 0 ? replyText : FALLBACK_REPLY_TEXT,
    artifacts: BuildFinalArtifacts(collector),
  };
}

export async function StreamFinanceAgent(
  params: FinanceAgentParams,
  callbacks: StreamFinanceAgentCallbacks,
  abortSignal?: AbortSignal,
): Promise<FinanceAgentOutput> {
  const collector = CreateEmptyCollector();
  const model = params.hasImage ? GetAiVisionModel() : GetAiModel();

  const result = streamText({
    model,
    instructions: BuildSystemPrompt(
      params.walletName,
      params.walletBalance,
      params.currentDatetime,
    ),
    messages: params.messages,
    tools: CreateAgentTools(params, collector),
    stopWhen: isStepCount(MAX_AGENT_STEPS),
    abortSignal,
  });

  let accumulatedText = "";

  for await (const part of result.stream) {
    switch (part.type) {
      case "reasoning-start": {
        callbacks.onStatus("Thinking...");
        break;
      }
      case "tool-call": {
        const statusLabel = TOOL_STATUS_LABELS[part.toolName] ?? "Processing...";
        callbacks.onStatus(statusLabel);
        break;
      }
      case "text-delta": {
        accumulatedText += part.text;
        callbacks.onTextDelta(part.text);
        break;
      }
      case "error": {
        throw part.error instanceof Error
          ? part.error
          : new Error("Failed to stream assistant response.");
      }
      case "tool-error": {
        throw part.error instanceof Error
          ? part.error
          : new Error("Failed to execute transaction tool.");
      }
      default:
        break;
    }
  }

  const replyText = accumulatedText.trim();

  return {
    replyText: replyText.length > 0 ? replyText : FALLBACK_REPLY_TEXT,
    artifacts: BuildFinalArtifacts(collector),
  };
}
