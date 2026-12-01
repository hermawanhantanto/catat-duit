# Product Requirements Document (PRD): Money Track — Chat & Voice-First AI Personal Finance App

| Metadata | Value |
| :--- | :--- |
| **Document Status** | Draft v1.2 (v1 Core Scope: Chat-Based Money Tracking with Prisma ORM + Supabase PostgreSQL) |
| **Target Platform** | Cross-platform Mobile (Android & iOS) via React Native / Expo |
| **Backend Stack** | Express 5 + TypeScript REST API |
| **ORM & Database** | Prisma ORM v7 (`@prisma/adapter-pg`) + Supabase PostgreSQL (Cloud-only; internet required) |
| **Target User** | Single personal user (everyday fast money logging) |
| **Primary Currency** | Indonesian Rupiah (IDR) only |
| **Supported Languages** | Bilingual Bahasa Indonesia + English (including code-switching & local slang) |
| **Last Updated** | 2026-12-01 |

---

## 1. Executive Summary & Vision

Traditional personal finance apps fail at daily habit retention because they force users through slow, rigid multi-field forms (select type -> enter amount -> pick category -> enter note -> pick date -> save). In everyday situations—walking out of a warung, riding an ojek, paying with QRIS—that friction causes users to skip logging altogether.

**Money Track** flips the paradigm to a **chat-first, voice-capable AI finance tracker**. Opening the app lands immediately in a familiar messaging interface where the user can type or speak naturally in Bahasa Indonesia, English, or a mix of both:

> *"i have spent 7500 idr for eat chicken"*  
> *"tadi beli kopi 25rb terus parkir 5k"*  
> *"gajian 10jt hari ini"*

For **v1**, we focus strictly on the **core business logic of chat-based money tracking**: fast natural-language expense & income capture inside organized chat sessions, automatic classification into a clean fixed set of categories (`TransactionCategory` enum), inline editing/amendments, and deterministic conversational Q&A. Secondary features like multi-wallet balances, wallet transfers, custom category tables, and monthly budgets are intentionally deferred to **v2** so v1 stays lean, reliable, and fast to ship.

Powered by an **Express + TypeScript** backend connected to **Supabase PostgreSQL** via **Prisma ORM v7** and **Gemini 2.5 Flash** (handling both text and native audio in a single fast call), the system automatically extracts structured transactions, maps them strictly to the `TransactionCategory` enum, persists them atomically to PostgreSQL, and replies with an editable transaction card.

---

## 2. Goals, Non-Goals & Success Metrics

### 2.1 Product Goals (v1 Core)
1. **Zero-Friction Capture**: Log an expense or income in under 5 seconds via text or WhatsApp-style hold-to-talk voice.
2. **Structured Consistency Without Form Friction**: Maintain a clean, structured financial ledger (`EXPENSE` and `INCOME` categorized via a strict enum) without forcing manual form entry.
3. **Bilingual Natural Understanding**: Accurately parse English, Bahasa Indonesia, mixed code-switching, and Indonesian monetary shorthand (`7.5k`, `7500`, `25rb`, `25 ribu`, `1.5jt`, `ceban`, `goceng`, etc.).
4. **Organized Chat Sessions**: Support persistent chat sessions (`ChatSession`) and message history (`ChatMessage`) linked directly to logged transactions (`Transaction`).
5. **Single Source of Truth in Postgres**: Keep all chat history, ledger data, and summaries computed cleanly on Supabase PostgreSQL via Express + Prisma ORM (no client-side SQLite or offline sync conflicts).
6. **Conversational Control**: Support inline one-tap edits, chat-based amendments (*"actually 17500"*, *"change category to transport"*), and natural-language financial Q&A (*"how much did I spend on food this week?"*).

### 2.2 Explicit Non-Goals (Deferred to v2 / Out of Scope for v1)
- Multi-wallet / bank account management (`wallets` table, per-wallet balances, and wallet-to-wallet `transfer` transactions) — deferred to v2.
- Custom user-editable categories table — v1 uses a fixed `TransactionCategory` PostgreSQL enum; custom categories are deferred to v2.
- Monthly category budgets and spending cap alerts (`budgets` table) — deferred to v2.
- Offline mode, local SQLite storage, or background offline sync queues (app requires an active internet connection).
- Receipt / QRIS / bank screenshot OCR scanning — deferred to v2.
- Multi-currency support or FX conversion (v1 is strictly IDR).
- Bank / e-wallet automatic scraping or Open Banking integrations.
- Multi-user workspaces, shared household ledgers, or social bill splitting.
- Debt/IOU tracking, recurring automated bills, or investment portfolio tracking — deferred to v2.
- Proactive AI financial coaching or unsolicited spending lectures.

### 2.3 Success Metrics (Personal Benchmarks)
- **Capture Latency**: App launch to ready-to-speak/type `< 1.5s`; end-to-end API + AI parse + Postgres commit roundtrip `< 2.5s` (text) / `< 3.5s` (short voice note) on 4G/Wi-Fi.
- **Parsing Accuracy**: `>= 95%` correct amount, type, and category inference on natural bilingual utterances without needing manual correction.
- **Data Integrity**: `100%` transactional consistency in PostgreSQL for all creates, updates, and deletes via Prisma interactive transactions.

---

## 3. Core Financial Domain & Database Schema

### 3.1 Financial Concepts (v1)
1. **Currency**: IDR only. All monetary amounts are stored as **64-bit integers (`BIGINT`)** representing whole Rupiah (e.g., `7500` = `Rp 7.500`) to eliminate floating-point rounding errors.
2. **Transaction Types (`TransactionType` enum)**:
   - `EXPENSE` (`expense`): Money spent.
   - `INCOME` (`income`): Money received.
3. **Categories (`TransactionCategory` enum)**:
   - Fixed, strictly typed PostgreSQL enum—no separate table needed in v1.
   - **Strict Mapping Rule**: The AI MUST output one of the defined enum values matching the transaction type (falling back to `OTHER_EXPENSE` / `OTHER_INCOME` when ambiguous).
   - **Expense Categories**: `FOODS_DRINKS`, `GROCERIES`, `TRANSPORT`, `BILLS_UTILITIES`, `SHOPPING`, `HEALTH`, `ENTERTAINMENT`, `SUBSCRIPTIONS`, `OTHER_EXPENSE`.
   - **Income Categories**: `SALARY`, `FREELANCE`, `BONUS_GIFT`, `REFUND`, `OTHER_INCOME`.
4. **Chat Sessions & Messages**:
   - Users can converse in one or more `ChatSession` threads (e.g., a default ongoing thread or topic/date-based threads).
   - Each turn is stored as a `ChatMessage` (`USER`, `ASSISTANT`, or `SYSTEM`) with input mode (`TEXT` or `VOICE`) and optional structured `queryResult` JSON for Q&A cards.
   - Every AI-logged `Transaction` references its originating `ChatMessage` via `sourceMessageId`.

### 3.2 Database Schema (Prisma ORM v7 + Supabase PostgreSQL)
Managed via Prisma migrations in `backend/prisma/schema.prisma` with Supabase PostgreSQL (`DATABASE_URL` Transaction pooler for runtime via `@prisma/adapter-pg`, `DIRECT_URL` Session pooler / Direct connection for Prisma CLI migrations via `backend/prisma.config.ts`).

Key PostgreSQL design practices applied:
- Lowercase `snake_case` database table, column, and enum names (`@@map` / `@map`).
- Time-ordered `UUIDv7` primary keys (`@default(uuid(7)) @db.Uuid`) for low-fragmentation B-tree indexes.
- Timezone-aware timestamps (`@db.Timestamptz`) on all date/time columns.
- Composite indexes on `(user_id, occurred_at DESC)`, `(user_id, type, occurred_at DESC)`, `(user_id, category)`, `(session_id, created_at DESC)`, and explicit indexes on all foreign keys.

```prisma
enum TransactionType {
  EXPENSE @map("expense")
  INCOME  @map("income")

  @@map("transaction_type")
}

enum TransactionCategory {
  // Expense categories
  FOODS_DRINKS    @map("foods_drinks")
  GROCERIES       @map("groceries")
  TRANSPORT       @map("transport")
  BILLS_UTILITIES @map("bills_utilities")
  SHOPPING        @map("shopping")
  HEALTH          @map("health")
  ENTERTAINMENT   @map("entertainment")
  SUBSCRIPTIONS   @map("subscriptions")
  OTHER_EXPENSE   @map("other_expense")

  // Income categories
  SALARY       @map("salary")
  FREELANCE    @map("freelance")
  BONUS_GIFT   @map("bonus_gift")
  REFUND       @map("refund")
  OTHER_INCOME @map("other_income")

  @@map("transaction_category")
}

enum ChatRole {
  USER      @map("user")
  ASSISTANT @map("assistant")
  SYSTEM    @map("system")

  @@map("chat_role")
}

enum ChatInputMode {
  TEXT  @map("text")
  VOICE @map("voice")

  @@map("chat_input_mode")
}

model User {
  id           String   @id @default(uuid(7)) @db.Uuid
  email        String   @unique
  passwordHash String   @map("password_hash")
  name         String
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz

  chatSessions ChatSession[]
  transactions Transaction[]

  @@map("users")
}

model ChatSession {
  id        String    @id @default(uuid(7)) @db.Uuid
  userId    String    @map("user_id") @db.Uuid
  title     String?
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt DateTime  @updatedAt @map("updated_at") @db.Timestamptz
  deletedAt DateTime? @map("deleted_at") @db.Timestamptz

  user     User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages ChatMessage[]

  @@index([userId, updatedAt(sort: Desc)])
  @@map("chat_sessions")
}

model ChatMessage {
  id              String        @id @default(uuid(7)) @db.Uuid
  sessionId       String        @map("session_id") @db.Uuid
  role            ChatRole
  inputMode       ChatInputMode @default(TEXT) @map("input_mode")
  content         String
  audioDurationMs Int?          @map("audio_duration_ms")
  queryResult     Json?         @map("query_result")
  createdAt       DateTime      @default(now()) @map("created_at") @db.Timestamptz
  updatedAt       DateTime      @updatedAt @map("updated_at") @db.Timestamptz
  deletedAt       DateTime?     @map("deleted_at") @db.Timestamptz

  session      ChatSession   @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@index([sessionId, createdAt(sort: Desc)])
  @@map("chat_messages")
}

model Transaction {
  id              String              @id @default(uuid(7)) @db.Uuid
  userId          String              @map("user_id") @db.Uuid
  type            TransactionType
  amount          BigInt
  category        TransactionCategory
  note            String
  occurredAt      DateTime            @map("occurred_at") @db.Timestamptz
  sourceMessageId String?             @map("source_message_id") @db.Uuid
  createdAt       DateTime            @default(now()) @map("created_at") @db.Timestamptz
  updatedAt       DateTime            @updatedAt @map("updated_at") @db.Timestamptz
  deletedAt       DateTime?           @map("deleted_at") @db.Timestamptz

  user          User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  sourceMessage ChatMessage? @relation(fields: [sourceMessageId], references: [id], onDelete: SetNull)

  @@index([userId, occurredAt(sort: Desc)])
  @@index([userId, category])
  @@index([userId, type, occurredAt(sort: Desc)])
  @@index([sourceMessageId])
  @@map("transactions")
}
```

---

## 4. Functional Requirements & User Flows

### 4.1 FR-1: Chat-First Text Logging & Chat Sessions
- **Default Launch Screen**: Opening the app lands directly on the **Chat** tab in the user's most recent active `ChatSession` (auto-creating one on first use) with the input bar anchored at the bottom (thumb zone).
- **Chat Sessions**: Users can start a new chat session, switch between past sessions, rename a session, or archive/delete a session. Deleting a chat session preserves already-logged `Transaction` records (`source_message_id` is set to `NULL`).
- **Single & Multi-Item Parsing**: One message can contain 1 or more transactions of mixed types (`EXPENSE` / `INCOME`).
  - *Single Expense*: `"i have spent 7500 idr for eat chicken"` -> 1 Expense (`Rp 7.500`, `FOODS_DRINKS`, `"Eat chicken"`, `now`).
  - *Multi-item*: `"beli kopi 25rb terus naik gojek 15k"` -> 2 Expenses (`Rp 25.000`, `FOODS_DRINKS`; `Rp 15.000`, `TRANSPORT`).
  - *Income*: `"gajian 10jt hari ini"` -> 1 Income (`Rp 10.000.000`, `SALARY`, `"Gajian"`).
- **Relative & Backdated Dates**: Recognizes `"yesterday"`, `"kemarin"`, `"tadi pagi"`, `"2 days ago"`, `"tanggal 15"`, converting them into accurate `occurredAt` timestamps using the client's timezone offset sent with the request.
- **Indonesian & English Number Shorthand**: Correctly interprets `7500`, `7.500`, `7.5k`, `7,5k`, `7rb`, `7,5 ribu`, `1.2jt`, `1,2 juta`, `ceban` (`10000`), `goceng` (`5000`), `gopek` (`500`), etc.

### 4.2 FR-2: WhatsApp-Style Voice Logging
- **Hold-to-Talk (Primary Mode)**:
  - Press and hold the microphone button on the bottom-right of the chat bar to start recording immediately (with haptic feedback).
  - Live visual indicator: pulsing red mic, elapsed duration timer (`0:04`), and subtle audio waveform.
  - **Release** -> Immediately stops recording and uploads the audio clip to the Express backend for AI parsing and auto-save.
  - **Slide Left** -> Cancels and discards recording (haptic feedback + trash animation).
  - **Slide Up** -> Locks recording hands-free; shows explicit `Cancel` and `Send` buttons.
- **Tap-to-Transcribe-to-Text (Secondary Mode)**:
  - Optional transcribe-to-text mode sends the clip to `POST /api/chat/transcribe` and populates the chat text input box so the user can review/edit before sending.
- **Audio Handling**:
  - Recorded in compact compressed format (`m4a` / AAC, mono, 16kHz–24kHz, ~15–30 KB per 5-second clip) for fast upload.
  - Maximum single clip length: 60 seconds (auto-stops gracefully at 60s).
  - User chat bubble displays the transcribed text once processed, along with a mic badge + duration (e.g., `🎤 0:04`). Local temp audio file is deleted immediately after upload.

### 4.3 FR-3: Auto-Save, Inline Editable Cards & Chat Amendments
- **Immediate Auto-Save**: The Express backend validates Gemini's structured output and inserts the `ChatMessage` pair and `Transaction`(s) directly into Supabase PostgreSQL inside a Prisma `$transaction`—no confirmation tap required.
- **Rich Assistant Reply Card**: Each logged transaction appears as a compact, scannable card inside the chat stream showing:
  - Category icon & label, formatted IDR amount (color-coded: red/neutral for Expense, green for Income), Note, and Date/Time.
  - Inline action buttons: **`Edit`** (opens quick bottom-sheet editor calling `PATCH /api/transactions/:id`) and **`Delete`** (soft-deletes via `DELETE /api/transactions/:id` with a brief `Undo` toast).
- **Conversational Follow-Up Amendments**:
  - The user can reply naturally inside the same chat session to modify the most recently logged transaction(s):
    - *"change category to transport"* / *"masuk transport aja"* -> updates `category` of the last transaction.
    - *"actually 17500"* / *"salah, harusnya 17.500"* -> updates `amount`.
    - *"delete that"* / *"hapus yang barusan"* -> soft-deletes the last transaction and marks the card as deleted.
- **Ambiguity Handling**: If an essential field is completely missing (e.g., *"bought lunch"* with no amount), the backend does not create a `Rp 0` record; the AI replies concisely asking for the missing amount.

### 4.4 FR-4: Conversational Financial Q&A
- Users can ask questions directly in the chat thread, in English or Bahasa Indonesia:
  - *"How much did I spend on food this week?"*
  - *"Pengeluaran bulan ini total berapa?"*
  - *"Total pemasukan bulan ini berapa?"*
  - *"Show my biggest expenses this month"*
- **Deterministic Math Guarantee (No LLM Hallucination)**:
  - Gemini never calculates totals from chat history. When it detects intent `QUERY_FINANCES`, it returns a structured query spec (`metric`, `date_from`, `date_to`, `categories`, `limit`).
  - The **Express backend** executes the exact aggregation query against Supabase PostgreSQL via Prisma and returns both the exact numeric result (`queryResult`) and a concise formatted reply for the mobile app to render as a summary card.

### 4.5 FR-5: App Navigation & Screens (v1)

The app uses a clean 4-tab bottom navigation bar focused strictly on v1 workflows:

1. **Chat (Default Launch Tab)**
   - **Header Strip**: Session switcher button + compact summary showing *Today's Spending* (tap to cycle with *This Month's Spending* / *This Month's Net*).
   - **Message List**: Reverse-chronological chat stream for the active `ChatSession` (cursor-paginated) grouped by date dividers (`Today`, `Yesterday`, `29 Nov 2026`).
   - **Empty / Onboarding State**: Friendly starter prompt chips (e.g., `"Spent 25k for coffee"`, `"How much did I spend today?"`).
   - **Composer**: Multi-line auto-expanding text input + right-side Send button (when text present) or Hold-to-Talk Mic button (when empty) + optional transcribe-to-text toggle.
   - **Connectivity Feedback**: Clear inline banner / toast with one-tap **Retry** if a request fails due to no internet connection.

2. **Overview Tab**
   - **Monthly Summary (with Month Switcher)**: Total Income, Total Expense, and Net Cashflow (with eye icon to hide/mask amounts in public).
   - **Category Breakdown Chart**: Clean donut or horizontal bar chart of expenses by `TransactionCategory` (tap any category to jump to filtered Transactions).
   - **Recent Transactions Preview**: Quick glance at latest 5 transactions.

3. **Transactions Tab**
   - **Search Bar**: Search by note/description (server-side case-insensitive `contains` query).
   - **Filter Chips**: Date range (This Month, Last Month, Custom), Type (All, Expense, Income), Category (`TransactionCategory` enum).
   - **Grouped Ledger List**: Paginated chronological list grouped by date with daily subtotal headers.
   - **Manual Fallback**: Floating `+` button to manually add a transaction via a quick bottom-sheet form.
   - **Item Actions**: Tap any row to edit via bottom sheet; swipe left to delete (with Undo).

4. **Settings Tab**
   - **Preferences**:
     - Appearance: System / Light / Dark mode.
     - Daily Evening Reminder: Toggle + customizable time (default `21:00` local time) via local notification (*"Anything spent today? Hold to speak and log in 3 seconds."*).
     - Voice Input Default: Hold-to-Send vs Tap-to-Transcribe.
   - **Data Export**: Download/share transactions as **CSV** (`GET /api/export/csv?from=...&to=...`).
   - **Account**: User `name` & `email`, Change Password, Sign Out.

### 4.6 FR-6: Authentication & Security (Basic JWT)
- **Email, Password & Name Auth**: Implemented directly in the Express backend (`bcryptjs` password hashing + `jsonwebtoken` signing).
- **Token Flow**:
  - Short-lived `accessToken` (e.g., 15m–1h) + longer-lived `refreshToken` (e.g., 30d) stored securely on the mobile device using `expo-secure-store` (iOS Keychain / Android Keystore).
  - Express auth middleware verifies `Authorization: Bearer <accessToken>` on all protected `/api/*` routes and injects `req.userId`.
  - Every Prisma query strictly scopes records by `userId: req.userId`.
- **Auth Endpoints**:
  - `POST /api/auth/register` (`name`, `email`, `password` -> creates `User` + optional initial default `ChatSession`)
  - `POST /api/auth/login`
  - `POST /api/auth/refresh`
  - `GET /api/auth/me`
  - `POST /api/auth/change-password`

---

## 5. Backend API & AI Pipeline Architecture

### 5.1 System Flow

```mermaid
sequenceDiagram
    participant App as Mobile App (Expo RN)
    participant API as Express + TypeScript API
    participant Gemini as Gemini 2.5 Flash API
    participant DB as Supabase PostgreSQL (Prisma)

    App->>API: POST /api/chat/sessions/:sessionId/messages (Bearer JWT + text or audio m4a + client timezone)
    API->>API: Verify JWT, session ownership & validate payload
    API->>DB: Fetch last 5 chat turns + linked transactions in this session
    API->>Gemini: GenerateContent (audio/text + system prompt + strict JSON schema + TransactionCategory enum)
    Gemini-->>API: Structured JSON (transcript, intent, transactions / mutation / query_spec, reply)
    API->>API: Validate amounts, type & TransactionCategory enum via Zod
    alt intent == LOG_TRANSACTIONS
        API->>DB: Prisma $transaction -> Create ChatMessages & Transactions
    else intent == UPDATE / DELETE
        API->>DB: Prisma $transaction -> Mutate target Transaction & create ChatMessages
    else intent == QUERY_FINANCES
        API->>DB: Execute deterministic Prisma aggregation & create ChatMessages
    end
    API-->>App: 200 OK (userMessage, assistantMessage, affectedTransactions, queryResult)
    App->>App: Render chat bubbles/cards & invalidate Overview/Transactions query cache
```

### 5.2 Core REST API Surface (Express + TypeScript)

| Group | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`, `POST /api/auth/change-password` |
| **Chat Sessions** | `GET /api/chat/sessions`, `POST /api/chat/sessions`, `PATCH /api/chat/sessions/:id`, `DELETE /api/chat/sessions/:id` |
| **Chat Messages & AI** | `GET /api/chat/sessions/:sessionId/messages?cursor=&limit=`, `POST /api/chat/sessions/:sessionId/messages` (text JSON or multipart audio), `POST /api/chat/transcribe` (audio-to-text only) |
| **Transactions** | `GET /api/transactions` (filters + search + pagination), `POST /api/transactions`, `PATCH /api/transactions/:id`, `DELETE /api/transactions/:id`, `POST /api/transactions/:id/restore` |
| **Overview** | `GET /api/overview?month=YYYY-MM` (monthly total income, total expense, net cashflow, category breakdown) |
| **Export** | `GET /api/export/csv?from=&to=` |

### 5.3 Gemini 2.5 Flash Prompt Context & Structured Output
- **Model**: `gemini-2.5-flash` called server-side from Express (`@google/genai` SDK) with `GEMINI_API_KEY` stored only in backend `.env`.
- **Audio Processing**: `multer` (memory storage, max 1 MB) receives the `m4a` clip and forwards it directly as inline audio data to Gemini—no separate Whisper hop and no cloud audio storage needed.
- **Injected Context per Request**:
  1. `current_local_datetime`: Client's ISO timestamp with timezone offset (e.g., `2026-12-01T13:15:00+07:00`).
  2. `categories`: Fixed `TransactionCategory` enum values split by `EXPENSE` and `INCOME`.
  3. `recent_context`: Last 5 chat turns + linked transaction IDs/summaries from the active `ChatSession` (for follow-up edits like `"actually 17500"` or `"delete that"`).

```json
{
  "transcript": "string (verbatim cleaned transcript when input is audio)",
  "language": "id | en | mixed",
  "intent": "LOG_TRANSACTIONS | UPDATE_TRANSACTION | DELETE_TRANSACTION | QUERY_FINANCES | CLARIFY_OR_CHAT",
  "transactions_to_create": [
    {
      "type": "EXPENSE | INCOME",
      "amount": 7500,
      "category": "FOODS_DRINKS",
      "note": "Eat chicken",
      "occurred_at": "2026-12-01T13:15:00+07:00"
    }
  ],
  "transaction_to_update": {
    "target_transaction_id": "uuid",
    "patch": {
      "type": "EXPENSE | INCOME",
      "amount": 17500,
      "category": "FOODS_DRINKS",
      "note": "string",
      "occurred_at": "ISO-8601"
    }
  },
  "transaction_to_delete_id": "uuid-or-null",
  "finance_query": {
    "metric": "sum_expense | sum_income | net_cashflow | category_breakdown | top_expenses | list_transactions",
    "date_from": "ISO-8601-or-null",
    "date_to": "ISO-8601-or-null",
    "categories": ["FOODS_DRINKS"],
    "limit": 5
  },
  "assistant_reply": "Concise, friendly reply in the user's language (1 sentence max)."
}
```

### 5.4 Server-Side Validation Guardrails
Before committing any AI response to PostgreSQL, Express validates via `zod`:
- `amount` is a positive integer `> 0` and `< 100_000_000_000` (converted to `BigInt` for Prisma; serialized safely in JSON responses as number/string).
- `type` is `EXPENSE` or `INCOME`.
- `category` is a valid `TransactionCategory` enum value matching `type` (falls back to `OTHER_EXPENSE` for `EXPENSE` or `OTHER_INCOME` for `INCOME` if mismatched).
- Any `target_transaction_id` / `transaction_to_delete_id` belongs to `req.userId` and is not already soft-deleted.

---

## 6. Non-Functional Requirements

### 6.1 UX & Visual Design
- **Aesthetic**: Clean, minimal chat-first UI with high legibility, generous whitespace, and tabular numerals (`fontVariant: ['tabular-nums']`) for IDR formatting (`Rp 7.500`, `Rp 1.250.000`).
- **Theming**: Full support for **System**, **Light**, and **Dark** modes with accessible contrast (`>= 4.5:1`).
- **Thumb Ergonomics**: Primary actions (type, hold-to-speak, tap card to edit, tab switching) comfortably reachable one-handed.
- **Connectivity UX**: Because the app is online-only, display a subtle non-intrusive offline banner when network is lost and allow instant one-tap retry if a chat send fails mid-flight.
- **Zero Nagging**: Quiet by default; daily evening reminder is opt-in/toggleable.

### 6.2 Performance & Reliability
- Postgres queries for Overview/Transactions must complete in `< 100ms` using composite indexes on `(user_id, occurred_at DESC)` and `(session_id, created_at DESC)`.
- Use Prisma interactive transactions (`prisma.$transaction`) whenever inserting chat messages + transactions together so chat history and ledger never drift out of sync.
- Express API should enforce request validation (`zod`), rate limiting (`express-rate-limit`), CORS, security headers (`helmet`), and structured error responses.

### 6.3 Privacy & Security
- All API traffic over HTTPS/TLS.
- Passwords hashed with `bcryptjs` (cost factor >= 12); JWT signing secrets stored strictly in backend environment variables.
- Voice clips are processed in memory and discarded immediately after Gemini inference—never persisted to disk or cloud buckets.

---

## 7. Technical Stack & Repository Structure

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Mobile App** | React Native + Expo (TypeScript, Expo Router) | Fast cross-platform Android & iOS development with native audio & haptics. |
| **Client State & Networking** | TanStack Query + Axios/Fetch + Zustand | Clean server-state caching, optimistic UI, auth interceptors, and theme state. |
| **Audio & Haptics** | `expo-audio` + `expo-haptics` | Low-latency AAC/m4a hold-to-talk recording with tactile feedback. |
| **Secure Storage** | `expo-secure-store` | Encrypted JWT storage on iOS Keychain / Android Keystore. |
| **Notifications** | `expo-notifications` | Local scheduled daily evening reminder. |
| **Charts** | `react-native-gifted-charts` or `victory-native` | Clean donut & bar charts for Overview tab. |
| **Backend API** | Node.js + Express 5 + TypeScript | Full control over auth, business logic, SQL aggregations, and Gemini orchestration. |
| **ORM / DB Driver** | Prisma ORM v7 (`@prisma/client`, `@prisma/adapter-pg`, `pg`) -> Supabase PostgreSQL | Type-safe queries, declarative schema & migrations (`prisma.config.ts`), Supabase Transaction/Session pooler support. |
| **Validation & Security** | `zod`, `bcryptjs`, `jsonwebtoken`, `helmet`, `multer` | Strict schema validation, secure basic JWT auth, in-memory audio uploads. |
| **AI / Multimodal** | Google Gemini 2.5 Flash (`@google/genai`) | Native text + audio understanding, structured JSON outputs, strong ID/EN support. |

### Repository Layout
```text
money-track/
├── AGENTS.md
├── docs/
│   └── PRD.md
├── backend/                      # Express 5 + TypeScript + Prisma v7 Backend
│   ├── prisma/
│   │   ├── schema.prisma         # User, ChatSession, ChatMessage, Transaction + Enums
│   │   └── migrations/
│   ├── prisma.config.ts          # Prisma CLI datasource config (DIRECT_URL)
│   ├── src/
│   │   ├── config/               # env validation, gemini client
│   │   ├── db/
│   │   │   └── prisma.ts         # PrismaClient singleton with @prisma/adapter-pg (DATABASE_URL)
│   │   ├── generated/prisma/     # Generated Prisma Client (gitignored)
│   │   ├── middleware/           # JWT auth, zod validator, error handler, multer
│   │   ├── routes/               # auth, chat-sessions, chat-messages, transactions, overview, export
│   │   ├── services/             # ai-parser, finance-query-engine, auth-service, csv-exporter
│   │   └── index.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
└── frontend/                     # React Native + Expo App
    ├── app/                      # Expo Router screens: (auth), (tabs), modals
    ├── src/
    │   ├── api/                  # Typed HTTP client + JWT refresh interceptor
    │   ├── components/           # Chat bubbles, transaction cards, voice recorder bar, charts
    │   ├── hooks/                # TanStack Query hooks, voice recorder hook
    │   ├── store/                # Auth & Theme Zustand stores
    │   └── utils/                # IDR formatter, category metadata, date helpers
    └── package.json
```

---

## 8. Phased Implementation Roadmap

### Phase 1: Backend Foundation, Prisma Schema, Auth & Core Ledger API
- Set up `backend/` (Express 5 + TypeScript + Prisma ORM v7 + Supabase PostgreSQL) and `frontend/` (Expo + TypeScript).
- Apply initial Prisma migration (`users`, `chat_sessions`, `chat_messages`, `transactions`, and enums).
- Implement Basic JWT Auth (`register`, `login`, `refresh`, `me`, `change-password`).
- Build CRUD REST endpoints for `ChatSession` and `Transaction`.
- Build Mobile Auth screens and Transactions tab with manual `+` add/edit/delete.

### Phase 2: AI Chat & Voice Engine (Core Money Tracking)
- Integrate Gemini 2.5 Flash in Express (`POST /api/chat/sessions/:sessionId/messages` for text + multipart audio, `POST /api/chat/transcribe` for transcribe-to-text).
- Implement strict server-side Zod validation against `TransactionCategory` and transactional PostgreSQL commits for single/multi-item logging, backdating, and conversational follow-up edits/deletes.
- Build Mobile Chat tab (default launch screen) with session switching, rich editable transaction cards, and instant TanStack Query cache invalidation.
- Implement WhatsApp-style hold-to-talk voice recorder (hold, slide-to-cancel, slide-to-lock, haptics, waveform) + tap-to-transcribe mode.

### Phase 3: Monthly Summary Dashboard & Conversational Q&A
- Implement `GET /api/overview?month=YYYY-MM` aggregations (monthly income, monthly expense, net cashflow, category breakdown).
- Build Mobile Overview tab: Monthly Summary (with privacy mask & month switcher) and Category breakdown chart.
- Wire `QUERY_FINANCES` intent in Express to deterministic Prisma aggregation queries and render Q&A summary cards inside Chat.

### Phase 4: Export, Reminders & Everyday Polish
- Implement `GET /api/export/csv` on Express and native Share Sheet download on mobile.
- Add daily evening local reminder notification, Light/Dark/System theme polish, network-loss error/retry polish, and end-to-end QA on real Android & iOS devices.
- Deploy Express API (e.g., Railway, Render, Fly.io, or VPS) connected to Supabase PostgreSQL.

### v2 Backlog (Post-MVP)
- Multi-wallet / account management (`wallets` table, per-wallet balances, aliases, default wallet, and `TRANSFER` transactions).
- Custom user-defined categories table (extending beyond the v1 `TransactionCategory` enum).
- Monthly category budgets (`budgets` table) with 80% warning and 100% over-budget badges.
- Receipt, QRIS, and e-wallet screenshot parsing in chat (multimodal image input via Gemini Flash).
- Home screen / lock screen quick-voice widget or OS shortcut.
- Recurring transactions / subscription reminders.
- Optional biometric (Face ID / Fingerprint) app lock.

---

## 9. Acceptance Criteria & Edge Cases (v1)

| # | Scenario | User Input / Action | Expected Behavior |
| :- | :--- | :--- | :--- |
| 1 | **Basic English Expense** | *"i have spent 7500 idr for eat chicken"* | Express parses via Gemini & saves `EXPENSE` `Rp 7.500`, Category `FOODS_DRINKS`, Note `"Eat chicken"`, `occurredAt = now`. App renders editable card. |
| 2 | **Bilingual Code-Switch + Multi-Item** | *"tadi beli kopi 25rb terus parkir 5k"* | Saves 2 `EXPENSE` rows in one Prisma transaction: `Rp 25.000` (`FOODS_DRINKS`) and `Rp 5.000` (`TRANSPORT`). Renders 2 cards in one assistant turn. |
| 3 | **Income Logging** | *"gajian 10jt hari ini"* | Saves 1 `INCOME` `Rp 10.000.000` (`SALARY`, `"Gajian"`). Monthly Income & Net Cashflow update immediately. |
| 4 | **Backdated Entry** | *"kemarin bayar listrik 350rb"* | Saves `EXPENSE` `Rp 350.000` (`BILLS_UTILITIES`) with `occurredAt` set to yesterday's date in user's timezone. |
| 5 | **Conversational Amendment** | User sends *"actually 17500"* or *"masuk transport aja"* right after logging | Backend updates `amount` or `category` of the last transaction in the active `ChatSession`; app updates the card & confirms in 1 line. |
| 6 | **Missing Amount Ambiguity** | *"just ate bakso"* | Backend does **not** save a `Rp 0` record; replies concisely *"How much was the bakso?"* and saves once user replies *"15k"*. |
| 7 | **Financial Q&A** | *"how much did I spend on food this week?"* | AI outputs `QUERY_FINANCES` filter -> Express runs exact Postgres `SUM` query on `FOODS_DRINKS` -> displays accurate IDR total without hallucination. |
| 8 | **Chat Session Management** | User creates a new chat session or deletes an old session | Messages stay cleanly isolated per `ChatSession`; deleting a session keeps logged `Transaction` records intact (`source_message_id = NULL`). |
| 9 | **No Internet Connection** | User sends text or voice while offline | App detects failure cleanly, shows non-destructive error state with a one-tap **Retry** button (preserves typed draft text). |
| 10 | **Slide-to-Cancel Voice** | Hold mic, speak 3s, slide left | Recording discarded cleanly on device; no message created and no API request sent. |
