import {
  AlertTriangle,
  Bell,
  BellRing,
  CalendarClock,
  Clock,
  Coffee,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { Fragment, useState } from 'react';
import {
  CLASS_DAYS,
  DAY_NAMES,
  DAY_SHORT,
  formatDateCountdown,
  formatRelativeTime,
  formatShortDate,
  formatTime12,
  timeToMinutes,
} from '../lib/format';
import { logEditHistory, supabase } from '../lib/supabase';
import type {
  ClassRoutineSlot,
  ClassStatus,
  ClassType,
  CTExam,
  CTStatus,
  Subsection,
} from '../types/database';
import { inputCls, labelCls, ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface RoutineArenaProps {
  routine: ClassRoutineSlot[];
  ctRoutine: CTExam[];
  subTab: 'class' | 'ct';
  onChangeSubTab: (tab: 'class' | 'ct') => void;
  studentPortal: Subsection;
  onChangePortal: (portal: Subsection) => void;
  alertsEnabled: boolean;
  onOpenAlerts: () => void;
  isCR: boolean;
  crName: string;
  onRefresh: () => void;
  onToast: (text: string, tone: 'success' | 'error') => void;
}

const TYPE_ACCENT: Record<ClassType, string> = {
  lecture: 'border-l-brand-600',
  lab: 'border-l-emerald-500',
  tutorial: 'border-l-amber-500',
};

const TYPE_BADGE: Record<ClassType, string> = {
  lecture: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  lab: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  tutorial: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
};

const PORTAL_BADGE: Record<Subsection, { label: string; cls: string }> = {
  A1: {
    label: 'A1 Portal',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  },
  A2: {
    label: 'A2 Portal',
    cls: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300',
  },
  ALL: {
    label: 'A1 + A2',
    cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
};

export function RoutineArena({
  routine,
  ctRoutine,
  subTab,
  onChangeSubTab,
  studentPortal,
  onChangePortal,
  alertsEnabled,
  onOpenAlerts,
  isCR,
  crName,
  onRefresh,
  onToast,
}: RoutineArenaProps) {
  const now = new Date();
  const todayDay = now.getDay();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const defaultDay = (CLASS_DAYS as readonly number[]).includes(todayDay) ? todayDay : 6;
  const [selectedDay, setSelectedDay] = useState<number>(defaultDay);

  // Class modal state
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRoutineSlot | null>(null);
  const [cDay, setCDay] = useState(6);
  const [cStart, setCStart] = useState('09:00');
  const [cEnd, setCEnd] = useState('09:55');
  const [cCode, setCCode] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cInstructor, setCInstructor] = useState('');
  const [cRoom, setCRoom] = useState('');
  const [cType, setCType] = useState<ClassType>('lecture');
  const [cStatus, setCStatus] = useState<ClassStatus>('scheduled');
  const [cSubsection, setCSubsection] = useState<Subsection>('ALL');
  const [cNote, setCNote] = useState('');

  // CT modal state
  const [ctModalOpen, setCtModalOpen] = useState(false);
  const [editingCT, setEditingCT] = useState<CTExam | null>(null);
  const [ctCode, setCtCode] = useState('');
  const [ctTitle, setCtTitle] = useState('');
  const [ctLabel, setCtLabel] = useState('CT-1');
  const [ctDate, setCtDate] = useState('');
  const [ctTime, setCtTime] = useState('10:00 AM');
  const [ctRoom, setCtRoom] = useState('');
  const [ctSyllabus, setCtSyllabus] = useState('');
  const [ctMarks, setCtMarks] = useState('20');
  const [ctStatus, setCtStatus] = useState<CTStatus>('scheduled');
  const [ctSubsection, setCtSubsection] = useState<Subsection>('ALL');
  const [ctNote, setCtNote] = useState('');
  const [saving, setSaving] = useState(false);

  const portalRoutine = routine.filter(
    (r) => studentPortal === 'ALL' || r.subsection === 'ALL' || r.subsection === studentPortal
  );

  const daySlots = portalRoutine
    .filter((r) => r.day_of_week === selectedDay)
    .sort((a, b) => {
      const tDiff = timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
      if (tDiff !== 0) return tDiff;
      const order: Record<Subsection, number> = { A1: 0, A2: 1, ALL: 2 };
      const sDiff = (order[a.subsection] ?? 2) - (order[b.subsection] ?? 2);
      if (sDiff !== 0) return sDiff;
      return a.course_code.localeCompare(b.course_code);
    });

  const sortedCTs = ctRoutine
    .filter((c) => studentPortal === 'ALL' || c.subsection === 'ALL' || c.subsection === studentPortal)
    .sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (b.status === 'completed' && a.status !== 'completed') return -1;
      return a.exam_date.localeCompare(b.exam_date);
    });

  const openCreateClass = () => {
    setEditingClass(null);
    setCDay(selectedDay);
    setCStart('09:00');
    setCEnd('09:55');
    setCCode('');
    setCTitle('');
    setCInstructor('');
    setCRoom('');
    setCType('lecture');
    setCStatus('scheduled');
    setCSubsection(studentPortal);
    setCNote('');
    setClassModalOpen(true);
  };

  const openEditClass = (slot: ClassRoutineSlot) => {
    setEditingClass(slot);
    setCDay(slot.day_of_week);
    setCStart(slot.start_time.slice(0, 5));
    setCEnd(slot.end_time.slice(0, 5));
    setCCode(slot.course_code);
    setCTitle(slot.course_title);
    setCInstructor(slot.instructor);
    setCRoom(slot.room);
    setCType(slot.class_type);
    setCStatus(slot.status);
    setCSubsection(slot.subsection || 'ALL');
    setCNote(slot.note ?? '');
    setClassModalOpen(true);
  };

  const saveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      day_of_week: cDay,
      start_time: cStart,
      end_time: cEnd,
      course_code: cCode.trim(),
      course_title: cTitle.trim(),
      instructor: cInstructor.trim(),
      room: cRoom.trim(),
      class_type: cType,
      status: cStatus,
      subsection: cSubsection,
      note: cNote.trim() || null,
      updated_by: crName || 'CR',
    };
    const res = editingClass
      ? await supabase.from('class_routine').update(payload).eq('id', editingClass.id)
      : await supabase.from('class_routine').insert(payload);
    setSaving(false);
    if (res.error) {
      onToast(res.error.message, 'error');
      return;
    }
    void logEditHistory(
      'Class Routine',
      editingClass ? 'updated' : 'created',
      `${payload.course_code} (${DAY_SHORT[cDay]} · ${payload.subsection})`,
      crName
    );
    setSelectedDay(cDay);
    setClassModalOpen(false);
    onToast(editingClass ? 'Class slot updated!' : 'Class added to routine!', 'success');
    onRefresh();
  };

  const deleteClass = async (slot: ClassRoutineSlot) => {
    if (!window.confirm(`Delete ${slot.course_code} on ${DAY_NAMES[slot.day_of_week]}?`)) return;
    const { error } = await supabase.from('class_routine').delete().eq('id', slot.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('Class Routine', 'deleted', `${slot.course_code} (${DAY_SHORT[slot.day_of_week]})`, crName);
    onToast('Class slot removed', 'success');
    onRefresh();
  };

  const openCreateCT = () => {
    setEditingCT(null);
    setCtCode('');
    setCtTitle('');
    setCtLabel('CT-1');
    setCtDate(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
    setCtTime('10:00 AM');
    setCtRoom('');
    setCtSyllabus('');
    setCtMarks('20');
    setCtStatus('scheduled');
    setCtSubsection(studentPortal);
    setCtNote('');
    setCtModalOpen(true);
  };

  const openEditCT = (ct: CTExam) => {
    setEditingCT(ct);
    setCtCode(ct.course_code);
    setCtTitle(ct.course_title);
    setCtLabel(ct.ct_label);
    setCtDate(ct.exam_date);
    setCtTime(ct.exam_time);
    setCtRoom(ct.room);
    setCtSyllabus(ct.syllabus);
    setCtMarks(ct.marks != null ? String(ct.marks) : '');
    setCtStatus(ct.status);
    setCtSubsection(ct.subsection || 'ALL');
    setCtNote(ct.update_note ?? '');
    setCtModalOpen(true);
  };

  const saveCT = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      course_code: ctCode.trim(),
      course_title: ctTitle.trim(),
      ct_label: ctLabel.trim() || 'CT',
      exam_date: ctDate,
      exam_time: ctTime.trim(),
      room: ctRoom.trim(),
      syllabus: ctSyllabus.trim(),
      marks: ctMarks ? Number(ctMarks) : null,
      status: ctStatus,
      subsection: ctSubsection,
      update_note: ctNote.trim() || null,
      updated_by: crName || 'CR',
    };
    const res = editingCT
      ? await supabase.from('ct_routine').update(payload).eq('id', editingCT.id)
      : await supabase.from('ct_routine').insert(payload);
    setSaving(false);
    if (res.error) {
      onToast(res.error.message, 'error');
      return;
    }
    void logEditHistory(
      'CT Routine',
      editingCT ? 'updated' : 'created',
      `${payload.course_code} ${payload.ct_label} (${payload.subsection})`,
      crName
    );
    setCtModalOpen(false);
    onToast(editingCT ? 'CT schedule updated!' : 'CT added to routine!', 'success');
    onRefresh();
  };

  const deleteCT = async (ct: CTExam) => {
    if (!window.confirm(`Delete ${ct.course_code} ${ct.ct_label}?`)) return;
    const { error } = await supabase.from('ct_routine').delete().eq('id', ct.id);
    if (error) return onToast(error.message, 'error');
    void logEditHistory('CT Routine', 'deleted', `${ct.course_code} ${ct.ct_label}`, crName);
    onToast('CT removed', 'success');
    onRefresh();
  };

  const updatedCount = sortedCTs.filter((c) => c.status === 'updated' || c.status === 'postponed').length;

  const hasMorning = daySlots.some((s) => timeToMinutes(s.start_time) < 13 * 60);
  const firstAfternoonIdx = hasMorning ? daySlots.findIndex((s) => timeToMinutes(s.start_time) >= 14 * 60) : -1;

  return (
    <div className="space-y-4">
      {/* Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onChangeSubTab('class')}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              subTab === 'class'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Class Routine
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('ct')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
              subTab === 'ct'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            CT Routine & Updates
            {updatedCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  subTab === 'ct'
                    ? 'bg-amber-300 text-amber-950'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                }`}
              >
                {updatedCount}
              </span>
            )}
          </button>
        </div>

        {isCR && (
          <button
            type="button"
            onClick={subTab === 'class' ? openCreateClass : openCreateCT}
            className={primaryBtnCls}
          >
            <Plus className="h-4 w-4" />
            {subTab === 'class' ? 'Add Class' : 'Add CT'}
          </button>
        )}
      </div>

      {/* Dedicated A1 / A2 Routine Portals Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Users className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            Routine Portal
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:inline">
              {studentPortal === 'A1' && 'Showing A1 classes (shared + A1 labs)'}
              {studentPortal === 'A2' && 'Showing A2 classes (shared + A2 labs)'}
              {studentPortal === 'ALL' && 'Showing both A1 & A2 schedules'}
            </span>
            <button
              type="button"
              onClick={onOpenAlerts}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                alertsEnabled
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300'
              }`}
            >
              {alertsEnabled ? <BellRing className="h-3 w-3" /> : <Bell className="h-3 w-3" />}
              {alertsEnabled ? 'Alerts On' : 'Enable Alerts'}
            </button>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onChangePortal('A1')}
            className={`rounded-xl border px-3 py-2.5 text-center text-sm font-extrabold transition ${
              studentPortal === 'A1'
                ? 'border-sky-500 bg-sky-600 text-white shadow-sm'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            A1 Portal
          </button>
          <button
            type="button"
            onClick={() => onChangePortal('A2')}
            className={`rounded-xl border px-3 py-2.5 text-center text-sm font-extrabold transition ${
              studentPortal === 'A2'
                ? 'border-violet-500 bg-violet-600 text-white shadow-sm'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            A2 Portal
          </button>
          <button
            type="button"
            onClick={() => onChangePortal('ALL')}
            className={`rounded-xl border px-3 py-2.5 text-center text-sm font-extrabold transition ${
              studentPortal === 'ALL'
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            All (A1+A2)
          </button>
        </div>
      </div>

      {/* CLASS ROUTINE */}
      {subTab === 'class' ? (
        <div className="space-y-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {CLASS_DAYS.map((dayIdx) => {
              const isSelected = selectedDay === dayIdx;
              const isToday = todayDay === dayIdx;
              const count = portalRoutine.filter((r) => r.day_of_week === dayIdx).length;
              return (
                <button
                  key={dayIdx}
                  type="button"
                  onClick={() => setSelectedDay(dayIdx)}
                  className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                    isSelected
                      ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <span className="text-xs font-extrabold">{DAY_SHORT[dayIdx]}</span>
                  <span
                    className={`mt-0.5 text-[10px] font-medium ${
                      isSelected ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {isToday ? 'Today' : `${count} cls`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {daySlots.length > 0 ? (
              daySlots.map((slot, idx) => {
                const startM = timeToMinutes(slot.start_time);
                const endM = timeToMinutes(slot.end_time);
                const isLive =
                  selectedDay === todayDay && nowMins >= startM && nowMins <= endM && slot.status !== 'cancelled';
                const isCancelled = slot.status === 'cancelled';
                const portalMeta = PORTAL_BADGE[slot.subsection || 'ALL'];

                return (
                  <Fragment key={slot.id}>
                    {idx === firstAfternoonIdx && (
                      <div className="flex items-center gap-3 py-1">
                        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Coffee className="h-3.5 w-3.5 text-amber-500" />
                          Break Period · 1:00 PM – 2:00 PM
                        </span>
                        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                      </div>
                    )}
                    <div
                      className={`rounded-2xl border border-l-4 p-4 shadow-xs transition sm:p-5 ${TYPE_ACCENT[slot.class_type]} ${
                        isCancelled
                          ? 'border-slate-200 bg-slate-100/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                          : isLive
                            ? 'border-brand-300 bg-brand-50/40 dark:border-brand-500/40 dark:bg-brand-500/5'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                            {formatTime12(slot.start_time)} – {formatTime12(slot.end_time)}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${TYPE_BADGE[slot.class_type]}`}>
                            {slot.class_type}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${portalMeta.cls}`}>
                            {portalMeta.label}
                          </span>
                          {isLive && (
                            <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                              Live Now
                            </span>
                          )}
                          {slot.status === 'rescheduled' && (
                            <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-950">
                              Rescheduled
                            </span>
                          )}
                          {isCancelled && (
                            <span className="rounded-md bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                              Cancelled
                            </span>
                          )}
                        </div>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {slot.course_code}
                        </span>
                      </div>

                      <h3
                        className={`mt-2 font-display text-base font-bold sm:text-lg ${
                          isCancelled ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {slot.course_title}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                        {slot.room && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {slot.room}
                          </span>
                        )}
                        {slot.instructor && (
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                            {slot.instructor}
                          </span>
                        )}
                      </div>

                      {slot.note && (
                        <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                          Note: {slot.note}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-400 dark:border-slate-800">
                        <span>
                          Edited by <strong className="font-semibold text-slate-600 dark:text-slate-300">{slot.updated_by || 'CR 1'}</strong> · {formatRelativeTime(slot.updated_at)}
                        </span>
                        {isCR && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => openEditClass(slot)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/15"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteClass(slot)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Fragment>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                <CalendarClock className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 font-semibold text-slate-700 dark:text-slate-200">
                  No classes on {DAY_NAMES[selectedDay]}
                </p>
                <p className="mt-1 text-xs text-slate-500">Enjoy the free day or catch up on notes!</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CT ROUTINE & UPDATES */
        <div className="space-y-3">
          {sortedCTs.length > 0 ? (
            sortedCTs.map((ct) => {
              const cd = formatDateCountdown(ct.exam_date);
              const isHighlighted = ct.status === 'updated' || ct.status === 'postponed';
              const isDone = ct.status === 'completed';
              const portalMeta = PORTAL_BADGE[ct.subsection || 'ALL'];

              return (
                <article
                  key={ct.id}
                  className={`rounded-2xl border p-4 shadow-xs sm:p-5 ${
                    isHighlighted
                      ? 'border-amber-300 bg-amber-50/40 dark:border-amber-500/40 dark:bg-amber-500/5'
                      : isDone
                        ? 'border-slate-200 bg-slate-50 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-white dark:text-slate-900">
                        {ct.course_code} · {ct.ct_label}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${portalMeta.cls}`}>
                        {portalMeta.label}
                      </span>
                      {ct.status === 'updated' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-950">
                          <Sparkles className="h-3 w-3" />
                          Updated
                        </span>
                      )}
                      {ct.status === 'postponed' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                          <AlertTriangle className="h-3 w-3" />
                          Postponed
                        </span>
                      )}
                      {isDone && (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                          Completed
                        </span>
                      )}
                    </div>
                    {!isDone && (
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          cd.tone === 'urgent'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                            : cd.tone === 'soon'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : cd.tone === 'past'
                                ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                        }`}
                      >
                        {cd.label}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                    {ct.course_title}
                  </h3>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-brand-500" />
                      {formatShortDate(ct.exam_date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-brand-500" />
                      {ct.exam_time}
                    </span>
                    {ct.room && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-brand-500" />
                        {ct.room}
                      </span>
                    )}
                    {ct.marks != null && <span className="text-slate-500">Marks: {ct.marks}</span>}
                  </div>

                  {ct.syllabus && (
                    <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                      <span className="font-bold text-slate-900 dark:text-white">Syllabus: </span>
                      {ct.syllabus}
                    </div>
                  )}

                  {ct.update_note && (
                    <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-100/75 px-3.5 py-2.5 text-xs font-semibold text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                      CR Update: {ct.update_note}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-400 dark:border-slate-800">
                    <span>
                      Edited by <strong className="font-semibold text-slate-600 dark:text-slate-300">{ct.updated_by || 'CR 1'}</strong> · {formatRelativeTime(ct.updated_at)}
                    </span>
                    {isCR && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditCT(ct)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/15"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit / Mark Updated
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteCT(ct)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <AlertTriangle className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 font-semibold text-slate-700 dark:text-slate-200">No CTs scheduled yet</p>
            </div>
          )}
        </div>
      )}

      {/* Class Slot Modal */}
      <ModalForm
        open={classModalOpen}
        title={editingClass ? 'Edit Class Slot' : 'Add Class to Routine'}
        onClose={() => setClassModalOpen(false)}
      >
        <form onSubmit={(e) => void saveClass(e)} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-3 sm:col-span-1">
              <label className={labelCls}>Day</label>
              <select value={cDay} onChange={(e) => setCDay(Number(e.target.value))} className={inputCls}>
                {CLASS_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {DAY_NAMES[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Start</label>
              <input required type="time" value={cStart} onChange={(e) => setCStart(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>End</label>
              <input required type="time" value={cEnd} onChange={(e) => setCEnd(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Course Code *</label>
              <input required value={cCode} onChange={(e) => setCCode(e.target.value)} placeholder="ChE 205" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Room</label>
              <input value={cRoom} onChange={(e) => setCRoom(e.target.value)} placeholder="R-255" className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Course Title *</label>
            <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Chemical Engineering" className={inputCls} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Instructor</label>
              <input value={cInstructor} onChange={(e) => setCInstructor(e.target.value)} placeholder="NM / IAK / KB" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select value={cType} onChange={(e) => setCType(e.target.value as ClassType)} className={inputCls}>
                <option value="lecture">Lecture</option>
                <option value="lab">Lab / Sessional</option>
                <option value="tutorial">Tutorial</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Portal / Subsection</label>
              <select value={cSubsection} onChange={(e) => setCSubsection(e.target.value as Subsection)} className={inputCls}>
                <option value="ALL">Both (A1 & A2)</option>
                <option value="A1">A1 Portal Only</option>
                <option value="A2">A2 Portal Only</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select value={cStatus} onChange={(e) => setCStatus(e.target.value as ClassStatus)} className={inputCls}>
                <option value="scheduled">Scheduled (Normal)</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>CR Note</label>
            <input value={cNote} onChange={(e) => setCNote(e.target.value)} placeholder="Optional note" className={inputCls} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setClassModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editingClass ? 'Save Changes' : 'Add Class'}
            </button>
          </div>
        </form>
      </ModalForm>

      {/* CT Modal */}
      <ModalForm
        open={ctModalOpen}
        title={editingCT ? 'Update CT Details' : 'Add CT Exam'}
        subtitle="Set status to Updated or Postponed to alert classmates"
        onClose={() => setCtModalOpen(false)}
      >
        <form onSubmit={(e) => void saveCT(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Course Code *</label>
              <input required value={ctCode} onChange={(e) => setCtCode(e.target.value)} placeholder="ChE 205" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>CT Label *</label>
              <input required value={ctLabel} onChange={(e) => setCtLabel(e.target.value)} placeholder="CT-1" className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Course Title *</label>
            <input required value={ctTitle} onChange={(e) => setCtTitle(e.target.value)} placeholder="Chemical Engineering" className={inputCls} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Date *</label>
              <input required type="date" value={ctDate} onChange={(e) => setCtDate(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Time *</label>
              <input required value={ctTime} onChange={(e) => setCtTime(e.target.value)} placeholder="10:00 AM" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Marks</label>
              <input type="number" value={ctMarks} onChange={(e) => setCtMarks(e.target.value)} placeholder="20" className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Room</label>
              <input value={ctRoom} onChange={(e) => setCtRoom(e.target.value)} placeholder="R-255" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Portal</label>
              <select value={ctSubsection} onChange={(e) => setCtSubsection(e.target.value as Subsection)} className={inputCls}>
                <option value="ALL">Both (A1 & A2)</option>
                <option value="A1">A1 Only</option>
                <option value="A2">A2 Only</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select value={ctStatus} onChange={(e) => setCtStatus(e.target.value as CTStatus)} className={inputCls}>
                <option value="scheduled">Scheduled</option>
                <option value="updated">Updated (Highlight!)</option>
                <option value="postponed">Postponed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Syllabus</label>
            <textarea rows={2} value={ctSyllabus} onChange={(e) => setCtSyllabus(e.target.value)} placeholder="Chapters / topics covered…" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Update Note (Optional)</label>
            <input value={ctNote} onChange={(e) => setCtNote(e.target.value)} placeholder="e.g., Room changed to R-256" className={inputCls} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCtModalOpen(false)} className={secondaryBtnCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? 'Saving…' : editingCT ? 'Save Update' : 'Add CT'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}
