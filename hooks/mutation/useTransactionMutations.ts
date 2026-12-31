import { useSupabase } from "@/hooks/useSupabase";
import { notifyActivityEmail } from "@/lib/services/notifications";
import {
  createTransaction,
  deleteTransaction,
  NewTransaction,
  Transaction,
  TransactionType,
} from "@/lib/services/transactions";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useCreateTransaction() {
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: NewTransaction) => createTransaction(supabase, payload),
    onSuccess: (result, payload) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      void notifyActivityEmail(supabase, {
        event: "transaction_added",
        type: payload.type as TransactionType,
        amount: payload.amount,
        category: payload.category,
        description: payload.description,
        date: payload.date,
      });
    },
  });
}

export function useDeleteTransaction() {
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tx: Pick<Transaction, "id" | "account_id" | "amount" | "type" | "category" | "description">) =>
      deleteTransaction(supabase, tx.id, tx.account_id, tx.amount, tx.type as TransactionType),
    onSuccess: (result, tx) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      if (result.alreadyDeleted) return;
      void notifyActivityEmail(supabase, {
        event: "transaction_deleted",
        type: tx.type as TransactionType,
        amount: tx.amount,
        category: tx.category,
        description: tx.description,
      });
    },
  });
}
