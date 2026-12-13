import { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { AdminUser } from '../types';

export type NavTab =
  | 'dashboard'
  | 'students'
  | 'transactions'
  | 'expenses'
  | 'reports'
  | 'batches_teams'
  | 'settings';

interface SidebarProps {
  festName: string;
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onAddCash: () => void;
  user: AdminUser;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'students', label: 'Students & Status', shortLabel: 'Students', icon: Users },
  { id: 'transactions', label: 'Cash & UPI Log', shortLabel: 'Log', icon: ArrowLeftRight },
  { id: 'expenses', label: 'Expenses Tracker', shortLabel: 'Expenses', icon: Receipt },
  { id: 'reports', label: 'Reports & Exports', shortLabel: 'Reports', icon: FileSpreadsheet },
  { id: 'batches_teams', label: 'Batches & Teams', shortLabel: 'Batches', icon: Layers },
  { id: 'settings', label: 'Settings & Admin', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavTab[] = ['dashboard', 'students', 'expenses'];

export function Sidebar({
  festName,
  activeTab,
  onNavigate,
  onAddCash,
  user,
  onLogout,
}: SidebarProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const isMoreActive =
    activeTab === 'reports' ||
    activeTab === 'transactions' ||
    activeTab === 'batches_teams' ||
    activeTab === 'settings';

  return (
    <>
      {/* Desktop White Frosted Sidebar */}
      <aside className="no-print hidden w-68 shrink-0 flex-col border-r border-slate-200/80 bg-white/90 text-slate-800 backdrop-blur-xl lg:flex lg:min-h-screen">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900">
                {festName}
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Treasury Admin Suite
              </div>
            </div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5 px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-300 ease-out active:scale-[0.98] ${
                  active
                    ? 'glass-tab-active text-blue-700'
                    : 'glass-tab-idle text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                    active
                      ? 'scale-105 text-blue-600'
                      : 'text-slate-400 group-hover:scale-105 group-hover:text-slate-700'
                  }`}
                />
                <span>{item.label}</span>
                {active && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-blue-600/80 shadow-[0_0_8px_rgba(37,99,235,0.6)]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/70 p-4">
          <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-900">
                {user.displayName}
              </div>
              <div className="truncate text-xs text-slate-500">
                @{user.username} · Admin
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div
          className="no-print animate-backdrop-fade fixed inset-0 z-40 flex items-end bg-slate-900/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="animate-modal-pop w-full rounded-t-3xl border-t border-white/80 bg-white/95 p-5 pb-24 shadow-2xl backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {user.displayName}
                  </div>
                  <div className="text-xs text-slate-500">
                    @{user.username} · Admin
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {NAV_ITEMS.filter(
                (item) => !MOBILE_PRIMARY_TABS.includes(item.id)
              ).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      active
                        ? 'glass-tab-active text-blue-700'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onLogout();
                }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Glassmorphism Bottom Navigation Bar */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/85 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-5 items-end gap-1">
          {(['dashboard', 'students'] as NavTab[]).map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onNavigate(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
                  active
                    ? 'glass-tab-active text-blue-700'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-blue-600' : ''}`} />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            aria-label="Add Cash / UPI"
            onClick={() => {
              setMoreOpen(false);
              onAddCash();
            }}
            className="flex flex-col items-center justify-center gap-0.5 pb-0.5 active:scale-95"
          >
            <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/35 ring-4 ring-white/90 transition hover:brightness-110">
              <Plus className="h-6 w-6" />
            </span>
            <span className="text-[10px] font-bold text-blue-700">
              Add Cash
            </span>
          </button>

          {(['expenses'] as NavTab[]).map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onNavigate(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
                  active
                    ? 'glass-tab-active text-blue-700'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-blue-600' : ''}`} />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
              moreOpen || isMoreActive
                ? 'glass-tab-active text-blue-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
