import {
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  FolderOpen,
  Pencil,
  PlayCircle,
  Plus,
  Presentation,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRelativeTime } from '../lib/format';
import { logEditHistory, supabase } from '../lib/supabase';
import type { ResourceItem, ResourceType } from '../types/database';
import { inputCls, labelCls, ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface ResourceArenaProps {
  resources: ResourceItem[];
  isCR: boolean;
  crName: string;
  onRefresh: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
}

const TYPE_META: Record<ResourceType, { label: string; icon: typeof FileText; cls: string }> = {
  slides: { label: 'Slides', icon: Presentation, cls: 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' },
  notes: { label: 'Notes', icon: FileText, cls: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  pdf: { label: 'PDF', icon: FileText, cls: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  book: { label: 'Book', icon: BookOpen, cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
  video: { label: 'Video', icon: PlayCircle, cls: 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300' },
  drive: { label: 'Drive', icon: FolderOpen, cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  code: { label: 'Code', icon: Code2, cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
};

export function ResourceArena({ resources, isCR, crName, onRefresh, onToast }: ResourceArenaProps) {
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('slides');
  const [url, setUrl] = useState('');

  const courses = useMemo(() => {
    const set = new Set(resources.map((r) => r.course_code));
    return ['ALL', ...Array.from(set).sort()];
  }, [resources]);

  const filtered = resources.filter((r) => {
    if (courseFilter !== 'ALL' && r.course_code !== courseFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.course_code.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setCourseCode(courseFilter !== 'ALL' ? courseFilter : '');
    setTitle('');
    setDescription('');
    setResourceType('slides');
    setUrl('');
    setModalOpen(true);
  };

  const openEdit = (r: ResourceItem) => {
    setEditing(r);
    setCourseCode(r.course_code);
    setTitle(r.title);
    setDescription(r.description ?? '');
    setResourceType(r.resource_type);
    setUrl(r.url);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = url.trim().match(/^https?:\/\//i) ? url.trim() : `https://${url.trim()}`;
    setSaving(true);
    const payload = {
      course_code: courseCode.trim().toUpperCase(),
      title: title.trim(),
      description: description.trim() || null,
      resource_type: resourceType,
      url: cleanUrl,
      ...(editing ? { updated_by: crName || 'CR' } : { uploaded_by: crName || 'CR', updated_by: crName || 'CR' }),
    };
    const res = editing
      ? await supabase.from('resources').update(payload).eq('id', editing.id)
      : await supabase.from('resources').insert(payload);
    setSaving(false);
    if (res.error) return onToast(res.error.message, 'error');
    void logEditHistory('Resource Arena', editing ? 'updated' : 'created', payload.title, crName);
    setModalOpen(false);
    onToast(editing ? 'Resource updated!' : 'Resource shared live!', 'success');
    onRefresh();
  };

  const handleDelete = async (r: ResourceItem) => {
    if (!window.confirm(`Delete resource "${r.title}"?`)) return;
    const { error } = await supabase.from('resources').delete().eq('id', r.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Resource Arena', 'deleted', r.title, crName);
    onToast('Resource removed', 'success');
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
            placeholder="Search slides, notes, PDFs…"
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
        {isCR && (
          <button type="button" onClick={openCreate} className={primaryBtnCls}>
            <Plus className="h-4 w-4" />
            Add Resource
          </button>
        )}
      </div>

      {/* Course Chips */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {courses.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setCourseFilter(code)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 font-mono text-xs font-bold transition ${
              courseFilter === code
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {code === 'ALL' ? 'All Courses' : code}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((r) => {
            const meta = TYPE_META[r.resource_type];
            const Icon = meta.icon;
            return (
              <article
                key={r.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${meta.cls}`}>
                      <Icon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {r.course_code}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                    {r.title}
                  </h3>
                  {r.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {r.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 space-y-2">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
                  >
                    Open Resource
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Added by <strong className="font-semibold text-slate-600 dark:text-slate-300">{r.uploaded_by}</strong>
                      {r.updated_by && r.updated_by !== r.uploaded_by && (
                        <> · Edited by <strong className="font-semibold text-slate-600 dark:text-slate-300">{r.updated_by}</strong></>
                      )}
                      {' · '}{formatRelativeTime(r.updated_at || r.created_at)}
                    </span>
                    {isCR && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="rounded-md px-1.5 py-0.5 font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(r)}
                          className="rounded-md px-1.5 py-0.5 font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 font-semibold text-slate-700 dark:text-slate-200">No resources found</p>
        </div>
      )}

      <ModalForm
        open={modalOpen}
        title={editing ? 'Edit Resource' : 'Share New Resource'}
        subtitle="Link Google Drive folders, slides, PDFs, YouTube lectures, or GitHub repos"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Course Code *</label>
              <input required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSE-201" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select value={resourceType} onChange={(e) => setResourceType(e.target.value as ResourceType)} className={inputCls}>
                <option value="slides">Slides</option>
                <option value="notes">Notes</option>
                <option value="pdf">PDF</option>
                <option value="book">Book</option>
                <option value="video">Video</option>
                <option value="drive">Drive Folder</option>
                <option value="code">Code / Repo</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 4 Lecture Slides" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Link URL *</label>
            <input required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive.google.com/..." className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's inside this resource?" className={inputCls} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Share Live'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
