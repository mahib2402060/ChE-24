import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Clock,
  Download,
  FileWarning,
  MapPin,
  Pin,
  Radio,
  Sparkles,
  UserCheck,
  Vote,
} from 'lucide-react';
import {
  DAY_NAMES,
  formatDateCountdown,
  formatDueCountdown,
  formatRelativeTime,
  formatShortDate,
  formatTime12,
  getDaysUntilDate,
  timeToMinutes,
} from '../lib/format';
import type {
  AppTab,
  AssignmentItem,
  ClassRoutineSlot,
  CTExam,
  MoreSection,
  Notice,
  Poll,
  PollOption,
  PollVote,
  ResourceItem,
  Subsection,
} from '../types/database';

interface HomeDashboardProps {
  notices: Notice[];
  routine: ClassRoutineSlot[];
  ctRoutine: CTExam[];
  resources: ResourceItem[];
  assignments: AssignmentItem[];
  polls: Poll[];
  pollOptions: PollOption[];
  pollVotes: PollVote[];
  studentPortal: Subsection;
  onChangePortal: (portal: Subsection) => void;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  onNavigateTab: (tab: AppTab, routineSubTab?: 'class' | 'ct') => void;
  onNavigateMore: (section: MoreSection) => void;
}

export function HomeDashboard({
  notices,
  routine,
  ctRoutine,
  resources,
  assignments,
  polls,
  pollOptions,
  pollVotes,
  studentPortal,
  onChangePortal,
  canInstallPWA,
  onInstallPWA,
  onNavigateTab,
  onNavigateMore,
}: HomeDashboardProps) {
  const now = new Date();
  const todayDay = now.getDay();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const portalRoutine = routine.filter(
    (r) => studentPortal === 'ALL' || r.subsection === 'ALL' || r.subsection === studentPortal
  );
  const portalCTs = ctRoutine.filter(
    (c) => studentPortal === 'ALL' || c.subsection === 'ALL' || c.subsection === studentPortal
  );

  const todaysClasses = portalRoutine
    .filter((r) => r.day_of_week === todayDay && r.status !== 'cancelled')
    .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

  const currentClass = todaysClasses.find(
    (c) => nowMins >= timeToMinutes(c.start_time) && nowMins <= timeToMinutes(c.end_time)
  );
  const nextTodayClass = todaysClasses.find((c) => timeToMinutes(c.start_time) > nowMins);

  let upcomingClass: { slot: ClassRoutineSlot; dayLabel: string; state: 'now' | 'today' | 'upcoming' } | null = null;
  if (currentClass) {
    upcomingClass = { slot: currentClass, dayLabel: 'Happening Now', state: 'now' };
  } else if (nextTodayClass) {
    upcomingClass = { slot: nextTodayClass, dayLabel: 'Today · Up Next', state: 'today' };
  } else {
    for (let offset = 1; offset <= 7; offset++) {
      const d = (todayDay + offset) % 7;
      const daySlots = portalRoutine
        .filter((r) => r.day_of_week === d && r.status !== 'cancelled')
        .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));
      if (daySlots.length > 0) {
        upcomingClass = {
          slot: daySlots[0],
          dayLabel: offset === 1 ? 'Tomorrow' : DAY_NAMES[d],
          state: 'upcoming',
        };
        break;
      }
    }
  }

  const pinnedNotice = notices.find((n) => n.is_pinned) || notices[0] || null;
  const upcomingCTs = portalCTs
    .filter((c) => c.status !== 'completed' && getDaysUntilDate(c.exam_date) >= 0)
    .sort((a, b) => a.exam_date.localeCompare(b.exam_date));
  const nextCT = upcomingCTs[0] || null;
  const updatedCTCount = portalCTs.filter((c) => c.status === 'updated' || c.status === 'postponed').length;

  const upcomingAssignments = assignments
    .filter((a) => new Date(a.due_at).getTime() >= Date.now() - 86400000)
    .slice(0, 3);

  const activePoll = polls.find((p) => p.is_active) || null;
  const activePollVotes = activePoll ? pollVotes.filter((v) => v.poll_id === activePoll.id).length : 0;
  const activePollOpts = activePoll ? pollOptions.filter((o) => o.poll_id === activePoll.id).length : 0;

  return (
    <div className="space-y-5">
      {/* PWA Install Prompt */}
      {canInstallPWA && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 dark:border-brand-500/30 dark:bg-brand-500/10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Download className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Install ClassHub App</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">Add to your phone home screen for one-tap access.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onInstallPWA}
            className="shrink-0 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-700"
          >
            Install
          </button>
        </div>
      )}

      {/* Hero: Live Current / Next Class */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-blue-700 to-indigo-800 p-5 text-white shadow-lg sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-14 -left-10 h-40 w-40 rounded-full bg-sky-400/20 blur-2xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
              {upcomingClass?.state === 'now' ? (
                <Radio className="h-3.5 w-3.5 animate-pulse text-emerald-300" />
              ) : (
                <CalendarClock className="h-3.5 w-3.5 text-sky-200" />
              )}
              {upcomingClass ? upcomingClass.dayLabel : 'Class Routine'}
            </span>
            <div className="inline-flex rounded-full bg-white/15 p-0.5 text-[11px] font-bold backdrop-blur-sm">
              {(['A1', 'A2', 'ALL'] as Subsection[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangePortal(p)}
                  className={`rounded-full px-2.5 py-0.5 transition ${
                    studentPortal === p ? 'bg-white text-brand-700 shadow-xs' : 'text-white/85 hover:text-white'
                  }`}
                >
                  {p === 'ALL' ? 'All' : p}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('routine', 'class')}
            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/95 transition hover:bg-white/25"
          >
            Full Routine
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {upcomingClass ? (
          <div className="relative mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-white/20 px-2 py-0.5 font-mono text-xs font-semibold">
                {upcomingClass.slot.course_code}
              </span>
              <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-100">
                {upcomingClass.slot.class_type}
              </span>
              {upcomingClass.slot.subsection !== 'ALL' && (
                <span className="rounded-lg bg-amber-300 px-2 py-0.5 text-[11px] font-extrabold text-amber-950">
                  {upcomingClass.slot.subsection}
                </span>
              )}
              {upcomingClass.slot.status === 'rescheduled' && (
                <span className="rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-bold uppercase text-amber-950">
                  Rescheduled
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {upcomingClass.slot.course_title}
            </h2>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-blue-50">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="h-4 w-4 text-sky-200" />
                {formatTime12(upcomingClass.slot.start_time)} – {formatTime12(upcomingClass.slot.end_time)}
              </span>
              {upcomingClass.slot.room && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="h-4 w-4 text-sky-200" />
                  {upcomingClass.slot.room}
                </span>
              )}
              {upcomingClass.slot.instructor && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <UserCheck className="h-4 w-4 text-sky-200" />
                  {upcomingClass.slot.instructor}
                </span>
              )}
            </div>
            {upcomingClass.slot.note && (
              <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-amber-100 backdrop-blur-sm">
                CR Note: {upcomingClass.slot.note}
              </p>
            )}
          </div>
        ) : (
          <div className="relative mt-4">
            <h2 className="font-display text-xl font-bold">No classes scheduled yet</h2>
            <p className="mt-1 text-sm text-blue-100">Once CR adds the weekly timetable, your live next class appears here.</p>
          </div>
        )}
      </section>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('notices')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-brand-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-extrabold leading-tight">{notices.length}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Notices</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('routine', 'ct')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-amber-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <FileWarning className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-extrabold leading-tight">{upcomingCTs.length}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {updatedCTCount > 0 ? `${updatedCTCount} updated` : 'CTs Left'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('resources')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-brand-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-extrabold leading-tight">{resources.length}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Resources</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateMore('assignments')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-emerald-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-extrabold leading-tight">{upcomingAssignments.length}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Deadlines</div>
          </div>
        </button>
      </div>

      {/* Pinned Notice + Next CT Split Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Pinned Notice */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              {pinnedNotice?.is_pinned ? <Pin className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
              {pinnedNotice?.is_pinned ? 'Pinned Notice' : 'Latest Notice'}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('notices')}
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              See all
            </button>
          </div>
          {pinnedNotice ? (
            <div className="mt-3 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  {pinnedNotice.category}
                </span>
                {pinnedNotice.course_code && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {pinnedNotice.course_code}
                  </span>
                )}
                <span className="text-[11px] text-slate-400">{formatRelativeTime(pinnedNotice.created_at)}</span>
              </div>
              <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                {pinnedNotice.title}
              </h3>
              <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {pinnedNotice.body}
              </p>
              <p className="mt-2.5 text-[11px] font-medium text-slate-400">
                Posted by <span className="font-semibold text-slate-600 dark:text-slate-300">{pinnedNotice.posted_by}</span>
                {pinnedNotice.updated_by && pinnedNotice.updated_by !== pinnedNotice.posted_by && (
                  <> · Edited by <span className="font-semibold text-slate-600 dark:text-slate-300">{pinnedNotice.updated_by}</span></>
                )}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No notices posted yet.</p>
          )}
        </div>

        {/* Next CT Update Card */}
        <div
          className={`flex flex-col rounded-2xl border p-5 shadow-xs ${
            nextCT?.status === 'updated' || nextCT?.status === 'postponed'
              ? 'border-amber-300 bg-amber-50/50 dark:border-amber-500/40 dark:bg-amber-500/5'
              : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5" />
              Next CT / Update
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('routine', 'ct')}
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              CT Routine
            </button>
          </div>
          {nextCT ? (
            <div className="mt-3 flex-1">
              {(() => {
                const cd = formatDateCountdown(nextCT.exam_date);
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-white dark:text-slate-900">
                      {nextCT.course_code} · {nextCT.ct_label}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                        cd.tone === 'urgent'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          : 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300'
                      }`}
                    >
                      {cd.label}
                    </span>
                    {(nextCT.status === 'updated' || nextCT.status === 'postponed') && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-950">
                        <Sparkles className="h-3 w-3" />
                        {nextCT.status}
                      </span>
                    )}
                  </div>
                );
              })()}
              <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                {nextCT.course_title}
              </h3>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                {formatShortDate(nextCT.exam_date)} · {nextCT.exam_time}
                {nextCT.room ? ` · ${nextCT.room}` : ''}
              </p>
              {nextCT.update_note && (
                <p className="mt-2 rounded-xl border border-amber-200 bg-amber-100/70 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                  Update: {nextCT.update_note}
                </p>
              )}
              <p className="mt-2.5 text-[11px] font-medium text-slate-400">
                Updated by <span className="font-semibold text-slate-600 dark:text-slate-300">{nextCT.updated_by || 'CR 1'}</span>
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No upcoming CTs right now.</p>
          )}
        </div>
      </div>

      {/* Upcoming Deadlines + Active Poll */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Upcoming Deadlines
            </span>
            <button
              type="button"
              onClick={() => onNavigateMore('assignments')}
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View all
            </button>
          </div>
          <div className="mt-3 space-y-2.5">
            {upcomingAssignments.length > 0 ? (
              upcomingAssignments.map((a) => {
                const cd = formatDueCountdown(a.due_at);
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-brand-600 dark:text-brand-400">
                        {a.course_code}
                      </div>
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{a.title}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold ${
                        cd.tone === 'urgent'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          : cd.tone === 'soon'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {cd.label}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">All clear — no pending assignments!</p>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <Vote className="h-3.5 w-3.5" />
                Active Class Poll
              </span>
              <span className="text-xs font-medium text-slate-400">{activePollVotes} votes</span>
            </div>
            {activePoll ? (
              <>
                <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                  {activePoll.question}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {activePollOpts} options · Live anonymous voting
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No active poll right now.</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigateMore('polls')}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
          >
            {activePoll ? 'Vote Now & Quick Links' : 'Open Polls & Quick Links'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
