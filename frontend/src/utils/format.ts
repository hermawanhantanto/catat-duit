const MAX_IDR_AMOUNT = 100_000_000_000;

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type WalletTypeValue = "CASH" | "BANK" | "E_WALLET" | "OTHER";
export type TimelineGroupLabel = "Today" | "Yesterday" | "Earlier This Week" | "Older";

export function FormatIdr(amount: number, masked = false): string {
  if (masked) {
    return "Rp •••••••";
  }

  const wholeRupiah = Math.abs(Math.round(amount));
  const formatted = wholeRupiah.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const signPrefix = amount < 0 ? "-" : "";

  return `${signPrefix}Rp ${formatted}`;
}

export function FormatDigitsWithDots(rawValue: string): string {
  const digitsOnly = rawValue.replace(/\D/g, "");
  if (digitsOnly.length === 0) {
    return "";
  }

  const parsedNumber = Math.min(Number.parseInt(digitsOnly, 10), MAX_IDR_AMOUNT);
  if (!Number.isFinite(parsedNumber) || parsedNumber <= 0) {
    return "";
  }

  return parsedNumber.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function ParseFormattedIdr(rawValue: string): number {
  const digitsOnly = rawValue.replace(/\D/g, "");
  if (digitsOnly.length === 0) {
    return 0;
  }

  const parsedNumber = Number.parseInt(digitsOnly, 10);
  if (!Number.isFinite(parsedNumber) || parsedNumber < 0) {
    return 0;
  }

  return Math.min(parsedNumber, MAX_IDR_AMOUNT);
}

function PadTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export function FormatLocalIsoDatetime(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = PadTwoDigits(date.getMonth() + 1);
  const day = PadTwoDigits(date.getDate());
  const hours = PadTwoDigits(date.getHours());
  const minutes = PadTwoDigits(date.getMinutes());
  const seconds = PadTwoDigits(date.getSeconds());

  const offsetMinutesTotal = -date.getTimezoneOffset();
  const offsetSign = offsetMinutesTotal >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutesTotal);
  const offsetHours = PadTwoDigits(Math.floor(absoluteOffset / 60));
  const offsetMinutes = PadTwoDigits(absoluteOffset % 60);

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${offsetSign}${offsetHours}:${offsetMinutes}`;
}

export function FormatMessageTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return `${PadTwoDigits(date.getHours())}:${PadTwoDigits(date.getMinutes())}`;
}

function GetStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function GetDayDifferenceFromToday(isoTimestamp: string): number {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return 999;
  }

  const todayStart = GetStartOfDay(new Date());
  const targetStart = GetStartOfDay(date);
  const diffMs = todayStart.getTime() - targetStart.getTime();
  return Math.floor(diffMs / 86_400_000);
}

export function FormatDateDivider(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "Today";
  }

  const dayDiff = GetDayDifferenceFromToday(isoTimestamp);
  const dayNumber = date.getDate();
  const monthName = SHORT_MONTHS[date.getMonth()] ?? "Jan";

  if (dayDiff === 0) {
    return `Today, ${dayNumber} ${monthName}`;
  }

  if (dayDiff === 1) {
    return `Yesterday, ${dayNumber} ${monthName}`;
  }

  return `${dayNumber} ${monthName} ${date.getFullYear()}`;
}

export function GetTimelineGroup(isoTimestamp: string): TimelineGroupLabel {
  const dayDiff = GetDayDifferenceFromToday(isoTimestamp);

  if (dayDiff <= 0) {
    return "Today";
  }

  if (dayDiff === 1) {
    return "Yesterday";
  }

  if (dayDiff <= 7) {
    return "Earlier This Week";
  }

  return "Older";
}

export function FormatRelativeUpdatedAt(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSeconds < 60) {
    return "Just now";
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  const dayDiff = GetDayDifferenceFromToday(isoTimestamp);
  if (dayDiff <= 0) {
    return `${diffHours}h ago`;
  }

  if (dayDiff === 1) {
    return "Yesterday";
  }

  const monthName = SHORT_MONTHS[date.getMonth()] ?? "Jan";
  return `${date.getDate()} ${monthName}`;
}

export function GetUserInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((segment) => segment.length > 0);

  if (parts.length === 0) {
    return "CD";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  const firstInitial = parts[0].charAt(0);
  const lastInitial = parts[parts.length - 1].charAt(0);
  return `${firstInitial}${lastInitial}`.toUpperCase();
}

export function FormatShortDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const monthName = SHORT_MONTHS[date.getMonth()] ?? "Jan";
  return `${date.getDate()} ${monthName}`;
}

export function FormatShortDateRange(
  dateFrom: string | null,
  dateTo: string | null,
): string | null {
  const startLabel = dateFrom ? FormatShortDate(dateFrom) : "";
  const endLabel = dateTo ? FormatShortDate(dateTo) : "";

  if (startLabel && endLabel) {
    return startLabel === endLabel ? startLabel : `${startLabel} - ${endLabel}`;
  }

  if (startLabel) {
    return `From ${startLabel}`;
  }

  if (endLabel) {
    return `Until ${endLabel}`;
  }

  return null;
}

export function GetWalletTypeLabel(type: WalletTypeValue): string {
  switch (type) {
    case "BANK":
      return "Bank";
    case "E_WALLET":
      return "E-Wallet";
    case "CASH":
      return "Cash";
    default:
      return "Other";
  }
}
