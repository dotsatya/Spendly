// Scheduled daily via pg_cron. For every user with a budget, checks this
// month's expense total against their budget and emails them the first time
// they cross 80%, then again the first time they cross 100% — each threshold
// fires once per calendar month via last_alert_threshold / last_alert_sent.
import { escapeHtml, formatMoney, wrapEmail } from "../_shared/emailLayout.ts";
import { sendEmail } from "../_shared/resend.ts";
import { createSupabaseAdmin } from "../_shared/supabaseAdmin.ts";

// Ordered highest-first so a user who jumps straight past 100% only gets the
// 100% email, not both.
const THRESHOLDS = [100, 80];

function startOfMonth() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

function isSameMonth(a: Date, b: Date) {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth()
  );
}

Deno.serve(async () => {
  const supabase = createSupabaseAdmin();
  const now = new Date();

  const { data: budgets, error: budgetsError } = await supabase
    .from("budgets")
    .select("id, user_id, amount, last_alert_sent, last_alert_threshold");
  if (budgetsError) throw budgetsError;

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const budget of budgets ?? []) {
    if (!budget.amount || budget.amount <= 0) continue;

    try {
      const { data: user } = await supabase
        .from("users")
        .select("email, name, currency")
        .eq("clerk_id", budget.user_id)
        .maybeSingle();
      if (!user?.email) continue;

      const { data: expenseRows, error: expenseError } = await supabase
        .from("transactions")
        .select("amount")
        .eq("user_id", budget.user_id)
        .eq("type", "EXPENSE")
        .gte("date", startOfMonth());
      if (expenseError) throw expenseError;

      const spent = (expenseRows ?? []).reduce((sum, tx) => sum + tx.amount, 0);
      const percent = (spent / budget.amount) * 100;

      // A previous alert only counts against this month's thresholds if it was
      // actually sent this month — a new month resets every threshold.
      const alertedThisMonth =
        budget.last_alert_sent &&
        isSameMonth(new Date(budget.last_alert_sent), now)
          ? budget.last_alert_threshold
          : null;

      const threshold = THRESHOLDS.find(
        (t) => percent >= t && (alertedThisMonth === null || alertedThisMonth < t)
      );
      if (!threshold) continue;

      const currency = user.currency ?? "INR";
      const remaining = budget.amount - spent;
      const monthLabel = now.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });

      const subject =
        threshold >= 100
          ? "Spendly Budget Alert: You've reached your monthly limit"
          : `Spendly Budget Alert: ${threshold}% of your ${monthLabel} budget used`;

      const safeName = escapeHtml(user.name?.trim() || "there");

      const html = wrapEmail(`
        <p style="margin:0 0 16px;">Hi ${safeName},</p>
        <p style="margin:0 0 20px;">
          ${
            threshold >= 100
              ? `You've reached your <strong>${monthLabel}</strong> budget. Here's where things stand:`
              : `You've used <strong>${threshold}%</strong> of your <strong>${monthLabel}</strong> budget — sending this early so you can pace the rest of the month.`
          }
        </p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Spent so far</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;">${formatMoney(spent, currency)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Monthly budget</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;">${formatMoney(budget.amount, currency)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">${remaining >= 0 ? "Remaining" : "Over by"}</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;color:${remaining >= 0 ? "#1A1D26" : "#FF6B4A"};">${formatMoney(Math.abs(remaining), currency)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Used</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;">${percent.toFixed(0)}%</td>
          </tr>
        </table>
        <p style="margin:0;color:#5C5F68;">
          ${
            threshold >= 100
              ? "Take a look at your recent transactions in Spendly to see what pushed you over, and consider adjusting your budget if it no longer fits your spending."
              : "You're on track for now — keep an eye on your spending for the rest of the month to stay within budget."
          }
        </p>
      `);

      await sendEmail({ to: user.email, subject, html });

      const { error: updateError } = await supabase
        .from("budgets")
        .update({
          last_alert_sent: now.toISOString(),
          last_alert_threshold: threshold,
        })
        .eq("id", budget.id);
      if (updateError) throw updateError;

      sent++;
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message : String(err);
      errors.push(message);
      console.error(`Budget alert failed for user ${budget.user_id}:`, err);
    }
  }

  return new Response(
    JSON.stringify(failed > 0 ? { sent, failed, errors } : { sent, failed }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
});
