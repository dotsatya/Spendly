import {
  CATEGORY_KEYS_EXPENSE,
  CATEGORY_KEYS_INCOME,
} from "@/constants/categories";
import { fetchWithTimeout, parseJsonSafe } from "@/lib/utils/network";
import type { ExtractedTransaction } from "@/types/transaction";

export type { ExtractedTransaction } from "@/types/transaction";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: ["EXPENSE", "INCOME"], nullable: true },
    amount: { type: "number", nullable: true },
    category: {
      type: "string",
      enum: [...CATEGORY_KEYS_EXPENSE, ...CATEGORY_KEYS_INCOME],
      nullable: true,
    },
    description: { type: "string", nullable: true },
    date: { type: "string", nullable: true },
    transcript: { type: "string", nullable: true },
  },
  required: ["type", "amount", "category", "description", "date", "transcript"],
};

async function callGemini(promptText: string, inlineData: { mimeType: string; data: string }) {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing EXPO_PUBLIC_GEMINI_API_KEY");

  const res = await fetchWithTimeout(
    `${GEMINI_URL}?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: promptText }, { inlineData }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    },
    25_000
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

  return JSON.parse(text) as ExtractedTransaction;
}

export async function extractTransactionFromReceipt(
  base64Image: string,
  mimeType: string
): Promise<ExtractedTransaction> {
  const prompt = `You are reading a receipt, bill, invoice, or payment screenshot/document for a personal finance app. Extract the transaction details.

- "type" is "INCOME" if the document clearly represents money received (e.g., salary slip, refund credit, payment received, bank credit); otherwise "EXPENSE".
- "amount" is the final total paid or received (a plain number, no currency symbols).
- "category" must be exactly one of: ${CATEGORY_KEYS_EXPENSE.join(", ")} (if EXPENSE) or ${CATEGORY_KEYS_INCOME.join(", ")} (if INCOME).
- "description" is a short label, ideally the merchant/store/payer name.
- "date" is the transaction date in YYYY-MM-DD format, if visible.
- "transcript" should be null.
- If any field can't be confidently determined from the file, set it to null. Do not guess.`;

  return callGemini(prompt, { mimeType, data: base64Image });
}

export async function extractTransactionFromVoice(
  base64Audio: string,
  mimeType: string
): Promise<ExtractedTransaction> {
  const today = new Date().toISOString().slice(0, 10);
  const prompt = `You are transcribing a short voice note for a personal finance app where the user is logging a transaction (e.g. "I spent 400 on groceries yesterday" or "Got 5000 rupees freelance payment today"). Today's date is ${today}. Extract the transaction details.

- "type" is "EXPENSE" or "INCOME" based on what the user said.
- "amount" is the amount mentioned (a plain number, no currency symbols).
- "category" must be exactly one of: ${CATEGORY_KEYS_EXPENSE.join(", ")}, ${CATEGORY_KEYS_INCOME.join(", ")} (pick from the expense list if type is EXPENSE, income list if INCOME).
- "description" is a short label summarizing what it was for.
- "date" should be null unless the user clearly mentioned a specific date (e.g. "yesterday", "on Monday") — resolve relative dates to YYYY-MM-DD using ${today} as today's date.
- "transcript" is the verbatim transcription of what was said.
- If any field can't be confidently determined, set it to null. Do not guess.`;

  return callGemini(prompt, { mimeType, data: base64Audio });
}