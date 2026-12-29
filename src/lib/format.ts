export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const CLASS_DAYS = [0, 1, 2, 3, 4, 6] as const;

export function formatTime12(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr ?? 0);
  const m = Number(mStr ?? 0);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function timeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  return Number(hStr ?? 0) * 60 + Number(mStr ?? 0);
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getDaysUntilDate(dateStr: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, (m ?? 1) - 1, d ?? 1).getTime();
  return Math.round((target - today) / 86400000);
}

export function formatDateCountdown(dateStr: string): { label: string; tone: 'urgent' | 'soon' | 'normal' | 'past' } {
  const days = getDaysUntilDate(dateStr);
  if (days < 0) return { label: `${Math.abs(days)}d ago`, tone: 'past' };
  if (days === 0) return { label: 'Today', tone: 'urgent' };
  if (days === 1) return { label: 'Tomorrow', tone: 'urgent' };
  if (days <= 3) return { label: `In ${days} days`, tone: 'soon' };
  return { label: `In ${days} days`, tone: 'normal' };
}

export function formatDueCountdown(iso: string): { label: string; tone: 'urgent' | 'soon' | 'normal' | 'past' } {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs < 0) return { label: 'Past due', tone: 'past' };
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 24) return { label: hours <= 1 ? 'Due in <1h' : `Due in ${hours}h`, tone: 'urgent' };
  const days = Math.ceil(hours / 24);
  if (days <= 2) return { label: `Due in ${days}d`, tone: 'urgent' };
  if (days <= 5) return { label: `Due in ${days}d`, tone: 'soon' };
  return { label: `Due in ${days}d`, tone: 'normal' };
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
