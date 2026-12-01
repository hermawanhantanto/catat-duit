import "dotenv/config";
import * as zod from "zod";

const SEVEN_DAYS_IN_SECONDS = 60 * 60 * 24 * 7;

const envSchema = zod.object({
  PORT: zod.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: zod.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: zod.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN_SECONDS: zod.coerce.number().int().positive().default(SEVEN_DAYS_IN_SECONDS),
  AI_PROVIDER: zod.enum(["google"]).default("google"),
  AI_MODEL: zod.string().min(1).default("gemini-2.5-flash"),
  GOOGLE_GENERATIVE_AI_API_KEY: zod.string().min(1).optional(),
});

const parsed = envSchema.parse(process.env);

export const env = {
  port: parsed.PORT,
  databaseUrl: parsed.DATABASE_URL,
  jwtSecret: parsed.JWT_SECRET,
  jwtExpiresInSeconds: parsed.JWT_EXPIRES_IN_SECONDS,
  aiProvider: parsed.AI_PROVIDER,
  aiModel: parsed.AI_MODEL,
  googleGenerativeAiApiKey: parsed.GOOGLE_GENERATIVE_AI_API_KEY,
};
