// Scheduled monthly via pg_cron (1st of each month at 09:00 UTC).
// Summarizes the previous calendar month's income, expenses, net savings,
// budget adherence, and attaches a PDF statement of all transactions.
import { escapeHtml, formatMoney, wrapEmail } from '../_shared/emailLayout.ts';
import { sendEmail } from '../_shared/resend.ts';
import { createSupabaseAdmin } from '../_shared/supabaseAdmin.ts';

type MonthlyTx = {
  date: string;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  description: string | null;
  amount: number;
};

function escapePdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, ' ')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
}

function padRight(value: string, len: number): string {
  return value.length >= len ? value.slice(0, len) : value + ' '.repeat(len - value.length);
}

function buildMonthlyPdfBase64(
  transactions: MonthlyTx[],
  monthLabel: string,
  currency: string,
  totalIncome: number,
  totalExpense: number
): string {
  const ROWS_PER_PAGE = 38;
  const pages: MonthlyTx[][] = [];
  for (let i = 0; i < transactions.length; i += ROWS_PER_PAGE) {
    pages.push(transactions.slice(i, i + ROWS_PER_PAGE));
  }
  if (pages.length === 0) pages.push([]);

  const objects: string[] = [];
  const pageObjNums: number[] = [];

  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[3] = '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';
  objects[5] = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n';

  let nextObj = 6;
  const net = totalIncome - totalExpense;

  pages.forEach((pageRows, pageIndex) => {
    const contentNum = nextObj++;
    const pageNum = nextObj++;
    pageObjNums.push(pageNum);

    const lines: string[] = [];
    lines.push('BT');
    lines.push(`/F2 16 Tf 40 800 Td (${escapePdfText(`Spendly - ${monthLabel} Statement`)}) Tj`);
    lines.push(
      `/F1 9 Tf 0 -16 Td (${escapePdfText(`Currency: ${currency}  |  Transactions: ${transactions.length}  |  Page ${pageIndex + 1} of ${pages.length}`)}) Tj`
    );
    lines.push(
      `/F1 10 Tf 0 -18 Td (${escapePdfText(`Income: +${totalIncome.toFixed(2)}   |   Expense: -${totalExpense.toFixed(2)}   |   Net: ${net >= 0 ? '+' : '-'}${Math.abs(net).toFixed(2)}`)}) Tj`
    );
    lines.push('ET');
    lines.push('0.6 w 40 754 m 555 754 l S');

    lines.push('BT');
    const headerRow = `${padRight('Date', 12)} ${padRight('Type', 9)} ${padRight('Category', 15)} ${padRight('Description', 28)} Amount`;
    lines.push(`/F3 9 Tf 40 738 Td (${escapePdfText(headerRow)}) Tj`);
    lines.push('ET');
    lines.push('0.3 w 40 732 m 555 732 l S');

    lines.push('BT');
    lines.push('/F3 9 Tf 40 716 Td');
    pageRows.forEach((tx, idx) => {
      const dateStr = tx.date.slice(0, 10);
      const typeStr = tx.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
      const descStr = (tx.description ?? '-').replace(/\s+/g, ' ').trim() || '-';
      const amtStr = `${tx.type === 'INCOME' ? '+' : '-'}${tx.amount.toFixed(2)}`;
      const line = `${padRight(dateStr, 12)} ${padRight(typeStr, 9)} ${padRight(tx.category, 15)} ${padRight(descStr, 28)} ${amtStr}`;
      if (idx > 0) lines.push('0 -16 Td');
      lines.push(`(${escapePdfText(line)}) Tj`);
    });
    lines.push('ET');

    const stream = lines.join('\n');
    objects[contentNum] =
      `${contentNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`;
    objects[pageNum] =
      `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`;
  });

  objects[2] =
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let i = 1; i < nextObj; i++) {
    offsets[i] = pdf.length;
    pdf += objects[i];
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${nextObj}\n0000000000 65535 f \n`;
  for (let i = 1; i < nextObj; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${nextObj} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  let binary = '';
  for (let i = 0; i < pdf.length; i++) {
    binary += String.fromCharCode(pdf.charCodeAt(i) & 0xff);
  }
  return btoa(binary);
}

Deno.serve(async () => {
  const supabase = createSupabaseAdmin();
  const now = new Date();
  const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const thisMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const monthLabel = prevMonthStart.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const monthSlug = `${prevMonthStart.getUTCFullYear()}-${String(prevMonthStart.getUTCMonth() + 1).padStart(2, '0')}`;

  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('clerk_id, email, name, currency');
  if (usersError) throw usersError;

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const user of users ?? []) {
    if (!user.email) continue;

    try {
      const [{ data: transactions, error: txError }, { data: budget }] = await Promise.all([
        supabase
          .from('transactions')
          .select('date, type, category, description, amount')
          .eq('user_id', user.clerk_id)
          .gte('date', prevMonthStart.toISOString())
          .lt('date', thisMonthStart.toISOString())
          .order('date', { ascending: false }),
        supabase
          .from('budgets')
          .select('amount')
          .eq('user_id', user.clerk_id)
          .maybeSingle(),
      ]);

      if (txError) throw txError;
      if (!transactions || transactions.length === 0) continue;

      const typedTx = transactions as MonthlyTx[];
      const totalIncome = typedTx
        .filter((tx) => tx.type === 'INCOME')
        .reduce((sum, tx) => sum + tx.amount, 0);
      const totalExpense = typedTx
        .filter((tx) => tx.type === 'EXPENSE')
        .reduce((sum, tx) => sum + tx.amount, 0);
      const net = totalIncome - totalExpense;
      const currency = user.currency ?? 'INR';
      const safeName = escapeHtml(user.name?.trim() || 'there');

      const pdfBase64 = buildMonthlyPdfBase64(
        typedTx,
        monthLabel,
        currency,
        totalIncome,
        totalExpense
      );

      const budgetRow =
        budget?.amount && budget.amount > 0
          ? `<tr>
              <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Monthly budget</td>
              <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;">${formatMoney(budget.amount, currency)}</td>
            </tr>`
          : '';

      const html = wrapEmail(`
        <p style="margin:0 0 16px;">Hi ${safeName},</p>
        <p style="margin:0 0 20px;">Here is your <strong>${escapeHtml(monthLabel)}</strong> financial summary from Spendly. Your full transaction statement PDF is attached.</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Total income</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;color:#16A34A;">+${formatMoney(totalIncome, currency)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Total expenses</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:600;color:#EF4444;">-${formatMoney(totalExpense, currency)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;color:#5C5F68;">Net savings</td>
            <td style="padding:10px 0;border-top:1px solid #E8E6DF;text-align:right;font-weight:700;">${net >= 0 ? '+' : '-'}${formatMoney(Math.abs(net), currency)}</td>
          </tr>
          ${budgetRow}
        </table>
        <p style="margin:0;color:#5C5F68;">Open Spendly anytime to review your category breakdown and adjust next month's budget.</p>
      `);

      await sendEmail({
        to: user.email,
        subject: `Spendly ${monthLabel} Financial Summary & PDF Statement`,
        html,
        attachments: [
          {
            filename: `Spendly-${monthSlug}-Transactions.pdf`,
            content: pdfBase64,
          },
        ],
      });
      sent++;
    } catch (err) {
      failed++;
      errors.push(`${user.clerk_id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return Response.json({ sent, failed, errors });
});
