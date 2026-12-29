import {
  BellRing,
  CheckSquare,
  ChevronRight,
  Download,
  Shield,
  ShieldCheck,
  Users,
  Vote,
} from 'lucide-react';
import type {
  AppTab,
  AssignmentItem,
  ClassSettings,
  EditHistoryEntry,
  FacultyMember,
  MoreSection,
  Poll,
  PollOption,
  PollVote,
  QuickLink,
} from '../types/database';
import { AssignmentsView } from './AssignmentsView';
import { CRAdminView } from './CRAdminView';
import { FacultyView } from './FacultyView';
import { PollsLinksView } from './PollsLinksView';

interface MoreHubProps {
  section: MoreSection;
  onChangeSection: (section: MoreSection) => void;
  settings: ClassSettings;
  assignments: AssignmentItem[];
  faculty: FacultyMember[];
  polls: Poll[];
  pollOptions: PollOption[];
  pollVotes: PollVote[];
  quickLinks: QuickLink[];
  isCR: boolean;
  crDisplayName: string;
  crRole: 'cr' | 'co_cr' | null;
  sessionUserId: string | null;
  sessionEmail: string | null;
  editHistory: EditHistoryEntry[];
  alertsEnabled: boolean;
  onOpenAlerts: () => void;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  onRefresh: () => void;
  onProfileUpdated: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
  onQuickJump: (tab: AppTab, sub?: 'class' | 'ct') => void;
}

export function MoreHub({
  section,
  onChangeSection,
  settings,
  assignments,
  faculty,
  polls,
  pollOptions,
  pollVotes,
  quickLinks,
  isCR,
  crDisplayName,
  crRole,
  sessionUserId,
  sessionEmail,
  editHistory,
  alertsEnabled,
  onOpenAlerts,
  canInstallPWA,
  onInstallPWA,
  onRefresh,
  onProfileUpdated,
  onToast,
  onQuickJump,
}: MoreHubProps) {
  if (section === 'assignments') {
    return (
      <AssignmentsView
        assignments={assignments}
        isCR={isCR}
        crName={crDisplayName}
        onBack={() => onChangeSection('menu')}
        onRefresh={onRefresh}
        onToast={onToast}
      />
    );
  }

  if (section === 'faculty') {
    return (
      <FacultyView
        faculty={faculty}
        isCR={isCR}
        crName={crDisplayName}
        onBack={() => onChangeSection('menu')}
        onRefresh={onRefresh}
        onToast={onToast}
      />
    );
  }

  if (section === 'polls') {
    return (
      <PollsLinksView
        polls={polls}
        pollOptions={pollOptions}
        pollVotes={pollVotes}
        quickLinks={quickLinks}
        isCR={isCR}
        crName={crDisplayName}
        onBack={() => onChangeSection('menu')}
        onRefresh={onRefresh}
        onToast={onToast}
      />
    );
  }

  if (section === 'admin') {
    return (
      <CRAdminView
        settings={settings}
        isCR={isCR}
        crDisplayName={crDisplayName}
        crRole={crRole}
        sessionUserId={sessionUserId}
        sessionEmail={sessionEmail}
        editHistory={editHistory}
        onBack={() => onChangeSection('menu')}
        onRefresh={onRefresh}
        onProfileUpdated={onProfileUpdated}
        onToast={onToast}
        onQuickJump={onQuickJump}
      />
    );
  }

  const activePollsCount = polls.filter((p) => p.is_active).length;

  const cards = [
    {
      id: 'assignments' as MoreSection,
      title: 'Assignments & Deadlines',
      desc: `${assignments.length} items · Track your personal progress`,
      icon: CheckSquare,
      iconCls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      id: 'faculty' as MoreSection,
      title: 'Faculty & Course Directory',
      desc: `${faculty.length} courses · Emails, rooms & office hours`,
      icon: Users,
      iconCls: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    },
    {
      id: 'polls' as MoreSection,
      title: 'Class Polls & Quick Links',
      desc: `${activePollsCount} open poll · ${quickLinks.length} important class links`,
      icon: Vote,
      iconCls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
    },
    {
      id: 'admin' as MoreSection,
      title: isCR ? `CR Admin Panel (${crDisplayName})` : 'CR Admin Login',
      desc: isCR ? 'Edit display name, class details, password & view edit log' : '2 CR IDs supported · edits track who made each update',
      icon: isCR ? ShieldCheck : Shield,
      iconCls: isCR
        ? 'bg-emerald-600 text-white'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {settings.class_name}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {settings.department} · {settings.semester}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold dark:bg-slate-800">
            CR: {settings.cr_name}
          </span>
          {settings.cr_contact && (
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono dark:bg-slate-800">
              {settings.cr_contact}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenAlerts}
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-amber-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                alertsEnabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
              }`}
            >
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {alertsEnabled ? 'Alerts & Vibration (On)' : 'Alerts & Vibration'}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                CT & Routine reminders with vibrate patterns
              </div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
        </button>

        {cards.map(({ id, title, desc, icon: Icon, iconCls }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChangeSection(id)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-brand-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3.5">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconCls}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">{title}</div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{desc}</div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
          </button>
        ))}
      </div>

      {canInstallPWA && (
        <button
          type="button"
          onClick={onInstallPWA}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3.5 text-sm font-bold text-brand-700 transition hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
        >
          <Download className="h-4.5 w-4.5" />
          Install ClassHub App to Home Screen
        </button>
      )}
    </div>
  );
}
