import {
  Bell,
  BellRing,
  BookOpen,
  CalendarClock,
  GraduationCap,
  Home,
  LayoutGrid,
  Moon,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { AppTab, ClassSettings } from '../types/database';

interface LayoutProps {
  settings: ClassSettings;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  urgentCount: number;
  updatedCtCount: number;
  isCR: boolean;
  crDisplayName: string;
  alertsEnabled: boolean;
  liveConnected: boolean;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenAlerts: () => void;
  onOpenCR: () => void;
  onRefresh: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'notices', label: 'Notices', icon: Bell },
  { id: 'routine', label: 'Routine', icon: CalendarClock },
  { id: 'resources', label: 'Resources', icon: BookOpen },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

export function Layout({
  settings,
  activeTab,
  onSelectTab,
  urgentCount,
  updatedCtCount,
  isCR,
  crDisplayName,
  alertsEnabled,
  liveConnected,
  darkMode,
  onToggleDark,
  onOpenAlerts,
  onOpenCR,
  onRefresh,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white lg:dark:border-slate-800 lg:dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-blue-800 text-white shadow-md">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              {settings.app_name}
            </div>
            <div className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              {settings.class_name}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const badge = id === 'notices' ? urgentCount : id === 'routine' ? updatedCtCount : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" />
                  {label}
                </span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      id === 'notices'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
            <span className="flex items-center gap-2 font-medium text-slate-600 dark:text-slate-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  liveConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              {liveConnected ? 'Live Cloud Sync' : 'Syncing…'}
            </span>
            <span className="font-mono text-[10px] text-slate-400">{settings.semester}</span>
          </div>
          <button
            type="button"
            onClick={onOpenCR}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              isCR
                ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {isCR ? <ShieldCheck className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            {isCR ? `${crDisplayName} Active` : 'CR Admin Login'}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/90">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-blue-800 text-white shadow-sm lg:hidden">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white lg:text-lg">
                    {activeTab === 'home' && settings.app_name}
                    {activeTab === 'notices' && 'Notice Arena'}
                    {activeTab === 'routine' && 'Class & CT Routine'}
                    {activeTab === 'resources' && 'Resource Arena'}
                    {activeTab === 'more' && 'Class Hub & Tools'}
                  </h1>
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    title={liveConnected ? 'Connected to live cloud updates' : 'Reconnecting'}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        liveConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-400'
                      }`}
                    />
                    Live
                  </span>
                </div>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {settings.class_name} · {settings.department}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAlerts}
                className={`relative rounded-xl p-2 transition ${
                  alertsEnabled
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
                title="Notifications & Vibration"
                aria-label="Notifications and Vibration"
              >
                {alertsEnabled ? <BellRing className="h-4.5 w-4.5" /> : <Bell className="h-4.5 w-4.5" />}
                {alertsEnabled && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </button>
              <button
                type="button"
                onClick={onRefresh}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                title="Refresh live data"
                aria-label="Refresh live data"
              >
                <RefreshCw className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={onToggleDark}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                title="Toggle dark mode"
                aria-label="Toggle dark mode"
              >
                {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
              </button>
              <button
                type="button"
                onClick={onOpenCR}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                  isCR
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
                aria-label="CR Admin Controls"
              >
                {isCR ? <ShieldCheck className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                <span className="hidden sm:inline">{isCR ? crDisplayName : 'CR'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-5 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Primary Navigation"
        className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/95 lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-2 pt-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const badge = id === 'notices' ? urgentCount : id === 'routine' ? updatedCtCount : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`relative flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? 'bg-brand-50 dark:bg-brand-500/15' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {badge > 0 && (
                    <span
                      className={`absolute right-1 top-0 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                        id === 'notices' ? 'bg-rose-500' : 'bg-amber-500'
                      }`}
                    />
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
