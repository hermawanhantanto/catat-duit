import {
  ArrowCounterClockwiseIcon,
  BriefcaseIcon,
  CarIcon,
  CoffeeIcon,
  CoinsIcon,
  FilmSlateIcon,
  ForkKnifeIcon,
  GiftIcon,
  HeartbeatIcon,
  LaptopIcon,
  LightningIcon,
  ReceiptIcon,
  RepeatIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
} from "phosphor-react-native";

export type TransactionType = "EXPENSE" | "INCOME";

export type TransactionCategory =
  | "FOODS_DRINKS"
  | "GROCERIES"
  | "TRANSPORT"
  | "BILLS_UTILITIES"
  | "SHOPPING"
  | "HEALTH"
  | "ENTERTAINMENT"
  | "SUBSCRIPTIONS"
  | "OTHER_EXPENSE"
  | "SALARY"
  | "FREELANCE"
  | "BONUS_GIFT"
  | "REFUND"
  | "OTHER_INCOME";

export interface CategoryMeta {
  readonly value: TransactionCategory;
  readonly label: string;
  readonly type: TransactionType;
}

export const EXPENSE_CATEGORIES: readonly CategoryMeta[] = [
  { value: "FOODS_DRINKS", label: "Foods & Drinks", type: "EXPENSE" },
  { value: "GROCERIES", label: "Groceries", type: "EXPENSE" },
  { value: "TRANSPORT", label: "Transport", type: "EXPENSE" },
  { value: "BILLS_UTILITIES", label: "Bills & Utilities", type: "EXPENSE" },
  { value: "SHOPPING", label: "Shopping", type: "EXPENSE" },
  { value: "HEALTH", label: "Health", type: "EXPENSE" },
  { value: "ENTERTAINMENT", label: "Entertainment", type: "EXPENSE" },
  { value: "SUBSCRIPTIONS", label: "Subscriptions", type: "EXPENSE" },
  { value: "OTHER_EXPENSE", label: "Other Expense", type: "EXPENSE" },
];

export const INCOME_CATEGORIES: readonly CategoryMeta[] = [
  { value: "SALARY", label: "Salary", type: "INCOME" },
  { value: "FREELANCE", label: "Freelance", type: "INCOME" },
  { value: "BONUS_GIFT", label: "Bonus & Gift", type: "INCOME" },
  { value: "REFUND", label: "Refund", type: "INCOME" },
  { value: "OTHER_INCOME", label: "Other Income", type: "INCOME" },
];

const CATEGORY_LABEL_MAP: Record<TransactionCategory, string> = {
  FOODS_DRINKS: "Foods & Drinks",
  GROCERIES: "Groceries",
  TRANSPORT: "Transport",
  BILLS_UTILITIES: "Bills & Utilities",
  SHOPPING: "Shopping",
  HEALTH: "Health",
  ENTERTAINMENT: "Entertainment",
  SUBSCRIPTIONS: "Subscriptions",
  OTHER_EXPENSE: "Other Expense",
  SALARY: "Salary",
  FREELANCE: "Freelance",
  BONUS_GIFT: "Bonus & Gift",
  REFUND: "Refund",
  OTHER_INCOME: "Other Income",
};

const DRINK_KEYWORDS_PATTERN = /\b(kopi|coffee|latte|espresso|americano|cappuccino|matcha|boba|teh|tea|minum|jus|juice|es)\b/i;

export function GetCategoryLabel(category: TransactionCategory): string {
  return CATEGORY_LABEL_MAP[category];
}

export function GetCategoriesForType(type: TransactionType): readonly CategoryMeta[] {
  return type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function GetDefaultCategoryForType(type: TransactionType): TransactionCategory {
  return type === "INCOME" ? "OTHER_INCOME" : "OTHER_EXPENSE";
}

export interface CategoryIconProps {
  readonly category: TransactionCategory;
  readonly note?: string;
  readonly size?: number;
  readonly color: string;
}

export function CategoryIcon({
  category,
  note,
  size = 18,
  color,
}: CategoryIconProps) {
  switch (category) {
    case "FOODS_DRINKS":
      if (note && DRINK_KEYWORDS_PATTERN.test(note)) {
        return <CoffeeIcon size={size} color={color} weight="regular" />;
      }
      return <ForkKnifeIcon size={size} color={color} weight="regular" />;
    case "GROCERIES":
      return <ShoppingCartIcon size={size} color={color} weight="regular" />;
    case "TRANSPORT":
      return <CarIcon size={size} color={color} weight="regular" />;
    case "BILLS_UTILITIES":
      return <LightningIcon size={size} color={color} weight="regular" />;
    case "SHOPPING":
      return <ShoppingBagIcon size={size} color={color} weight="regular" />;
    case "HEALTH":
      return <HeartbeatIcon size={size} color={color} weight="regular" />;
    case "ENTERTAINMENT":
      return <FilmSlateIcon size={size} color={color} weight="regular" />;
    case "SUBSCRIPTIONS":
      return <RepeatIcon size={size} color={color} weight="regular" />;
    case "OTHER_EXPENSE":
      return <ReceiptIcon size={size} color={color} weight="regular" />;
    case "SALARY":
      return <BriefcaseIcon size={size} color={color} weight="regular" />;
    case "FREELANCE":
      return <LaptopIcon size={size} color={color} weight="regular" />;
    case "BONUS_GIFT":
      return <GiftIcon size={size} color={color} weight="regular" />;
    case "REFUND":
      return <ArrowCounterClockwiseIcon size={size} color={color} weight="regular" />;
    case "OTHER_INCOME":
      return <CoinsIcon size={size} color={color} weight="regular" />;
  }
}
