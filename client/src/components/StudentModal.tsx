import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';
import type { BatchSummary, StudentRecord, TeamSummary } from '../types';

interface StudentModalProps {
  open: boolean;
  editingStudent: StudentRecord | null;
  batches: BatchSummary[];
  teams: TeamSummary[];
  onClose: () => void;
  onSaved: () => void;
}

export function StudentModal({
  open,
  editingStudent,
  batches,
  teams,
  onClose,
  onSaved,
}: StudentModalProps) {
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [batchId, setBatchId] = useState('');
  const [newBatchName, setNewBatchName] = useState('');
  const [teamId, setTeamId] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingStudent) {
      setName(editingStudent.name);
      setRollNo(editingStudent.roll_no || '');
      setBatchId(String(editingStudent.batch_id));
      setNewBatchName('');
      setTeamId(String(editingStudent.team_id));
      setNewTeamName('');
      setTargetAmount(
        editingStudent.student_target_override !== null
          ? String(editingStudent.student_target_override)
          : ''
      );
      setPhone(editingStudent.phone || '');
    } else {
      setName('');
      setRollNo('');
      setBatchId(batches[0] ? String(batches[0].id) : '__NEW__');
      setNewBatchName('');
      setTeamId(teams[0] ? String(teams[0].id) : '__NEW__');
      setNewTeamName('');
      setTargetAmount('');
      setPhone('');
    }
  }, [open, editingStudent, batches, teams]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Student name is required');
      return;
    }

    const usingNewBatch = batchId === '__NEW__';
    const usingNewTeam = teamId === '__NEW__';
    if (usingNewBatch && !newBatchName.trim()) {
      setError('Enter a batch name');
      return;
    }
    if (usingNewTeam && !newTeamName.trim()) {
      setError('Enter a team name');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        rollNo: rollNo.trim(),
        batchId: usingNewBatch ? undefined : Number(batchId),
        batchName: usingNewBatch ? newBatchName.trim() : undefined,
        teamId: usingNewTeam ? undefined : Number(teamId),
        teamName: usingNewTeam ? newTeamName.trim() : undefined,
        targetAmount: targetAmount.trim() === '' ? null : Number(targetAmount),
        phone: phone.trim(),
      };

      if (editingStudent) {
        await api.updateStudent(editingStudent.id, payload);
      } else {
        await api.createStudent(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-modal-pop max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            {editingStudent ? 'Edit Student' : 'Add Student'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Nair"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Roll / ID No
              </label>
              <input
                type="text"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="ED-101"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Batch
              </label>
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
                <option value="__NEW__">+ Create new batch...</option>
              </select>
              {batchId === '__NEW__' && (
                <input
                  type="text"
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  placeholder="New batch name (e.g. 2024-27)"
                  className="mt-2 w-full rounded-lg border border-blue-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Team
              </label>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
                <option value="__NEW__">+ Create new team...</option>
              </select>
              {teamId === '__NEW__' && (
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="New team name (e.g. Orators)"
                  className="mt-2 w-full rounded-lg border border-blue-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Custom Target Override (₹, optional)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="Uses batch target"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Phone (optional)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98xxxxxxxx"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingStudent ? 'Update Student' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
