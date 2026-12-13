import { Router } from 'express';
import {
  queryBatchSummaries,
  queryStudents,
  queryTeamSummaries,
} from '../queries.js';
import { buildCsv, buildWorkbookBuffer } from '../utils/exportHelpers.js';

function sendExport(res, format, filenameBase, sheets) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    const primary = sheets[0];
    const csv = buildCsv(primary.headers, primary.rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filenameBase}-${dateStamp}.csv"`
    );
    return res.send(csv);
  }

  if (format === 'xlsx') {
    const buf = buildWorkbookBuffer(sheets);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filenameBase}-${dateStamp}.xlsx"`
    );
    return res.send(buf);
  }

  return null;
}

export function createReportsRouter(db) {
  const router = Router();

  router.get('/batch', (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    const batchId = req.query.batchId ? Number(req.query.batchId) : null;

    let summaries = queryBatchSummaries(db);
    if (batchId) {
      summaries = summaries.filter((b) => b.id === batchId);
    }

    const students = queryStudents(db, {
      batchId,
      sort: 'top_to_bottom',
    });

    if (format === 'csv' || format === 'xlsx') {
      const summarySheet = {
        name: 'Batch Summary',
        headers: [
          'Batch',
          'Students',
          'Paid',
          'Partial',
          'Unpaid',
          'Target (INR)',
          'Cash Collected (INR)',
          'UPI Collected (INR)',
          'Total Collected (INR)',
          'Pending Balance (INR)',
          'Completion %',
        ],
        rows: summaries.map((b) => [
          b.name,
          b.student_count,
          b.paid_count,
          b.partial_count,
          b.unpaid_count,
          b.total_target,
          b.cash_collected,
          b.upi_collected,
          b.total_collected,
          b.pending_balance,
          `${b.completion_pct}%`,
        ]),
      };

      const studentSheet = {
        name: 'Batch Students',
        headers: [
          'Batch',
          'Roll No',
          'Student Name',
          'Team',
          'Target (INR)',
          'Cash (INR)',
          'UPI (INR)',
          'Total Paid (INR)',
          'Balance (INR)',
          'Status',
        ],
        rows: students.map((s) => [
          s.batch_name,
          s.roll_no || '-',
          s.name,
          s.team_name,
          s.target_amount,
          s.cash_paid,
          s.upi_paid,
          s.total_paid,
          s.balance,
          s.status,
        ]),
      };

      // If filtering a single batch and requesting CSV, return that batch's students; otherwise return summary first (and both sheets for XLSX)
      const sheets =
        format === 'csv' && batchId
          ? [studentSheet]
          : [summarySheet, studentSheet];
      const namePart = batchId && summaries[0]
        ? `edulit-batch-${summaries[0].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        : 'edulit-batch-wise-report';

      return sendExport(res, format, namePart, sheets);
    }

    return res.json({ summaries, students });
  });

  router.get('/team', (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    const teamId = req.query.teamId ? Number(req.query.teamId) : null;

    let summaries = queryTeamSummaries(db);
    if (teamId) {
      summaries = summaries.filter((t) => t.id === teamId);
    }

    const students = queryStudents(db, {
      teamId,
      sort: 'top_to_bottom',
    });

    if (format === 'csv' || format === 'xlsx') {
      const summarySheet = {
        name: 'Team Summary',
        headers: [
          'Team',
          'Leader',
          'Students',
          'Paid',
          'Partial',
          'Unpaid',
          'Target (INR)',
          'Cash Collected (INR)',
          'UPI Collected (INR)',
          'Total Collected (INR)',
          'Pending Balance (INR)',
          'Team Expenses (INR)',
          'Completion %',
        ],
        rows: summaries.map((t) => [
          t.name,
          t.leader_name || '-',
          t.student_count,
          t.paid_count,
          t.partial_count,
          t.unpaid_count,
          t.total_target,
          t.cash_collected,
          t.upi_collected,
          t.total_collected,
          t.pending_balance,
          t.team_expenses,
          `${t.completion_pct}%`,
        ]),
      };

      const studentSheet = {
        name: 'Team Students',
        headers: [
          'Team',
          'Roll No',
          'Student Name',
          'Batch',
          'Target (INR)',
          'Cash (INR)',
          'UPI (INR)',
          'Total Paid (INR)',
          'Balance (INR)',
          'Status',
        ],
        rows: students.map((s) => [
          s.team_name,
          s.roll_no || '-',
          s.name,
          s.batch_name,
          s.target_amount,
          s.cash_paid,
          s.upi_paid,
          s.total_paid,
          s.balance,
          s.status,
        ]),
      };

      const sheets =
        format === 'csv' && teamId
          ? [studentSheet]
          : [summarySheet, studentSheet];
      const namePart = teamId && summaries[0]
        ? `edulit-team-${summaries[0].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        : 'edulit-team-wise-report';

      return sendExport(res, format, namePart, sheets);
    }

    return res.json({ summaries, students });
  });

  router.get('/individual', (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    const order = String(req.query.order || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';
    const batchId = req.query.batchId ? Number(req.query.batchId) : null;
    const teamId = req.query.teamId ? Number(req.query.teamId) : null;
    const status = req.query.status ? String(req.query.status) : null;

    const rawStudents = queryStudents(db, {
      batchId,
      teamId,
      status,
      sort: order === 'asc' ? 'bottom_to_top' : 'top_to_bottom',
    });

    const students = rawStudents.map((s, idx) => ({
      rank: idx + 1,
      ...s,
    }));

    const totals = students.reduce(
      (acc, s) => {
        acc.totalTarget += s.target_amount;
        acc.cashCollected += s.cash_paid;
        acc.upiCollected += s.upi_paid;
        acc.totalCollected += s.total_paid;
        acc.pendingBalance += s.balance;
        return acc;
      },
      {
        count: students.length,
        totalTarget: 0,
        cashCollected: 0,
        upiCollected: 0,
        totalCollected: 0,
        pendingBalance: 0,
      }
    );

    if (format === 'csv' || format === 'xlsx') {
      const label = order === 'desc' ? 'Top to Bottom' : 'Bottom to Top';
      const sheet = {
        name: `Individual (${label})`,
        headers: [
          'Rank',
          'Roll No',
          'Student Name',
          'Batch',
          'Team',
          'Target (INR)',
          'Cash Paid (INR)',
          'UPI Paid (INR)',
          'Total Paid (INR)',
          'Balance (INR)',
          'Status',
        ],
        rows: students.map((s) => [
          s.rank,
          s.roll_no || '-',
          s.name,
          s.batch_name,
          s.team_name,
          s.target_amount,
          s.cash_paid,
          s.upi_paid,
          s.total_paid,
          s.balance,
          s.status,
        ]),
      };

      const filenameBase =
        order === 'desc'
          ? 'edulit-individual-top-to-bottom'
          : 'edulit-individual-bottom-to-top';

      return sendExport(res, format, filenameBase, [sheet]);
    }

    return res.json({ order, students, totals });
  });

  router.get('/expenses', (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    const category = req.query.category ? String(req.query.category) : null;
    const mode = req.query.mode ? String(req.query.mode).toUpperCase() : null;
    const teamId = req.query.teamId ? Number(req.query.teamId) : null;

    const where = [];
    const params = [];
    if (category && category !== 'ALL') {
      where.push('e.category = ?');
      params.push(category);
    }
    if (mode && ['CASH', 'UPI'].includes(mode)) {
      where.push('e.payment_mode = ?');
      params.push(mode);
    }
    if (teamId) {
      where.push('e.team_id = ?');
      params.push(teamId);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const expenses = db
      .prepare(
        `SELECT e.*, tm.name AS team_name
         FROM expenses e
         LEFT JOIN teams tm ON tm.id = e.team_id
         ${whereSql}
         ORDER BY e.spent_at DESC, e.id DESC`
      )
      .all(...params);

    const collected = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_collected,
           COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0) AS upi_collected
         FROM transactions`
      )
      .get();

    const spentAll = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_spent,
           COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0) AS upi_spent
         FROM expenses`
      )
      .get();

    const treasury = {
      cashCollected: collected.cash_collected || 0,
      upiCollected: collected.upi_collected || 0,
      totalCollected:
        (collected.cash_collected || 0) + (collected.upi_collected || 0),
      cashSpent: spentAll.cash_spent || 0,
      upiSpent: spentAll.upi_spent || 0,
      totalSpent: (spentAll.cash_spent || 0) + (spentAll.upi_spent || 0),
      cashInHand: (collected.cash_collected || 0) - (spentAll.cash_spent || 0),
      upiBalance: (collected.upi_collected || 0) - (spentAll.upi_spent || 0),
      netBalance:
        (collected.cash_collected || 0) +
        (collected.upi_collected || 0) -
        ((spentAll.cash_spent || 0) + (spentAll.upi_spent || 0)),
    };

    if (format === 'csv' || format === 'xlsx') {
      const expenseSheet = {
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
      };

      const treasurySheet = {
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
      };

      return sendExport(res, format, 'edulit-expenses-report', [
        expenseSheet,
        treasurySheet,
      ]);
    }

    return res.json({ expenses, treasury });
  });

  router.get('/target-status', (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    const completion = String(req.query.completion || 'ALL').toUpperCase();
    const batchId = req.query.batchId ? Number(req.query.batchId) : null;
    const teamId = req.query.teamId ? Number(req.query.teamId) : null;

    const allStudents = queryStudents(db, {
      batchId,
      teamId,
      sort: 'name',
    });

    const finished = allStudents
      .filter((s) => s.status === 'PAID')
      .sort((a, b) => b.total_paid - a.total_paid || a.name.localeCompare(b.name));

    const notFinished = allStudents
      .filter((s) => s.status !== 'PAID')
      .sort(
        (a, b) =>
          b.balance - a.balance ||
          a.total_paid - b.total_paid ||
          a.name.localeCompare(b.name)
      );

    const students =
      completion === 'FINISHED'
        ? finished
        : completion === 'NOT_FINISHED'
          ? notFinished
          : [...notFinished, ...finished];

    const summary = {
      totalStudents: allStudents.length,
      finishedCount: finished.length,
      notFinishedCount: notFinished.length,
      completionPct:
        allStudents.length > 0
          ? Number(((finished.length * 100) / allStudents.length).toFixed(1))
          : 0,
      finishedCollected: finished.reduce((sum, s) => sum + s.total_paid, 0),
      notFinishedCollected: notFinished.reduce((sum, s) => sum + s.total_paid, 0),
      notFinishedPending: notFinished.reduce((sum, s) => sum + s.balance, 0),
    };

    const byBatchMap = new Map();
    const byTeamMap = new Map();
    for (const s of allStudents) {
      const bEntry = byBatchMap.get(s.batch_name) || {
        name: s.batch_name,
        total: 0,
        finishedCount: 0,
        notFinishedCount: 0,
        pendingBalance: 0,
      };
      bEntry.total += 1;
      if (s.status === 'PAID') bEntry.finishedCount += 1;
      else {
        bEntry.notFinishedCount += 1;
        bEntry.pendingBalance += s.balance;
      }
      byBatchMap.set(s.batch_name, bEntry);

      const tEntry = byTeamMap.get(s.team_name) || {
        name: s.team_name,
        color: s.team_color,
        total: 0,
        finishedCount: 0,
        notFinishedCount: 0,
        pendingBalance: 0,
      };
      tEntry.total += 1;
      if (s.status === 'PAID') tEntry.finishedCount += 1;
      else {
        tEntry.notFinishedCount += 1;
        tEntry.pendingBalance += s.balance;
      }
      byTeamMap.set(s.team_name, tEntry);
    }

    const batchBreakdown = Array.from(byBatchMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );
    const teamBreakdown = Array.from(byTeamMap.values()).sort(
      (a, b) => b.finishedCount - a.finishedCount || a.name.localeCompare(b.name)
    );

    if (format === 'csv' || format === 'xlsx') {
      const toRow = (s) => [
        s.status === 'PAID' ? 'Target Finished' : 'Target Not Finished',
        s.roll_no || '-',
        s.name,
        s.batch_name,
        s.team_name,
        s.target_amount,
        s.cash_paid,
        s.upi_paid,
        s.total_paid,
        s.balance,
        s.status,
      ];
      const headers = [
        'Target Status',
        'Roll No',
        'Student Name',
        'Batch',
        'Team',
        'Target (INR)',
        'Cash Paid (INR)',
        'UPI Paid (INR)',
        'Total Paid (INR)',
        'Pending Balance (INR)',
        'Payment Status',
      ];

      const primarySheet = {
        name:
          completion === 'FINISHED'
            ? 'Target Finished'
            : completion === 'NOT_FINISHED'
              ? 'Target Not Finished'
              : 'All Target Status',
        headers,
        rows: students.map(toRow),
      };

      const finishedSheet = {
        name: 'Target Finished',
        headers,
        rows: finished.map(toRow),
      };

      const notFinishedSheet = {
        name: 'Target Not Finished',
        headers,
        rows: notFinished.map(toRow),
      };

      const sheets =
        completion === 'ALL'
          ? [primarySheet, notFinishedSheet, finishedSheet]
          : [primarySheet];

      const slug =
        completion === 'FINISHED'
          ? 'edulit-target-finished'
          : completion === 'NOT_FINISHED'
            ? 'edulit-target-not-finished'
            : 'edulit-target-status-report';

      return sendExport(res, format, slug, sheets);
    }

    return res.json({
      completion,
      summary,
      finished,
      notFinished,
      students,
      batchBreakdown,
      teamBreakdown,
    });
  });

  return router;
}
