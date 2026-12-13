import React, { useEffect, useState } from 'react';
import { Check, Edit2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import type { BatchSummary, TeamSummary } from '../types';
import { formatCurrency } from '../utils/format';

interface BatchesTeamsPageProps {
  batches: BatchSummary[];
  teams: TeamSummary[];
  onRefresh: () => void;
}

const TEAM_COLORS = [
  '#1D4ED8',
  '#7C3AED',
  '#059669',
  '#D97706',
  '#DC2626',
  '#0891B2',
  '#DB2777',
];

export function BatchesTeamsPage({
  batches,
  teams,
  onRefresh,
}: BatchesTeamsPageProps) {
  const [batchName, setBatchName] = useState('');
  const [batchTarget, setBatchTarget] = useState('');
  const [targetDrafts, setTargetDrafts] = useState<Record<number, string>>({});
  const [savedBatchId, setSavedBatchId] = useState<number | null>(null);
  const [editingBatchId, setEditingBatchId] = useState<number | null>(null);
  const [editingBatchName, setEditingBatchName] = useState('');

  const [teamName, setTeamName] = useState('');
  const [teamLeader, setTeamLeader] = useState('');
  const [teamColor, setTeamColor] = useState(TEAM_COLORS[0]);
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamLeader, setEditTeamLeader] = useState('');
  const [editTeamColor, setEditTeamColor] = useState(TEAM_COLORS[0]);

  const [error, setError] = useState('');

  useEffect(() => {
    const next: Record<number, string> = {};
    for (const b of batches) {
      next[b.id] = b.target_amount !== null ? String(b.target_amount) : '';
    }
    setTargetDrafts(next);
  }, [batches]);

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.createBatch({
        name: batchName.trim(),
        targetAmount: batchTarget.trim() === '' ? null : Number(batchTarget),
      });
      setBatchName('');
      setBatchTarget('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create batch');
    }
  }

  async function handleSaveBatchTarget(b: BatchSummary) {
    setError('');
    const raw = (targetDrafts[b.id] ?? '').trim();
    const nextTarget = raw === '' ? null : Number(raw);
    if (nextTarget !== null && (!Number.isFinite(nextTarget) || nextTarget < 0)) {
      setError('Batch target must be 0 or greater (or blank to use global default)');
      return;
    }
    try {
      await api.updateBatch(b.id, { targetAmount: nextTarget });
      setSavedBatchId(b.id);
      setTimeout(() => {
        setSavedBatchId((prev) => (prev === b.id ? null : prev));
      }, 2000);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update batch target');
    }
  }

  async function handleSaveBatchName(id: number) {
    setError('');
    if (!editingBatchName.trim()) {
      setError('Batch name cannot be empty');
      return;
    }
    try {
      await api.updateBatch(id, { name: editingBatchName.trim() });
      setEditingBatchId(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename batch');
    }
  }

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.createTeam({
        name: teamName.trim(),
        leaderName: teamLeader.trim(),
        color: teamColor,
      });
      setTeamName('');
      setTeamLeader('');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create team');
    }
  }

  async function handleSaveTeamEdit(id: number) {
    setError('');
    if (!editTeamName.trim()) {
      setError('Team name cannot be empty');
      return;
    }
    try {
      await api.updateTeam(id, {
        name: editTeamName.trim(),
        leaderName: editTeamLeader.trim(),
        color: editTeamColor,
      });
      setEditingTeamId(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update team');
    }
  }

  async function handleDeleteBatch(b: BatchSummary) {
    setError('');
    try {
      await api.deleteBatch(b.id);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete batch');
    }
  }

  async function handleDeleteTeam(t: TeamSummary) {
    setError('');
    try {
      await api.deleteTeam(t.id);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete team');
    }
  }

  async function handleRestoreDefaults() {
    setError('');
    try {
      await api.ensureDefaultBatchesTeams();
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore defaults');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Batches &amp; Teams Management
          </h1>
          <p className="text-xs text-slate-500">
            Set custom per-student targets for each Batch (Batch 1 – Batch 7) and manage the 5 fest teams
          </p>
        </div>
        <button
          type="button"
          onClick={handleRestoreDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Ensure Default 7 Batches &amp; 5 Teams
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Batches */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Batches ({batches.length})
            </h2>
            <span className="text-xs text-slate-500">
              No target until fixed per batch
            </span>
          </div>

          <form onSubmit={handleCreateBatch} className="mt-3 flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="New batch name (e.g. Batch 8)"
              className="min-w-[150px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              value={batchTarget}
              onChange={(e) => setBatchTarget(e.target.value)}
              placeholder="Target ₹ (optional)"
              className="w-36 rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Batch
            </button>
          </form>

          <div className="mt-4 divide-y divide-slate-100">
            {batches.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No batches yet
              </div>
            ) : (
              batches.map((b) => {
                const draft = targetDrafts[b.id] ?? '';
                const currentStr =
                  b.target_amount !== null ? String(b.target_amount) : '';
                const isDirty = draft.trim() !== currentStr;

                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-[140px] flex-1">
                      {editingBatchId === b.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingBatchName}
                            onChange={(e) => setEditingBatchName(e.target.value)}
                            className="w-36 rounded-md border border-blue-400 px-2 py-1 text-sm font-semibold focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveBatchName(b.id)}
                            className="rounded-md bg-blue-600 p-1 text-white hover:bg-blue-700"
                            title="Save Name"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBatchId(null)}
                            className="rounded-md bg-slate-100 p-1 text-slate-600 hover:bg-slate-200"
                            title="Cancel"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {b.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBatchId(b.id);
                              setEditingBatchName(b.name);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Rename Batch"
                          >
                            <Edit2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                      <div className="mt-0.5 text-xs text-slate-500">
                        {b.student_count} student(s) · Collected:{' '}
                        <span className="font-mono-num font-semibold text-slate-700">
                          {formatCurrency(b.total_collected)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-slate-300 bg-slate-50/60 px-2 py-1 focus-within:border-blue-500 focus-within:bg-white">
                        <span className="mr-1 text-xs font-semibold text-slate-500">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          aria-label={`Target for ${b.name}`}
                          value={draft}
                          onChange={(e) =>
                            setTargetDrafts((prev) => ({
                              ...prev,
                              [b.id]: e.target.value,
                            }))
                          }
                          placeholder="No target"
                          className="w-20 bg-transparent font-mono-num text-xs font-semibold text-slate-900 focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveBatchTarget(b)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          savedBatchId === b.id
                            ? 'bg-emerald-600 text-white'
                            : isDirty
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {savedBatchId === b.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Save className="h-3.5 w-3.5" />
                            Save
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteBatch(b)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Batch"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Teams */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Teams ({teams.length})
          </h2>
          <form onSubmit={handleCreateTeam} className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team name"
                className="min-w-[140px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={teamLeader}
                onChange={(e) => setTeamLeader(e.target.value)}
                placeholder="Leader name (optional)"
                className="min-w-[140px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Team
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Color:</span>
              {TEAM_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTeamColor(c)}
                  className={`h-5 w-5 rounded-full transition ${
                    teamColor === c ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </form>

          <div className="mt-4 divide-y divide-slate-100">
            {teams.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No teams yet
              </div>
            ) : (
              teams.map((t) =>
                editingTeamId === t.id ? (
                  <div key={t.id} className="space-y-2 py-3">
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={editTeamName}
                        onChange={(e) => setEditTeamName(e.target.value)}
                        placeholder="Team name"
                        className="min-w-[120px] flex-1 rounded-lg border border-blue-400 px-2.5 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        value={editTeamLeader}
                        onChange={(e) => setEditTeamLeader(e.target.value)}
                        placeholder="Leader name"
                        className="min-w-[120px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {TEAM_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setEditTeamColor(c)}
                            className={`h-4 w-4 rounded-full ${
                              editTeamColor === c
                                ? 'ring-2 ring-slate-900 ring-offset-1'
                                : ''
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingTeamId(null)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveTeamEdit(t.id)}
                          className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    key={t.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: t.color }}
                      />
                      <div>
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500">
                          {t.student_count} student(s)
                          {t.leader_name ? ` · Leader: ${t.leader_name}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="mr-1 text-right font-mono-num text-xs font-bold text-slate-800">
                        {formatCurrency(t.total_collected)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTeamId(t.id);
                          setEditTeamName(t.name);
                          setEditTeamLeader(t.leader_name || '');
                          setEditTeamColor(t.color || TEAM_COLORS[0]);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Edit Team"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeam(t)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Team"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
