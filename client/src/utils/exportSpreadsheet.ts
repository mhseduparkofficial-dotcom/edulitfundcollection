import * as XLSX from 'xlsx';

export interface SpreadsheetSheet {
  name: string;
  headers: string[];
  rows: Array<Array<string | number | null | undefined>>;
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSpreadsheet(
  format: 'csv' | 'xlsx',
  filenameBase: string,
  sheets: SpreadsheetSheet[]
) {
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'csv') {
    const primary = sheets[0];
    const lines = [primary.headers.map(escapeCsvCell).join(',')];
    for (const row of primary.rows) {
      lines.push(row.map(escapeCsvCell).join(','));
    }
    const csv = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `${filenameBase}-${dateStamp}.csv`);
    return;
  }

  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const aoa = [sheet.headers, ...sheet.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = sheet.headers.map((h, idx) => {
      let maxLen = String(h).length;
      for (const r of sheet.rows) {
        const len = String(r[idx] ?? '').length;
        if (len > maxLen) maxLen = len;
      }
      return { wch: Math.min(Math.max(maxLen + 3, 12), 42) };
    });
    const safeName = String(sheet.name)
      .slice(0, 31)
      .replace(/[\\/?*[\]:]/g, '_');
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }

  const wbOut = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const blob = new Blob([wbOut], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `${filenameBase}-${dateStamp}.xlsx`);
}

export function exportExpensesSpreadsheet(
  format: 'csv' | 'xlsx',
  expenses: Array<{
    expense_no: string;
    spent_at: string;
    title: string;
    category: string;
    paid_to: string;
    team_name: string | null;
    payment_mode: string;
    upi_ref: string;
    amount: number;
    notes: string;
  }>,
  treasury: {
    cashCollected: number;
    upiCollected: number;
    totalCollected: number;
    cashSpent: number;
    upiSpent: number;
    totalSpent: number;
    cashInHand: number;
    upiBalance: number;
    netBalance: number;
  }
) {
  downloadSpreadsheet(format, 'edulit-expenses-report', [
    {
      name: 'Expense Ledger',
      headers: [
        'Voucher No',
        'Date',
        'Title',
        'Category',
        'Paid To',
        'Team',
        'Mode',
        'UPI Ref',
        'Amount (INR)',
        'Notes',
      ],
      rows: expenses.map((e) => [
        e.expense_no,
        e.spent_at ? e.spent_at.slice(0, 10) : '',
        e.title,
        e.category,
        e.paid_to || '-',
        e.team_name || 'General Fest',
        e.payment_mode,
        e.upi_ref || '-',
        e.amount,
        e.notes || '',
      ]),
    },
    {
      name: 'Treasury Balance',
      headers: ['Metric', 'Cash (INR)', 'UPI (INR)', 'Total (INR)'],
      rows: [
        [
          'Total Fund Collected',
          treasury.cashCollected,
          treasury.upiCollected,
          treasury.totalCollected,
        ],
        [
          'Total Expenses Spent',
          treasury.cashSpent,
          treasury.upiSpent,
          treasury.totalSpent,
        ],
        [
          'Net Remaining Balance',
          treasury.cashInHand,
          treasury.upiBalance,
          treasury.netBalance,
        ],
      ],
    },
  ]);
}
