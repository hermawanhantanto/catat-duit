# Project Agent Rules

## Documentation Lookup (Context7)

- **Always fetch and use Context7** (`resolve-library-id` followed by `query-docs`) to retrieve the latest official documentation before installing, configuring, implementing, or troubleshooting any third-party library, framework, SDK, or API.
- Do not rely solely on memorized API signatures or patterns when up-to-date documentation is available through Context7—especially for fast-moving dependencies in this stack (e.g., Express 5, React Native / Expo, Expo Router, `expo-audio`, TanStack Query, Zustand, Drizzle ORM / Prisma, Zod, `@google/genai`, Supabase PostgreSQL).
- When a library's usage, breaking changes, or configuration options are uncertain, verify against Context7 docs first before writing code.

## Project Reference

- Refer to `docs/PRD.md` for product requirements, database schema, API contracts, and implementation phases.
- Maintain strict TypeScript types across both `backend/` (Express + TypeScript) and `frontend/` (React Native + Expo).
- Keep all monetary amounts in whole Indonesian Rupiah (`BIGINT` / integer IDR)—never use floating-point currency math.
