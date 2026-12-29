import { ArrowLeft, Clock, Copy, Mail, MapPin, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatRelativeTime } from '../lib/format';
import { logEditHistory, supabase } from '../lib/supabase';
import type { FacultyMember } from '../types/database';
import { inputCls, labelCls, ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface FacultyViewProps {
  faculty: FacultyMember[];
  isCR: boolean;
  crName: string;
  onBack: () => void;
  onRefresh: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
}

export function FacultyView({ faculty, isCR, crName, onBack, onRefresh, onToast }: FacultyViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FacultyMember | null>(null);
  const [saving, setSaving] = useState(false);

  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [credits, setCredits] = useState('3.0');
  const [teacherName, setTeacherName] = useState('');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [room, setRoom] = useState('');
  const [officeHours, setOfficeHours] = useState('');

  const openCreate = () => {
    setEditing(null);
    setCourseCode('');
    setCourseTitle('');
    setCredits('3.0');
    setTeacherName('');
    setDesignation('Lecturer');
    setEmail('');
    setPhone('');
    setRoom('');
    setOfficeHours('');
    setModalOpen(true);
  };

  const openEdit = (f: FacultyMember) => {
    setEditing(f);
    setCourseCode(f.course_code);
    setCourseTitle(f.course_title);
    setCredits(String(f.credits));
    setTeacherName(f.teacher_name);
    setDesignation(f.designation);
    setEmail(f.email ?? '');
    setPhone(f.phone ?? '');
    setRoom(f.room ?? '');
    setOfficeHours(f.office_hours ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      course_code: courseCode.trim().toUpperCase(),
      course_title: courseTitle.trim(),
      credits: Number(credits) || 3.0,
      teacher_name: teacherName.trim(),
      designation: designation.trim() || 'Faculty',
      email: email.trim() || null,
      phone: phone.trim() || null,
      room: room.trim() || null,
      office_hours: officeHours.trim() || null,
      updated_by: crName || 'CR',
    };
    const res = editing
      ? await supabase.from('faculty').update(payload).eq('id', editing.id)
      : await supabase.from('faculty').insert(payload);
    setSaving(false);
    if (res.error) return onToast(res.error.message, 'error');
    void logEditHistory('Faculty Directory', editing ? 'updated' : 'created', `${payload.course_code}: ${payload.teacher_name}`, crName);
    setModalOpen(false);
    onToast(editing ? 'Faculty entry updated!' : 'Faculty added!', 'success');
    onRefresh();
  };

  const handleDelete = async (f: FacultyMember) => {
    if (!window.confirm(`Delete ${f.teacher_name} (${f.course_code})?`)) return;
    const { error } = await supabase.from('faculty').delete().eq('id', f.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Faculty Directory', 'deleted', `${f.course_code}: ${f.teacher_name}`, crName);
    onToast('Entry removed', 'success');
    onRefresh();
  };

  const copyText = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    onToast(`${label} copied!`, 'success');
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
            Add Faculty
          </button>
        )}
      </div>

      <div>
        <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
          Faculty & Course Directory
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Course codes, teacher emails, rooms & consultation hours.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {faculty.map((f) => (
          <article
            key={f.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[11px] font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                  {f.course_code}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">{f.credits} Credits</span>
              </div>
              <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                {f.course_title}
              </h3>
              <p className="mt-0.5 text-sm font-semibold text-slate-700 dark:text-slate-300">{f.teacher_name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{f.designation}</p>

              <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {f.room && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{f.room}</span>
                  </div>
                )}
                {f.office_hours && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{f.office_hours}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5">
                {f.email && (
                  <>
                    <a
                      href={`mailto:${f.email}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(f.email!, 'Email')}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                      title="Copy email"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {f.phone && (
                  <a
                    href={`tel:${f.phone}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                )}
              </div>

              {isCR && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(f)}
                    className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-400"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(f)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Edited by <strong className="font-semibold text-slate-600 dark:text-slate-300">{f.updated_by || 'CR 1'}</strong> · {formatRelativeTime(f.updated_at || f.created_at)}
            </p>
          </article>
        ))}
      </div>

      <ModalForm
        open={modalOpen}
        title={editing ? 'Edit Faculty & Course' : 'Add Faculty & Course'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className={labelCls}>Course Code *</label>
              <input required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSE-201" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Credits</label>
              <input type="number" step="0.5" value={credits} onChange={(e) => setCredits(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Course Title *</label>
            <input required value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} placeholder="Data Structures" className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Teacher Name *</label>
              <input required value={teacherName} onChange={(e) => setTeacherName(e.target.value)} placeholder="Dr. Tariq Rahman" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Designation</label>
              <input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Associate Professor" className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teacher@university.edu" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880..." className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Room / Office</label>
              <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room 512" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Office Hours</label>
              <input value={officeHours} onChange={(e) => setOfficeHours(e.target.value)} placeholder="Sun & Tue · 2–4 PM" className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
