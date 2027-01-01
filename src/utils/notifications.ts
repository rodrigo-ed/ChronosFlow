import { ActivityReminder, Book, CalendarEvent, Task, Workout } from '../types';
import { buildActivityReminders, getRemindersToNotify } from './reminders';

let audioCtx: AudioContext | null = null;

export function playNotificationSound(isOverdue: boolean = false): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    if (isOverdue) {
      // Gentle double-tone attention alert for overdue activities
      osc1.frequency.setValueAtTime(440, now);
      osc1.frequency.setValueAtTime(392, now + 0.16);
      osc2.frequency.setValueAtTime(554.37, now);
      osc2.frequency.setValueAtTime(493.88, now + 0.16);
    } else {
      // Pleasant productivity chime (C5 -> G5)
      osc1.frequency.setValueAtTime(523.25, now);
      osc1.frequency.exponentialRampToValueAtTime(783.99, now + 0.15);
      osc2.frequency.setValueAtTime(659.25, now);
      osc2.frequency.exponentialRampToValueAtTime(1046.5, now + 0.18);
    }

    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.18, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.45);
    osc2.stop(now + 0.45);
  } catch (err) {
    console.warn('Audio chime could not play:', err);
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'denied';
    if (Notification.permission === 'granted') return 'granted';
    return await Notification.requestPermission();
  } catch (err) {
    console.warn('Could not request notification permission:', err);
    return 'denied';
  }
}

export function sendBrowserNotification(
  title: string,
  body: string,
  playSound: boolean = true,
  isOverdue: boolean = false
): void {
  if (playSound) {
    playNotificationSound(isOverdue);
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return;

  try {
    if (Notification.permission !== 'granted') return;
    const opts = { body, icon: '/icon.svg', badge: '/icon.svg' };
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, opts))
        .catch(() => {
          try {
            new Notification(title, opts);
          } catch {}
        });
    } else {
      new Notification(title, opts);
    }
  } catch (err) {
    console.warn('Notification could not be displayed:', err);
  }
}

const SOURCE_LABELS: Record<ActivityReminder['source'], string> = {
  task: 'Tarefa',
  event: 'Compromisso',
  book: 'Leitura',
  workout: 'Treino',
};

const firedReminders = new Set<string>();

export function resetFiredReminders(): void {
  firedReminders.clear();
}

export function checkUpcomingAlerts(
  tasks: Task[],
  events: CalendarEvent[],
  books: Book[] = [],
  workouts: Workout[] = [],
  leadMinutes: number = 15,
  soundEnabled: boolean = true,
  notifyOverdue: boolean = true
): ActivityReminder[] {
  try {
    const reminders = buildActivityReminders({
      tasks,
      events,
      books,
      workouts,
      leadMinutes,
    });
    const toFire = getRemindersToNotify(reminders, firedReminders, notifyOverdue);

    for (const r of toFire) {
      firedReminders.add(r.id);
      const prefix = r.status === 'overdue' ? 'Atrasada' : SOURCE_LABELS[r.source];
      sendBrowserNotification(
        `${prefix}: ${r.title}`,
        r.message,
        soundEnabled,
        r.status === 'overdue'
      );
    }

    return toFire;
  } catch (err) {
    console.warn('Error checking alerts:', err);
    return [];
  }
}
