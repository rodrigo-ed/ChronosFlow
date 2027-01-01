import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Repeat, Landmark, FileDown } from 'lucide-react';
import { CalendarEvent, Task, Goal, CalendarViewMode, Holiday, Workout, Book } from '../../types';
import { CalendarDayInspector } from './CalendarDayInspector';
import { CalendarCell } from './CalendarCell';
import { getAllHolidays, findHolidayOnDate } from '../../utils/holidays';
import { getLocalDateStr } from '../../utils/dateTime';

interface CalendarViewProps {
  events: CalendarEvent[];
  tasks: Task[];
  goals: Goal[];
  books: Book[];
  workouts: Workout[];
  customHolidays: Holiday[];
  onOpenNewEventModal: (date?: string) => void;
  onOpenRecurringModal: () => void;
  onOpenHolidayModal: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onToggleTask: (id: string) => void;
  onToggleWorkout: (id: string) => void;
  onOpenICalModal: () => void;
  onSelectDateForTask: (date: string) => void;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  tasks,
  goals,
  books,
  workouts,
  customHolidays,
  onOpenNewEventModal,
  onOpenRecurringModal,
  onOpenHolidayModal,
  onEditEvent,
  onDeleteEvent,
  onToggleTask,
  onToggleWorkout,
  onOpenICalModal,
  onSelectDateForTask,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const todayStr = getLocalDateStr();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const allHolidays = getAllHolidays(year, customHolidays);

  const shiftPeriod = (dir: -1 | 1) => {
    const next = new Date(currentDate);
    if (viewMode === 'month') next.setMonth(next.getMonth() + dir);
    else if (viewMode === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCurrentDate(next);
  };

  // Month grid generation
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const cells: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];

  for (let i = firstDay - 1; i >= 0; i--) {
    const d = daysInPrev - i;
    const m = month === 0 ? 11 : month - 1;
    const y = month === 0 ? year - 1 : year;
    cells.push({ dateStr: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, dayNum: d, isCurrentMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, dayNum: d, isCurrentMonth: true });
  }
  const targetLen = cells.length <= 35 ? 35 : 42;
  for (let d = 1; cells.length < targetLen; d++) {
    const m = month === 11 ? 0 : month + 1;
    const y = month === 11 ? year + 1 : year;
    cells.push({ dateStr: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, dayNum: d, isCurrentMonth: false });
  }

  const selectedHoliday = findHolidayOnDate(selectedDate, allHolidays);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button onClick={() => shiftPeriod(-1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => shiftPeriod(1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={() => { setCurrentDate(new Date()); setSelectedDate(todayStr); }} className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              Hoje
            </button>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white capitalize">
            {MONTH_NAMES[month]} <span className="font-mono text-slate-500">{year}</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(['month', 'week', 'day'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                  viewMode === mode ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                {mode === 'month' ? 'Mês' : mode === 'week' ? 'Semana' : 'Dia'}
              </button>
            ))}
          </div>

          <button onClick={onOpenRecurringModal} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer" title="Agendar atividade recorrente">
            <Repeat className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">Recorrência</span>
          </button>

          <button onClick={onOpenHolidayModal} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer" title="Feriados municipais e nacionais">
            <Landmark className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Feriados</span>
          </button>

          <button onClick={onOpenICalModal} className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer" title="Exportar/Importar .ics">
            <FileDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <button onClick={() => onOpenNewEventModal(selectedDate)} className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>Evento</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-center py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((w) => (<div key={w}>{w}</div>))}
          </div>

          <div className="grid grid-cols-7 auto-rows-fr">
            {cells.map((cell) => (
              <CalendarCell
                key={cell.dateStr}
                dateStr={cell.dateStr}
                dayNum={cell.dayNum}
                isCurrentMonth={cell.isCurrentMonth}
                isToday={cell.dateStr === todayStr}
                isSelected={cell.dateStr === selectedDate}
                events={events.filter((e) => e.startDate === cell.dateStr)}
                tasks={tasks.filter((t) => t.dueDate === cell.dateStr)}
                holiday={findHolidayOnDate(cell.dateStr, allHolidays)}
                onSelect={setSelectedDate}
              />
            ))}
          </div>
        </div>

        <CalendarDayInspector
          selectedDate={selectedDate}
          events={events}
          tasks={tasks}
          goals={goals}
          books={books}
          workouts={workouts}
          holiday={selectedHoliday}
          onOpenNewEventModal={onOpenNewEventModal}
          onEditEvent={onEditEvent}
          onDeleteEvent={onDeleteEvent}
          onToggleTask={onToggleTask}
          onToggleWorkout={onToggleWorkout}
          onSelectDateForTask={onSelectDateForTask}
        />
      </div>
    </div>
  );
};
