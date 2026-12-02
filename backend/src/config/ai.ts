import { createDeepSeek } from "@ai-sdk/deepseek";
import { type LanguageModel } from "ai";
import { AppError } from "../utils/app-error.js";
import { env } from "./env.js";

export function GetAiModel(): LanguageModel {
  if (!env.deepseekApiKey) {
    throw new AppError("AI provider API key is not configured", 500, "AI_NOT_CONFIGURED");
  }

  const deepSeekProvider = createDeepSeek({
    apiKey: env.deepseekApiKey,
    ...(env.deepseekBaseUrl ? { baseURL: env.deepseekBaseUrl } : {}),
  });

  return deepSeekProvider(env.aiModel);
}
