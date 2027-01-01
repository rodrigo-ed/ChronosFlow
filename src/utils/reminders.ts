import { ActivityReminder, Book, CalendarEvent, ReminderStatus, Task, Workout } from '../types';
import {
  formatDurationLabel,
  formatShortDateLabel,
  getLocalDateStr,
  getMinutesUntil,
  getOffsetDateStr,
} from './dateTime';
import { getBookMinutesOnDate, hasMetDailyReadingGoal } from './sync';

function classifyStatus(deltaMinutes: number, leadMinutes: number): ReminderStatus | null {
  if (deltaMinutes < 0) return 'overdue';
  if (deltaMinutes <= leadMinutes) return 'due_soon';
  return 'upcoming';
}

function buildMessage(
  status: ReminderStatus,
  dateStr: string,
  timeStr: string,
  deltaMinutes: number,
  todayStr: string
): string {
  const dateLabel = formatShortDateLabel(dateStr, todayStr);
  if (status === 'overdue') {
    return `Atrasada há ${formatDurationLabel(Math.abs(deltaMinutes))} (${dateLabel} às ${timeStr})`;
  }
  if (deltaMinutes === 0) {
    return `Agora (${dateLabel} às ${timeStr})`;
  }
  if (deltaMinutes < 1440) {
    return `Em ${formatDurationLabel(deltaMinutes)} (${dateLabel} às ${timeStr})`;
  }
  return `Agendada para ${dateLabel} às ${timeStr}`;
}

export function buildActivityReminders(
  params: {
    tasks: Task[];
    events: CalendarEvent[];
    books: Book[];
    workouts: Workout[];
    leadMinutes?: number;
    now?: Date;
    maxFutureDays?: number;
  }
): ActivityReminder[] {
  const {
    tasks,
    events,
    books,
    workouts,
    leadMinutes = 15,
    now = new Date(),
    maxFutureDays = 2,
  } = params;

  const todayStr = getLocalDateStr(now);
  const horizonStr = getOffsetDateStr(maxFutureDays, now);
  const reminders: ActivityReminder[] = [];

  const maybePush = (item: Omit<ActivityReminder, 'status' | 'minutesDelta' | 'message'>) => {
    if (!item.date || item.date > horizonStr) return;
    const delta = getMinutesUntil(item.date, item.time, now);
    if (delta === null) return;
    const status = classifyStatus(delta, leadMinutes);
    if (!status) return;
    reminders.push({
      ...item,
      status,
      minutesDelta: delta,
      message: buildMessage(status, item.date, item.time, delta, todayStr),
    });
  };

  // 1. Pending Tasks
  for (const task of tasks) {
    if (task.completed || !task.dueDate) continue;
    const time = task.startTime || task.dueTime || '23:59';
    maybePush({
      id: `task-${task.id}-${task.dueDate}-${time}`,
      source: 'task',
      entityId: task.id,
      title: task.title,
      date: task.dueDate,
      time,
      endTime: task.endTime,
      priority: task.priority,
      color: task.priority === 'high' ? '#EF4444' : task.priority === 'medium' ? '#F59E0B' : '#64748B',
    });
  }

  // 2. Manual/iCal/Recurring Calendar Events (skip mirrored task/workout/book events to prevent duplicates)
  for (const event of events) {
    if (event.isAllDay || !event.startTime || !event.startDate) continue;
    if (event.source === 'task' || event.source === 'workout' || event.source === 'book') continue;
    maybePush({
      id: `event-${event.id}-${event.startDate}-${event.startTime}`,
      source: 'event',
      entityId: event.id,
      title: event.title,
      date: event.startDate,
      time: event.startTime,
      endTime: event.endTime,
      location: event.location,
      color: event.color,
    });
  }

  // 3. Active Workouts
  for (const workout of workouts) {
    if (workout.completed || !workout.date || !workout.startTime) continue;
    maybePush({
      id: `workout-${workout.id}-${workout.date}-${workout.startTime}`,
      source: 'workout',
      entityId: workout.id,
      title: `Treino: ${workout.type.charAt(0).toUpperCase() + workout.type.slice(1)}`,
      date: workout.date,
      time: workout.startTime,
      endTime: workout.endTime,
      color: '#10B981',
    });
  }

  // 4. Daily Reading Goals (today only, if daily goal not yet met)
  for (const book of books) {
    if (book.status !== 'reading') continue;
    if (hasMetDailyReadingGoal(book, todayStr)) continue;
    const readToday = getBookMinutesOnDate(book, todayStr);
    const remaining = Math.max(1, (book.dailyGoalMinutes || 30) - readToday);
    const time = book.reminderTime || '20:00';
    maybePush({
      id: `book-${book.id}-${todayStr}-${time}`,
      source: 'book',
      entityId: book.id,
      title: `Leitura (${remaining} min): ${book.title}`,
      date: todayStr,
      time,
      color: book.coverColor || '#4F46E5',
    });
  }

  // Sort: overdue most urgent first (most recent / highest priority), then upcoming soonest first
  return reminders.sort((a, b) => {
    const order: Record<ReminderStatus, number> = { overdue: 0, due_soon: 1, upcoming: 2 };
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    if (a.status === 'overdue') return b.minutesDelta - a.minutesDelta;
    return a.minutesDelta - b.minutesDelta;
  });
}

export function getRemindersToNotify(
  reminders: ActivityReminder[],
  alreadyFired: Set<string>,
  notifyOverdue: boolean = true
): ActivityReminder[] {
  return reminders.filter((r) => {
    if (alreadyFired.has(r.id)) return false;
    if (r.status === 'due_soon') return true;
    if (notifyOverdue && r.status === 'overdue') return true;
    return false;
  });
}
