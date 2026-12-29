import { useSupabase } from "@/hooks/useSupabase";
import { upsertBudget } from "@/lib/services/budgets";
import { notifyActivityEmail } from "@/lib/services/notifications";
import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useUpsertBudget() {
  const supabase = useSupabase();
  const { user } = useUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (amount: number) => upsertBudget(supabase, user!.id, amount),
    onSuccess: (_result, amount) => {
      queryClient.invalidateQueries({ queryKey: ["budget"] });
      void notifyActivityEmail(supabase, {
        event: "budget_updated",
        amount,
      });
    },
  });
}