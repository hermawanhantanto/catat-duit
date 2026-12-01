# Project Agent Rules

## Documentation Lookup (Context7)

- **Always fetch and use Context7** (`resolve-library-id` followed by `query-docs`) to retrieve the latest official documentation before installing, configuring, implementing, or troubleshooting any third-party library, framework, SDK, or API.
- Do not rely solely on memorized API signatures or patterns when up-to-date documentation is available through Context7—especially for fast-moving dependencies in this stack (e.g., Express 5, React Native / Expo, Expo Router, `expo-audio`, TanStack Query, Zustand, Prisma ORM v7, Zod, `@google/genai`, Supabase PostgreSQL).
- When a library's usage, breaking changes, or configuration options are uncertain, verify against Context7 docs first before writing code.

## Strict TypeScript & Anti-Slop Code Quality

- **Never use `any`**, unsafe type assertions (`as Foo` / `as unknown as Foo`), `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, or `eslint-disable` comments. Model types properly (use `unknown` + Zod/type guards when parsing untrusted input).
- **Use clear, descriptive identifier names** following Clean Code principles for all variables, functions, parameters, and callback arguments—never use single-character or cryptic abbreviated names (e.g., use `(page) => ...`, `error`, `index`, `request`, `response`, `transaction` instead of `(p) => ...`, `e`, `i`, `a`, `b`), **never use a leading underscore (`_`)** on variables, parameters, functions, methods, or types (use `request` instead of `_request`), and **use `PascalCase` for function names** (e.g., `CreateTransaction`, `ParseMessage`).
- **Never write unnecessary or narrating comments** (e.g. `// Create app`, `// Return response`, `// TODO`, commented-out code, or boilerplate JSDoc). Write clean, self-documenting code instead. Only add a comment prefixed with `// WHY: <reason>` when explaining a genuinely non-obvious business or platform constraint.
- **Always run linting and typechecking** (`npm --prefix backend run lint` and `npm --prefix backend run build`) after code changes and fix every error before finishing.

## Project Reference

- Refer to `docs/PRD.md` for product requirements, database schema, API contracts, and implementation phases.
- Maintain strict TypeScript types across both `backend/` (Express 5 + TypeScript + Prisma v7) and `frontend/` (React Native + Expo).
- Keep all monetary amounts in whole Indonesian Rupiah (`BIGINT` / integer IDR)—never use floating-point currency math.
