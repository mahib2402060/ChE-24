import { Bell, Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatRelativeTime } from '../lib/format';
import { logEditHistory, supabase } from '../lib/supabase';
import type { Notice, NoticeCategory } from '../types/database';
import { inputCls, labelCls, ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface NoticeArenaProps {
  notices: Notice[];
  isCR: boolean;
  crName: string;
  onRefresh: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
}

const CATEGORIES: { value: 'all' | NoticeCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'exam', label: 'Exam / CT' },
  { value: 'academic', label: 'Academic' },
  { value: 'event', label: 'Event' },
  { value: 'general', label: 'General' },
];

const CAT_BADGE: Record<NoticeCategory, string> = {
  urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  exam: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  academic: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  event: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300',
  general: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function NoticeArena({ notices, isCR, crName, onRefresh, onToast }: NoticeArenaProps) {
  const [filter, setFilter] = useState<'all' | NoticeCategory>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Notice | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('general');
  const [courseCode, setCourseCode] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const filtered = notices.filter((n) => {
    if (filter !== 'all' && n.category !== filter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        (n.course_code ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setBody('');
    setCategory('general');
    setCourseCode('');
    setIsPinned(false);
    setModalOpen(true);
  };

  const openEdit = (n: Notice) => {
    setEditing(n);
    setTitle(n.title);
    setBody(n.body);
    setCategory(n.category);
    setCourseCode(n.course_code ?? '');
    setIsPinned(n.is_pinned);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    const payload = {
      title: title.trim(),
      body: body.trim(),
      category,
      course_code: courseCode.trim().toUpperCase() || null,
      is_pinned: isPinned,
      ...(editing ? { updated_by: crName || 'CR' } : { posted_by: crName || 'CR', updated_by: crName || 'CR' }),
    };

    const res = editing
      ? await supabase.from('notices').update(payload).eq('id', editing.id)
      : await supabase.from('notices').insert(payload);

    setSaving(false);
    if (res.error) {
      onToast(res.error.message, 'error');
      return;
    }
    void logEditHistory('Notice Arena', editing ? 'updated' : 'created', payload.title, crName);
    setModalOpen(false);
    onToast(editing ? 'Notice updated!' : 'Notice published live!', 'success');
    onRefresh();
  };

  const togglePin = async (n: Notice) => {
    const { error } = await supabase
      .from('notices')
      .update({ is_pinned: !n.is_pinned, updated_by: crName || 'CR' })
      .eq('id', n.id);
    if (error) {
      onToast(error.message, 'error');
      return;
    }
    void logEditHistory('Notice Arena', 'updated', `${!n.is_pinned ? 'Pinned' : 'Unpinned'}: ${n.title}`, crName);
    onToast(n.is_pinned ? 'Notice unpinned' : 'Notice pinned to top', 'success');
    onRefresh();
  };

  const handleDelete = async (n: Notice) => {
    if (!window.confirm(`Delete notice "${n.title}"?`)) return;
    const { error } = await supabase.from('notices').delete().eq('id', n.id);
    if (error) {
      onToast(error.message, 'error');
      return;
    }
    void logEditHistory('Notice Arena', 'deleted', n.title, crName);
    onToast('Notice deleted', 'success');
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notices, courses…"
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
        {isCR && (
          <button type="button" onClick={openCreate} className={primaryBtnCls}>
            <Plus className="h-4 w-4" />
            Post Notice
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setFilter(c.value)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === c.value
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Notices List */}
      <div className="space-y-3">
        {filtered.length > 0 ? (
          filtered.map((n) => (
            <article
              key={n.id}
              className={`rounded-2xl border p-4 shadow-xs transition sm:p-5 ${
                n.is_pinned
                  ? 'border-brand-300 bg-brand-50/40 dark:border-brand-500/40 dark:bg-brand-500/5'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {n.is_pinned && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </span>
                  )}
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${CAT_BADGE[n.category]}`}>
                    {n.category}
                  </span>
                  {n.course_code && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {n.course_code}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium text-slate-400">{formatRelativeTime(n.created_at)}</span>
              </div>

              <h3 className="mt-2.5 font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {n.title}
              </h3>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {n.body}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span>
                  Posted by <strong className="font-semibold text-slate-700 dark:text-slate-200">{n.posted_by}</strong>
                  {n.updated_by && (n.updated_by !== n.posted_by || new Date(n.updated_at).getTime() - new Date(n.created_at).getTime() > 5000) && (
                    <>
                      {' · '}Edited by <strong className="font-semibold text-slate-700 dark:text-slate-200">{n.updated_by}</strong>{' '}
                      ({formatRelativeTime(n.updated_at)})
                    </>
                  )}
                </span>
                {isCR && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void togglePin(n)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Pin className="h-3.5 w-3.5" />
                      {n.is_pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(n)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/15"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(n)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <Bell className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 font-semibold text-slate-700 dark:text-slate-200">No notices match your filter</p>
            <p className="mt-1 text-xs text-slate-500">Try clearing the search or choosing another category.</p>
          </div>
        )}
      </div>

      {/* Create / Edit Notice Modal */}
      <ModalForm
        open={modalOpen}
        title={editing ? 'Edit Notice' : 'Post New Notice'}
        subtitle="Publishes immediately to all classmates"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div>
            <label className={labelCls}>Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Tomorrow's CSE-201 class moved to Room 304"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NoticeCategory)}
                className={inputCls}
              >
                <option value="general">General</option>
                <option value="urgent">Urgent</option>
                <option value="exam">Exam / CT</option>
                <option value="academic">Academic</option>
                <option value="event">Event</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Course Code</label>
              <input
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="Optional (e.g. CSE-201)"
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Details *</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write full announcement details here…"
              className={inputCls}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded accent-brand-600"
            />
            Pin this notice to the top of Notice Arena & Home
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Publish Live'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
