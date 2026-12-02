<design-context>
---
version: 1.1.0
name: CatatDuit Design System
description: "Quiet Financial Precision: a calm, Swiss-minimalist, chat-first mobile design system for bilingual Indonesian-English personal finance tracking. Built on a crisp monochrome surface ladder (off-white light / OLED charcoal dark), Geist + Geist Mono typography with mandatory tabular figures for IDR amounts, a single locked Signal Emerald accent, strict 4-token corner radii, and native 44px thumb-zone ergonomics."
platform: "Cross-platform Mobile (iOS & Android via React Native + Expo) and Web Preview"
mockupSource: "docs/mockups/catat-duit-mockup.html"

colors:
  light:
    canvas: "#f8f8f9"
    surface: "#fdfdfe"
    surface-inset: "#f1f1f4"
    surface-hover: "#eaeaee"
    surface-frosted: "rgba(248, 248, 249, 0.84)"
    ink-primary: "#141416"
    ink-secondary: "#52525b"
    ink-muted: "#666670"
    ink-placeholder: "#6b6b75"
    on-primary: "#fafafb"
    border-subtle: "rgba(20, 20, 22, 0.08)"
    border-strong: "rgba(20, 20, 22, 0.16)"
    accent: "#087f5b"
    accent-deep: "#06694b"
    accent-soft: "rgba(8, 127, 91, 0.10)"
    accent-border: "rgba(8, 127, 91, 0.24)"
    on-accent: "#fafafb"
    danger: "#c92a2a"
    danger-soft: "rgba(201, 42, 42, 0.09)"
    danger-border: "rgba(201, 42, 42, 0.24)"
    toast-action: "#4ade80"
  dark:
    canvas: "#0c0c0e"
    surface: "#151518"
    surface-inset: "#1d1d21"
    surface-hover: "#25252b"
    surface-frosted: "rgba(12, 12, 14, 0.82)"
    ink-primary: "#f4f4f6"
    ink-secondary: "#a1a1aa"
    ink-muted: "#8f8f9b"
    ink-placeholder: "#8a8a96"
    on-primary: "#111113"
    border-subtle: "rgba(255, 255, 255, 0.09)"
    border-strong: "rgba(255, 255, 255, 0.18)"
    accent: "#22c58b"
    accent-deep: "#34d399"
    accent-soft: "rgba(34, 197, 139, 0.14)"
    accent-border: "rgba(34, 197, 139, 0.30)"
    on-accent: "#111113"
    danger: "#f87171"
    danger-soft: "rgba(248, 113, 113, 0.14)"
    danger-border: "rgba(248, 113, 113, 0.30)"
    toast-action: "#08744f"

typography:
  balance-hero:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.96px
    fontVariantNumeric: "tabular-nums"
  screen-title:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.84px
  summary-total:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.78px
    fontVariantNumeric: "tabular-nums"
  heading-md:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.66px
  nav-title:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.32px
  body-md:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  body-md-strong:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: -0.22px
  amount-row:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.3px
    fontVariantNumeric: "tabular-nums"
  body-sm:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  label:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: 0
  caption:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0
  meta-mono:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 11.5px
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: 0
  badge-micro:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
    fontSize: 10.5px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0

rounded:
  control: 10px
  card: 14px
  sheet: 20px
  pill: 9999px

spacing:
  unit: 4px
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 32px
  touch-min: 44px

motion:
  duration-fast: 140ms
  duration-base: 220ms
  duration-slow: 360ms
  easing: "cubic-bezier(0.16, 1, 0.3, 1)"
  press-scale: 0.97

shadows:
  card-light: "0 0 0 1px rgba(20, 20, 22, 0.08), 0 1px 2px rgba(20, 20, 22, 0.04)"
  float-light: "0 0 0 1px rgba(20, 20, 22, 0.08), 0 6px 18px -4px rgba(20, 20, 22, 0.09), 0 2px 6px -1px rgba(20, 20, 22, 0.04)"
  card-dark: "0 0 0 1px rgba(255, 255, 255, 0.09), 0 1px 2px rgba(0, 0, 0, 0.25)"
  float-dark: "0 0 0 1px rgba(255, 255, 255, 0.09), 0 10px 28px -6px rgba(0, 0, 0, 0.48)"

icons:
  library-web: "@phosphor-icons/web"
  library-native: "phosphor-react-native"
  default-weight: "regular"
  active-weight: "fill"
  sizes:
    micro: 12px
    inline: 16px
    control: 18px
    header: 20px
    empty-state: 26px

components:
  button-primary:
    backgroundColor: "{colors.ink-primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md-strong}"
    rounded: "{rounded.pill}"
    height: 48px
    padding: "0 20px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    border: "1px solid {colors.border-strong}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.pill}"
    height: 46px
    padding: "0 20px"
  icon-button-44:
    backgroundColor: "transparent"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.pill}"
    size: 44px
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    border: "1px solid {colors.border-strong}"
    typography: "{typography.body-md}"
    rounded: "{rounded.control}"
    height: 46px
    padding: "0 12px"
  wallet-switcher-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.pill}"
    height: 36px
    padding: "0 12px"
  transaction-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "13px 14px"
  qa-summary-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: 15px
  wallet-item-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "15px 14px"
  session-row-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "12px 13px"
  composer-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.pill}"
    minHeight: 48px
    padding: "4px 5px 4px 16px"
  bottom-sheet:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-primary}"
    roundedTop: "{rounded.sheet}"
    padding: "12px 20px 30px"
  toast-bar:
    backgroundColor: "{colors.ink-primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.card}"
    padding: "11px 14px"
  cashflow-summary-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "13px 14px"
  date-trigger-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.control}"
    height: 40px
    padding: "0 11px"
  category-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.control}"
    minHeight: 62px
    padding: "10px 6px"
---

## 1. Overview & Design Philosophy

**CatatDuit** is a chat-first, voice-capable AI personal finance mobile app designed for fast daily Indonesian Rupiah (IDR) logging. Its visual language is **Quiet Financial Precision**: a calm, high-contrast monochrome chassis where conversation and exact monetary numbers take center stage while interface chrome recedes into the background.

### Architectural Lineage (Synthesized Reference DNA)
Rather than blending conflicting brand aesthetics, CatatDuit extracts one focused strength from each reference system and unifies them under strict lock rules:
- **Vercel (Geist & Surface Ladder):** Geometric `Geist` + `Geist Mono` pairing, display weight ceiling at `600` (never screaming `700`/`800`), negative display tracking, off-white/OLED charcoal surface steps, and whisper-soft hairline elevation.
- **OpenAI & Anthropic (Conversational Focus & Snappy Motion):** Full-width, un-bubbled assistant replies so structured transaction cards and Q&A breakdowns breathe cleanly without narrow bubble crowding, paired with fast `140-220ms` ease-out timing (`cubic-bezier(0.16, 1, 0.3, 1)`).
- **Stripe (Financial Typography Precision):** Mandatory tabular figures (`tabular-nums`) on every balance, transaction amount, and timer; calm neutral-ink expenses paired with high-clarity positive income signaling.
- **Apple (Mobile Ergonomics & Frosted Chrome):** Strict `44x44px` minimum touch targets, tactile `scale(0.97)` press response, thumb-zone primary composer, and translucent frosted sticky headers (`expo-glass-effect` natively, backdrop-blur fallback on web).
- **Notion (Sober Structured Lists):** Clean rectangular-soft cards (`14px`), scannable grouped timelines for chat sessions, and zero visual circus.

### Explicit Refusals (What CatatDuit Deliberately Leaves Out)
- **No pure `#000000` or pure `#ffffff` backgrounds/inks:** Always step into off-white (`#f8f8f9` / `#fdfdfe`) and near-black charcoal (`#141416` / `#0c0c0e`) to preserve depth and reduce OLED halation.
- **No AI-purple gradients, glowing neon cards, or decorative credit-card mockups:** Financial clarity beats decorative gimmicks.
- **No generic spinning loaders:** Startup and sync transitions use contextual step copy, a `2px` hairline progress indicator, and ghost ledger skeletons.
- **No aggressive red on every expense:** Expenses represent normal daily activity and render in primary ink with a minus prefix (`-Rp 28.000`). Red is reserved strictly for destructive errors, form validation, and active live voice recording.
- **No em-dashes (U+2014) or en-dashes (U+2013) anywhere in UI copy.**

---

## 2. Color System (Dual-Mode Light & Dark)

CatatDuit is dual-mode by default and respects the device setting (`System` / `Light` / `Dark`). Visual hierarchy and contrast parity are locked across both modes.

### Surface Ladder
| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas** | `#f8f8f9` | `#0c0c0e` | Default screen background and bottom sheet base |
| **Surface** | `#fdfdfe` | `#151518` | Elevated cards (transaction, wallet, session, Q&A, inputs, composer pill) |
| **Surface Inset** | `#f1f1f4` | `#1d1d21` | Search fields, icon badge wells, secondary chips, hover fills |
| **Surface Hover / Pressed** | `#eaeaee` | `#25252b` | Active row fill and subtle pressed surface shift |
| **Surface Frosted** | `rgba(248, 248, 249, 0.84)` | `rgba(12, 12, 14, 0.82)` | Sticky top header and bottom composer dock |

### Text & Ink Hierarchy
| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| **Ink Primary** | `#141416` | `#f4f4f6` | Headlines, body text, expense amounts, primary CTA fill, user chat bubble fill |
| **Ink Secondary** | `#52525b` | `#a1a1aa` | Subtitles, secondary descriptions, inactive filter pills, wallet tags |
| **Ink Muted** | `#666670` | `#8f8f9b` | Timestamps, section dividers, helper text, character counters |
| **Ink Placeholder** | `#6b6b75` | `#8a8a96` | Text input and search placeholders |
| **On Primary** | `#fafafb` | `#111113` | Text/icons atop `ink-primary` (buttons, user chat bubbles, toasts) |

### Hairlines & Borders
| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| **Border Subtle** | `rgba(20, 20, 22, 0.08)` | `rgba(255, 255, 255, 0.09)` | Card outlines, sticky bar dividers, internal card footers |
| **Border Strong** | `rgba(20, 20, 22, 0.16)` | `rgba(255, 255, 255, 0.18)` | Form input borders, secondary pill button outlines, sheet grabber |

### Single Locked Brand Accent: Signal Emerald
**Color Consistency Lock:** Signal Emerald is the ONLY brand accent color across the entire product. Never introduce a second brand accent (such as purple, indigo, or orange) on buttons, links, or selection highlights.

| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| **Accent** | `#087f5b` | `#22c58b` | Income amounts (`+Rp`), inline links, active wallet/session ring, toggle switches, focus ring, progress bar, Q&A proportion bar |
| **Accent Deep** | `#06694b` | `#34d399` | Pressed/hover link state and emphasized emerald text |
| **Accent Soft** | `rgba(8, 127, 91, 0.10)` | `rgba(34, 197, 139, 0.14)` | `Default` badge fill, income icon badge well, active wallet icon well, AI sparkle badge |
| **Accent Border** | `rgba(8, 127, 91, 0.24)` | `rgba(34, 197, 139, 0.30)` | Loading mark breathing halo, highlighted status outline |
| **On Accent** | `#fafafb` | `#111113` | Icon/text placed directly on solid `accent` (e.g., Voice Send circular CTA) |

### Semantic Status (Destructive, Error, Live Recording)
| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| **Danger** | `#c92a2a` | `#f87171` | Form validation errors, offline banner copy, delete hover/destructive confirmation, active voice recording dot & waveform |
| **Danger Soft** | `rgba(201, 42, 42, 0.09)` | `rgba(248, 113, 113, 0.14)` | Error input fill, offline banner background, delete button hover fill |
| **Danger Border** | `rgba(201, 42, 42, 0.24)` | `rgba(248, 113, 113, 0.30)` | Error banner bottom border, live recording composer border |

### Verified WCAG AA Contrast Matrix
Every foreground/background pair in both modes has been verified mathematically against WCAG 2.1 Level AA (`>= 4.5:1` for body text, `>= 3:1` for large text):
- Light `ink-primary` on `canvas`: **17.34:1** (AAA)
- Light `ink-secondary` on `canvas`: **7.28:1** (AAA)
- Light `ink-muted` on `canvas`: **5.35:1** (AA)
- Light `ink-placeholder` on `surface`: **5.18:1** (AA)
- Light `accent` (`#087f5b`) on `surface`: **4.92:1** (AA) / on `canvas`: **4.71:1** (AA)
- Light `danger` (`#c92a2a`) on `danger-soft`: **4.68:1** (AA)
- Dark `ink-primary` on `canvas`: **17.79:1** (AAA)
- Dark `ink-secondary` on `canvas`: **7.63:1** (AAA)
- Dark `ink-muted` on `surface`: **5.70:1** (AA)
- Dark `accent` (`#22c58b`) on `surface`: **8.18:1** (AAA)
- Dark `on-accent` (`#111113`) on `accent` (`#22c58b`): **8.47:1** (AAA)
- Dark `toast-action` (`#08744f`) on `ink-primary` (`#f4f4f6`): **5.28:1** (AA)

---

## 3. Typography

### Font Families
1. **Primary UI & Display:** `Geist` (`400 Regular`, `500 Medium`, `600 SemiBold`). Fallbacks: `-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`.
2. **Technical & Financial Metadata:** `Geist Mono` (`400 Regular`, `500 Medium`). Fallbacks: `ui-monospace, SFMono-Regular, Menlo, monospace`.

### Type Scale
| Token | Size | Weight | Line Height | Letter Spacing | Numeric / Feature | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `balance-hero` | `32px` | `600` | `1.10` | `-0.96px` (`-0.03em`) | `tabular-nums` | Combined total IDR balance on List Wallet |
| `screen-title` | `28px` | `600` | `1.15` | `-0.84px` (`-0.03em`) | default | Auth page titles ("Welcome back", "Create account") |
| `summary-total` | `26px` | `600` | `1.10` | `-0.78px` (`-0.03em`) | `tabular-nums` | Q&A summary card aggregate total |
| `heading-md` | `22px` | `600` | `1.20` | `-0.66px` (`-0.03em`) | default | Loading brand wordmark, empty-state hero title |
| `nav-title` | `16px` | `600` | `1.25` | `-0.32px` (`-0.02em`) | default | Sticky header titles, bottom sheet titles |
| `body-md` | `15px` | `400` | `1.45` | `0` | default | Chat messages, form inputs, primary reading copy |
| `body-md-strong` | `15px` | `600` | `1.40` | `-0.22px` | default | Primary buttons, wallet names, transaction notes |
| `amount-row` | `15px` | `600` | `1.30` | `-0.30px` (`-0.02em`) | `tabular-nums` | Transaction card amounts, wallet list balances |
| `body-sm` | `14px` | `400` | `1.45` | `0` | default | Secondary copy, search input, session titles |
| `label` | `13px` | `500` | `1.35` | `0` | default | Form labels above inputs, filter pills, breakdown rows |
| `caption` | `12px` | `400` | `1.40` | `0` | default | Helper text, inline errors, category/wallet subtitles |
| `meta-mono` | `11.5px` | `400` | `1.35` | `0` | `Geist Mono` | Timestamps (`10:14`), date ranges (`26 Nov - 2 Dec`), voice duration (`0:04`), character counters (`13/50`), currency prefix (`Rp`) |
| `badge-micro` | `10.5px` | `500` | `1.20` | `0` | default | `Default` wallet pill badge |

### Typographic Rules
- **Weight ceiling is `600`:** Never use `700` or `800`. Hierarchy comes from scale, tracking, and ink tone rather than heavy stroke weight.
- **Negative tracking on headings `>= 16px`:** Apply `-0.02em` to `-0.03em` on headings and financial hero totals.
- **Mandatory Tabular Numerals:** Every Rupiah value, countdown timer, and entry count MUST enable `font-variant-numeric: tabular-nums` (CSS) / `fontVariant: ['tabular-nums']` (React Native).
- **Sentence case everywhere:** Never set titles or eyebrows in all-caps with wide letter-spacing.
- **No serif faces:** Keep the entire product strictly geometric sans + monospace.

---

## 4. Layout, Spacing & Mobile Ergonomics

### Spacing Scale (4px Base Grid)
All margins, paddings, and stack gaps snap strictly to multiples of `4px`:
- `xxs: 4px` (tight icon-to-label gap, inline micro spacing)
- `xs: 8px` (gap between stacked cards, form label-to-input gap, horizontal chip gap)
- `sm: 12px` (header horizontal padding, input internal padding, card icon-to-text gap)
- `md: 16px` (standard mobile screen horizontal gutter, form field stack gap)
- `lg: 20px` (section spacing inside Wallets and Add Wallet, bottom sheet horizontal padding)
- `xl: 24px` (Auth screen horizontal padding, chat stream bottom breathing room)
- `xxl: 32px` (empty-state vertical padding, generous top offsets)

### Mobile Viewport & Thumb Ergonomics
- **Logical Reference Viewport:** `393 x 852px` (iPhone 16 Pro baseline), fluidly adapting across `360px` to `430px` phone widths and constraining cleanly on tablet/web.
- **Touch Target Floor:** Every interactive icon button (`icon-button-44`), switch row, and primary CTA MUST have at least a `44 x 44px` hit target (use `hitSlop` in React Native when compact inline micro-buttons like `Edit` / `Delete` sit at `28px` visual height).
- **Sticky Header Height:** `54px` below the OS safe-area inset (`top`).
- **Thumb-Zone Anchoring:** Primary daily actions live at the bottom of the viewport:
  - Home Chat: Composer bar + Mic/Send trigger pinned directly above the bottom safe-area inset.
  - List Wallet, Add Wallet, Transactions, & Add Transaction: Primary pill CTA (`Add wallet`, `Create wallet`, `Add transaction`, `Save transaction`) anchored in a clean bottom action bar (`12px` top padding + bottom safe-area inset).
  - Chat Session List: Account summary and Log out pinned cleanly to the bottom footer.

---

## 5. Elevation, Depth & Frosted Surfaces

CatatDuit avoids heavy, muddy drop shadows. Depth is communicated through three restrained mechanisms:

| Level | Name | Implementation | Usage |
| :--- | :--- | :--- | :--- |
| **0** | Flat Canvas | Background color only (`canvas`) | Screen roots, un-bubbled assistant replies, auth forms |
| **1** | Hairline Card | `1px` `border-subtle` + whisper drop (`0 1px 2px`) | Transaction cards, wallet rows, session rows, Q&A cards, composer pill, wallet switcher |
| **2** | Floating Chrome | `1px` `border-subtle` + soft lift (`0 6px 18px -4px`) | Bottom sheets, in-app Undo toast, loading brand mark container |
| **3** | Frosted Bar | Native `expo-glass-effect` / `BlurView` (`intensity: 40-60`), or CSS `backdrop-filter: blur(20px) saturate(180%)` on `surface-frosted` | Sticky top header bars and bottom chat composer dock |

**Reduced Transparency Fallback:** Whenever OS `prefers-reduced-transparency` / Reduce Transparency is enabled, frosted bars degrade cleanly to opaque `canvas` with a crisp `1px` `border-subtle` divider.

---

## 6. Shapes (Shape Consistency Lock)

Every interactive control, card, and container MUST use one of exactly four documented radius tokens. No arbitrary intermediate radii are allowed.

| Token | Value | Assigned Components |
| :--- | :--- | :--- |
| `rounded.control` | `10px` | Text inputs, search bar, date trigger button, wallet type selector tiles, wallet select chips, category selector tiles, segmented control buttons, icon wells (`tx-cat-icon`, `wallet-type-badge`, `ai-badge-icon`), compact inline action buttons (`Edit`, `Delete`, session delete) |
| `rounded.card` | `14px` | Transaction cards, Q&A summary cards, cashflow summary card, segmented control tracks (`ledger-type-strip`, `tx-type-toggle`), wallet list cards, live wallet preview card, session rows, default toggle card, toast bar |
| `rounded.sheet` | `20px` | Slide-up bottom sheets (Edit transaction, Filter & Date Range; top corners `20px 20px 0 0`), loading screen brand mark container |
| `rounded.pill` | `9999px` | Primary & secondary CTA buttons, circular icon buttons (`44px` / `40px`), wallet switcher pill, composer pill, filter chips, active removable filter chips, starter prompt chips, amount preset chips, `Default` badge, iOS switch track |

*Exception:* User chat message bubbles use asymmetric conversational corners (`18px 18px 6px 18px`) to signal right-aligned outgoing authorship visually without adding decorative tails.

---

## 7. Motion & Haptics

Motion is strictly motivated: every transition communicates hierarchy, state change, or tactile confirmation. Never animate static informational surfaces infinitely.

### Timing & Easing
- **Fast (`140ms`):** Tactile press scale, border/focus shifts, modal backdrop fade, toast entry.
- **Base (`220ms`):** Screen view transition (`translateY(6px) -> 0` + `opacity 0 -> 1`), bottom sheet slide-up, iOS toggle thumb travel, password strength segments.
- **Slow (`360ms`):** Loading screen hairline progress fill.
- **Easing Curve:** `cubic-bezier(0.16, 1, 0.3, 1)` (fast early response, crisp zero-bounce settle). In `react-native-reanimated`, map to `Easing.bezier(0.16, 1, 0.3, 1)` or tightly damped spring `{ damping: 22, stiffness: 260, mass: 0.9 }`.

### Tactile Feedback & Haptics (Native Mobile)
- **Visual Press State:** Every tappable button/card scales gently to `0.97` while pressed (`140ms`).
- **Haptic Mapping (`expo-haptics`):**
  - `ImpactFeedbackStyle.Light`: Filter chip switch, starter chip tap, privacy mask toggle, amount preset chip.
  - `ImpactFeedbackStyle.Medium`: Hold-to-talk voice recording start, voice slide-to-cancel, wallet selection switch.
  - `NotificationFeedbackType.Success`: Transaction auto-saved, wallet created, transaction updated.
  - `NotificationFeedbackType.Warning`: Inline form validation error, offline send failure.

### Reduced Motion Compliance
When `prefers-reduced-motion: reduce` (Web) or `AccessibilityInfo.isReduceMotionEnabled()` (React Native) is active, disable entry slides, skeleton shimmer loops, and halo breathing pulses; degrade to instant opacity swaps.

---

## 8. Icons & Brand Mark

### Icon System
- **Icon Family:** **Phosphor Icons** exclusively (`phosphor-react-native` in Expo, `@phosphor-icons/web` in HTML prototypes). Never mix Lucide, Material Icons, or hand-drawn SVG icon paths into the same tree.
- **Weight Discipline:** Use `regular` weight for all chrome, form icons, navigation, and categories. Reserve `fill` weight strictly for active semantic indicators (`sparkle` AI badge, live `microphone` badge, status bar Wi-Fi).
- **Canonical Domain Icon Map:**
  - Wallets: `bank` (`BANK`), `device-mobile` (`E_WALLET`), `money` (`CASH`), `squares-four` (`OTHER`), `wallet` (general)
  - Categories (Expense): `coffee` / `fork-knife` (`FOODS_DRINKS`), `shopping-cart` (`GROCERIES`), `car` (`TRANSPORT`), `lightning` (`BILLS_UTILITIES`), `shopping-bag` (`SHOPPING`), `heartbeat` (`HEALTH`), `film-slate` (`ENTERTAINMENT`), `repeat` (`SUBSCRIPTIONS`), `receipt` (`OTHER_EXPENSE`)
  - Categories (Income): `briefcase` (`SALARY`), `laptop` (`FREELANCE`), `gift` (`BONUS_GIFT`), `arrow-counter-clockwise` (`REFUND`), `coins` (`OTHER_INCOME`)
  - Actions: `sidebar-simple` (Sessions), `note-pencil` (New Chat), `receipt` (Transactions Ledger), `sliders-horizontal` (Filter Sheet), `calendar-blank` (Date Range), `funnel-simple` (Empty Filter State), `arrow-up-right` / `arrow-down-left` (Expense / Income Type), `microphone` (Voice), `arrow-up` (Send), `stop` (Stop Streaming), `pencil-simple` (Edit), `trash` (Delete), `eye` / `eye-slash` (Privacy Mask)

### CatatDuit Geometric Brand Mark
A minimal `28x28` rounded-square monogram (`rx="8"`) filled with `ink-primary`:
- Open geometric `C` arc stroked in `on-primary` (`strokeWidth: 2.3`, round caps).
- Horizontal precision ledger dash inside the `C` opening stroked in locked `accent` (`#087f5b` light / `#22c58b` dark).
- Renders cleanly at `26px` (chrome), `28px` (auth header), `36px` (loading ring), and `38px` (chat empty state).

---

## 9. Component Specifications

### 9.1 Buttons & Interactive Controls
- **`button-primary`:** Full-width pill (`9999px`), height `48px`, `ink-primary` background, `on-primary` text (`15px / 600`), single-line label (max 3 words, never wraps).
- **`button-secondary`:** Full-width pill (`9999px`), height `46px`, `surface` background, `1px solid border-strong`, `ink-primary` text (`14px / 500`). Used for Face ID / secondary actions.
- **`icon-button-44`:** `44 x 44px` circular hit target, `20px` Phosphor icon, `surface-inset` hover/press fill.
- **`btn-text-link`:** Inline emerald text link (`accent` -> `accent-deep` on press), `13.5px / 500`, zero underline clutter.

### 9.2 Form Input Stack
- **Structure (Non-Negotiable):**
  1. `field-label-row` ABOVE input (`label` on left, optional `meta-mono` counter or `Forgot password?` link on right). Never use placeholder text as a substitute for a visible label.
  2. `input-shell` (`height: 46px`, `rounded.control` `10px`, `surface` background, `1px solid border-strong`, `12px` horizontal padding, optional leading icon `17px` and trailing `34x34px` eye toggle).
  3. Focus state switches border to `ink-primary` with soft emerald focus ring (`rgba(8, 127, 91, 0.14)`).
  4. Error state switches border to `danger`, background to `danger-soft`, and renders inline `field-error` (`warning-circle` icon + clear single-sentence message) BELOW the input.
  5. Helper text (`12px`, `ink-muted`) sits BELOW the input when no error is active.

### 9.3 Chat Stream Components
- **User Bubble:** Right-aligned, `max-width: 82%`, `ink-primary` fill, `on-primary` text (`14.5px`), padding `11px 14px`, corners `18px 18px 6px 18px`. When `inputMode === VOICE`, displays a compact translucent pill above the transcript containing filled mic icon + 5-bar waveform + `meta-mono` duration (`0:04`).
- **Assistant Reply:** Full-width (`100%`), zero bubble enclosure. Starts with a compact `24x24px` `accent-soft` sparkle badge (`rounded.control`) inline beside a concise 1-sentence confirmation (`14.5px`, `ink-primary`), followed directly by stacked cards (`gap: 8px`).
- **Inline Transaction Ledger Card (`transaction-card`):**
  - Surface card (`14px` radius, Level 1 hairline elevation, `13px 14px` padding).
  - Top row: `36x36px` category icon well (`surface-inset` for Expense, `accent-soft` + `accent` icon for Income) + note (`14.5px / 500`) + category & `meta-mono` time (`12px`, `ink-muted`) + right-aligned `amount-row` (`tabular-nums`, `-Rp` in `ink-primary` for Expense, `+Rp` in `accent` for Income).
  - Footer row (`border-top: 1px solid border-subtle`, `8px` top padding): left wallet pill tag (`surface-inset`, wallet type icon + name), right inline micro-actions (`Edit` and `Delete` with Phosphor icons). Soft-deleted state dims card to `opacity: 0.48` and replaces buttons with `Deleted` label.
- **Conversational Q&A Summary Card (`qa-summary-card`):**
  - Surface card (`14px` radius, `15px` padding).
  - Header: metric label (`12.5px / 500`, `ink-secondary`) + date range (`11px`, `Geist Mono`, `ink-muted`).
  - Hero total: `summary-total` (`26px / 600`, `tabular-nums`).
  - Breakdown rows (`border-top: 1px solid border-subtle`): label + entry count + right-aligned `tabular-nums` IDR subtotal, underscored by a minimal `2px` trackless emerald proportion hairline (never thick filled gray dashboard progress tracks).
- **Composer Dock & Live Voice Capture Bar:**
  - Sticky frosted dock at bottom (`10px 12px` + bottom safe area).
  - Default pill (`48px` min-height, `9999px` radius): single/auto-expanding text input + dynamic `40x40px` right circular button (`microphone` when input is empty, `arrow-up` when text is non-empty).
  - Active Voice Bar: swaps smoothly inside the same `48px` pill footprint with `danger-border` outline, pulsing `8px` crimson recording dot (real semantic state), `Geist Mono` elapsed timer (`0:03`), 6-bar live waveform, `Cancel` text button, and circular `accent` Send button (`on-accent` arrow-up icon).

### 9.4 Wallet & Session Components
- **Wallet Switcher Pill (Chat Header):** `36px` height pill, `surface` fill, Level 1 hairline shadow. Displays active wallet name (`13.5px / 600`) + `1px x 12px` vertical hairline separator + `tabular-nums` IDR balance (`12.5px`, `ink-secondary`, respects privacy mask) + `13px` caret-down.
- **Wallet Item Card (`wallet-item-card`):** Full-width tappable card (`14px` radius, `15px 14px` padding). Left: `40x40px` wallet type icon well + wallet name (`15px / 600`) + optional `Default` soft emerald badge + type & chat count subtitle. Right: `tabular-nums` balance + `caret-right`. Active chat wallet receives `1.5px solid accent` ring and `accent-soft` icon well.
- **Wallet Type Selector Grid:** 2x2 CSS Grid (`gap: 8px`) of `52px` tall `rounded.control` (`10px`) tiles for `Bank`, `E-Wallet`, `Cash`, `Other`. Selected tile highlights with `ink-primary` border + `accent` icon.
- **Session Row Card (`session-row-card`):** `14px` radius card grouped under plain timeline headers (`Today`, `Yesterday`, `Earlier This Week`). Shows session title (`14.5px / 500`), wallet tag pill, entry count, `meta-mono` timestamp, and trailing `34x34px` `Delete` icon button.
- **Edit Bottom Sheet & Undo Toast:** Sheet slides up from bottom with `36x4px` grabber handle, `20px` top radius, `Note` + `Amount (IDR)` inputs, and `Save changes` pill CTA. Toast floats above the composer (`11px 14px`, `ink-primary` surface, `on-primary` text, high-contrast `Undo` action).

### 9.5 Traditional Ledger & Manual Entry Components
- **Ledger Controls Bar (`ledger-controls`):** Pinned below the sticky frosted header with a `1px solid border-subtle` divider. Row 1: horizontal scrollable wallet scope pills (`All wallets` + user wallets). Row 2: flexible `40px` `search-shell` (`Search notes or category...`) paired with a `40px` `date-trigger-button` (`calendar-blank` icon + active preset or short range label; shifts to `accent-soft` fill + `accent-border` + `accent` text when a date filter is active).
- **Cashflow Summary Card (`cashflow-summary-card`):** `14px` radius hairline card (`13px 14px` padding). Top row: active wallet scope (`12.5px / 500`, `ink-secondary`) and mono date range + entry count (`11px`, `Geist Mono`, `ink-muted`). Middle 2-column split separated by a `1px x 30px` hairline: `Expense` (`-Rp` in `ink-primary`, `15.5px / 600`, `tabular-nums`) and `Income` (`+Rp` in `accent`, `15.5px / 600`, `tabular-nums`). Bottom row (`border-top: 1px solid border-subtle`): `Net cashflow` with signed `tabular-nums` total (`accent` when `>= 0`, `ink-primary` when negative).
- **Ledger Type Strip & Removable Filter Chips:** 3-column segmented track (`14px` radius, `surface-inset`, `4px` padding) with `10px` radius segments for `All`, `Expense`, and `Income`. When Category or custom Date filters are active, display compact removable pills (`26px` height, `accent-soft`, `accent-border`, `x` icon) alongside a plain `Clear all` text button.
- **Filter & Date Range Bottom Sheet (`filter-sheet-panel`):** Slide-up `20px` top-radius sheet with:
  1. `Date range` preset pills (`Today`, `Last 7 days`, `This month`, `Last 30 days`, `All time`, `Custom`)
  2. 2-column labeled `From` and `To` date inputs (`44px` height, `10px` radius, `Geist Mono`, dark-mode native `color-scheme` support)
  3. Wrapping `Category` filter pills (scoped automatically when `Expense` or `Income` is selected)
  4. Split footer actions: `Reset` (`button-secondary`) + live-counted `Show N entries` (`button-primary`).
- **Manual Transaction Form (`tx-form-body`):**
  1. 2-column `tx-type-toggle` (`Expense` uses `surface` active fill; `Income` uses `accent-soft` + `accent-border` + `accent` text).
  2. `Amount (IDR)` hero input (`54px` height, `10px` radius, `Rp` mono prefix, `20px / 600` `tabular-nums`) + 4 context-aware quick-add presets (`+10rb`, `+25rb`, `+50rb`, `+100rb` for Expense; `+500rb`, `+1jt`, `+5jt`, `+10jt` for Income).
  3. Horizontal `Wallet` selector chips (`40px` height, `10px` radius) with right-aligned mono live balance (`Bal Rp 642.500`) above the row.
  4. 3-column `Category` tile grid (`10px` radius, `62px` min-height, `18px` Phosphor icon + `11.5px` label), swapping cleanly between the 9 Expense and 5 Income categories.
  5. `Note` text input (`0/200` mono counter) and 2-column `Date` & `Time` mono inputs.

---

## 10. Screen Blueprints (9 Core Flows)

1. **Loading Screen (`loading`):**
   - Centered CatatDuit monogram inside `72x72px` `rounded.sheet` card with subtle breathing emerald halo.
   - Wordmark (`22px / 600`), contextual sync status line (`Verifying secure session` -> `Syncing wallets` -> `Preparing your ledger`), `2px` emerald progress hairline, and bottom-anchored ghost ledger skeleton card (`opacity: 0.72`).
2. **Auth - Login (`login`):**
   - Left-aligned brand mark row, `Welcome back` (`28px / 600`), concise 1-line subtitle.
   - `Email` and `Password` fields (with show/hide toggle + `Forgot password?`), inline error state support, full-width `Log in` primary pill, subtle `or` divider, `Continue with Face ID` secondary pill, and pinned bottom `Create account` link.
3. **Auth - Register (`register`):**
   - Mirrors Login layout rhythm cleanly: `Create account` title, `Full name`, `Email`, `Password` with live 3-segment strength bar (`accent` fill), `Create account` primary pill, and bottom `Log in` link.
4. **Home - Chat (`chat`):**
   - Sticky frosted header: Left Sessions trigger (`sidebar-simple`), Center Active Wallet Switcher pill, Right New Chat button (`note-pencil`).
   - Optional top inline offline banner (`danger-soft`, `wifi-slash` icon, `No connection. Draft preserved.` + `Retry` pill) when disconnected.
   - Scrollable stream with date dividers, user text/voice bubbles, full-width assistant replies with editable transaction cards and Q&A summary cards, OR centered Empty State with brand mark and 4 tappable bilingual starter prompt chips.
   - Pinned bottom frosted Composer Dock (Text / Send / Hold-to-Talk Voice).
5. **List Wallet (`wallets`):**
   - Sticky header: Back (`arrow-left`), `Wallets`, Add (`plus`).
   - Combined Total Balance hero (`32px / 600`, `tabular-nums`) with right-aligned `Hide`/`Show` privacy mask toggle (`eye` / `eye-slash`) and active wallet count caption.
   - Quick entry row (`All transactions` card with `receipt` icon) linking straight to the traditional Transactions ledger.
   - Horizontal filter pills (`All`, `Bank`, `E-Wallet`, `Cash`), vertical wallet card stack (tap to switch active chat wallet), and pinned bottom `Add wallet` primary pill CTA.
6. **Add Wallet (`add-wallet`):**
   - Sticky header: Back (`arrow-left`), `Add wallet`.
   - Top live preview card mirroring `wallet-item-card` (updates in real time as form changes).
   - Fields matching `createWalletSchema`: `Wallet name` (with `0/50` mono counter), `Wallet type` 2x2 selector (`Bank`, `E-Wallet`, `Cash`, `Other`), `Initial balance` (`Rp` prefix + formatted integer input + 4 quick-add preset pills `+100rb`, `+500rb`, `+1jt`, `+5jt`), and `Set as default wallet` switch card.
   - Pinned bottom `Create wallet` primary pill CTA.
7. **Chat Session List (`sessions`):**
   - Sticky header: Back (`arrow-left`), `Chat Sessions`, New Session (`note-pencil`).
   - Search bar (`Search sessions...`) + horizontal scrollable Wallet Filter pills (`All wallets` + user wallets, matching `GET /api/chat/sessions?walletId=...`).
   - Timeline-grouped session rows (`Today`, `Yesterday`, `Earlier This Week`) with inline `Delete` + Undo toast reassuring `"Session deleted. Transactions remain saved."`.
   - Pinned bottom user account footer (`RP` monogram avatar, user name, email, and `Log out` icon button).
8. **Transactions (`transactions`):**
   - Sticky header: Back (`arrow-left`), `Transactions`, Filter Sheet trigger (`sliders-horizontal` with active `accent` dot indicator when filters are set).
   - Pinned `ledger-controls`: Wallet scope pills (`All wallets` + user wallets), search bar, and Date Range trigger pill.
   - Scrollable body: `cashflow-summary-card` (Expense / Income / Net cashflow), `All` / `Expense` / `Income` type strip, removable active filter chips, date-grouped `transaction-card` stacks with daily net subtotals (`meta-mono tabular`), inline `Edit` (opens prefilled manual form) and `Delete` (soft-delete dimmed state + Undo toast), and filter Empty State with `Reset filters` recovery.
   - Interactive `Filter & Date Range` slide-up bottom sheet (date presets, custom `From`/`To` dates, category pills).
   - Pinned bottom `Add transaction` primary pill CTA.
9. **Add / Edit Transaction (`add-transaction`):**
   - Sticky header: Back (`arrow-left`), `Add transaction` (or `Edit transaction` when editing from ledger).
   - Traditional form-based tracking flow: `Expense` / `Income` toggle, `Amount (IDR)` hero input + 4 quick presets, horizontal `Wallet` selector with live balance display, 3-column `Category` grid matching the selected type, `Note` (`0/200` counter), and 2-column `Date` & `Time` inputs with inline validation.
   - Pinned bottom `Save transaction` (or `Update transaction`) primary pill CTA that updates wallet balance and returns cleanly to `Transactions`.

---

## 11. Copy, Localization & Financial Formatting Rules

- **Whole-Integer IDR Formatting:** Always format currency with dot thousand separators and a single space after `Rp`: `Rp 7.500`, `Rp 642.500`, `Rp 14.850.000`. Never display `.00` decimals or floating-point artifacts.
- **Privacy Masking:** When masked, display `Rp •••••••` cleanly across both List Wallet and the Chat Header switcher pill.
- **Sign Semantics:** Prefix expenses with `-` (`-Rp 28.000`, `ink-primary`) and income with `+` (`+Rp 10.000.000`, `accent`).
- **One Verb Per Action (Mandatory):**
  - Auth: Always `Log in` / `Log out` / `Create account` (never mix `Sign in` / `Sign up` / `Register now`).
  - Destructive action: Always `Delete` (never mix `Remove` or `Trash`).
  - Wallet creation: Always `Add wallet` (entry trigger) and `Create wallet` (form submit).
  - Manual transaction entry: Always `Add transaction` (entry trigger), `Save transaction` (create submit), and `Update transaction` (edit submit).
  - Filter recovery: Always `Reset filters` (empty state button) and `Clear all` (inline active chip bar).
- **Concise Assistant Voice:** Assistant replies stay to 1 crisp sentence (`"Logged 2 expenses to GoPay."`) and never lecture or scold the user about spending habits.
- **Zero Em-Dashes:** Never use em-dash (U+2014) or en-dash (U+2013) anywhere in labels, ranges, or body copy. Use `-` (`26 Nov - 2 Dec`), `·` (max 1 per metadata line), or clean spacing.

---

## 12. Do's and Don'ts (Falsifiable Design Rules)

Every rule below has a binary pass/fail check before shipping any screen or component.

### Do
- **Lock Signal Emerald as the sole brand accent.** Test: Does any interactive link, badge, or focus highlight use a brand hue other than `#087f5b` (light) / `#22c58b` (dark)? Must be NO.
- **Enforce `tabular-nums` on every Rupiah figure and timer.** Test: Does any balance, amount, or audio timer omit `tabular-nums`? Must be NO.
- **Keep display/heading weights at `600` max.** Test: Does any style declare `fontWeight: 700` or `bold`? Must be NO.
- **Place form labels strictly above inputs.** Test: Does any input rely solely on placeholder text for its label? Must be NO.
- **Preserve `44x44px` minimum touch targets on every mobile button.** Test: Is any header, nav, or primary action touch region smaller than `44x44px`? Must be NO.
- **Keep assistant replies full-width and un-bubbled.** Test: Is an AI message wrapped in a narrow left-aligned chat bubble? Must be NO.
- **Support Light, Dark, Empty, Loading, and Error states on every flow.** Test: Does any screen lack a dark token mapping or inline error/empty state? Must be NO.

### Don't
- **Never use pure `#000000` or pure `#ffffff` on surfaces or text.** Test: Does `#000000` or `#ffffff` appear in any color token? Must be NO.
- **Never use arbitrary corner radii outside `[10, 14, 20, 9999]`** (except outgoing user chat bubbles `18 18 6 18`). Test: Does any card, button, or input use `6px`, `8px`, `12px`, or `16px`? Must be NO.
- **Never color everyday expenses in bright red.** Test: Is a normal `EXPENSE` transaction card amount colored `danger`? Must be NO.
- **Never hand-roll SVG icons or mix icon libraries.** Test: Are any UI icons outside Phosphor Icons? Must be NO.
- **Never ship em-dashes (U+2014), decorative status dots, or numbered eyebrows (`01 / Wallets`).** Test: Do any of those appear in visible UI copy? Must be NO.

---

## 13. React Native / Expo Implementation Guide

When implementing screens in `frontend/` (Expo 58 + Expo Router + React Native 0.88 + Reanimated 4):

1. **Centralize Tokens in `frontend/src/constants/theme.ts`:** Export `Colors.light`, `Colors.dark`, `Radius`, `Spacing`, and `Typography` directly matching the YAML frontmatter above, replacing the starter Expo template `#000000`/`#ffffff` defaults.
2. **Fonts via `expo-font`:** Bundle `Geist` (`400`, `500`, `600`) and `Geist Mono` (`400`, `500`) in `frontend/assets/fonts/` and load them in `frontend/src/app/_layout.tsx` while holding `expo-splash-screen` until loaded.
3. **Tabular Numerals in React Native:** Apply `fontVariant: ['tabular-nums']` in StyleSheet styles for every `Text` component rendering IDR balances, transaction amounts, or voice timers.
4. **Frosted Sticky Chrome:** Use `expo-glass-effect` (already installed in `frontend/package.json`) for iOS translucent headers and composer docks, with solid `Colors[scheme].canvas` + `border-subtle` fallback on Android or when Reduce Transparency is enabled.
5. **Icons:** Install `phosphor-react-native` and `react-native-svg` to mirror the exact 1:1 Phosphor glyph set used in the approved mockup (`weight="regular"` default, `weight="fill"` for active semantic glyphs).
6. **Animations & Gestures:** Implement button press scale (`0.97`), bottom sheets, and live voice hold/slide-to-cancel gestures on the UI thread via `react-native-reanimated` and `react-native-gesture-handler`, honoring `useReducedMotion()`.
7. **Reference Mockup:** Keep [docs/mockups/catat-duit-mockup.html](docs/mockups/catat-duit-mockup.html) as the visual golden reference when building and QA-testing each screen in Light and Dark mode.

</design-context>

Use the design system above for all UI you generate.
