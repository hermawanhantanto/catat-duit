import { createDeepSeek, type DeepSeekProvider } from "@ai-sdk/deepseek";
import { type LanguageModel } from "ai";
import { AppError } from "../utils/app-error.js";
import { env } from "./env.js";

function CreateDeepSeekProvider(): DeepSeekProvider {
  if (!env.deepseekApiKey) {
    throw new AppError("AI provider API key is not configured", 500, "AI_NOT_CONFIGURED");
  }

  return createDeepSeek({
    apiKey: env.deepseekApiKey,
    ...(env.deepseekBaseUrl ? { baseURL: env.deepseekBaseUrl } : {}),
  });
}

export function GetAiModel(): LanguageModel {
  const deepSeekProvider = CreateDeepSeekProvider();
  return deepSeekProvider(env.aiModel);
}

export function GetAiVisionModel(): LanguageModel {
  const deepSeekProvider = CreateDeepSeekProvider();
  return deepSeekProvider(env.aiVisionModel ?? env.aiModel);
}
