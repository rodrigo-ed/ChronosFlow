import { useEffect, useMemo, useState, useCallback } from 'react';
import { ActivityReminder, Book, CalendarEvent, NotificationSetting, Task, Workout } from '../types';
import { buildActivityReminders } from '../utils/reminders';
import { checkUpcomingAlerts } from '../utils/notifications';

interface UseRemindersParams {
  tasks: Task[];
  events: CalendarEvent[];
  books: Book[];
  workouts: Workout[];
  settings: NotificationSetting;
}

export function useReminders({ tasks, events, books, workouts, settings }: UseRemindersParams) {
  const [tick, setTick] = useState(0);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [toasts, setToasts] = useState<ActivityReminder[]>([]);

  // Refresh reminders every 60s so overdue status stays live
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const allReminders = useMemo(() => {
    void tick;
    return buildActivityReminders({
      tasks,
      events,
      books,
      workouts,
      leadMinutes: settings.leadMinutes,
      maxFutureDays: 2,
    });
  }, [tasks, events, books, workouts, settings.leadMinutes, tick]);

  const activeReminders = useMemo(
    () => allReminders.filter((r) => !dismissedIds.has(r.id)),
    [allReminders, dismissedIds]
  );

  const overdueCount = useMemo(
    () => activeReminders.filter((r) => r.status === 'overdue').length,
    [activeReminders]
  );

  const dueSoonCount = useMemo(
    () => activeReminders.filter((r) => r.status === 'due_soon').length,
    [activeReminders]
  );

  // Trigger browser notifications & in-app toasts for due_soon / overdue activities
  useEffect(() => {
    if (!settings.enabled) return;
    const triggered = checkUpcomingAlerts(
      tasks,
      events,
      books,
      workouts,
      settings.leadMinutes,
      settings.sound,
      settings.notifyOverdue !== false
    );
    if (triggered.length > 0) {
      setToasts((prev) => {
        const existing = new Set(prev.map((t) => t.id));
        const added = triggered.filter((t) => !existing.has(t.id));
        return [...added, ...prev].slice(0, 3);
      });
    }
  }, [tasks, events, books, workouts, settings, tick]);

  const dismissReminder = useCallback((id: string) => {
    setDismissedIds((prev) => new Set(prev).add(id));
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      for (const r of allReminders) next.add(r.id);
      return next;
    });
    setToasts([]);
  }, [allReminders]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return {
    reminders: activeReminders,
    overdueCount,
    dueSoonCount,
    badgeCount: overdueCount + dueSoonCount,
    toasts,
    dismissReminder,
    dismissAll,
    dismissToast,
  };
}
