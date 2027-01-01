export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateStr(offsetDays: number, base: Date = new Date()): string {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + offsetDays);
  return getLocalDateStr(copy);
}

export function parseTimeToMinutes(time?: string): number | null {
  if (!time) return null;
  const parts = time.trim().split(':');
  if (parts.length < 2) return null;
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function addMinutesToTime(time: string, minutesToAdd: number): string {
  const start = parseTimeToMinutes(time);
  if (start === null) return time;
  const total = ((start + minutesToAdd) % 1440 + 1440) % 1440;
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatShortDateLabel(dateStr: string, todayStr: string = getLocalDateStr()): string {
  if (!dateStr) return '';
  if (dateStr === todayStr) return 'Hoje';
  const [y, m, d] = dateStr.split('-').map(Number);
  const [ty, tm, td] = todayStr.split('-').map(Number);
  if (y && m && d && ty && tm && td) {
    const target = new Date(y, m - 1, d);
    const today = new Date(ty, tm - 1, td);
    const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
    if (diffDays === 1) return 'Amanhã';
    if (diffDays === -1) return 'Ontem';
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }
  return dateStr;
}

export function getMinutesUntil(dateStr: string, timeStr: string | undefined, now: Date = new Date()): number | null {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const parsedTime = parseTimeToMinutes(timeStr);
  const target = new Date(
    parts[0],
    parts[1] - 1,
    parts[2],
    parsedTime !== null ? Math.floor(parsedTime / 60) : 23,
    parsedTime !== null ? parsedTime % 60 : 59,
    0,
    0
  );
  return Math.round((target.getTime() - now.getTime()) / 60000);
}

export function isItemOverdue(
  dateStr: string,
  timeStr: string | undefined,
  completed: boolean | undefined,
  now: Date = new Date()
): boolean {
  if (completed || !dateStr) return false;
  const delta = getMinutesUntil(dateStr, timeStr, now);
  return delta !== null && delta < 0;
}

export function formatDurationLabel(absMinutes: number): string {
  if (absMinutes < 60) return `${absMinutes} min`;
  const days = Math.floor(absMinutes / 1440);
  if (days >= 1) return `${days} ${days === 1 ? 'dia' : 'dias'}`;
  const hours = Math.floor(absMinutes / 60);
  const rem = absMinutes % 60;
  return rem > 0 ? `${hours}h ${rem}min` : `${hours}h`;
}
