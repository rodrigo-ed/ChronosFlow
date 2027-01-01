import { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  Task,
  Goal,
  CalendarEvent,
  Book,
  Workout,
  Holiday,
  NotificationSetting,
} from '../types';
import {
  loadTasks, saveTasks,
  loadGoals, saveGoals,
  loadEvents, saveEvents,
  loadBooks, saveBooks,
  loadWorkouts, saveWorkouts,
  loadCustomHolidays, saveCustomHolidays,
  loadNotificationSettings, saveNotificationSettings,
} from '../utils/storage';
import { onUserAuthStateChanged, checkRedirectResult } from '../services/auth';
import { saveUserItems, loadUserItems } from '../services/firestoreSync';
import { recalculateGoalsProgress, syncCalendarEvents } from '../utils/sync';
import { getLocalDateStr } from '../utils/dateTime';

export function useAppState() {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [customHolidays, setCustomHolidays] = useState<Holiday[]>([]);
  const [notificationSettings, setNotificationSettingsState] = useState<NotificationSetting>({
    enabled: true,
    sound: true,
    leadMinutes: 15,
    notifyOverdue: true,
  });

  const applyFullSync = useCallback(
    (
      nextTasks: Task[],
      nextGoals: Goal[],
      nextEvents: CalendarEvent[],
      nextBooks: Book[],
      nextWorkouts: Workout[],
      prevIds?: { tasks?: string[]; goals?: string[]; events?: string[]; books?: string[]; workouts?: string[] },
      uid?: string
    ) => {
      const syncedGoals = recalculateGoalsProgress(nextGoals, nextTasks, nextWorkouts, nextBooks);
      const syncedEvents = syncCalendarEvents(nextEvents, nextTasks, nextWorkouts, nextBooks, getLocalDateStr());

      setTasks(nextTasks);
      setGoals(syncedGoals);
      setEvents(syncedEvents);
      setBooks(nextBooks);
      setWorkouts(nextWorkouts);

      saveTasks(nextTasks);
      saveGoals(syncedGoals);
      saveEvents(syncedEvents);
      saveBooks(nextBooks);
      saveWorkouts(nextWorkouts);

      const activeUid = uid ?? user?.uid;
      if (activeUid) {
        saveUserItems(activeUid, 'tasks', nextTasks, prevIds?.tasks);
        saveUserItems(activeUid, 'goals', syncedGoals, prevIds?.goals);
        saveUserItems(activeUid, 'events', syncedEvents, prevIds?.events);
        saveUserItems(activeUid, 'books', nextBooks, prevIds?.books);
        saveUserItems(activeUid, 'workouts', nextWorkouts, prevIds?.workouts);
      }
    },
    [user]
  );

  // Initial local load + immediate cross-module sync + mobile redirect check
  useEffect(() => {
    const localTasks = loadTasks();
    const localGoals = loadGoals();
    const localEvents = loadEvents();
    const localBooks = loadBooks();
    const localWorkouts = loadWorkouts();
    const syncedGoals = recalculateGoalsProgress(localGoals, localTasks, localWorkouts, localBooks);
    const syncedEvents = syncCalendarEvents(localEvents, localTasks, localWorkouts, localBooks, getLocalDateStr());

    setTasks(localTasks);
    setGoals(syncedGoals);
    setEvents(syncedEvents);
    setBooks(localBooks);
    setWorkouts(localWorkouts);
    setCustomHolidays(loadCustomHolidays());
    setNotificationSettingsState({
      notifyOverdue: true,
      ...loadNotificationSettings(),
    });

    checkRedirectResult().catch((e) => console.warn('Redirect auth check error:', e));
  }, []);

  // Listen to Google Auth changes & pull synchronized cloud state
  useEffect(() => {
    const unsubscribe = onUserAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) return;

      const [cloudTasks, cloudGoals, cloudEvents, cloudBooks, cloudWorkouts, cloudHolidays] =
        await Promise.all([
          loadUserItems<Task>(currentUser.uid, 'tasks'),
          loadUserItems<Goal>(currentUser.uid, 'goals'),
          loadUserItems<CalendarEvent>(currentUser.uid, 'events'),
          loadUserItems<Book>(currentUser.uid, 'books'),
          loadUserItems<Workout>(currentUser.uid, 'workouts'),
          loadUserItems<Holiday>(currentUser.uid, 'holidays'),
        ]);

      const mergedTasks = cloudTasks.length > 0 ? cloudTasks : loadTasks();
      const mergedGoals = cloudGoals.length > 0 ? cloudGoals : loadGoals();
      const mergedEvents = cloudEvents.length > 0 ? cloudEvents : loadEvents();
      const mergedBooks = cloudBooks.length > 0 ? cloudBooks : loadBooks();
      const mergedWorkouts = cloudWorkouts.length > 0 ? cloudWorkouts : loadWorkouts();

      const syncedGoals = recalculateGoalsProgress(mergedGoals, mergedTasks, mergedWorkouts, mergedBooks);
      const syncedEvents = syncCalendarEvents(mergedEvents, mergedTasks, mergedWorkouts, mergedBooks, getLocalDateStr());

      setTasks(mergedTasks); saveTasks(mergedTasks);
      setGoals(syncedGoals); saveGoals(syncedGoals);
      setEvents(syncedEvents); saveEvents(syncedEvents);
      setBooks(mergedBooks); saveBooks(mergedBooks);
      setWorkouts(mergedWorkouts); saveWorkouts(mergedWorkouts);

      if (cloudHolidays.length > 0) {
        setCustomHolidays(cloudHolidays);
        saveCustomHolidays(cloudHolidays);
      }
    });
    return () => unsubscribe();
  }, []);

  const updateTasks = (nextTasks: Task[]) =>
    applyFullSync(nextTasks, goals, events, books, workouts, {
      tasks: tasks.map((x) => x.id),
      events: events.map((x) => x.id),
    });

  const updateEvents = (nextEvents: CalendarEvent[]) =>
    applyFullSync(tasks, goals, nextEvents, books, workouts, {
      events: events.map((x) => x.id),
    });

  const updateGoals = (nextGoals: Goal[]) =>
    applyFullSync(tasks, nextGoals, events, books, workouts, {
      goals: goals.map((x) => x.id),
    });

  const updateBooks = (nextBooks: Book[]) =>
    applyFullSync(tasks, goals, events, nextBooks, workouts, {
      books: books.map((x) => x.id),
      events: events.map((x) => x.id),
    });

  const updateWorkouts = (nextWorkouts: Workout[]) =>
    applyFullSync(tasks, goals, events, books, nextWorkouts, {
      workouts: workouts.map((x) => x.id),
      events: events.map((x) => x.id),
    });

  const updateCustomHolidays = (newHolidays: Holiday[]) => {
    const prevIds = customHolidays.map((h) => h.id);
    setCustomHolidays(newHolidays);
    saveCustomHolidays(newHolidays);
    if (user) saveUserItems(user.uid, 'holidays', newHolidays, prevIds);
  };

  const setNotificationSettings = (s: NotificationSetting) => {
    setNotificationSettingsState(s);
    saveNotificationSettings(s);
  };

  return {
    user,
    tasks,
    goals,
    events,
    books,
    workouts,
    customHolidays,
    notificationSettings,
    setNotificationSettings,
    updateTasks,
    updateEvents,
    updateGoals,
    updateBooks,
    updateWorkouts,
    updateCustomHolidays,
  };
}
