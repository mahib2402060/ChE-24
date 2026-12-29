import { Capacitor } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { ClassRoutineSlot, CTExam, Subsection } from '../types/database';
import { formatTime12, getDaysUntilDate, timeToMinutes } from './format';

export type LeadMinutes = 5 | 10 | 15 | 30;
export type AlertKind = 'routine' | 'ct';
export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface AlertSettings {
  enabled: boolean;
  routineAlerts: boolean;
  routineLeadMinutes: LeadMinutes;
  ctAlerts: boolean;
  liveUpdateAlerts: boolean;
  vibration: boolean;
}

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  enabled: false,
  routineAlerts: true,
  routineLeadMinutes: 15,
  ctAlerts: true,
  liveUpdateAlerts: true,
  vibration: true,
};

const ALERTS_STORAGE_KEY = 'classhub_alerts_v1';
const NOTIFIED_KEYS_STORAGE = 'classhub_notified_keys_v1';

const ROUTINE_CHANNEL_ID = 'class_routine_alerts';
const CT_CHANNEL_ID = 'ct_alerts';

export const ROUTINE_VIBRATION: number[] = [200, 100, 200];
export const CT_VIBRATION: number[] = [300, 120, 300, 120, 450];

export function loadAlertSettings(): AlertSettings {
  try {
    const raw = localStorage.getItem(ALERTS_STORAGE_KEY);
    if (!raw) return DEFAULT_ALERT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AlertSettings>;
    const validLead: LeadMinutes =
      parsed.routineLeadMinutes === 5 ||
      parsed.routineLeadMinutes === 10 ||
      parsed.routineLeadMinutes === 15 ||
      parsed.routineLeadMinutes === 30
        ? parsed.routineLeadMinutes
        : 15;
    return {
      enabled: Boolean(parsed.enabled),
      routineAlerts: parsed.routineAlerts ?? true,
      routineLeadMinutes: validLead,
      ctAlerts: parsed.ctAlerts ?? true,
      liveUpdateAlerts: parsed.liveUpdateAlerts ?? true,
      vibration: parsed.vibration ?? true,
    };
  } catch {
    return DEFAULT_ALERT_SETTINGS;
  }
}

export function saveAlertSettings(settings: AlertSettings): void {
  try {
    localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function isVibrationSupported(): boolean {
  return Capacitor.isNativePlatform() || (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function');
}

export function triggerVibration(kind: AlertKind, enabled: boolean): void {
  if (!enabled) return;
  const pattern = kind === 'ct' ? CT_VIBRATION : ROUTINE_VIBRATION;

  if (Capacitor.isNativePlatform()) {
    if (kind === 'ct') {
      void Haptics.vibrate({ duration: 300 });
      window.setTimeout(() => void Haptics.vibrate({ duration: 300 }), 420);
      window.setTimeout(() => void Haptics.vibrate({ duration: 450 }), 840);
    } else {
      void Haptics.vibrate({ duration: 220 });
      window.setTimeout(() => void Haptics.vibrate({ duration: 220 }), 330);
    }
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported vibration errors
  }
}

export async function ensureNativeChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: ROUTINE_CHANNEL_ID,
      name: 'Class Routine Alerts',
      description: 'Reminders before scheduled classes and live routine updates',
      importance: 4,
      visibility: 1,
      vibration: true,
    });
    await LocalNotifications.createChannel({
      id: CT_CHANNEL_ID,
      name: 'CT Routine & Updates',
      description: 'Urgent reminders and updates for Class Tests (CT)',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // ignore on platforms without channels (e.g. iOS)
  }
}

export async function getNotificationPermission(): Promise<PermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      if (status.display === 'granted') return 'granted';
      if (status.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as PermissionState;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.requestPermissions();
      if (status.display === 'granted') {
        await ensureNativeChannels();
        return 'granted';
      }
      if (status.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const res = await Notification.requestPermission();
    return res as PermissionState;
  } catch {
    return 'unsupported';
  }
}

export async function fireAlertNotification(params: {
  title: string;
  body: string;
  kind: AlertKind;
  tag?: string;
  vibrate: boolean;
}): Promise<boolean> {
  const { title, body, kind, tag, vibrate } = params;
  const pattern = kind === 'ct' ? CT_VIBRATION : ROUTINE_VIBRATION;
  triggerVibration(kind, vibrate);

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureNativeChannels();
      const id = Math.floor(Date.now() % 2000000000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id,
            title,
            body,
            channelId: kind === 'ct' ? CT_CHANNEL_ID : ROUTINE_CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 500) },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: tag || `classhub-${kind}-${Date.now()}`,
        renotify: true,
        vibrate: vibrate ? pattern : undefined,
      };
      await reg.showNotification(title, options);
      return true;
    }
  } catch {
    // fall through to window.Notification
  }

  try {
    new Notification(title, {
      body,
      icon: '/icon-192.png',
      tag: tag || `classhub-${kind}`,
    });
    return true;
  } catch {
    return false;
  }
}

function stableId(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2000000000) + 1;
}

export async function syncNativeScheduledNotifications(
  settings: AlertSettings,
  portal: Subsection,
  routine: ClassRoutineSlot[],
  ctRoutine: CTExam[]
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }
    if (!settings.enabled) return;

    await ensureNativeChannels();
    const notifications: Array<{
      id: number;
      title: string;
      body: string;
      channelId: string;
      schedule: Record<string, unknown>;
    }> = [];

    if (settings.routineAlerts) {
      const activeSlots = routine.filter(
        (r) => r.status !== 'cancelled' && (portal === 'ALL' || r.subsection === 'ALL' || r.subsection === portal)
      );
      for (const slot of activeSlots) {
        const startMins = timeToMinutes(slot.start_time);
        let notifyMins = startMins - settings.routineLeadMinutes;
        let weekday = slot.day_of_week;
        if (notifyMins < 0) {
          notifyMins += 24 * 60;
          weekday = (weekday + 6) % 7;
        }
        const hour = Math.floor(notifyMins / 60);
        const minute = notifyMins % 60;
        const details = [formatTime12(slot.start_time), slot.room, slot.instructor].filter(Boolean).join(' · ');
        notifications.push({
          id: stableId(`routine-${slot.id}-${settings.routineLeadMinutes}`),
          title: `Class in ${settings.routineLeadMinutes} min: ${slot.course_code}`,
          body: `${slot.course_title}${details ? ` (${details})` : ''}`,
          channelId: ROUTINE_CHANNEL_ID,
          schedule: {
            on: { weekday: weekday + 1, hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        });
      }
    }

    if (settings.ctAlerts) {
      const nowMs = Date.now();
      const upcomingCTs = ctRoutine.filter(
        (c) => c.status !== 'completed' && (portal === 'ALL' || c.subsection === 'ALL' || c.subsection === portal)
      );
      for (const ct of upcomingCTs) {
        const [y, m, d] = ct.exam_date.split('-').map(Number);
        const eve = new Date(y, (m ?? 1) - 1, (d ?? 1) - 1, 20, 0, 0);
        if (eve.getTime() > nowMs + 60000) {
          notifications.push({
            id: stableId(`ct-eve-${ct.id}`),
            title: `CT Tomorrow: ${ct.course_code} ${ct.ct_label}`,
            body: `${ct.course_title} · ${ct.exam_time}${ct.room ? ` · ${ct.room}` : ''}`,
            channelId: CT_CHANNEL_ID,
            schedule: { at: eve, allowWhileIdle: true },
          });
        }
        const morning = new Date(y, (m ?? 1) - 1, d ?? 1, 7, 30, 0);
        if (morning.getTime() > nowMs + 60000) {
          notifications.push({
            id: stableId(`ct-morning-${ct.id}`),
            title: `CT Today: ${ct.course_code} ${ct.ct_label}`,
            body: `${ct.course_title} · ${ct.exam_time}${ct.room ? ` · ${ct.room}` : ''}`,
            channelId: CT_CHANNEL_ID,
            schedule: { at: morning, allowWhileIdle: true },
          });
        }
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({
        notifications: notifications as never,
      });
    }
  } catch {
    // ignore native scheduling failures gracefully
  }
}

function loadNotifiedKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEYS_STORAGE);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    const todayStamp = new Date().toISOString().slice(0, 10);
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === todayStamp) cleaned[k] = v;
    }
    return cleaned;
  } catch {
    return {};
  }
}

function markKeyNotified(key: string): void {
  try {
    const map = loadNotifiedKeys();
    map[key] = new Date().toISOString().slice(0, 10);
    localStorage.setItem(NOTIFIED_KEYS_STORAGE, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function checkWebDueAlerts(
  settings: AlertSettings,
  portal: Subsection,
  routine: ClassRoutineSlot[],
  ctRoutine: CTExam[],
  onInAppToast?: (text: string, tone: 'success' | 'error') => void
): void {
  if (!settings.enabled || Capacitor.isNativePlatform()) return;

  const notified = loadNotifiedKeys();
  const now = new Date();
  const todayDay = now.getDay();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (settings.routineAlerts) {
    const todays = routine.filter(
      (r) =>
        r.day_of_week === todayDay &&
        r.status !== 'cancelled' &&
        (portal === 'ALL' || r.subsection === 'ALL' || r.subsection === portal)
    );
    for (const slot of todays) {
      const diff = timeToMinutes(slot.start_time) - nowMins;
      const key = `cls-${slot.id}-${settings.routineLeadMinutes}`;
      if (diff > 0 && diff <= settings.routineLeadMinutes && !notified[key]) {
        markKeyNotified(key);
        const details = [formatTime12(slot.start_time), slot.room, slot.instructor].filter(Boolean).join(' · ');
        void fireAlertNotification({
          title: `Class in ${diff} min: ${slot.course_code}`,
          body: `${slot.course_title}${details ? ` (${details})` : ''}`,
          kind: 'routine',
          tag: key,
          vibrate: settings.vibration,
        });
        onInAppToast?.(`Upcoming in ${diff}m: ${slot.course_code} ${slot.room ? `(${slot.room})` : ''}`, 'success');
      }
    }
  }

  if (settings.ctAlerts) {
    const activeCTs = ctRoutine.filter(
      (c) => c.status !== 'completed' && (portal === 'ALL' || c.subsection === 'ALL' || c.subsection === portal)
    );
    for (const ct of activeCTs) {
      const daysLeft = getDaysUntilDate(ct.exam_date);
      if (daysLeft === 0 || daysLeft === 1) {
        const key = `ct-${ct.id}-d${daysLeft}`;
        if (!notified[key]) {
          markKeyNotified(key);
          const when = daysLeft === 0 ? 'Today' : 'Tomorrow';
          void fireAlertNotification({
            title: `CT ${when}: ${ct.course_code} ${ct.ct_label}`,
            body: `${ct.course_title} · ${ct.exam_time}${ct.room ? ` · ${ct.room}` : ''}`,
            kind: 'ct',
            tag: key,
            vibrate: settings.vibration,
          });
          onInAppToast?.(`CT ${when}: ${ct.course_code} ${ct.ct_label} (${ct.exam_time})`, 'success');
        }
      }
    }
  }
}
