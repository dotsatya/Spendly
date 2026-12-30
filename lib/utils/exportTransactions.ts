import { Transaction } from "@/lib/services/transactions";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { format } from "date-fns";

// Number of days of history included in the export. Change this to
// customise the export window (e.g. 90 for a quarter, or make it a
// parameter if we ever want the user to pick a custom range).
const EXPORT_WINDOW_DAYS = 30;

function toCsvCell(value: string | number | null) {
  if (value === null) return "";
  const str = String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function buildCsv(transactions: Transaction[]) {
  const header = [
    "Date",
    "Type",
    "Category",
    "Description",
    "Amount",
    "Input Method",
  ];
  const rows = transactions.map((tx) => [
    format(new Date(tx.date), "yyyy-MM-dd"),
    tx.type,
    tx.category,
    tx.description ?? "",
    tx.amount,
    tx.input_method,
  ]);

  return [header, ...rows]
    .map((row) => row.map(toCsvCell).join(","))
    .join("\n");
}

export async function exportTransactionsToCsv(
  transactions: Transaction[],
  options?: { applyDefaultWindow?: boolean }
) {
  const applyDefaultWindow = options?.applyDefaultWindow ?? true;
  let toExport = transactions;

  if (applyDefaultWindow) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - EXPORT_WINDOW_DAYS);
    toExport = transactions.filter((tx) => new Date(tx.date) >= cutoff);
  }

  const csv = buildCsv(toExport);
  const fileName = `transactions-${format(new Date(), "yyyy-MM-dd")}.csv`;
  const file = new File(new Directory(Paths.cache), fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(csv);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: "Export transactions",
      UTI: "public.comma-separated-values-text",
    });
  }

  return { count: toExport.length, uri: file.uri };
}

function escapePdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function padRight(value: string, len: number): string {
  return value.length >= len ? value.slice(0, len) : value + ' '.repeat(len - value.length);
}

function buildPdfBytes(transactions: Transaction[], subtitle?: string): Uint8Array {
  const ROWS_PER_PAGE = 38;
  const pages: Transaction[][] = [];
  for (let i = 0; i < transactions.length; i += ROWS_PER_PAGE) {
    pages.push(transactions.slice(i, i + ROWS_PER_PAGE));
  }
  if (pages.length === 0) pages.push([]);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const tx of transactions) {
    if (tx.type === 'INCOME') totalIncome += tx.amount;
    else totalExpense += tx.amount;
  }

  // Object layout:
  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, 5: Courier
  // Then for each page: content stream obj, page obj
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[3] = '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';
  objects[5] = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n';

  let nextObj = 6;
  const generatedLabel = format(new Date(), 'dd MMM yyyy, HH:mm');

  pages.forEach((pageRows, pageIndex) => {
    const contentNum = nextObj++;
    const pageNum = nextObj++;
    pageObjNums.push(pageNum);

    const lines: string[] = [];
    lines.push('BT');
    lines.push('/F2 16 Tf 40 800 Td (Spendly - Transaction Statement) Tj');
    lines.push(`/F1 9 Tf 0 -16 Td (Generated: ${escapePdfText(generatedLabel)}${subtitle ? '  |  ' + escapePdfText(subtitle) : ''}  |  Page ${pageIndex + 1} of ${pages.length}) Tj`);
    lines.push(`/F1 10 Tf 0 -18 Td (Count: ${transactions.length}   |   Income: +${totalIncome.toFixed(2)}   |   Expense: -${totalExpense.toFixed(2)}   |   Net: ${(totalIncome - totalExpense).toFixed(2)}) Tj`);
    lines.push('ET');
    lines.push('0.6 w 40 754 m 555 754 l S');

    // Table header
    lines.push('BT');
    const headerRow = `${padRight('Date', 12)} ${padRight('Type', 9)} ${padRight('Category', 15)} ${padRight('Description', 28)} Amount`;
    lines.push(`/F3 9 Tf 40 738 Td (${escapePdfText(headerRow)}) Tj`);
    lines.push('ET');
    lines.push('0.3 w 40 732 m 555 732 l S');

    // Table rows
    lines.push('BT');
    lines.push('/F3 9 Tf 40 716 Td');
    pageRows.forEach((tx, idx) => {
      const dateStr = format(new Date(tx.date), 'yyyy-MM-dd');
      const typeStr = tx.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
      const catStr = tx.category;
      const descStr = (tx.description ?? '-').replace(/\s+/g, ' ').trim() || '-';
      const amtStr = `${tx.type === 'INCOME' ? '+' : '-'}${tx.amount.toFixed(2)}`;
      const line = `${padRight(dateStr, 12)} ${padRight(typeStr, 9)} ${padRight(catStr, 15)} ${padRight(descStr, 28)} ${amtStr}`;
      if (idx > 0) lines.push('0 -16 Td');
      lines.push(`(${escapePdfText(line)}) Tj`);
    });
    lines.push('ET');

    const stream = lines.join('\n');
    objects[contentNum] = `${contentNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`;
    objects[pageNum] = `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`;
  });

  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`;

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

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export async function exportTransactionsToPdf(
  transactions: Transaction[],
  options?: { subtitle?: string }
) {
  const bytes = buildPdfBytes(transactions, options?.subtitle);
  const fileName = `transactions-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  const file = new File(new Directory(Paths.cache), fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export transactions PDF',
      UTI: 'com.adobe.pdf',
    });
  }

  return { count: transactions.length, uri: file.uri };
}