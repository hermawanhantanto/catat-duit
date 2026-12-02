import { TransactionCategory, TransactionType } from "../../generated/prisma/client.js";
import {
  type RawTransactionRecord,
  type SerializedTransaction,
} from "./transaction.types.js";

const EXPENSE_CATEGORIES = new Set<TransactionCategory>([
  TransactionCategory.FOODS_DRINKS,
  TransactionCategory.GROCERIES,
  TransactionCategory.TRANSPORT,
  TransactionCategory.BILLS_UTILITIES,
  TransactionCategory.SHOPPING,
  TransactionCategory.HEALTH,
  TransactionCategory.ENTERTAINMENT,
  TransactionCategory.SUBSCRIPTIONS,
  TransactionCategory.OTHER_EXPENSE,
]);

const INCOME_CATEGORIES = new Set<TransactionCategory>([
  TransactionCategory.SALARY,
  TransactionCategory.FREELANCE,
  TransactionCategory.BONUS_GIFT,
  TransactionCategory.REFUND,
  TransactionCategory.OTHER_INCOME,
]);

export const CATEGORY_DISPLAY_LABELS: Record<TransactionCategory, string> = {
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

export function ResolveTransactionCategory(
  type: TransactionType,
  category: TransactionCategory,
): TransactionCategory {
  if (type === TransactionType.EXPENSE) {
    return EXPENSE_CATEGORIES.has(category) ? category : TransactionCategory.OTHER_EXPENSE;
  }

  return INCOME_CATEGORIES.has(category) ? category : TransactionCategory.OTHER_INCOME;
}

export function CalculateSignedAmount(type: TransactionType, amount: bigint): bigint {
  return type === TransactionType.INCOME ? amount : -amount;
}

export function SerializeTransaction(record: RawTransactionRecord): SerializedTransaction {
  return {
    id: record.id,
    walletId: record.walletId,
    walletName: record.walletName,
    walletType: record.walletType,
    type: record.type,
    amount: Number(record.amount),
    category: record.category,
    note: record.note,
    occurredAt: record.occurredAt.toISOString(),
    isDeleted: record.deletedAt !== undefined && record.deletedAt !== null,
  };
}
