import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatDateTimeLocal, formatDueCountdown, formatRelativeTime } from '../lib/format';
import { logEditHistory, supabase } from '../lib/supabase';
import type { AssignmentItem, AssignmentPriority } from '../types/database';
import { inputCls, labelCls, ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface AssignmentsViewProps {
  assignments: AssignmentItem[];
  isCR: boolean;
  crName: string;
  onBack: () => void;
  onRefresh: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
}

const DONE_KEY = 'classhub_done_assignments_v1';

function loadDone(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(DONE_KEY) || '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function AssignmentsView({ assignments, isCR, crName, onBack, onRefresh, onToast }: AssignmentsViewProps) {
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>(() => loadDone());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AssignmentItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [submissionMode, setSubmissionMode] = useState('Google Classroom');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [priority, setPriority] = useState<AssignmentPriority>('normal');

  const toggleDone = (id: string) => {
    setDoneMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem(DONE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const openCreate = () => {
    setEditing(null);
    setCourseCode('');
    setTitle('');
    setDescription('');
    setDueAt(formatDateTimeLocal(new Date(Date.now() + 3 * 86400000).toISOString()));
    setSubmissionMode('Google Classroom');
    setSubmissionUrl('');
    setPriority('normal');
    setModalOpen(true);
  };

  const openEdit = (a: AssignmentItem) => {
    setEditing(a);
    setCourseCode(a.course_code);
    setTitle(a.title);
    setDescription(a.description ?? '');
    setDueAt(formatDateTimeLocal(a.due_at));
    setSubmissionMode(a.submission_mode);
    setSubmissionUrl(a.submission_url ?? '');
    setPriority(a.priority);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const cleanUrl = submissionUrl.trim()
      ? submissionUrl.trim().match(/^https?:\/\//i)
        ? submissionUrl.trim()
        : `https://${submissionUrl.trim()}`
      : null;

    const payload = {
      course_code: courseCode.trim().toUpperCase(),
      title: title.trim(),
      description: description.trim() || null,
      due_at: new Date(dueAt).toISOString(),
      submission_mode: submissionMode.trim() || 'Google Classroom',
      submission_url: cleanUrl,
      priority,
      updated_by: crName || 'CR',
    };
    const res = editing
      ? await supabase.from('assignments').update(payload).eq('id', editing.id)
      : await supabase.from('assignments').insert(payload);
    setSaving(false);
    if (res.error) return onToast(res.error.message, 'error');
    void logEditHistory('Assignments', editing ? 'updated' : 'created', `${payload.course_code}: ${payload.title}`, crName);
    setModalOpen(false);
    onToast(editing ? 'Assignment updated!' : 'Assignment added!', 'success');
    onRefresh();
  };

  const handleDelete = async (a: AssignmentItem) => {
    if (!window.confirm(`Delete assignment "${a.title}"?`)) return;
    const { error } = await supabase.from('assignments').delete().eq('id', a.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Assignments', 'deleted', `${a.course_code}: ${a.title}`, crName);
    onToast('Assignment removed', 'success');
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to More
        </button>
        {isCR && (
          <button type="button" onClick={openCreate} className={primaryBtnCls}>
            <Plus className="h-4 w-4" />
            Add Assignment
          </button>
        )}
      </div>

      <div>
        <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
          Assignments & Deadlines
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tap the checkmark to track your personal progress (saved privately on this device).
        </p>
      </div>

      <div className="space-y-3">
        {assignments.length > 0 ? (
          assignments.map((a) => {
            const done = !!doneMap[a.id];
            const cd = formatDueCountdown(a.due_at);
            return (
              <article
                key={a.id}
                className={`rounded-2xl border p-4 shadow-xs transition ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/5'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleDone(a.id)}
                    className="mt-0.5 shrink-0 text-slate-400 transition hover:text-emerald-600"
                    aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {done ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="h-6 w-6" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {a.course_code}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            a.priority === 'high'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : a.priority === 'normal'
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {a.priority}
                        </span>
                      </div>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          done
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : cd.tone === 'urgent'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : cd.tone === 'past'
                                ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        {done ? 'Done' : cd.label}
                      </span>
                    </div>

                    <h3
                      className={`mt-1.5 font-display text-base font-bold ${
                        done ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {a.title}
                    </h3>
                    {a.description && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {a.description}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Due {new Date(a.due_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {a.submission_mode}
                        {' · '}Edited by <strong className="font-semibold text-slate-700 dark:text-slate-200">{a.updated_by || 'CR 1'}</strong> ({formatRelativeTime(a.updated_at)})
                      </span>
                      <div className="flex items-center gap-2">
                        {a.submission_url && (
                          <a
                            href={a.submission_url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 font-bold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300"
                          >
                            Submit
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {isCR && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(a)}
                              className="rounded-lg p-1 text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(a)}
                              className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="font-semibold text-slate-700 dark:text-slate-200">No assignments posted</p>
          </div>
        )}
      </div>

      <ModalForm
        open={modalOpen}
        title={editing ? 'Edit Assignment' : 'New Assignment'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Course Code *</label>
              <input required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSE-204" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as AssignmentPriority)} className={inputCls}>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lab Report 02" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Due Date & Time *</label>
            <input required type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Submission Mode</label>
              <input value={submissionMode} onChange={(e) => setSubmissionMode(e.target.value)} placeholder="Google Classroom" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Submission Link</label>
              <input value={submissionUrl} onChange={(e) => setSubmissionUrl(e.target.value)} placeholder="Optional URL" className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Instructions</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Assignment'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
