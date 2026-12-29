import { Capacitor } from '@capacitor/core';
import { BellOff, BellRing, CheckCircle2, Smartphone, Vibrate } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  fireAlertNotification,
  getNotificationPermission,
  isVibrationSupported,
  requestNotificationPermission,
  type AlertSettings,
  type LeadMinutes,
  type PermissionState,
} from '../lib/notifications';
import type { ClassRoutineSlot, CTExam, Subsection } from '../types/database';
import { ModalForm, primaryBtnCls, secondaryBtnCls } from './ModalForm';

interface AlertsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AlertSettings;
  onChange: (next: AlertSettings) => void;
  portal: Subsection;
  routine: ClassRoutineSlot[];
  ctRoutine: CTExam[];
  onToast: (text: string, tone: 'success' | 'error') => void;
}

const LEAD_OPTIONS: LeadMinutes[] = [5, 10, 15, 30];

export function AlertsModal({
  open,
  onClose,
  settings,
  onChange,
  portal,
  routine,
  ctRoutine,
  onToast,
}: AlertsModalProps) {
  const [permission, setPermission] = useState<PermissionState>('default');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      void getNotificationPermission().then(setPermission);
    }
  }, [open]);

  const activeRoutineCount = routine.filter(
    (r) => r.status !== 'cancelled' && (portal === 'ALL' || r.subsection === 'ALL' || r.subsection === portal)
  ).length;
  const activeCTCount = ctRoutine.filter(
    (c) => c.status !== 'completed' && (portal === 'ALL' || c.subsection === 'ALL' || c.subsection === portal)
  ).length;

  const portalLabel = portal === 'ALL' ? 'All (A1+A2)' : `${portal} Portal`;
  const vibrateReady = isVibrationSupported();
  const isNative = Capacitor.isNativePlatform();

  const handleEnable = async () => {
    setBusy(true);
    const res = await requestNotificationPermission();
    setPermission(res);
    setBusy(false);

    if (res === 'granted') {
      onChange({ ...settings, enabled: true });
      await fireAlertNotification({
        title: 'ClassHub CR Alerts Enabled',
        body: `Watching ${activeRoutineCount} classes & ${activeCTCount} CTs (${portalLabel}).`,
        kind: 'routine',
        tag: 'classhub-enabled',
        vibrate: settings.vibration,
      });
      onToast(`Alerts & vibration turned on for ${portalLabel}!`, 'success');
    } else if (res === 'denied') {
      onChange({ ...settings, enabled: false });
      onToast('Notifications blocked in browser/device settings.', 'error');
    } else {
      // Unsupported browser (e.g. desktop HTTP or older iOS Safari tab) — still enable in-app/vibration mode
      onChange({ ...settings, enabled: true });
      onToast('In-app reminders enabled (system popups unavailable here).', 'success');
    }
  };

  const handleDisable = () => {
    onChange({ ...settings, enabled: false });
    onToast('Alerts turned off', 'success');
  };

  const testRoutine = async () => {
    const shown = await fireAlertNotification({
      title: 'Test Class Alert: ChE 205',
      body: 'Starts in 15 min · R-255 · NM (double vibrate pulse)',
      kind: 'routine',
      tag: 'classhub-test-routine',
      vibrate: settings.vibration,
    });
    onToast(
      shown
        ? 'Sent Routine notification + double vibration!'
        : 'Triggered Routine vibration & preview alert!',
      'success'
    );
  };

  const testCT = async () => {
    const shown = await fireAlertNotification({
      title: 'Test CT Alert: ChE 205 CT-1',
      body: 'Updated by CR · Tomorrow 10:00 AM · R-255 (triple vibrate pulse)',
      kind: 'ct',
      tag: 'classhub-test-ct',
      vibrate: settings.vibration,
    });
    onToast(
      shown
        ? 'Sent CT notification + triple urgent vibration!'
        : 'Triggered CT urgent vibration & preview alert!',
      'success'
    );
  };

  return (
    <ModalForm
      open={open}
      title="Notifications & Vibration"
      subtitle={`CT & Class Routine alerts tailored for ${portalLabel}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Status Card */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
            settings.enabled
              ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              : permission === 'denied'
                ? 'border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10'
                : 'border-brand-200 bg-brand-50 dark:border-brand-500/30 dark:bg-brand-500/10'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                settings.enabled
                  ? 'bg-emerald-600'
                  : permission === 'denied'
                    ? 'bg-rose-600'
                    : 'bg-brand-600'
              }`}
            >
              {settings.enabled ? <CheckCircle2 className="h-5 w-5" /> : permission === 'denied' ? <BellOff className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                {settings.enabled
                  ? 'Alerts Active'
                  : permission === 'denied'
                    ? 'Blocked in Settings'
                    : 'Alerts Turned Off'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Watching <strong>{activeRoutineCount}</strong> classes & <strong>{activeCTCount}</strong> CTs ({portalLabel})
              </p>
            </div>
          </div>

          {settings.enabled ? (
            <button type="button" onClick={handleDisable} className={secondaryBtnCls}>
              Turn Off
            </button>
          ) : (
            <button type="button" onClick={() => void handleEnable()} disabled={busy} className={primaryBtnCls}>
              {busy ? 'Enabling…' : 'Enable Alerts'}
            </button>
          )}
        </div>

        {/* Toggles */}
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">Class Routine Reminders</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Notify before each {portalLabel} class starts
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.routineAlerts}
                onChange={(e) => onChange({ ...settings, routineAlerts: e.target.checked })}
                className="h-5 w-5 accent-brand-600"
              />
            </label>
            {settings.routineAlerts && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Remind:</span>
                {LEAD_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onChange({ ...settings, routineLeadMinutes: mins })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      settings.routineLeadMinutes === mins
                        ? 'bg-brand-600 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                    }`}
                  >
                    {mins}m before
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">CT Routine Reminders</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Alert the evening before & morning of every CT
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.ctAlerts}
              onChange={(e) => onChange({ ...settings, ctAlerts: e.target.checked })}
              className="h-5 w-5 accent-brand-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">Live CR Update Alerts</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Vibrate immediately when CR updates a CT, reschedules a class, or posts a notice
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.liveUpdateAlerts}
              onChange={(e) => onChange({ ...settings, liveUpdateAlerts: e.target.checked })}
              className="h-5 w-5 accent-brand-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-start gap-2.5">
              <Vibrate className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-500" />
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">Vibration</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Double pulse for Routine · Triple urgent pulse for CT
                  {!vibrateReady && ' (unavailable in this browser)'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.vibration}
              onChange={(e) => onChange({ ...settings, vibration: e.target.checked })}
              className="h-5 w-5 accent-brand-600"
            />
          </label>
        </div>

        {/* Test Buttons */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void testRoutine()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs font-bold text-sky-800 transition hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-200"
          >
            <Vibrate className="h-4 w-4" />
            Test Routine Vibrate
          </button>
          <button
            type="button"
            onClick={() => void testCT()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
          >
            <BellRing className="h-4 w-4" />
            Test CT Alert & Vibrate
          </button>
        </div>

        {/* Platform Note */}
        <div className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            {isNative
              ? 'Native Android mode active — scheduled class & CT notifications vibrate even when the app is closed.'
              : 'Android Chrome & the Android APK support full notifications + vibration. On iPhone/iPad, tap Share → Add to Home Screen for PWA alerts (iOS Safari does not support web vibration).'}
          </span>
        </div>
      </div>
    </ModalForm>
  );
}
