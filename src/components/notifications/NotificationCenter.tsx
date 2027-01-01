import React from 'react';
import { X, Bell, BellOff, AlertTriangle, Clock, Check, Volume2, VolumeX, ArrowRight, Calendar, CheckSquare, BookOpen, Activity } from 'lucide-react';
import { ActivityReminder, NotificationSetting, ViewTab } from '../../types';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  reminders: ActivityReminder[];
  settings: NotificationSetting;
  onUpdateSettings: (next: NotificationSetting) => void;
  onToggleBrowserAlerts: () => void;
  onDismiss: (id: string) => void;
  onDismissAll: () => void;
  onCompleteReminder: (reminder: ActivityReminder) => void;
  onNavigateTab: (tab: ViewTab) => void;
}

const SOURCE_META: Record<
  ActivityReminder['source'],
  { label: string; tab: ViewTab; Icon: React.FC<{ className?: string }> }
> = {
  task: { label: 'Tarefa', tab: 'tasks', Icon: CheckSquare },
  event: { label: 'Agenda', tab: 'calendar', Icon: Calendar },
  book: { label: 'Leitura', tab: 'books', Icon: BookOpen },
  workout: { label: 'Saúde', tab: 'health', Icon: Activity },
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  reminders,
  settings,
  onUpdateSettings,
  onToggleBrowserAlerts,
  onDismiss,
  onDismissAll,
  onCompleteReminder,
  onNavigateTab,
}) => {
  if (!isOpen) return null;

  const overdue = reminders.filter((r) => r.status === 'overdue');
  const upcoming = reminders.filter((r) => r.status !== 'overdue');

  const renderItem = (item: ActivityReminder) => {
    const meta = SOURCE_META[item.source];
    const Icon = meta.Icon;
    const isOverdue = item.status === 'overdue';
    const isSoon = item.status === 'due_soon';

    return (
      <div
        key={item.id}
        className={`p-3 rounded-xl border text-xs space-y-2 transition ${
          isOverdue
            ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/70'
            : isSoon
            ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/70'
            : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <Icon
              className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                isOverdue ? 'text-rose-600 dark:text-rose-400' : isSoon ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-500'
              }`}
            />
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 dark:text-white truncate">{item.title}</div>
              <div className={`text-[11px] font-mono mt-0.5 ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                {item.message}
              </div>
            </div>
          </div>
          <button
            onClick={() => onDismiss(item.id)}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded cursor-pointer shrink-0"
            title="Dispensar alerta"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
            {meta.label}
          </span>
          <div className="flex items-center gap-1.5">
            {item.source !== 'event' && (
              <button
                onClick={() => onCompleteReminder(item)}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-medium cursor-pointer transition"
              >
                <Check className="w-3 h-3" />
                <span>Concluir</span>
              </button>
            )}
            <button
              onClick={() => {
                onNavigateTab(meta.tab);
                onClose();
              }}
              className="flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-medium cursor-pointer transition"
            >
              <span>Abrir</span>
              <ArrowRight className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Lembretes & Atividades ({reminders.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settings Bar */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={onToggleBrowserAlerts}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition ${
                settings.enabled
                  ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
            >
              {settings.enabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>{settings.enabled ? 'Alertas Ativos' : 'Alertas Pausados'}</span>
            </button>

            <button
              onClick={() => onUpdateSettings({ ...settings, sound: !settings.sound })}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="Alternar som dos alertas"
            >
              {settings.sound ? <Volume2 className="w-3.5 h-3.5 text-indigo-500" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              <span>Som</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="text-[11px] text-slate-500">Antecedência do aviso:</label>
            <select
              value={settings.leadMinutes}
              onChange={(e) => onUpdateSettings({ ...settings, leadMinutes: Number(e.target.value) })}
              className="px-2 py-1 text-[11px] rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-mono"
            >
              <option value={5}>5 min antes</option>
              <option value={10}>10 min antes</option>
              <option value={15}>15 min antes</option>
              <option value={30}>30 min antes</option>
              <option value={60}>1 hora antes</option>
            </select>
          </div>
          <label className="flex items-center justify-between pt-0.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
            <span>Notificar atividades atrasadas</span>
            <input
              type="checkbox"
              checked={settings.notifyOverdue !== false}
              onChange={(e) => onUpdateSettings({ ...settings, notifyOverdue: e.target.checked })}
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
          </label>
        </div>

        {/* Reminders List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {reminders.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Clock className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Tudo em dia!
              </p>
              <p className="text-[11px] text-slate-400">
                Nenhuma atividade atrasada ou pendente para os próximos dias.
              </p>
            </div>
          ) : (
            <>
              {overdue.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Atrasadas ({overdue.length})</span>
                  </div>
                  <div className="space-y-2">{overdue.map(renderItem)}</div>
                </div>
              )}

              {upcoming.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Próximas Atividades ({upcoming.length})</span>
                  </div>
                  <div className="space-y-2">{upcoming.map(renderItem)}</div>
                </div>
              )}
            </>
          )}
        </div>

        {reminders.length > 0 && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={onDismissAll}
              className="w-full py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition"
            >
              Dispensar todos os alertas
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
