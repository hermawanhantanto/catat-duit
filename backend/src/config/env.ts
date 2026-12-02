import "dotenv/config";
import * as zod from "zod";

const SEVEN_DAYS_IN_SECONDS = 60 * 60 * 24 * 7;

const envSchema = zod.object({
  PORT: zod.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: zod.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: zod.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN_SECONDS: zod.coerce.number().int().positive().default(SEVEN_DAYS_IN_SECONDS),
  AI_PROVIDER: zod.enum(["deepseek"]).default("deepseek"),
  AI_MODEL: zod.string().min(1).default("deepseek-flash"),
  AI_VISION_MODEL: zod.string().min(1).optional(),
  DEEPSEEK_API_KEY: zod.string().min(1).optional(),
  DEEPSEEK_BASE_URL: zod.url().optional(),
});

const parsed = envSchema.parse(process.env);

export const env = {
  port: parsed.PORT,
  databaseUrl: parsed.DATABASE_URL,
  jwtSecret: parsed.JWT_SECRET,
  jwtExpiresInSeconds: parsed.JWT_EXPIRES_IN_SECONDS,
  aiProvider: parsed.AI_PROVIDER,
  aiModel: parsed.AI_MODEL,
  aiVisionModel: parsed.AI_VISION_MODEL,
  deepseekApiKey: parsed.DEEPSEEK_API_KEY,
  deepseekBaseUrl: parsed.DEEPSEEK_BASE_URL,
};
