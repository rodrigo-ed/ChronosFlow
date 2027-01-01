import React, { useState, useEffect } from 'react';
import { Task, Goal, CalendarEvent, ViewTab, Priority, Book, Workout, ActivityReminder } from './types';
import { useAppState } from './hooks/useAppState';
import { useReminders } from './hooks/useReminders';
import { requestNotificationPermission, sendBrowserNotification } from './utils/notifications';
import { getLocalDateStr } from './utils/dateTime';
import { Navbar } from './components/layout/Navbar';
import { MobileNav } from './components/layout/MobileNav';
import { NotificationCenter } from './components/notifications/NotificationCenter';
import { NotificationToast } from './components/notifications/NotificationToast';
import { CalendarView } from './components/calendar/CalendarView';
import { TodoList } from './components/tasks/TodoList';
import { BooksView } from './components/books/BooksView';
import { HealthView } from './components/health/HealthView';
import { GoalsView } from './components/GoalsView';
import { AIAssistantView } from './components/AIAssistantView';
import { WeeklyReportView } from './components/WeeklyReportView';
import { TaskModal } from './components/TaskModal';
import { EventModal } from './components/EventModal';
import { GoalModal } from './components/GoalModal';
import { BookModal } from './components/books/BookModal';
import { WorkoutModal } from './components/health/WorkoutModal';
import { RecurringEventModal } from './components/calendar/RecurringEventModal';
import { HolidayModal } from './components/calendar/HolidayModal';
import { ICalModal } from './components/ICalModal';
import { UserAuthModal } from './components/auth/UserAuthModal';

export default function App() {
  const state = useAppState();
  const reminderState = useReminders({
    tasks: state.tasks,
    events: state.events,
    books: state.books,
    workouts: state.workouts,
    settings: state.notificationSettings,
  });

  const [activeTab, setActiveTab] = useState<ViewTab>('tasks');
  const [notifOpen, setNotifOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const s = window.localStorage?.getItem('chronosflow_dark_mode');
      return s !== null ? s === 'true' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch { return false; }
  });

  const [taskModal, setTaskModal] = useState<{ open: boolean; task?: Task | null; date?: string }>({ open: false });
  const [eventModal, setEventModal] = useState<{ open: boolean; event?: CalendarEvent | null; date?: string }>({ open: false });
  const [goalModal, setGoalModal] = useState<{ open: boolean; goal?: Goal | null }>({ open: false });
  const [bookModal, setBookModal] = useState<{ open: boolean; book?: Book | null }>({ open: false });
  const [workoutModal, setWorkoutModal] = useState<{ open: boolean; workout?: Workout | null }>({ open: false });
  const [recurringModal, setRecurringModal] = useState(false);
  const [holidayModal, setHolidayModal] = useState(false);
  const [iCalModal, setICalModal] = useState(false);
  const [authModal, setAuthModal] = useState(false);

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('dark', isDarkMode);
      localStorage.setItem('chronosflow_dark_mode', String(isDarkMode));
    } catch {}
  }, [isDarkMode]);

  const toggleTask = (id: string) =>
    state.updateTasks(state.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : undefined } : t)));

  const toggleWorkout = (id: string) =>
    state.updateWorkouts(state.workouts.map((w) => (w.id === id ? { ...w, completed: !w.completed, completedAt: !w.completed ? new Date().toISOString() : undefined } : w)));

  const quickAddTask = (title: string, priority: Priority, dueDate: string, estimatedMinutes: number, startTime: string, endTime: string) =>
    state.updateTasks([{ id: `task-${Date.now()}`, title, priority, dueDate, startTime, endTime, dueTime: startTime, estimatedMinutes, completed: false, category: 'Geral', tags: [] }, ...state.tasks]);

  const logReadingSession = (bookId: string, pagesRead: number, minutesRead: number) => {
    const today = getLocalDateStr();
    state.updateBooks(state.books.map((b) => {
      if (b.id !== bookId) return b;
      const newPage = Math.min(b.totalPages, b.currentPage + pagesRead);
      const session = { id: `s-${Date.now()}`, date: today, pagesRead, minutesRead };
      return { ...b, currentPage: newPage, status: newPage >= b.totalPages ? 'completed' : b.status, lastReadDate: today, sessions: [...(b.sessions || []), session] };
    }));
  };

  const completeReminder = (r: ActivityReminder) => {
    if (r.source === 'task') toggleTask(r.entityId);
    else if (r.source === 'workout') toggleWorkout(r.entityId);
    else if (r.source === 'book') {
      const book = state.books.find((b) => b.id === r.entityId);
      if (book) logReadingSession(book.id, Math.max(5, Math.round(book.dailyGoalMinutes / 2)), book.dailyGoalMinutes);
    }
    reminderState.dismissReminder(r.id);
  };

  const toggleBrowserAlerts = async () => {
    if (!state.notificationSettings.enabled) {
      const p = await requestNotificationPermission();
      state.setNotificationSettings({ ...state.notificationSettings, enabled: true });
      if (p === 'granted') sendBrowserNotification('ChronosFlow', 'Notificações ativadas!', state.notificationSettings.sound);
    } else {
      state.setNotificationSettings({ ...state.notificationSettings, enabled: false });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors pb-16 md:pb-0">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        notificationsEnabled={state.notificationSettings.enabled}
        notificationCount={reminderState.badgeCount}
        hasOverdueNotifications={reminderState.overdueCount > 0}
        onOpenNotifications={() => setNotifOpen(true)}
        onQuickNewTask={() => setTaskModal({ open: true })}
        user={state.user}
        onOpenAuthModal={() => setAuthModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-7">
        {activeTab === 'calendar' && (
          <CalendarView
            events={state.events} tasks={state.tasks} goals={state.goals} books={state.books} workouts={state.workouts}
            customHolidays={state.customHolidays}
            onOpenNewEventModal={(d) => setEventModal({ open: true, date: d })}
            onOpenRecurringModal={() => setRecurringModal(true)}
            onOpenHolidayModal={() => setHolidayModal(true)}
            onEditEvent={(e) => setEventModal({ open: true, event: e })}
            onDeleteEvent={(id) => state.updateEvents(state.events.filter((e) => e.id !== id))}
            onToggleTask={toggleTask} onToggleWorkout={toggleWorkout}
            onOpenICalModal={() => setICalModal(true)}
            onSelectDateForTask={(d) => setTaskModal({ open: true, date: d })}
          />
        )}
        {activeTab === 'tasks' && (
          <TodoList
            tasks={state.tasks} goals={state.goals}
            onToggleTask={toggleTask}
            onDeleteTask={(id) => state.updateTasks(state.tasks.filter((t) => t.id !== id))}
            onEditTask={(t) => setTaskModal({ open: true, task: t })}
            onOpenNewTaskModal={(d) => setTaskModal({ open: true, date: d })}
            onQuickAddTask={quickAddTask}
            onToggleSubtask={(tId, sId) => state.updateTasks(state.tasks.map((t) => t.id === tId && t.subtasks ? { ...t, subtasks: t.subtasks.map((s) => s.id === sId ? { ...s, completed: !s.completed } : s) } : t))}
          />
        )}
        {activeTab === 'books' && (
          <BooksView
            books={state.books} goals={state.goals}
            onOpenNewBookModal={() => setBookModal({ open: true })}
            onEditBook={(b) => setBookModal({ open: true, book: b })}
            onDeleteBook={(id) => state.updateBooks(state.books.filter((b) => b.id !== id))}
            onLogReadingSession={logReadingSession}
          />
        )}
        {activeTab === 'health' && (
          <HealthView
            workouts={state.workouts} goals={state.goals}
            onOpenNewWorkoutModal={() => setWorkoutModal({ open: true })}
            onEditWorkout={(w) => setWorkoutModal({ open: true, workout: w })}
            onDeleteWorkout={(id) => state.updateWorkouts(state.workouts.filter((w) => w.id !== id))}
            onToggleWorkout={toggleWorkout}
          />
        )}
        {activeTab === 'goals' && (
          <GoalsView
            goals={state.goals} tasks={state.tasks} events={state.events} books={state.books} workouts={state.workouts}
            onOpenNewGoalModal={() => setGoalModal({ open: true })}
            onEditGoal={(g) => setGoalModal({ open: true, goal: g })}
            onDeleteGoal={(id) => state.updateGoals(state.goals.filter((g) => g.id !== id))}
            onUpdateGoalProgress={(id, delta) => state.updateGoals(state.goals.map((g) => g.id === id ? { ...g, currentValue: Math.max(0, g.currentValue + delta), progress: Math.min(100, Math.round((Math.max(0, g.currentValue + delta) / Math.max(1, g.targetValue)) * 100)) } : g))}
          />
        )}
        {activeTab === 'assistant' && <AIAssistantView tasks={state.tasks} goals={state.goals} events={state.events} books={state.books} workouts={state.workouts} />}
        {activeTab === 'reports' && <WeeklyReportView tasks={state.tasks} goals={state.goals} events={state.events} books={state.books} workouts={state.workouts} />}
      </main>

      <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />

      <NotificationCenter
        isOpen={notifOpen} onClose={() => setNotifOpen(false)}
        reminders={reminderState.reminders} settings={state.notificationSettings}
        onUpdateSettings={state.setNotificationSettings} onToggleBrowserAlerts={toggleBrowserAlerts}
        onDismiss={reminderState.dismissReminder} onDismissAll={reminderState.dismissAll}
        onCompleteReminder={completeReminder} onNavigateTab={setActiveTab}
      />
      <NotificationToast toasts={reminderState.toasts} onDismiss={reminderState.dismissToast} onComplete={completeReminder} />

      <TaskModal isOpen={taskModal.open} onClose={() => setTaskModal({ open: false })} onSave={(t) => state.updateTasks(state.tasks.some((x) => x.id === t.id) ? state.tasks.map((x) => (x.id === t.id ? t : x)) : [t, ...state.tasks])} initialTask={taskModal.task} goals={state.goals} initialDate={taskModal.date} />
      <EventModal isOpen={eventModal.open} onClose={() => setEventModal({ open: false })} onSave={(e) => state.updateEvents(state.events.some((x) => x.id === e.id) ? state.events.map((x) => (x.id === e.id ? e : x)) : [...state.events, e])} initialEvent={eventModal.event} goals={state.goals} initialDate={eventModal.date} />
      <GoalModal isOpen={goalModal.open} onClose={() => setGoalModal({ open: false })} onSave={(g) => state.updateGoals(state.goals.some((x) => x.id === g.id) ? state.goals.map((x) => (x.id === g.id ? g : x)) : [...state.goals, g])} initialGoal={goalModal.goal} />
      <BookModal isOpen={bookModal.open} onClose={() => setBookModal({ open: false })} onSave={(b) => state.updateBooks(state.books.some((x) => x.id === b.id) ? state.books.map((x) => (x.id === b.id ? b : x)) : [b, ...state.books])} goals={state.goals} initialBook={bookModal.book} />
      <WorkoutModal isOpen={workoutModal.open} onClose={() => setWorkoutModal({ open: false })} onSave={(w) => state.updateWorkouts(state.workouts.some((x) => x.id === w.id) ? state.workouts.map((x) => (x.id === w.id ? w : x)) : [w, ...state.workouts])} goals={state.goals} initialWorkout={workoutModal.workout} />
      <RecurringEventModal isOpen={recurringModal} onClose={() => setRecurringModal(false)} onSaveEvents={(newEvs) => state.updateEvents([...state.events, ...newEvs])} goals={state.goals} />
      <HolidayModal isOpen={holidayModal} onClose={() => setHolidayModal(false)} customHolidays={state.customHolidays} onAddHoliday={(h) => state.updateCustomHolidays([...state.customHolidays, h])} onDeleteHoliday={(id) => state.updateCustomHolidays(state.customHolidays.filter((h) => h.id !== id))} />
      <ICalModal isOpen={iCalModal} onClose={() => setICalModal(false)} events={state.events} tasks={state.tasks} onImportEvents={(evs) => state.updateEvents([...state.events, ...evs])} />
      <UserAuthModal isOpen={authModal} onClose={() => setAuthModal(false)} user={state.user} />
    </div>
  );
}
