import { describe, it, expect } from 'vitest';
import { buildActivityReminders, getRemindersToNotify } from './reminders';
import { Book, CalendarEvent, Task, Workout } from '../types';

describe('reminders utility (TDD)', () => {
  const now = new Date(2026, 10, 5, 10, 0, 0, 0); // 2026-11-05 10:00
  const today = '2026-11-05';

  const tasks: Task[] = [
    { id: 't-over', title: 'Pagar boleto', priority: 'high', dueDate: today, startTime: '09:00', estimatedMinutes: 10, completed: false, category: 'Finanças', tags: [] },
    { id: 't-soon', title: 'Call rápida', priority: 'medium', dueDate: today, startTime: '10:10', estimatedMinutes: 15, completed: false, category: 'Trabalho', tags: [] },
    { id: 't-done', title: 'Concluída', priority: 'low', dueDate: today, startTime: '08:00', estimatedMinutes: 15, completed: true, category: 'Geral', tags: [] },
  ];

  const events: CalendarEvent[] = [
    { id: 'e-manual', title: 'Almoço equipe', startDate: today, endDate: today, startTime: '12:00', isAllDay: false, color: '#4F46E5', source: 'manual' },
    { id: 'evt-task-t-over', title: 'Espelhado', startDate: today, endDate: today, startTime: '09:00', isAllDay: false, color: '#EF4444', source: 'task', sourceEntityId: 't-over' },
    { id: 'e-allday', title: 'Feriado', startDate: today, endDate: today, isAllDay: true, color: '#10B981', source: 'manual' },
  ];

  const workouts: Workout[] = [
    { id: 'w-up', type: 'ciclismo', date: '2026-11-06', startTime: '07:00', durationMinutes: 60, intensity: 'moderada', completed: false },
  ];

  const books: Book[] = [
    { id: 'b-pending', title: 'Clean Code', author: 'Robert Martin', totalPages: 400, currentPage: 100, dailyGoalMinutes: 30, reminderTime: '10:05', status: 'reading', coverColor: '#4F46E5', sessions: [{ id: 's1', date: today, minutesRead: 10, pagesRead: 5 }] },
    { id: 'b-met', title: 'Duna', author: 'Frank Herbert', totalPages: 600, currentPage: 300, dailyGoalMinutes: 20, reminderTime: '09:00', status: 'reading', coverColor: '#F59E0B', sessions: [{ id: 's2', date: today, minutesRead: 25, pagesRead: 15 }] },
  ];

  it('builds deduplicated reminders across all modules sorted by urgency with date/time messages', () => {
    const list = buildActivityReminders({ tasks, events, books, workouts, leadMinutes: 15, now });

    expect(list.some((r) => r.entityId === 't-done')).toBe(false);
    expect(list.some((r) => r.entityId === 'evt-task-t-over')).toBe(false);
    expect(list.some((r) => r.entityId === 'e-allday')).toBe(false);
    expect(list.some((r) => r.entityId === 'b-met')).toBe(false);

    expect(list[0].entityId).toBe('t-over');
    expect(list[0].status).toBe('overdue');
    expect(list[0].message).toContain('Atrasada');
    expect(list[0].message).toContain('Hoje às 09:00');

    const bookReminder = list.find((r) => r.entityId === 'b-pending');
    expect(bookReminder?.status).toBe('due_soon');
    expect(bookReminder?.title).toContain('20 min');

    const woReminder = list.find((r) => r.entityId === 'w-up');
    expect(woReminder?.status).toBe('upcoming');
    expect(woReminder?.message).toContain('Amanhã às 07:00');
  });

  it('filters reminders to notify respecting alreadyFired and notifyOverdue', () => {
    const list = buildActivityReminders({ tasks, events, books, workouts, leadMinutes: 15, now });
    const fired = new Set<string>([list[0].id]);

    const withOverdue = getRemindersToNotify(list, fired, true);
    expect(withOverdue.map((r) => r.entityId)).toEqual(['b-pending', 't-soon']);

    const withoutOverdue = getRemindersToNotify(list, new Set(), false);
    expect(withoutOverdue.some((r) => r.status === 'overdue')).toBe(false);
    expect(withoutOverdue.map((r) => r.entityId)).toEqual(['b-pending', 't-soon']);
  });
});
