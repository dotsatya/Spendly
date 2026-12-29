import { SupabaseClient } from '@supabase/supabase-js';

export type ActivityEmailPayload =
  | {
      event: 'transaction_added';
      type: 'INCOME' | 'EXPENSE';
      amount: number;
      category: string;
      description?: string | null;
      date?: string;
    }
  | {
      event: 'transaction_deleted';
      type: 'INCOME' | 'EXPENSE';
      amount: number;
      category?: string;
      description?: string | null;
    }
  | {
      event: 'budget_updated';
      amount: number;
    }
  | {
      event: 'account_deleted';
      accountId: string;
      transactionCount?: number;
    };

/**
 * Fires a non-blocking activity email via the Supabase `send-activity-email`
 * Edge Function to the currently signed-in user's registered email.
 */
export async function notifyActivityEmail(
  supabase: SupabaseClient,
  payload: ActivityEmailPayload
): Promise<void> {
  try {
    await supabase.functions.invoke('send-activity-email', { body: payload });
  } catch (err) {
    // Email notifications are best-effort and must never break primary mutations.
    console.warn('Activity email notification skipped:', err);
  }
}
