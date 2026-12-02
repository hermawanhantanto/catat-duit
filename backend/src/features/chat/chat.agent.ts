import { generateText, isStepCount } from "ai";
import { GetAiModel } from "../../config/ai.js";
import { type FinanceAgentParams } from "./chat.types.js";
import { CreateDeleteTransactionTool } from "./tools/delete-transaction.tool.js";
import { CreateInsertTransactionsTool } from "./tools/insert-transactions.tool.js";
import { CreateQueryTransactionsTool } from "./tools/query-transactions.tool.js";
import { CreateUpdateTransactionTool } from "./tools/update-transaction.tool.js";

const MAX_AGENT_STEPS = 5;
const MAX_TITLE_OUTPUT_TOKENS = 24;
const MAX_SESSION_TITLE_LENGTH = 60;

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
    "You are Money Track, a concise bilingual (Bahasa Indonesia & English) personal finance assistant.",
    `Active wallet: "${walletName}" (current balance: Rp ${walletBalance.toLocaleString("id-ID")}).`,
    `Current local datetime: ${currentDatetime}.`,
    "Currency is strictly Indonesian Rupiah (IDR) in whole integers (e.g., 7.5k = 7500, 25rb = 25000, 1.5jt = 1500000, goceng = 5000, ceban = 10000).",
    "Rules:",
    "1. Reply in the same language the user used (Bahasa Indonesia, English, or mixed), concise and friendly.",
    "2. Never guess or invent missing amounts. If a required detail like the amount is missing or ambiguous, ask a short follow-up question without calling any mutation tool.",
    "3. Only call insertTransactions once the user's intent and amount(s) are clear. Support logging multiple items in one call.",
    "4. To update or delete a transaction, call queryTransactions first to locate the exact transaction UUID. If multiple transactions match ambiguously, ask the user to clarify.",
    "5. For spending/income questions, always call queryTransactions and report the exact numbers returned by the tool. Never calculate totals from memory.",
  ].join("\n");
}

export async function RunFinanceAgent(params: FinanceAgentParams): Promise<string> {
  const result = await generateText({
    model: GetAiModel(),
    instructions: BuildSystemPrompt(
      params.context.walletName,
      params.walletBalance,
      params.currentDatetime,
    ),
    messages: params.messages,
    tools: {
      insertTransactions: CreateInsertTransactionsTool(params.context),
      queryTransactions: CreateQueryTransactionsTool(params.context),
      updateTransaction: CreateUpdateTransactionTool(params.context),
      deleteTransaction: CreateDeleteTransactionTool(params.context),
    },
    stopWhen: isStepCount(MAX_AGENT_STEPS),
  });

  const replyText = result.text.trim();
  
  return replyText.length > 0
    ? replyText
    : "Maaf, saya belum bisa memproses permintaan tersebut. Bisa diulangi dengan lebih jelas?";
}
