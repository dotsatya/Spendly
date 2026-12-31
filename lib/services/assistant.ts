import { getCategoryConfig } from "@/constants/categories";
import type { Account } from "@/lib/services/accounts";
import type { Budget } from "@/lib/services/budgets";
import type { Transaction } from "@/lib/services/transactions";
import { formatPrice } from "@/lib/utils/utils";
import { fetchWithTimeout, parseJsonSafe } from "@/lib/utils/network";
import { format, isSameMonth, subDays } from "date-fns";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";

function buildContext(
  transactions: Transaction[],
  budget: Budget | null,
  accounts: Account[],
  currency: string
) {
  const now = new Date();
  const cutoff = subDays(now, 30);
  const recent = transactions.filter((tx) => new Date(tx.date) >= cutoff);
  const thisMonthExpense = transactions
    .filter((tx) => tx.type === "EXPENSE" && isSameMonth(new Date(tx.date), now))
    .reduce((sum, tx) => sum + tx.amount, 0);
  const thisMonthIncome = transactions
    .filter((tx) => tx.type === "INCOME" && isSameMonth(new Date(tx.date), now))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalBalance = accounts.reduce((sum, a) => sum + (a.balance ?? 0), 0);
  const accountLines =
    accounts.length > 0
      ? accounts
          .map(
            (a) =>
              `- ${a.name} (${a.type}${a.is_default ? ", default" : ""}): ${formatPrice(
                a.balance,
                currency
              )}`
          )
          .join("\n")
      : "No accounts found.";

  const spentByCategory: Record<string, number> = {};
  let income = 0;
  let expense = 0;

  recent.forEach((tx) => {
    if (tx.type === "EXPENSE") {
      expense += tx.amount;
      spentByCategory[tx.category] = (spentByCategory[tx.category] ?? 0) + tx.amount;
    } else {
      income += tx.amount;
    }
  });

  const categoryLines = Object.entries(spentByCategory)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([category, amount]) =>
        `- ${getCategoryConfig(category as any).label}: ${formatPrice(amount, currency)}`
    )
    .join("\n");

  const budgetLine = budget
    ? `${formatPrice(thisMonthExpense, currency)} spent of ${formatPrice(
        budget.amount,
        currency
      )} monthly budget`
    : "No monthly budget set.";

  const txLines = recent
    .slice(0, 40)
    .map(
      (tx) =>
        `- ${format(new Date(tx.date), "d MMM yyyy")} | ${tx.type} | ${
          getCategoryConfig(tx.category).label
        } | ${formatPrice(tx.amount, currency)}${
          tx.description ? ` | ${tx.description}` : ""
        }`
    )
    .join("\n");

  return `Today's date: ${format(now, "d MMM yyyy")}

Accounts & balances:
Total balance: ${formatPrice(totalBalance, currency)}
${accountLines}

This month (${format(now, "MMMM yyyy")}):
Total income: ${formatPrice(thisMonthIncome, currency)}
Total expense: ${formatPrice(thisMonthExpense, currency)}

Last 30 days summary:
Total income: ${formatPrice(income, currency)}
Total expense: ${formatPrice(expense, currency)}

Spending by category (last 30 days):
${categoryLines || "No expenses recorded."}

Monthly budget:
${budgetLine}

Recent transactions (last 30 days):
${txLines || "No transactions recorded."}`;
}

export async function askAssistant(
  question: string,
  transactions: Transaction[],
  budget: Budget | null,
  accounts: Account[],
  currency: string
) {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing EXPO_PUBLIC_GEMINI_API_KEY");

  const context = buildContext(transactions, budget, accounts, currency);

  const prompt = `You are a helpful personal finance assistant inside the Spendly app. Answer the user's question using only the financial data below. Be concise and specific with numbers. If the data doesn't answer the question, say so.

${context}

User question: ${question}`;

  const res = await fetchWithTimeout(
    `${GEMINI_URL}?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    },
    20_000
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini request failed (${res.status}): ${errText}`);
  }

  const data = await parseJsonSafe<{
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  }>(res);
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("No response from Gemini");

  return text as string;
}