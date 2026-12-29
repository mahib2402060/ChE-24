import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  AssignmentItem,
  ClassRoutineSlot,
  ClassSettings,
  CTExam,
  EditHistoryEntry,
  FacultyMember,
  Notice,
  Poll,
  PollOption,
  PollVote,
  QuickLink,
  ResourceItem,
} from '../types/database';

const DEFAULT_SETTINGS: ClassSettings = {
  id: 1,
  app_name: 'ClassHub CR',
  class_name: 'Batch 22 · Section A',
  department: 'Department of CSE',
  semester: 'Spring 2027',
  cr_name: 'Class Representative',
  cr_contact: 'cr1@classhub.app · cr2@classhub.app',
  updated_at: new Date().toISOString(),
  updated_by: 'CR 1',
};

export interface RealtimeAlertEvent {
  table: 'class_routine' | 'ct_routine' | 'notices';
  eventType: string;
  record: Record<string, unknown>;
}

export function useClassData(onRealtimeChange?: (event: RealtimeAlertEvent) => void) {
  const onRealtimeRef = useRef(onRealtimeChange);
  useEffect(() => {
    onRealtimeRef.current = onRealtimeChange;
  }, [onRealtimeChange]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const [settings, setSettings] = useState<ClassSettings>(DEFAULT_SETTINGS);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [routine, setRoutine] = useState<ClassRoutineSlot[]>([]);
  const [ctRoutine, setCtRoutine] = useState<CTExam[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [quickLinks, setQuickLinks] = useState<QuickLink[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [pollOptions, setPollOptions] = useState<PollOption[]>([]);
  const [pollVotes, setPollVotes] = useState<PollVote[]>([]);
  const [editHistory, setEditHistory] = useState<EditHistoryEntry[]>([]);

  const [session, setSession] = useState<Session | null>(null);
  const [isCR, setIsCR] = useState(false);
  const [crDisplayName, setCrDisplayName] = useState('CR');
  const [crRole, setCrRole] = useState<'cr' | 'co_cr' | null>(null);

  const fetchEditHistory = useCallback(async () => {
    const { data, error: hErr } = await supabase
      .from('edit_history')
      .select('*')
      .order('edited_at', { ascending: false })
      .limit(30);
    if (!hErr && data) {
      setEditHistory(data as EditHistoryEntry[]);
    }
  }, []);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [
        settingsRes,
        noticesRes,
        routineRes,
        ctRes,
        resourcesRes,
        assignmentsRes,
        facultyRes,
        linksRes,
        pollsRes,
        optionsRes,
        votesRes,
      ] = await Promise.all([
        supabase.from('class_settings').select('*').eq('id', 1).maybeSingle(),
        supabase
          .from('notices')
          .select('*')
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('class_routine')
          .select('*')
          .order('day_of_week', { ascending: true })
          .order('start_time', { ascending: true }),
        supabase.from('ct_routine').select('*').order('exam_date', { ascending: true }),
        supabase.from('resources').select('*').order('created_at', { ascending: false }),
        supabase.from('assignments').select('*').order('due_at', { ascending: true }),
        supabase.from('faculty').select('*').order('course_code', { ascending: true }),
        supabase
          .from('quick_links')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase.from('polls').select('*').order('created_at', { ascending: false }),
        supabase.from('poll_options').select('*').order('sort_order', { ascending: true }),
        supabase.from('poll_votes').select('*'),
      ]);

      const firstError =
        settingsRes.error ||
        noticesRes.error ||
        routineRes.error ||
        ctRes.error ||
        resourcesRes.error ||
        assignmentsRes.error ||
        facultyRes.error ||
        linksRes.error ||
        pollsRes.error ||
        optionsRes.error ||
        votesRes.error;

      if (firstError) {
        setError(firstError.message);
      }

      if (settingsRes.data) setSettings(settingsRes.data as ClassSettings);
      if (noticesRes.data) setNotices(noticesRes.data as Notice[]);
      if (routineRes.data) setRoutine(routineRes.data as ClassRoutineSlot[]);
      if (ctRes.data) setCtRoutine(ctRes.data as CTExam[]);
      if (resourcesRes.data) setResources(resourcesRes.data as ResourceItem[]);
      if (assignmentsRes.data) setAssignments(assignmentsRes.data as AssignmentItem[]);
      if (facultyRes.data) {
        setFaculty(
          (facultyRes.data as FacultyMember[]).map((f) => ({
            ...f,
            credits: Number(f.credits),
          }))
        );
      }
      if (linksRes.data) setQuickLinks(linksRes.data as QuickLink[]);
      if (pollsRes.data) setPolls(pollsRes.data as Poll[]);
      if (optionsRes.data) setPollOptions(optionsRes.data as PollOption[]);
      if (votesRes.data) setPollVotes(votesRes.data as PollVote[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load class data');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const checkCRStatus = useCallback(
    async (activeSession: Session | null) => {
      if (!activeSession?.user) {
        setIsCR(false);
        setCrDisplayName('CR');
        setCrRole(null);
        setEditHistory([]);
        return;
      }
      const { data, error: crErr } = await supabase
        .from('cr_admins')
        .select('display_name, role')
        .eq('user_id', activeSession.user.id)
        .maybeSingle();

      if (!crErr && data) {
        setIsCR(true);
        setCrDisplayName(data.display_name || 'CR');
        setCrRole((data.role as 'cr' | 'co_cr') || 'cr');
        void fetchEditHistory();
      } else {
        setIsCR(false);
        setCrDisplayName('CR');
        setCrRole(null);
        setEditHistory([]);
      }
    },
    [fetchEditHistory]
  );

  useEffect(() => {
    void fetchAll(false);

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      void checkCRStatus(data.session);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void checkCRStatus(nextSession);
    });

    const channel = supabase
      .channel('classhub-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'class_settings' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notices' }, (payload) => {
        void fetchAll(true);
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          onRealtimeRef.current?.({
            table: 'notices',
            eventType: payload.eventType,
            record: (payload.new || {}) as Record<string, unknown>,
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'class_routine' }, (payload) => {
        void fetchAll(true);
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          onRealtimeRef.current?.({
            table: 'class_routine',
            eventType: payload.eventType,
            record: (payload.new || {}) as Record<string, unknown>,
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ct_routine' }, (payload) => {
        void fetchAll(true);
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          onRealtimeRef.current?.({
            table: 'ct_routine',
            eventType: payload.eventType,
            record: (payload.new || {}) as Record<string, unknown>,
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resources' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'faculty' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quick_links' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'polls' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_options' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, () => void fetchAll(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'edit_history' }, () => void fetchEditHistory())
      .subscribe((status) => {
        setLiveConnected(status === 'SUBSCRIBED');
      });

    return () => {
      authListener.subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [fetchAll, checkCRStatus, fetchEditHistory]);

  return {
    loading,
    error,
    liveConnected,
    settings,
    notices,
    routine,
    ctRoutine,
    resources,
    assignments,
    faculty,
    quickLinks,
    polls,
    pollOptions,
    pollVotes,
    editHistory,
    session,
    isCR,
    crDisplayName,
    crRole,
    refresh: () => {
      void fetchAll(true);
      if (isCR) void fetchEditHistory();
    },
    refreshCRProfile: () => checkCRStatus(session),
  };
}
