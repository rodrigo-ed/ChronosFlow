import { describe, it, expect } from 'vitest';
import {
  getLocalDateStr,
  getOffsetDateStr,
  parseTimeToMinutes,
  addMinutesToTime,
  formatShortDateLabel,
  getMinutesUntil,
  isItemOverdue,
  formatDurationLabel,
} from './dateTime';

describe('dateTime utility (TDD)', () => {
  it('formats local date as YYYY-MM-DD', () => {
    const d = new Date(2026, 10, 5, 14, 30); // Nov 5, 2026
    expect(getLocalDateStr(d)).toBe('2026-11-05');
  });

  it('calculates offset date strings across month boundaries', () => {
    const base = new Date(2026, 10, 30, 10, 0);
    expect(getOffsetDateStr(1, base)).toBe('2026-12-01');
    expect(getOffsetDateStr(-1, base)).toBe('2026-11-29');
  });

  it('parses valid HH:mm times and rejects invalid values', () => {
    expect(parseTimeToMinutes('09:30')).toBe(570);
    expect(parseTimeToMinutes('23:59')).toBe(1439);
    expect(parseTimeToMinutes('24:00')).toBeNull();
    expect(parseTimeToMinutes('12:60')).toBeNull();
    expect(parseTimeToMinutes('')).toBeNull();
    expect(parseTimeToMinutes(undefined)).toBeNull();
  });

  it('adds minutes wrapping cleanly across midnight', () => {
    expect(addMinutesToTime('08:30', 45)).toBe('09:15');
    expect(addMinutesToTime('23:45', 30)).toBe('00:15');
    expect(addMinutesToTime('00:10', -20)).toBe('23:50');
    expect(addMinutesToTime('invalid', 30)).toBe('invalid');
  });

  it('formats relative short date labels in Portuguese', () => {
    expect(formatShortDateLabel('2026-11-05', '2026-11-05')).toBe('Hoje');
    expect(formatShortDateLabel('2026-11-06', '2026-11-05')).toBe('Amanhã');
    expect(formatShortDateLabel('2026-11-04', '2026-11-05')).toBe('Ontem');
    expect(formatShortDateLabel('2026-11-12', '2026-11-05')).toBe('12/11/2026');
  });

  it('computes minutes until target date/time and detects overdue items', () => {
    const now = new Date(2026, 10, 5, 10, 0, 0, 0);
    expect(getMinutesUntil('2026-11-05', '10:30', now)).toBe(30);
    expect(getMinutesUntil('2026-11-05', '09:15', now)).toBe(-45);
    expect(isItemOverdue('2026-11-05', '09:59', false, now)).toBe(true);
    expect(isItemOverdue('2026-11-05', '09:59', true, now)).toBe(false);
    expect(isItemOverdue('2026-11-05', '10:05', false, now)).toBe(false);
    expect(isItemOverdue('2026-11-04', undefined, false, now)).toBe(true);
  });

  it('formats durations into readable PT-BR labels', () => {
    expect(formatDurationLabel(25)).toBe('25 min');
    expect(formatDurationLabel(60)).toBe('1h');
    expect(formatDurationLabel(135)).toBe('2h 15min');
    expect(formatDurationLabel(1440)).toBe('1 dia');
    expect(formatDurationLabel(3000)).toBe('2 dias');
  });
});
