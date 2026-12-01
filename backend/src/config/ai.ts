import { createGoogle } from "@ai-sdk/google";
import { type LanguageModel } from "ai";
import { AppError } from "../utils/app-error.js";
import { env } from "./env.js";

export function GetAiModel(): LanguageModel {
  if (!env.googleGenerativeAiApiKey) {
    throw new AppError("AI provider API key is not configured", 500, "AI_NOT_CONFIGURED");
  }

  const googleProvider = createGoogle({
    apiKey: env.googleGenerativeAiApiKey,
  });

  return googleProvider(env.aiModel);
}
