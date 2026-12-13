# Edulit Fund Collection & Expense Admin Portal

A unified local full-stack Admin portal for managing **Edulit** fest fund collections, student payment statuses, Cash/UPI entries, fest expenses, and downloadable reports.

## Features

- **Admin-Only Portal Authentication**: First-run Admin account setup, session cookie login/logout, and password management in Settings.
- **Overall Treasury Dashboard**: Live totals for Fund Collected, Expenses Spent, Net Balance, **Cash-in-Hand**, **UPI Balance**, student status counts (`Paid`, `Partial`, `Unpaid`), Batch-wise progress, and Team-wise leaderboard.
- **Student Data & Status (Batch-wise & Team-wise)**: Track student targets (`Individual Override → Batch Target → Global Default`), add/edit students manually, or bulk import via `.csv` / `.xlsx` spreadsheets.
- **Cash & UPI Fund Collection**: Record multiple Cash and UPI payments per student with sequential receipts (`EDU-0001`), optional UTR/UPI reference, and voiding support.
- **Expenses Tracker**: Log Cash and UPI fest expenses across categories (`Stage & Sound`, `Decor & Printing`, `Food & Refreshments`, `Prizes & Mementos`, `Travel & Logistics`, `Hospitality & Guests`, `Misc`) with optional team attribution.
- **Reports & Exports**: View and download **Batch-wise**, **Team-wise**, **Individual Overall (Top to Bottom & Bottom to Top)**, and **Expenses & Net Treasury** reports in **CSV**, **Excel (`.xlsx`)**, and **PDF (`.pdf`)**.

## Quick Start

```bash
# Development mode (API on :4000 + Vite UI on :5173)
npm run dev

# Run backend API integration tests
npm test

# Production build & single-port server (http://localhost:4000)
npm run build
npm start
```

Data is stored locally in `server/data/edulit.db` (SQLite via Node 24 `node:sqlite`).
