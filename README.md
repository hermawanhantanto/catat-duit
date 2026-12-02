<div align="center">

# CatatDuit

**Bilingual personal finance tracker powered by conversational AI, ephemeral receipt scanning, and a structured ledger.**

[Architecture](#architecture) · [Tech Stack](#tech-stack) · [Local Setup](#local-setup) · [Deployment](#deployment) · [Design System](./DESIGN.md)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/showcase-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/showcase-light.png" />
  <img alt="CatatDuit mobile screens showing multi-wallet overview, conversational AI logging, and filterable transaction ledger" src="./docs/assets/showcase-light.png" width="100%" />
</picture>

</div>

---

## Overview

CatatDuit is a full-stack mobile application built for tracking personal expenses and income in Indonesian Rupiah (IDR). Instead of forcing every entry through a multi-step form, transactions can be recorded through natural Bahasa Indonesia or English chat, extracted from a receipt photo without storing the image, or managed directly in a traditional filterable ledger.

### Core Capabilities

- **Conversational logging with SSE streaming:** Type natural phrases such as `"beli kopi susu 28rb terus parkir 5k"` or `"gajian 10jt masuk BCA"`. The AI agent streams status updates and responses in real time, calls database tools, and renders interactive transaction and summary cards inline.
- **Zero-storage receipt and invoice scanning:** Snap or pick a receipt photo inside the chat composer. Images are compressed on-device, sent in memory to the vision model for transaction extraction, and immediately discarded after the request completes. Nothing is written to disk or object storage.
- **Multi-wallet tracking in integer IDR:** Organize cash, bank accounts, and e-wallets with live combined totals, one-tap balance privacy masking, and whole-integer `BIGINT` arithmetic to avoid floating-point rounding drift.
- **Filterable ledger and manual form:** Browse, search, and filter transactions across wallets, date range presets, custom date bounds, types, and categories, or create and edit records manually.
- **Reversible actions:** Transactions and chat sessions support soft delete with immediate undo. Deleting a wallet atomically soft-deletes its sessions and promotes the next active wallet to default when needed.

---

## Architecture

```mermaid
flowchart LR
    Mobile["Expo React Native App<br/>(iOS / Android / Web)"]
    API["Express 5 API<br/>(Vercel Serverless, ESM)"]
    AI["DeepSeek Flash<br/>(Tool Calling + Vision)"]
    DB[("Supabase PostgreSQL<br/>(Prisma ORM v7)")]

    Mobile -->|"HTTPS JSON + SSE Stream"| API
    Mobile -.->|"Compressed receipt (RAM only, discarded)"| API
    API -->|"Vercel AI SDK v7"| AI
    AI -->|"insert / query / update / delete tools"| API
    API -->|"Parameterized queries + transactions"| DB
```

All structured chat cards store lightweight transaction ID references in `chat_messages.query_result` and hydrate live rows from PostgreSQL on read, so editing or deleting a transaction anywhere stays consistent across chat history and the ledger.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Mobile Client | React Native 0.88, Expo SDK 58, Expo Router, TypeScript, Zustand, Reanimated, Phosphor Icons |
| Backend API | Node.js 24 (ESM), Express 5, TypeScript, Zod v4, JWT, Helmet, Express Rate Limit |
| AI & Vision | Vercel AI SDK v7 (`ai`), `@ai-sdk/deepseek` (`deepseek-flash`), Server-Sent Events (SSE) |
| Database | Supabase PostgreSQL, Prisma ORM v7 (`@prisma/adapter-pg`, `pg`) |
| Infrastructure | Vercel (Backend API), Expo Application Services / EAS Build (Android APK) |

---

## Repository Structure

```text
catat-duit/
├── backend/
│   ├── prisma/                # PostgreSQL schema and migrations
│   ├── src/
│   │   ├── config/            # Environment validation and AI provider setup
│   │   ├── db/                # Singleton Prisma client with pg adapter
│   │   ├── features/          # auth, wallet, transaction, chat (agent + tools), health
│   │   ├── middleware/        # Auth, error handling, logging, rate limits
│   │   ├── app.ts             # Express app (Vercel serverless entrypoint)
│   │   └── server.ts          # Local HTTP server listener
│   └── vercel.json            # Serverless function duration config
├── frontend/
│   ├── src/
│   │   ├── api/               # Typed REST & SSE clients with Zod validation
│   │   ├── app/               # Expo Router screens (chat, sessions, wallets, transactions)
│   │   ├── components/        # Chat cards, sheets, form controls, UI primitives
│   │   ├── store/             # Auth and finance Zustand stores
│   │   └── utils/             # IDR formatting, date ranges, image compression, haptics
│   ├── app.json               # Expo app metadata and native permissions
│   └── eas.json               # EAS Build profiles (APK preview and production)
├── docs/
│   ├── PRD.md                 # Product requirements and API contracts
│   ├── assets/                # Rendered Light and Dark mode UI previews
│   └── mockups/               # Interactive HTML mobile UI prototype
└── DESIGN.md                  # Visual design system specification
```

---

## Local Setup

### Prerequisites

- Node.js 22+ (Node 24 recommended)
- A PostgreSQL database (such as Supabase)
- A DeepSeek API key

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

Required environment variables in `backend/.env`:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL pooled connection string (`?pgbouncer=true` on Supabase) |
| `DIRECT_URL` | Direct PostgreSQL connection string for Prisma migrations |
| `JWT_SECRET` | Random secret string (minimum 32 characters) |
| `JWT_EXPIRES_IN_SECONDS` | Token TTL in seconds (default `604800`, 7 days) |
| `AI_PROVIDER` | `deepseek` |
| `AI_MODEL` | Chat model identifier (default `deepseek-flash`) |
| `AI_VISION_MODEL` | Optional override for invoice scanning (defaults to `AI_MODEL`) |
| `DEEPSEEK_API_KEY` | DeepSeek API key |

Verification commands:

```bash
npm --prefix backend run lint
npm --prefix backend run build
```

### 2. Frontend

```bash
cd frontend
npm install
npx expo start
```

Create `frontend/.env` with your local backend URL (in development mode, Expo automatically resolves your machine's LAN host when running on a physical device via Expo Go):

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Verification commands:

```bash
cd frontend
npx tsc --noEmit
npm run lint
```

---

## Deployment

### Backend on Vercel

1. Import this repository in Vercel with **Root Directory** set to `backend`.
2. Add the environment variables listed above in Project Settings (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS`, `AI_PROVIDER`, `AI_MODEL`, `AI_VISION_MODEL`, `DEEPSEEK_API_KEY`).
3. Ensure Vercel Authentication (SSO Protection) is disabled for production so mobile clients can reach the API directly.
4. Deploy and verify `GET https://<your-project>.vercel.app/health`.

### Android APK via EAS Build

Update `EXPO_PUBLIC_API_URL` inside [`frontend/eas.json`](./frontend/eas.json) to point to your deployed backend, then run:

```bash
cd frontend
npx eas-cli@27.11.0 login
npx eas-cli@27.11.0 build --platform android --profile preview
```

Once the cloud build completes, download and install the generated `.apk` directly on Android.

---

## Documentation

- [Product Requirements Document (`docs/PRD.md`)](./docs/PRD.md)
- [Design System (`DESIGN.md`)](./DESIGN.md)
- [Interactive HTML Mockup (`docs/mockups/catat-duit-mockup.html`)](./docs/mockups/catat-duit-mockup.html)
