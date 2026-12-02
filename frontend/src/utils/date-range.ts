import { FormatLocalIsoDatetime } from "@/utils/format";

export type DateRangePreset = "TODAY" | "7D" | "MONTH" | "30D" | "ALL" | "CUSTOM";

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

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

function PadTwo(value: number): string {
  return String(value).padStart(2, "0");
}

export function FormatDateInputValue(date: Date = new Date()): string {
  return `${date.getFullYear()}-${PadTwo(date.getMonth() + 1)}-${PadTwo(date.getDate())}`;
}

export function FormatTimeInputValue(date: Date = new Date()): string {
  return `${PadTwo(date.getHours())}:${PadTwo(date.getMinutes())}`;
}

export function ParseDateInputValue(rawDate: string): Date | null {
  const match = DATE_PATTERN.exec(rawDate.trim());
  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

export function BuildLocalDayStartIso(rawDate: string): string | null {
  const parsed = ParseDateInputValue(rawDate);
  if (!parsed) {
    return null;
  }

  const start = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0);
  return FormatLocalIsoDatetime(start);
}

export function BuildLocalDayEndIso(rawDate: string): string | null {
  const parsed = ParseDateInputValue(rawDate);
  if (!parsed) {
    return null;
  }

  const end = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 23, 59, 59);
  return FormatLocalIsoDatetime(end);
}

export function BuildLocalOccurredAtIso(rawDate: string, rawTime: string): string | null {
  const parsedDate = ParseDateInputValue(rawDate);
  if (!parsedDate) {
    return null;
  }

  const timeMatch = TIME_PATTERN.exec(rawTime.trim());
  if (!timeMatch) {
    return null;
  }

  const hours = Number.parseInt(timeMatch[1], 10);
  const minutes = Number.parseInt(timeMatch[2], 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  const combined = new Date(
    parsedDate.getFullYear(),
    parsedDate.getMonth(),
    parsedDate.getDate(),
    hours,
    minutes,
    0,
  );
  return FormatLocalIsoDatetime(combined);
}

export function GetPresetDateBounds(
  preset: DateRangePreset,
  referenceDate: Date = new Date(),
): { readonly dateFrom: string; readonly dateTo: string } {
  const todayStr = FormatDateInputValue(referenceDate);

  if (preset === "TODAY") {
    return { dateFrom: todayStr, dateTo: todayStr };
  }

  if (preset === "7D") {
    const start = new Date(referenceDate);
    start.setDate(start.getDate() - 6);
    return { dateFrom: FormatDateInputValue(start), dateTo: todayStr };
  }

  if (preset === "MONTH") {
    const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
    return { dateFrom: FormatDateInputValue(start), dateTo: todayStr };
  }

  if (preset === "30D") {
    const start = new Date(referenceDate);
    start.setDate(start.getDate() - 29);
    return { dateFrom: FormatDateInputValue(start), dateTo: todayStr };
  }

  return { dateFrom: "", dateTo: "" };
}

export function FormatDateKeyShort(rawDate: string): string {
  const parsed = ParseDateInputValue(rawDate);
  if (!parsed) {
    return rawDate;
  }

  const monthName = SHORT_MONTHS[parsed.getMonth()] ?? "Jan";
  return `${parsed.getDate()} ${monthName}`;
}

export function FormatDatePresetLabel(
  preset: DateRangePreset,
  dateFrom: string,
  dateTo: string,
): string {
  switch (preset) {
    case "TODAY":
      return "Today";
    case "7D":
      return "Last 7 days";
    case "MONTH":
      return "This month";
    case "30D":
      return "Last 30 days";
    case "ALL":
      return "All time";
    case "CUSTOM": {
      const fromLabel = dateFrom ? FormatDateKeyShort(dateFrom) : "";
      const toLabel = dateTo ? FormatDateKeyShort(dateTo) : "";
      if (fromLabel && toLabel) {
        return fromLabel === toLabel ? fromLabel : `${fromLabel} - ${toLabel}`;
      }
      if (fromLabel) {
        return `From ${fromLabel}`;
      }
      if (toLabel) {
        return `Until ${toLabel}`;
      }
      return "Custom";
    }
  }
}

export function FormatDateRangeMono(
  preset: DateRangePreset,
  dateFrom: string,
  dateTo: string,
): string {
  if (preset === "ALL") {
    return "All dates";
  }

  const fromLabel = dateFrom ? FormatDateKeyShort(dateFrom) : "";
  const toLabel = dateTo ? FormatDateKeyShort(dateTo) : "";

  if (fromLabel && toLabel) {
    return fromLabel === toLabel ? fromLabel : `${fromLabel} - ${toLabel}`;
  }
  if (fromLabel) {
    return `From ${fromLabel}`;
  }
  if (toLabel) {
    return `Until ${toLabel}`;
  }
  return "All dates";
}

export function GetLocalDateKey(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return FormatDateInputValue();
  }

  return FormatDateInputValue(parsed);
}
