import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  BatchSummary,
  ExpenseRecord,
  StudentRecord,
  TeamSummary,
} from '../types';
import { formatDateShort, formatPdfCurrency } from './format';

function createBaseDoc(title: string, subtitle: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 56, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 32, 27);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${subtitle}  |  Generated: ${new Date().toLocaleString('en-IN')}`,
    32,
    43
  );
  doc.setTextColor(15, 23, 42);
  return doc;
}

export function exportBatchPdf(
  festName: string,
  summaries: BatchSummary[],
  students: StudentRecord[],
  selectedBatchName?: string
) {
  const doc = createBaseDoc(
    `${festName} — Batch-Wise Fund Report`,
    selectedBatchName ? `Filtered Batch: ${selectedBatchName}` : 'All Batches Overview'
  );

  autoTable(doc, {
    startY: 72,
    head: [[
      'Batch',
      'Students',
      'Paid',
      'Partial',
      'Unpaid',
      'Target',
      'Cash',
      'UPI',
      'Collected',
      'Pending',
      'Progress',
    ]],
    body: summaries.map((b) => [
      b.name,
      b.student_count,
      b.paid_count,
      b.partial_count,
      b.unpaid_count,
      formatPdfCurrency(b.total_target),
      formatPdfCurrency(b.cash_collected),
      formatPdfCurrency(b.upi_collected),
      formatPdfCurrency(b.total_collected),
      formatPdfCurrency(b.pending_balance),
      `${b.completion_pct}%`,
    ]),
    headStyles: { fillColor: [29, 78, 216] },
    styles: { fontSize: 8.5, cellPadding: 5 },
  });

  if (students.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Student Breakdown', 32, finalY);

    autoTable(doc, {
      startY: finalY + 8,
      head: [['Batch', 'Roll No', 'Student', 'Team', 'Target', 'Cash', 'UPI', 'Total Paid', 'Balance', 'Status']],
      body: students.map((s) => [
        s.batch_name,
        s.roll_no || '-',
        s.name,
        s.team_name,
        formatPdfCurrency(s.target_amount),
        formatPdfCurrency(s.cash_paid),
        formatPdfCurrency(s.upi_paid),
        formatPdfCurrency(s.total_paid),
        formatPdfCurrency(s.balance),
        s.status,
      ]),
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 8, cellPadding: 4 },
    });
  }

  doc.save(`edulit-batch-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportTeamPdf(
  festName: string,
  summaries: TeamSummary[],
  students: StudentRecord[],
  selectedTeamName?: string
) {
  const doc = createBaseDoc(
    `${festName} — Team-Wise Fund Report`,
    selectedTeamName ? `Filtered Team: ${selectedTeamName}` : 'All Teams Overview'
  );

  autoTable(doc, {
    startY: 72,
    head: [[
      'Team',
      'Leader',
      'Students',
      'Paid',
      'Partial',
      'Unpaid',
      'Target',
      'Cash',
      'UPI',
      'Collected',
      'Pending',
      'Team Exp.',
      'Progress',
    ]],
    body: summaries.map((t) => [
      t.name,
      t.leader_name || '-',
      t.student_count,
      t.paid_count,
      t.partial_count,
      t.unpaid_count,
      formatPdfCurrency(t.total_target),
      formatPdfCurrency(t.cash_collected),
      formatPdfCurrency(t.upi_collected),
      formatPdfCurrency(t.total_collected),
      formatPdfCurrency(t.pending_balance),
      formatPdfCurrency(t.team_expenses),
      `${t.completion_pct}%`,
    ]),
    headStyles: { fillColor: [124, 58, 237] },
    styles: { fontSize: 8, cellPadding: 4.5 },
  });

  if (students.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Team Student Breakdown', 32, finalY);

    autoTable(doc, {
      startY: finalY + 8,
      head: [['Team', 'Roll No', 'Student', 'Batch', 'Target', 'Cash', 'UPI', 'Total Paid', 'Balance', 'Status']],
      body: students.map((s) => [
        s.team_name,
        s.roll_no || '-',
        s.name,
        s.batch_name,
        formatPdfCurrency(s.target_amount),
        formatPdfCurrency(s.cash_paid),
        formatPdfCurrency(s.upi_paid),
        formatPdfCurrency(s.total_paid),
        formatPdfCurrency(s.balance),
        s.status,
      ]),
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 8, cellPadding: 4 },
    });
  }

  doc.save(`edulit-team-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportIndividualPdf(
  festName: string,
  order: 'desc' | 'asc',
  students: StudentRecord[],
  totals: {
    count: number;
    totalTarget: number;
    cashCollected: number;
    upiCollected: number;
    totalCollected: number;
    pendingBalance: number;
  }
) {
  const directionLabel =
    order === 'desc' ? 'Top to Bottom (Highest -> Lowest)' : 'Bottom to Top (Lowest -> Highest)';
  const doc = createBaseDoc(
    `${festName} — Individual Overall Report`,
    `Order: ${directionLabel}  |  Students: ${totals.count}`
  );

  autoTable(doc, {
    startY: 72,
    head: [[
      'Rank',
      'Roll No',
      'Student Name',
      'Batch',
      'Team',
      'Target',
      'Cash',
      'UPI',
      'Total Paid',
      'Balance',
      'Status',
    ]],
    body: [
      ...students.map((s, idx) => [
        `#${s.rank ?? idx + 1}`,
        s.roll_no || '-',
        s.name,
        s.batch_name,
        s.team_name,
        formatPdfCurrency(s.target_amount),
        formatPdfCurrency(s.cash_paid),
        formatPdfCurrency(s.upi_paid),
        formatPdfCurrency(s.total_paid),
        formatPdfCurrency(s.balance),
        s.status,
      ]),
      [
        'TOTAL',
        '',
        `${totals.count} Students`,
        '',
        '',
        formatPdfCurrency(totals.totalTarget),
        formatPdfCurrency(totals.cashCollected),
        formatPdfCurrency(totals.upiCollected),
        formatPdfCurrency(totals.totalCollected),
        formatPdfCurrency(totals.pendingBalance),
        '',
      ],
    ],
    headStyles: { fillColor: [29, 78, 216] },
    styles: { fontSize: 8, cellPadding: 4.5 },
  });

  const slug = order === 'desc' ? 'top-to-bottom' : 'bottom-to-top';
  doc.save(`edulit-individual-${slug}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportExpensesPdf(
  festName: string,
  expenses: ExpenseRecord[],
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
  const doc = createBaseDoc(
    `${festName} — Expense & Treasury Balance Report`,
    `Expenses Logged: ${expenses.length}`
  );

  autoTable(doc, {
    startY: 72,
    head: [['Treasury Summary', 'Cash', 'UPI', 'Total']],
    body: [
      [
        'Total Fund Collected',
        formatPdfCurrency(treasury.cashCollected),
        formatPdfCurrency(treasury.upiCollected),
        formatPdfCurrency(treasury.totalCollected),
      ],
      [
        'Total Expenses Spent',
        formatPdfCurrency(treasury.cashSpent),
        formatPdfCurrency(treasury.upiSpent),
        formatPdfCurrency(treasury.totalSpent),
      ],
      [
        'Net Remaining Balance',
        formatPdfCurrency(treasury.cashInHand),
        formatPdfCurrency(treasury.upiBalance),
        formatPdfCurrency(treasury.netBalance),
      ],
    ],
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Expense Ledger', 32, finalY);

  autoTable(doc, {
    startY: finalY + 8,
    head: [['Voucher', 'Date', 'Title', 'Category', 'Paid To', 'Team', 'Mode', 'UPI Ref', 'Amount']],
    body: expenses.map((e) => [
      e.expense_no,
      formatDateShort(e.spent_at),
      e.title,
      e.category,
      e.paid_to || '-',
      e.team_name || 'General',
      e.payment_mode,
      e.upi_ref || '-',
      formatPdfCurrency(e.amount),
    ]),
    headStyles: { fillColor: [220, 38, 38] },
    styles: { fontSize: 8, cellPadding: 4 },
  });

  doc.save(`edulit-expenses-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportTargetStatusPdf(
  festName: string,
  completion: 'ALL' | 'FINISHED' | 'NOT_FINISHED',
  summary: {
    totalStudents: number;
    finishedCount: number;
    notFinishedCount: number;
    completionPct: number;
    finishedCollected: number;
    notFinishedCollected: number;
    notFinishedPending: number;
  },
  finished: StudentRecord[],
  notFinished: StudentRecord[]
) {
  const modeLabel =
    completion === 'FINISHED'
      ? 'Target Finished Students Only'
      : completion === 'NOT_FINISHED'
        ? 'Target Not Finished Students Only'
        : `Target Finished (${summary.finishedCount}) & Not Finished (${summary.notFinishedCount})`;

  const doc = createBaseDoc(
    `${festName} — Target Finished vs Not Finished Report`,
    `${modeLabel}  |  Completion: ${summary.completionPct}%  |  Pending Balance: ${formatPdfCurrency(summary.notFinishedPending)}`
  );

  let nextY = 72;

  if (completion !== 'FINISHED') {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Target Not Finished (${notFinished.length} Students — Pending: ${formatPdfCurrency(summary.notFinishedPending)})`,
      32,
      nextY
    );
    autoTable(doc, {
      startY: nextY + 8,
      head: [['Roll No', 'Student', 'Batch', 'Team', 'Target', 'Cash', 'UPI', 'Paid', 'Pending', 'Status']],
      body:
        notFinished.length > 0
          ? notFinished.map((s) => [
              s.roll_no || '-',
              s.name,
              s.batch_name,
              s.team_name,
              formatPdfCurrency(s.target_amount),
              formatPdfCurrency(s.cash_paid),
              formatPdfCurrency(s.upi_paid),
              formatPdfCurrency(s.total_paid),
              formatPdfCurrency(s.balance),
              s.status,
            ])
          : [['-', 'All students have finished their target', '', '', '', '', '', '', '', '']],
      headStyles: { fillColor: [217, 119, 6] },
      styles: { fontSize: 8, cellPadding: 4 },
    });
    nextY =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 22;
  }

  if (completion !== 'NOT_FINISHED') {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Target Finished (${finished.length} Students — Collected: ${formatPdfCurrency(summary.finishedCollected)})`,
      32,
      nextY
    );
    autoTable(doc, {
      startY: nextY + 8,
      head: [['Roll No', 'Student', 'Batch', 'Team', 'Target', 'Cash', 'UPI', 'Total Paid', 'Balance', 'Status']],
      body:
        finished.length > 0
          ? finished.map((s) => [
              s.roll_no || '-',
              s.name,
              s.batch_name,
              s.team_name,
              formatPdfCurrency(s.target_amount),
              formatPdfCurrency(s.cash_paid),
              formatPdfCurrency(s.upi_paid),
              formatPdfCurrency(s.total_paid),
              formatPdfCurrency(s.balance),
              'Finished',
            ])
          : [['-', 'No students have finished their target yet', '', '', '', '', '', '', '', '']],
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 8, cellPadding: 4 },
    });
  }

  const slug =
    completion === 'FINISHED'
      ? 'edulit-target-finished'
      : completion === 'NOT_FINISHED'
        ? 'edulit-target-not-finished'
        : 'edulit-target-status-report';

  doc.save(`${slug}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
