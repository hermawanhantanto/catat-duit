import * as zod from "zod";

const DEFAULT_SESSIONS_LIMIT = 20;
const MAX_SESSIONS_LIMIT = 50;

export const getChatSessionsQuerySchema = zod.object({
  walletId: zod.uuid("Invalid walletId").optional(),
  cursor: zod.uuid("Invalid cursor").optional(),
  limit: zod.coerce
    .number("Limit must be a number")
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(MAX_SESSIONS_LIMIT, `Limit must be at most ${String(MAX_SESSIONS_LIMIT)}`)
    .default(DEFAULT_SESSIONS_LIMIT),
});

export type GetChatSessionsQuery = zod.infer<typeof getChatSessionsQuerySchema>;
