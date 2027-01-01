export type ReminderSource = 'task' | 'event' | 'book' | 'workout';
export type ReminderStatus = 'overdue' | 'due_soon' | 'upcoming';

export interface ActivityReminder {
  id: string;
  source: ReminderSource;
  entityId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  endTime?: string;
  status: ReminderStatus;
  minutesDelta: number; // < 0 means overdue, >= 0 means minutes until start
  message: string;
  priority?: 'high' | 'medium' | 'low';
  location?: string;
  color?: string;
}
