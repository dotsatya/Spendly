// Triggered by the app when the signed-in user adds/deletes a transaction,
// updates their monthly budget, deletes an account, or exports a statement.
// Deploy with: supabase functions deploy send-activity-email --no-verify-jwt
import { escapeHtml, formatMoney, wrapEmail } from '../_shared/emailLayout.ts';
import { sendEmail } from '../_shared/resend.ts';
import { createSupabaseAdmin } from '../_shared/supabaseAdmin.ts';

type ActivityEvent =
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

function extractClerkUserId(authHeader: string | null): string | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const padded = parts[1].replaceAll('-', '+').replaceAll('_', '/');
    const json = atob(padded);
    const payload = JSON.parse(json) as { sub?: string };
    return typeof payload.sub === 'string' && payload.sub.length > 0 ? payload.sub : null;
  } catch {
    return null;
  }
}

function buildRowsHtml(rows: [string, string][]): string {
  return `
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      ${rows
        .map(
          ([label, value]) => `
        <tr>
          <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">${escapeHtml(label)}</td>
          <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;color:#1A1D26;">${escapeHtml(value)}</td>
        </tr>`
        )
        .join('')}
    </table>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const clerkUserId = extractClerkUserId(req.headers.get('Authorization'));
    if (!clerkUserId) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as ActivityEvent;
    const supabase = createSupabaseAdmin();

    const { data: user, error: userError } = await supabase
      .from('users')
      .select('email, name, currency')
      .eq('clerk_id', clerkUserId)
      .maybeSingle();

    if (userError) throw userError;
    if (!user?.email) {
      return Response.json({ skipped: true, reason: 'No registered email' });
    }

    const currency = user.currency ?? 'INR';
    const safeName = escapeHtml(user.name?.trim() || 'there');

    let subject = 'Spendly Activity Notification';
    let intro = '';
    let rows: [string, string][] = [];

    switch (body.event) {
      case 'transaction_added': {
        const isIncome = body.type === 'INCOME';
        const formatted = `${isIncome ? '+' : '-'}${formatMoney(body.amount, currency)}`;
        subject = `Spendly: ${isIncome ? 'Income' : 'Expense'} recorded (${formatted})`;
        intro = `A new <strong>${isIncome ? 'income' : 'expense'}</strong> entry was added to your Spendly account.`;
        rows = [
          ['Type', isIncome ? 'Income' : 'Expense'],
          ['Amount', formatted],
          ['Category', body.category],
          ...(body.description ? [['Note', body.description] as [string, string]] : []),
          ...(body.date ? [['Date', body.date.slice(0, 10)] as [string, string]] : []),
        ];
        break;
      }

      case 'transaction_deleted': {
        const isIncome = body.type === 'INCOME';
        const formatted = formatMoney(body.amount, currency);
        subject = `Spendly: ${isIncome ? 'Income' : 'Expense'} deleted (${formatted})`;
        intro = `A <strong>${isIncome ? 'income' : 'expense'}</strong> transaction was deleted from your Spendly history.`;
        rows = [
          ['Type', isIncome ? 'Income' : 'Expense'],
          ['Amount', formatted],
          ...(body.category ? [['Category', body.category] as [string, string]] : []),
          ...(body.description ? [['Note', body.description] as [string, string]] : []),
        ];
        break;
      }

      case 'budget_updated': {
        const formatted = formatMoney(body.amount, currency);
        subject = `Spendly: Monthly budget updated to ${formatted}`;
        intro = `Your monthly spending budget has been updated.`;
        rows = [['Monthly budget', formatted]];
        break;
      }

      case 'account_deleted': {
        subject = 'Spendly: Wallet removed from your account';
        intro = `A wallet/account was removed from your Spendly profile.`;
        rows = [
          ['Account ID', body.accountId],
          ['Transactions removed', String(body.transactionCount ?? 0)],
        ];
        break;
      }

      default:
        return Response.json({ error: 'Unsupported event' }, { status: 400 });
    }

    const html = wrapEmail(`
      <p style="margin:0 0 16px;">Hi ${safeName},</p>
      <p style="margin:0 0 20px;">${intro}</p>
      ${buildRowsHtml(rows)}
      <p style="margin:0;color:#5C5F68;font-size:12px;">
        If you did not perform this action, review your Spendly account immediately.
      </p>
    `);

    await sendEmail({ to: user.email, subject, html });
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
});
