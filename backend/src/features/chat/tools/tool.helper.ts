import { TransactionCategory, TransactionType } from "../../../generated/prisma/client.js";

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

export function ResolveTransactionCategory(
  type: TransactionType,
  category: TransactionCategory,
): TransactionCategory {
  if (type === TransactionType.EXPENSE) {
    return EXPENSE_CATEGORIES.has(category) ? category : TransactionCategory.OTHER_EXPENSE;
  }

  return INCOME_CATEGORIES.has(category) ? category : TransactionCategory.OTHER_INCOME;
}
