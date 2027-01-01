import React from 'react';
import { X, AlertTriangle, Bell, Check } from 'lucide-react';
import { ActivityReminder } from '../../types';

interface NotificationToastProps {
  toasts: ActivityReminder[];
  onDismiss: (id: string) => void;
  onComplete: (reminder: ActivityReminder) => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({
  toasts,
  onDismiss,
  onComplete,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed top-20 right-3 sm:right-6 z-50 flex flex-col gap-2 w-[calc(100vw-24px)] max-w-xs pointer-events-none">
      {toasts.map((toast) => {
        const isOverdue = toast.status === 'overdue';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-xl shadow-xl border backdrop-blur-md text-xs space-y-2 ${
              isOverdue
                ? 'bg-rose-50/95 dark:bg-rose-950/95 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                : 'bg-white/95 dark:bg-slate-900/95 border-indigo-200 dark:border-indigo-800 text-slate-900 dark:text-white'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                {isOverdue ? (
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {isOverdue ? 'Atividade Atrasada' : 'Lembrete Agora'}
                  </div>
                  <div className="font-medium truncate mt-0.5">{toast.title}</div>
                  <div className="text-[11px] opacity-80 font-mono mt-0.5">{toast.message}</div>
                </div>
              </div>
              <button
                onClick={() => onDismiss(toast.id)}
                className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {toast.source !== 'event' && (
              <div className="flex justify-end">
                <button
                  onClick={() => onComplete(toast)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Marcar como feito</span>
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
