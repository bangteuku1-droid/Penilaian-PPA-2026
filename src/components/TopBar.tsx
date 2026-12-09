import { LogIn, LogOut, Printer, User } from 'lucide-react';
import type { MainTab } from '../types/assessment';

interface TopBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onOpenPrintExport: () => void;
  userEmail: string | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: MainTab; label: string }> = [
  { id: 'input', label: 'Input Nilai' },
  { id: 'deskripsi', label: 'Deskripsi Rapor' },
  { id: 'rekap', label: 'Rekap Mapel' },
  { id: 'master', label: 'Master Data' },
  { id: 'pengaturan', label: 'Pengaturan' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenPrintExport,
  userEmail,
  authBusy,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('input')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-left text-base font-bold tracking-tight text-slate-900 hover:text-sky-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          Rekap Nilai SD (PPA 2025)
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative cursor-pointer whitespace-nowrap shrink-0 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded ${
                  isActive
                    ? 'text-sky-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-sky-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Teacher Account + Primary Print/Export */}
        <div className="flex items-center gap-2.5 shrink-0">
          {userEmail ? (
            <div className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
              <User className="h-3.5 w-3.5 text-sky-700 shrink-0" aria-hidden="true" />
              <span className="max-w-[140px] truncate font-medium">{userEmail}</span>
              <button
                type="button"
                onClick={onSignOut}
                title="Keluar akun guru"
                className="cursor-pointer inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <LogIn className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              <span>{authBusy ? 'Memproses...' : 'Masuk Akun Guru'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPrintExport}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cetak / Ekspor</span>
          </button>
        </div>
      </div>

      {/* Mobile horizontal navigation bar */}
      <nav
        aria-label="Navigasi mobile"
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 px-2 rounded-md transition-colors ${
                isActive
                  ? 'bg-sky-50 text-sky-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
