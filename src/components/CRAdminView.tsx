import { ArrowLeft, History, KeyRound, LogOut, Save, ShieldAlert, ShieldCheck, UserPen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatRelativeTime } from '../lib/format';
import { logEditHistory, supabase } from '../lib/supabase';
import type { AppTab, ClassSettings, EditHistoryEntry } from '../types/database';
import { inputCls, labelCls, primaryBtnCls } from './ModalForm';

interface CRAdminViewProps {
  settings: ClassSettings;
  isCR: boolean;
  crDisplayName: string;
  crRole: 'cr' | 'co_cr' | null;
  sessionUserId: string | null;
  sessionEmail: string | null;
  editHistory: EditHistoryEntry[];
  onBack: () => void;
  onRefresh: () => void;
  onProfileUpdated: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
  onQuickJump: (tab: AppTab, sub?: 'class' | 'ct') => void;
}

const ACTION_BADGE: Record<EditHistoryEntry['action'], string> = {
  created: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  updated: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  deleted: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
};

export function CRAdminView({
  settings,
  isCR,
  crDisplayName,
  crRole,
  sessionUserId,
  sessionEmail,
  editHistory,
  onBack,
  onRefresh,
  onProfileUpdated,
  onToast,
  onQuickJump,
}: CRAdminViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [myDisplayName, setMyDisplayName] = useState(crDisplayName);
  const [savingProfile, setSavingProfile] = useState(false);

  const [appName, setAppName] = useState(settings.app_name);
  const [className, setClassName] = useState(settings.class_name);
  const [department, setDepartment] = useState(settings.department);
  const [semester, setSemester] = useState(settings.semester);
  const [crName, setCrName] = useState(settings.cr_name);
  const [crContact, setCrContact] = useState(settings.cr_contact);
  const [savingSettings, setSavingSettings] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    setMyDisplayName(crDisplayName);
  }, [crDisplayName]);

  useEffect(() => {
    setAppName(settings.app_name);
    setClassName(settings.class_name);
    setDepartment(settings.department);
    setSemester(settings.semester);
    setCrName(settings.cr_name);
    setCrContact(settings.cr_contact);
  }, [settings]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setAuthBusy(false);
    if (error) return onToast(error.message, 'error');
    setPassword('');
    onToast('Signed in! Your edits will be stamped with your CR name.', 'success');
    onRefresh();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    onToast('Signed out of CR mode', 'success');
  };

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionUserId || !myDisplayName.trim()) return;
    setSavingProfile(true);
    const clean = myDisplayName.trim();
    const { error } = await supabase
      .from('cr_admins')
      .update({ display_name: clean })
      .eq('user_id', sessionUserId);
    setSavingProfile(false);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('CR Profile', 'updated', `Display name set to ${clean}`, clean);
    onProfileUpdated();
    onToast(`Display name updated to "${clean}"!`, 'success');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    const { error } = await supabase
      .from('class_settings')
      .update({
        app_name: appName.trim() || 'ClassHub CR',
        class_name: className.trim(),
        department: department.trim(),
        semester: semester.trim(),
        cr_name: crName.trim(),
        cr_contact: crContact.trim(),
        updated_by: crDisplayName || 'CR',
      })
      .eq('id', 1);
    setSavingSettings(false);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Class Settings', 'updated', `${appName.trim() || 'ClassHub CR'} · ${className.trim()}`, crDisplayName);
    onToast('Class identity updated live for all classmates!', 'success');
    onRefresh();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      return onToast('Use at least 8 characters for the new password.', 'error');
    }
    setSavingPw(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPw(false);
    if (error) return onToast(error.message, 'error');
    setNewPassword('');
    onToast('Your CR password was updated!', 'success');
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to More
      </button>

      {!isCR ? (
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-extrabold text-slate-900 dark:text-white">
            CR Admin Sign In
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Each CR has a separate login ID. Every notice, routine update, resource, and edit automatically shows who made it.
          </p>

          <form onSubmit={(e) => void handleSignIn(e)} className="mt-5 space-y-4">
            <div>
              <label className={labelCls}>CR Email</label>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cr1@classhub.app or cr2@classhub.app"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Password</label>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
            <button type="submit" disabled={authBusy} className={`${primaryBtnCls} w-full`}>
              {authBusy ? 'Signing in…' : 'Unlock CR Controls'}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold text-emerald-950 dark:text-emerald-200">
                  {crDisplayName} · {crRole === 'co_cr' ? 'Co-CR' : 'Primary CR'}
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  {sessionEmail} · Your edits are automatically tagged as &ldquo;{crDisplayName}&rdquo;.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>

          {/* Quick Jump */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onQuickJump('notices')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              + Post Notice
            </button>
            <button
              type="button"
              onClick={() => onQuickJump('routine', 'class')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              + Edit Routine
            </button>
            <button
              type="button"
              onClick={() => onQuickJump('routine', 'ct')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              + Update CT
            </button>
            <button
              type="button"
              onClick={() => onQuickJump('resources')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              + Share Resource
            </button>
          </div>

          {/* Display Name */}
          <form
            onSubmit={(e) => void handleSaveDisplayName(e)}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <UserPen className="h-4 w-4 text-brand-600" />
              Your CR Display Name
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Change this to your real name (e.g. &ldquo;Mahib&rdquo; or &ldquo;Rafiq&rdquo;) so classmates and edit logs show exactly who updated each item.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                required
                value={myDisplayName}
                onChange={(e) => setMyDisplayName(e.target.value)}
                placeholder="Your name"
                className={inputCls}
              />
              <button type="submit" disabled={savingProfile} className={`${primaryBtnCls} shrink-0`}>
                {savingProfile ? 'Saving…' : 'Save Name'}
              </button>
            </div>
          </form>

          {/* Class Identity Form */}
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Class Identity & Details
              </h3>
              <span className="text-[11px] font-medium text-slate-400">
                Last edited by <strong className="text-slate-600 dark:text-slate-300">{settings.updated_by || 'CR 1'}</strong>
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>App Name</label>
                <input required value={appName} onChange={(e) => setAppName(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Batch / Section</label>
                <input required value={className} onChange={(e) => setClassName(e.target.value)} placeholder="CSE-22 · Sec A" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Department</label>
                <input value={department} onChange={(e) => setDepartment(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Semester</label>
                <input value={semester} onChange={(e) => setSemester(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>CR Names (Public)</label>
                <input value={crName} onChange={(e) => setCrName(e.target.value)} placeholder="CR 1 & CR 2" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>CR Contact (Phone/Email)</label>
                <input value={crContact} onChange={(e) => setCrContact(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingSettings} className={primaryBtnCls}>
                <Save className="h-4 w-4" />
                {savingSettings ? 'Saving…' : 'Save Class Settings'}
              </button>
            </div>
          </form>

          {/* Recent CR Edit History */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <History className="h-4 w-4 text-brand-600" />
              Recent CR Edit History
            </h3>
            {editHistory.length > 0 ? (
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {editHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-brand-100 px-2 py-0.5 font-bold text-brand-800 dark:bg-brand-500/20 dark:text-brand-200">
                          {h.edited_by}
                        </span>
                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${ACTION_BADGE[h.action]}`}>
                          {h.action}
                        </span>
                        <span className="font-semibold text-slate-500 dark:text-slate-400">{h.section}</span>
                      </div>
                      <p className="mt-1 truncate font-medium text-slate-800 dark:text-slate-100">{h.item_title}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">{formatRelativeTime(h.edited_at)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-xs text-slate-500 dark:bg-slate-800/50">
                No edits logged yet — every notice, routine, CT, resource, or setting change will appear here with the CR&apos;s name.
              </p>
            )}
          </div>

          {/* Change Password */}
          <form
            onSubmit={(e) => void handleChangePassword(e)}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <KeyRound className="h-4 w-4 text-brand-600" />
              Change Your Password ({crDisplayName})
            </h3>
            <div>
              <label className={labelCls}>New Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter a strong new password (8+ chars)"
                className={inputCls}
              />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingPw} className={primaryBtnCls}>
                {savingPw ? 'Updating…' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
