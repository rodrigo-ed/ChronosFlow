import { describe, it, expect } from 'vitest';
import { calculateWeeklyStats, generateCSVContent } from './reports';
import { Task, Goal, CalendarEvent } from '../types';

describe('Reports Utility (TDD)', () => {
  const mockTasks: Task[] = [
    {
      id: 't-1',
      title: 'Tarefa Alta Prioridade',
      priority: 'high',
      dueDate: '2026-11-03',
      estimatedMinutes: 60,
      completed: true,
      category: 'Trabalho',
      tags: [],
    },
    {
      id: 't-2',
      title: 'Tarefa Média Prioridade',
      priority: 'medium',
      dueDate: '2026-11-03',
      estimatedMinutes: 30,
      completed: false,
      category: 'Trabalho',
      tags: [],
    },
  ];

  const mockGoals: Goal[] = [
    {
      id: 'g-1',
      title: 'Aprender React 19',
      category: 'Estudos',
      color: '#4F46E5',
      targetDate: '2026-12-01',
      targetValue: 10,
      currentValue: 5,
      unit: 'aulas',
      progress: 50,
      linkedTaskIds: ['t-1'],
    },
  ];

  const mockEvents: CalendarEvent[] = [
    {
      id: 'e-1',
      title: 'Reunião Semanal',
      startDate: '2026-11-03',
      endDate: '2026-11-03',
      isAllDay: false,
      color: '#4F46E5',
      source: 'manual',
    },
  ];

  it('should calculate weekly productivity completion rate and minutes', () => {
    const stats = calculateWeeklyStats(mockTasks, mockGoals);
    expect(stats.totalTasks).toBe(2);
    expect(stats.completedTasks).toBe(1);
    expect(stats.completionRate).toBe(50);
    expect(stats.highPriorityCompleted).toBe(1);
    expect(stats.totalMinutesSpent).toBe(60);
  });

  it('should generate CSV with UTF-8 BOM and correct table headers', () => {
    const csv = generateCSVContent(mockTasks, mockGoals, mockEvents);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('RELATÓRIO DE METAS PESSOAIS');
    expect(csv).toContain('RELATÓRIO DE TAREFAS DIÁRIAS');
    expect(csv).toContain('RELATÓRIO DE LEITURA');
    expect(csv).toContain('RELATÓRIO DE SAÚDE E TREINOS');
    expect(csv).toContain('Tarefa Alta Prioridade');
    expect(csv).toContain('Aprender React 19');
  });

  it('should include synced reading, health, events, overdue count, and average goal progress', () => {
    const now = new Date(2026, 10, 4, 10, 0, 0, 0);
    const books = [
      {
        id: 'b-1', title: 'Livro Teste', author: 'Autor', totalPages: 200, currentPage: 50,
        dailyGoalMinutes: 30, status: 'reading' as const, coverColor: '#4F46E5',
        sessions: [{ id: 's-1', date: '2026-11-03', minutesRead: 40, pagesRead: 25 }],
      },
    ];
    const workouts = [
      {
        id: 'w-1', type: 'corrida' as const, date: '2026-11-03', startTime: '07:00',
        durationMinutes: 45, distanceKm: 5.2, calories: 380, intensity: 'intensa' as const, completed: true,
      },
      {
        id: 'w-2', type: 'academia' as const, date: '2026-11-03', startTime: '18:00',
        durationMinutes: 60, intensity: 'moderada' as const, completed: false,
      },
    ];

    const stats = calculateWeeklyStats(mockTasks, mockGoals, mockEvents, books, workouts, now);
    expect(stats.overdueCount).toBe(2); // t-2 + w-2
    expect(stats.averageGoalProgress).toBe(50);
    expect(stats.eventsCount).toBe(1);
    expect(stats.readingMinutes).toBe(40);
    expect(stats.pagesRead).toBe(50);
    expect(stats.workoutsCount).toBe(2);
    expect(stats.workoutsCompleted).toBe(1);
    expect(stats.workoutsMinutes).toBe(105);
    expect(stats.workoutsKm).toBe(5.2);
    expect(stats.workoutsCalories).toBe(380);

    const csv = generateCSVContent(mockTasks, mockGoals, mockEvents, books, workouts);
    expect(csv).toContain('Livro Teste');
    expect(csv).toContain('corrida');
  });
});
