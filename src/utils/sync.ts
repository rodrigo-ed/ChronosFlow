import { Book, CalendarEvent, Goal, Task, Workout } from '../types';
import { addMinutesToTime, getLocalDateStr } from './dateTime';

const PRIORITY_COLORS: Record<Task['priority'], string> = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#64748B',
};

const WORKOUT_LABELS: Record<Workout['type'], string> = {
  corrida: 'Corrida',
  ciclismo: 'Ciclismo',
  academia: 'Academia',
  funcional: 'Funcional',
  caminhada: 'Caminhada',
  outro: 'Treino',
};

export const taskEventId = (taskId: string) => `evt-task-${taskId}`;
export const workoutEventId = (workoutId: string) => `evt-wo-${workoutId}`;
export const bookEventId = (bookId: string, dateStr: string) => `evt-book-${bookId}-${dateStr}`;

export function buildEventFromTask(task: Task): CalendarEvent | null {
  if (!task.dueDate) return null;
  const startTime = task.startTime || task.dueTime;
  const endTime = startTime
    ? task.endTime || addMinutesToTime(startTime, task.estimatedMinutes || 30)
    : undefined;

  return {
    id: taskEventId(task.id),
    title: task.title,
    description: task.description,
    startDate: task.dueDate,
    startTime,
    endDate: task.dueDate,
    endTime,
    isAllDay: !startTime,
    color: PRIORITY_COLORS[task.priority],
    relatedGoalId: task.goalId,
    source: 'task',
    sourceEntityId: task.id,
    completed: task.completed,
  };
}

export function buildEventFromWorkout(workout: Workout): CalendarEvent {
  const endTime = workout.endTime || addMinutesToTime(workout.startTime, workout.durationMinutes || 45);
  return {
    id: workoutEventId(workout.id),
    title: `Treino: ${WORKOUT_LABELS[workout.type]}`,
    description: workout.notes,
    startDate: workout.date,
    startTime: workout.startTime,
    endDate: workout.date,
    endTime,
    isAllDay: false,
    color: '#10B981',
    relatedGoalId: workout.goalId,
    source: 'workout',
    sourceEntityId: workout.id,
    completed: !!workout.completed,
  };
}

export function buildDailyReadingEvent(book: Book, dateStr: string = getLocalDateStr()): CalendarEvent | null {
  if (book.status !== 'reading') return null;
  const startTime = book.reminderTime || '20:00';
  const endTime = addMinutesToTime(startTime, book.dailyGoalMinutes || 30);
  const doneToday = hasMetDailyReadingGoal(book, dateStr);

  return {
    id: bookEventId(book.id, dateStr),
    title: `Leitura: ${book.title}`,
    description: `Meta diária: ${book.dailyGoalMinutes} min (${book.author})`,
    startDate: dateStr,
    startTime,
    endDate: dateStr,
    endTime,
    isAllDay: false,
    color: book.coverColor || '#4F46E5',
    relatedGoalId: book.goalId,
    source: 'book',
    sourceEntityId: book.id,
    completed: doneToday,
  };
}

export function getBookMinutesOnDate(book: Book, dateStr: string): number {
  return (book.sessions || [])
    .filter((s) => s.date === dateStr)
    .reduce((acc, s) => acc + (s.minutesRead || 0), 0);
}

export function hasMetDailyReadingGoal(book: Book, dateStr: string = getLocalDateStr()): boolean {
  const minutes = getBookMinutesOnDate(book, dateStr);
  return minutes >= (book.dailyGoalMinutes || 1);
}

export function syncCalendarEvents(
  events: CalendarEvent[],
  tasks: Task[],
  workouts: Workout[],
  books: Book[],
  todayStr: string = getLocalDateStr()
): CalendarEvent[] {
  // Keep user-owned events and past book session events intact
  const preserved = events.filter((e) => {
    if (e.source === 'task' || e.source === 'workout') return false;
    if (e.source === 'book' && e.startDate === todayStr) return false;
    if (e.source === 'book' && !books.some((b) => b.id === e.sourceEntityId)) return false;
    return true;
  });

  const taskEvents = tasks.map(buildEventFromTask).filter((e): e is CalendarEvent => e !== null);
  const workoutEvents = workouts.map(buildEventFromWorkout);
  const bookEvents = books
    .map((b) => buildDailyReadingEvent(b, todayStr))
    .filter((e): e is CalendarEvent => e !== null);

  return [...preserved, ...taskEvents, ...workoutEvents, ...bookEvents];
}

export function recalculateGoalsProgress(
  goals: Goal[],
  tasks: Task[],
  workouts: Workout[],
  books: Book[]
): Goal[] {
  return goals.map((goal) => {
    const linkedTasks = tasks.filter((t) => t.goalId === goal.id);
    const linkedWorkouts = workouts.filter((w) => w.goalId === goal.id);
    const linkedBooks = books.filter((b) => b.goalId === goal.id);

    const hasLinks = linkedTasks.length > 0 || linkedWorkouts.length > 0 || linkedBooks.length > 0;
    if (!hasLinks) return goal;

    const unit = (goal.unit || '').trim().toLowerCase();
    const completedTasks = linkedTasks.filter((t) => t.completed);
    const completedWorkouts = linkedWorkouts.filter((w) => w.completed);
    const linkedTaskIds = linkedTasks.map((t) => t.id);

    let derivedValue: number | null = null;
    if (unit === 'tarefas') {
      derivedValue = completedTasks.length;
    } else if (unit === 'treinos' && linkedWorkouts.length > 0) {
      derivedValue = completedWorkouts.length;
    } else if ((unit === 'km' || unit === 'quilômetros') && linkedWorkouts.length > 0) {
      derivedValue = Math.round(
        completedWorkouts.reduce((acc, w) => acc + (w.distanceKm || 0), 0) * 10
      ) / 10;
    } else if ((unit === 'páginas' || unit === 'paginas') && linkedBooks.length > 0) {
      derivedValue = linkedBooks.reduce((acc, b) => acc + (b.currentPage || 0), 0);
    } else if (unit === 'livros' && linkedBooks.length > 0) {
      derivedValue = linkedBooks.filter((b) => b.status === 'completed').length;
    } else if (unit === 'kcal' && linkedWorkouts.length > 0) {
      derivedValue = completedWorkouts.reduce((acc, w) => acc + (w.calories || 0), 0);
    } else if (unit === 'minutos' || unit === 'min') {
      const taskMin = completedTasks.reduce((acc, t) => acc + (t.estimatedMinutes || 0), 0);
      const woMin = completedWorkouts.reduce((acc, w) => acc + (w.durationMinutes || 0), 0);
      const bookMin = linkedBooks.reduce(
        (acc, b) => acc + (b.sessions || []).reduce((s, x) => s + (x.minutesRead || 0), 0),
        0
      );
      derivedValue = taskMin + woMin + bookMin;
    } else if (unit === 'horas') {
      const taskMin = completedTasks.reduce((acc, t) => acc + (t.estimatedMinutes || 0), 0);
      const woMin = completedWorkouts.reduce((acc, w) => acc + (w.durationMinutes || 0), 0);
      const bookMin = linkedBooks.reduce(
        (acc, b) => acc + (b.sessions || []).reduce((s, x) => s + (x.minutesRead || 0), 0),
        0
      );
      derivedValue = Math.round(((taskMin + woMin + bookMin) / 60) * 10) / 10;
    }

    if (derivedValue !== null) {
      const target = Math.max(1, goal.targetValue || 1);
      return {
        ...goal,
        linkedTaskIds,
        currentValue: derivedValue,
        progress: Math.min(100, Math.round((derivedValue / target) * 100)),
      };
    }

    return { ...goal, linkedTaskIds };
  });
}
