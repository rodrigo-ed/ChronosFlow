import React from 'react';
import {
  Plus,
  Clock,
  MapPin,
  Target,
  Edit2,
  Trash2,
  Landmark,
  CheckCircle2,
  Circle,
  BookOpen,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { Book, CalendarEvent, Goal, Holiday, Task, Workout } from '../../types';
import { formatDateBR } from '../../utils/reports';
import { getLocalDateStr, isItemOverdue } from '../../utils/dateTime';
import { hasMetDailyReadingGoal } from '../../utils/sync';

interface CalendarDayInspectorProps {
  selectedDate: string;
  events: CalendarEvent[];
  tasks: Task[];
  goals: Goal[];
  books: Book[];
  workouts: Workout[];
  holiday?: Holiday;
  onOpenNewEventModal: (date: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onToggleTask: (id: string) => void;
  onToggleWorkout: (id: string) => void;
  onSelectDateForTask: (date: string) => void;
}

export const CalendarDayInspector: React.FC<CalendarDayInspectorProps> = ({
  selectedDate,
  events,
  tasks,
  goals,
  books,
  workouts,
  holiday,
  onOpenNewEventModal,
  onEditEvent,
  onDeleteEvent,
  onToggleTask,
  onToggleWorkout,
  onSelectDateForTask,
}) => {
  const todayStr = getLocalDateStr();
  // Show standalone events (manual, recurring, ical) cleanly separated from mirrored tasks/workouts/books
  const dayEvents = events.filter(
    (e) =>
      e.startDate === selectedDate &&
      e.source !== 'task' &&
      e.source !== 'workout' &&
      e.source !== 'book'
  );
  const dayTasks = tasks.filter((t) => t.dueDate === selectedDate);
  const dayWorkouts = workouts.filter((w) => w.date === selectedDate);
  const dayBooks = selectedDate === todayStr ? books.filter((b) => b.status === 'reading') : [];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Agenda do Dia</h3>
            <p className="text-xs text-slate-500 font-mono tabular-nums">{formatDateBR(selectedDate)}</p>
          </div>
          <button
            onClick={() => onOpenNewEventModal(selectedDate)}
            className="p-1 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Novo compromisso neste dia"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {holiday && (
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
            <Landmark className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">{holiday.name}</span>
              <span className="text-[11px] block capitalize opacity-80">Feriado {holiday.type}</span>
            </div>
          </div>
        )}

        {/* Compromissos */}
        <div className="space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Compromissos ({dayEvents.length})
          </span>
          {dayEvents.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Nenhum compromisso marcado.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {dayEvents.map((ev) => {
                const linkedGoal = goals.find((g) => g.id === ev.relatedGoalId);
                return (
                  <div key={ev.id} className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 group">
                    <div className="flex items-start justify-between gap-1">
                      <h5 className="text-xs font-semibold text-slate-900 dark:text-white truncate">{ev.title}</h5>
                      <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                        <button onClick={() => onEditEvent(ev)} className="p-1 text-slate-400 hover:text-indigo-600 rounded cursor-pointer" title="Editar"><Edit2 className="w-3 h-3" /></button>
                        <button onClick={() => onDeleteEvent(ev.id)} className="p-1 text-slate-400 hover:text-rose-500 rounded cursor-pointer" title="Excluir"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{ev.isAllDay ? 'Dia todo' : `${ev.startTime} - ${ev.endTime || ''}`}</span>
                    </div>
                    {ev.location && (
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400 truncate">
                        <MapPin className="w-3 h-3 shrink-0" /><span>{ev.location}</span>
                      </div>
                    )}
                    {linkedGoal && (
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 truncate">
                        <Target className="w-3 h-3 shrink-0" /><span>{linkedGoal.title}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tarefas */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Tarefas ({dayTasks.length})
          </span>
          {dayTasks.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Nenhuma tarefa.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {dayTasks.map((t) => {
                const overdue = isItemOverdue(t.dueDate, t.startTime || t.dueTime, t.completed);
                return (
                  <div key={t.id} className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${overdue ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800'}`}>
                    <button onClick={() => onToggleTask(t.id)} className="shrink-0 cursor-pointer" title="Concluir/reabrir">
                      {t.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <span className={`truncate block ${t.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>{t.title}</span>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono">
                        {(t.startTime || t.dueTime) && (
                          <span className={overdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-400'}>
                            {t.startTime ? `${t.startTime}${t.endTime ? `-${t.endTime}` : ''}` : t.dueTime}
                          </span>
                        )}
                        {overdue && <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400 font-semibold"><AlertTriangle className="w-2.5 h-2.5" />Atrasada</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Saúde / Treinos */}
        {dayWorkouts.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Activity className="w-3 h-3" /> Saúde ({dayWorkouts.length})
            </span>
            {dayWorkouts.map((w) => {
              const overdue = isItemOverdue(w.date, w.startTime, w.completed);
              return (
                <div key={w.id} className={`p-2 rounded-lg border text-xs flex items-center gap-2 ${overdue ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900' : 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/50'}`}>
                  <button onClick={() => onToggleWorkout(w.id)} className="shrink-0 cursor-pointer" title="Concluir treino">
                    {w.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-emerald-400" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <span className={`capitalize font-medium block truncate ${w.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>{w.type}</span>
                    <span className={`text-[10px] font-mono ${overdue ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}>
                      {w.startTime}{w.endTime ? `-${w.endTime}` : ''} · {w.durationMinutes} min{overdue ? ' · Atrasado' : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Leitura Diária */}
        {dayBooks.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <BookOpen className="w-3 h-3" /> Leitura Hoje ({dayBooks.length})
            </span>
            {dayBooks.map((b) => {
              const done = hasMetDailyReadingGoal(b, todayStr);
              return (
                <div key={b.id} className="p-2 rounded-lg border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate font-medium ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>{b.title}</span>
                    <span className={`text-[10px] font-mono shrink-0 ${done ? 'text-emerald-600' : 'text-indigo-600 dark:text-indigo-400'}`}>
                      {done ? 'Feita' : b.reminderTime || '20:00'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">Meta: {b.dailyGoalMinutes} min/dia</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        onClick={() => onSelectDateForTask(selectedDate)}
        className="mt-4 w-full py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition cursor-pointer"
      >
        + Nova Tarefa para este Dia
      </button>
    </div>
  );
};
