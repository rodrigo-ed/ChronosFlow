import { describe, it, expect } from 'vitest';
import {
  buildEventFromTask,
  buildEventFromWorkout,
  buildDailyReadingEvent,
  hasMetDailyReadingGoal,
  syncCalendarEvents,
  recalculateGoalsProgress,
} from './sync';
import { Book, CalendarEvent, Goal, Task, Workout } from '../types';

describe('sync utility (TDD)', () => {
  const todayStr = '2026-11-05';

  const baseTask: Task = {
    id: 't1',
    title: 'Enviar relatório',
    priority: 'high',
    dueDate: todayStr,
    startTime: '09:00',
    estimatedMinutes: 45,
    completed: false,
    category: 'Trabalho',
    tags: [],
    goalId: 'g-tasks',
  };

  const baseWorkout: Workout = {
    id: 'w1',
    type: 'corrida',
    date: todayStr,
    startTime: '07:00',
    durationMinutes: 40,
    distanceKm: 6.5,
    calories: 420,
    intensity: 'intensa',
    completed: true,
    goalId: 'g-km',
  };

  const baseBook: Book = {
    id: 'b1',
    title: 'Hábitos Atômicos',
    author: 'James Clear',
    totalPages: 300,
    currentPage: 120,
    dailyGoalMinutes: 30,
    reminderTime: '20:30',
    status: 'reading',
    coverColor: '#4F46E5',
    goalId: 'g-pages',
    sessions: [{ id: 's1', date: todayStr, minutesRead: 35, pagesRead: 20 }],
  };

  it('builds calendar events from tasks, workouts, and active reading books', () => {
    const tEvt = buildEventFromTask(baseTask);
    expect(tEvt?.id).toBe('evt-task-t1');
    expect(tEvt?.endTime).toBe('09:45');
    expect(tEvt?.source).toBe('task');

    const wEvt = buildEventFromWorkout(baseWorkout);
    expect(wEvt.id).toBe('evt-wo-w1');
    expect(wEvt.title).toBe('Treino: Corrida');
    expect(wEvt.endTime).toBe('07:40');
    expect(wEvt.completed).toBe(true);

    const bEvt = buildDailyReadingEvent(baseBook, todayStr);
    expect(bEvt?.id).toBe(`evt-book-b1-${todayStr}`);
    expect(bEvt?.startTime).toBe('20:30');
    expect(bEvt?.completed).toBe(true);
    expect(hasMetDailyReadingGoal(baseBook, todayStr)).toBe(true);
    expect(buildDailyReadingEvent({ ...baseBook, status: 'completed' }, todayStr)).toBeNull();
  });

  it('syncs calendar preserving manual events and past book events while pruning deleted items', () => {
    const existing: CalendarEvent[] = [
      { id: 'manual-1', title: 'Dentista', startDate: todayStr, endDate: todayStr, isAllDay: false, color: '#000', source: 'manual' },
      { id: 'evt-task-deleted', title: 'Old', startDate: todayStr, endDate: todayStr, isAllDay: true, color: '#000', source: 'task', sourceEntityId: 'deleted' },
      { id: 'evt-book-b1-2026-11-04', title: 'Leitura ontem', startDate: '2026-11-04', endDate: '2026-11-04', isAllDay: false, color: '#4F46E5', source: 'book', sourceEntityId: 'b1' },
      { id: 'evt-book-gone-2026-11-04', title: 'Leitura removida', startDate: '2026-11-04', endDate: '2026-11-04', isAllDay: false, color: '#4F46E5', source: 'book', sourceEntityId: 'gone' },
    ];

    const synced = syncCalendarEvents(existing, [baseTask], [baseWorkout], [baseBook], todayStr);
    const ids = synced.map((e) => e.id);
    expect(ids).toContain('manual-1');
    expect(ids).toContain('evt-book-b1-2026-11-04');
    expect(ids).not.toContain('evt-task-deleted');
    expect(ids).not.toContain('evt-book-gone-2026-11-04');
    expect(ids).toContain('evt-task-t1');
    expect(ids).toContain('evt-wo-w1');
    expect(ids).toContain(`evt-book-b1-${todayStr}`);
  });

  it('recalculates goal progress from linked tasks, workouts, and books while leaving unlinked goals intact', () => {
    const goals: Goal[] = [
      { id: 'g-tasks', title: 'Fechar tarefas', category: 'Trabalho', color: '#000', targetDate: '2026-12-01', targetValue: 2, currentValue: 0, unit: 'tarefas', progress: 0, linkedTaskIds: [] },
      { id: 'g-km', title: 'Correr 20km', category: 'Saúde', color: '#10B981', targetDate: '2026-12-01', targetValue: 20, currentValue: 0, unit: 'km', progress: 0, linkedTaskIds: [] },
      { id: 'g-pages', title: 'Ler 300 páginas', category: 'Estudos', color: '#4F46E5', targetDate: '2026-12-01', targetValue: 300, currentValue: 0, unit: 'páginas', progress: 0, linkedTaskIds: [] },
      { id: 'g-manual', title: 'Economizar', category: 'Finanças', color: '#F59E0B', targetDate: '2026-12-01', targetValue: 1000, currentValue: 250, unit: 'reais', progress: 25, linkedTaskIds: [] },
    ];

    const updated = recalculateGoalsProgress(
      goals,
      [{ ...baseTask, completed: true }],
      [baseWorkout, { ...baseWorkout, id: 'w2', distanceKm: 3.5, completed: false }],
      [baseBook]
    );

    expect(updated.find((g) => g.id === 'g-tasks')?.progress).toBe(50);
    expect(updated.find((g) => g.id === 'g-km')?.currentValue).toBe(6.5);
    expect(updated.find((g) => g.id === 'g-km')?.progress).toBe(33);
    expect(updated.find((g) => g.id === 'g-pages')?.currentValue).toBe(120);
    expect(updated.find((g) => g.id === 'g-pages')?.progress).toBe(40);
    expect(updated.find((g) => g.id === 'g-manual')?.currentValue).toBe(250);
  });

  it('recalculates mixed minutos and livros goals correctly', () => {
    const goals: Goal[] = [
      { id: 'g-min', title: 'Foco total', category: 'Produtividade', color: '#000', targetDate: '2026-12-01', targetValue: 120, currentValue: 0, unit: 'minutos', progress: 0, linkedTaskIds: [] },
      { id: 'g-books', title: 'Ler livros', category: 'Estudos', color: '#000', targetDate: '2026-12-01', targetValue: 2, currentValue: 0, unit: 'livros', progress: 0, linkedTaskIds: [] },
    ];

    const updated = recalculateGoalsProgress(
      goals,
      [{ ...baseTask, goalId: 'g-min', completed: true, estimatedMinutes: 25 }],
      [{ ...baseWorkout, goalId: 'g-min', completed: true, durationMinutes: 40 }],
      [
        { ...baseBook, goalId: 'g-min' },
        { ...baseBook, id: 'b2', goalId: 'g-books', status: 'completed' },
      ]
    );

    expect(updated.find((g) => g.id === 'g-min')?.currentValue).toBe(100);
    expect(updated.find((g) => g.id === 'g-min')?.progress).toBe(83);
    expect(updated.find((g) => g.id === 'g-books')?.currentValue).toBe(1);
    expect(updated.find((g) => g.id === 'g-books')?.progress).toBe(50);
  });
});
