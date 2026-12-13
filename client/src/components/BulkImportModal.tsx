import React, { useState } from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../api/client';

interface BulkImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

interface ParsedStudentRow {
  rollNo: string;
  name: string;
  batch: string;
  team: string;
  targetAmount: string;
  phone: string;
}

function normalizeKey(k: string): string {
  return k.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function mapRawRow(raw: Record<string, unknown>): ParsedStudentRow {
  const byNorm: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    byNorm[normalizeKey(k)] = v === null || v === undefined ? '' : String(v).trim();
  }
  return {
    rollNo:
      byNorm.rollno || byNorm.roll || byNorm.id || byNorm.regno || byNorm.admissionno || '',
    name: byNorm.name || byNorm.studentname || byNorm.student || '',
    batch: byNorm.batch || byNorm.batchname || byNorm.year || byNorm.class || '',
    team: byNorm.team || byNorm.teamname || byNorm.house || byNorm.group || '',
    targetAmount: byNorm.target || byNorm.targetamount || byNorm.fee || '',
    phone: byNorm.phone || byNorm.mobile || byNorm.contact || '',
  };
}

export function BulkImportModal({
  open,
  onClose,
  onImported,
}: BulkImportModalProps) {
  const [rows, setRows] = useState<ParsedStudentRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  function handleDownloadTemplate() {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ['Roll No', 'Name', 'Batch', 'Team', 'Target', 'Phone'],
      ['ED-101', 'Aarav Nair', 'Batch 1', 'Bulqain', '500', '9847011101'],
      ['ED-102', 'Diya Krishnan', 'Batch 1', 'Juvain', '500', '9847011102'],
      ['ED-201', 'Meera Menon', 'Batch 2', "Sha'ran", '', '9847011201'],
      ['ED-301', 'Rohan Das', 'Batch 3', 'Qazween', '', '9847011301'],
      ['ED-401', 'Ananya Joseph', 'Batch 4', "Ru'yan", '', '9847011401'],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, 'edulit-students-template.xlsx');
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setResultMsg('');
    setFileName(file.name);

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
        defval: '',
      });
      const mapped = jsonRows
        .map(mapRawRow)
        .filter((r) => r.name || r.batch || r.team || r.rollNo);
      if (mapped.length === 0) {
        setError('No rows found in the uploaded file.');
        setRows([]);
        return;
      }
      setRows(mapped);
    } catch {
      setError('Could not read file. Please upload a valid .csv or .xlsx spreadsheet.');
      setRows([]);
    }
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.importStudents(
        rows.map((r) => ({
          rollNo: r.rollNo,
          name: r.name,
          batch: r.batch,
          team: r.team,
          targetAmount: r.targetAmount === '' ? null : Number(r.targetAmount),
          phone: r.phone,
        }))
      );
      setResultMsg(
        `Imported ${res.inserted} new, updated ${res.updated} existing.${
          res.errors.length ? ` Skipped ${res.errors.length} row(s).` : ''
        }`
      );
      if (res.errors.length > 0) {
        setError(res.errors.slice(0, 4).join(' | '));
      }
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk import failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-modal-pop max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Bulk Import Students (CSV / Excel)
            </h2>
            <p className="text-xs text-slate-500">
              Missing Batches and Teams are created automatically during import
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
              <div className="text-xs">
                <div className="font-semibold text-slate-800">
                  Required columns: Name, Batch, Team
                </div>
                <div className="text-slate-500">
                  Optional: Roll No, Target, Phone
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              Sample Template (.xlsx)
            </button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-6 py-6 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
            <Upload className="h-6 w-6 text-blue-600" />
            <div className="text-sm font-semibold text-slate-800">
              {fileName || 'Choose .csv or .xlsx student sheet'}
            </div>
            <div className="text-xs text-slate-500">
              Click to browse your spreadsheet
            </div>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}
          {resultMsg && (
            <div className="rounded-lg bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              {resultMsg}
            </div>
          )}

          {rows.length > 0 && (
            <div className="max-h-56 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Roll No</th>
                    <th className="px-3 py-2 font-semibold">Name</th>
                    <th className="px-3 py-2 font-semibold">Batch</th>
                    <th className="px-3 py-2 font-semibold">Team</th>
                    <th className="px-3 py-2 font-semibold">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 50).map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-mono-num text-slate-600">
                        {r.rollNo || '—'}
                      </td>
                      <td className="px-3 py-1.5 font-medium text-slate-900">
                        {r.name || <span className="text-rose-600">Missing</span>}
                      </td>
                      <td className="px-3 py-1.5 text-slate-700">
                        {r.batch || <span className="text-rose-600">Missing</span>}
                      </td>
                      <td className="px-3 py-1.5 text-slate-700">
                        {r.team || <span className="text-rose-600">Missing</span>}
                      </td>
                      <td className="px-3 py-1.5 font-mono-num text-slate-600">
                        {r.targetAmount || 'Default'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 50 && (
                <div className="bg-slate-50 px-3 py-1.5 text-center text-[11px] text-slate-500">
                  Showing first 50 of {rows.length} rows
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={rows.length === 0 || submitting}
              onClick={handleImport}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Importing...' : `Import ${rows.length} Student(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
