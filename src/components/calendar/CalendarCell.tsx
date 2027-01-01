import React from 'react';
import { CalendarEvent, Holiday, Task } from '../../types';
import { isItemOverdue } from '../../utils/dateTime';

interface CalendarCellProps {
  dateStr: string;
  dayNum: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  events: CalendarEvent[];
  tasks: Task[];
  holiday?: Holiday;
  onSelect: (dateStr: string) => void;
}

export const CalendarCell: React.FC<CalendarCellProps> = ({
  dateStr,
  dayNum,
  isCurrentMonth,
  isToday,
  isSelected,
  events,
  tasks,
  holiday,
  onSelect,
}) => {
  const hasOverdue =
    tasks.some((t) => isItemOverdue(t.dueDate, t.startTime || t.dueTime, t.completed)) ||
    events.some((e) => e.source === 'workout' && isItemOverdue(e.startDate, e.startTime, e.completed));

  return (
    <div
      onClick={() => onSelect(dateStr)}
      className={`min-h-[85px] sm:min-h-[98px] p-1.5 border-b border-r border-slate-100 dark:border-slate-800/70 transition cursor-pointer flex flex-col justify-between ${
        isSelected
          ? 'bg-indigo-50/40 dark:bg-indigo-950/20 ring-1 ring-inset ring-indigo-500'
          : isCurrentMonth
          ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40'
          : 'bg-slate-50/40 dark:bg-slate-950/40 opacity-40'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={`text-xs font-mono tabular-nums inline-flex items-center justify-center w-5 h-5 rounded-full ${
            isToday
              ? 'bg-indigo-600 text-white font-bold'
              : isSelected
              ? 'font-bold text-indigo-600'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          {dayNum}
        </span>

        <div className="flex items-center gap-1">
          {hasOverdue && (
            <span
              className="w-2 h-2 rounded-full bg-rose-500 shrink-0"
              title="Há atividades atrasadas neste dia"
            />
          )}
          {tasks.length > 0 && (
            <span className="text-[10px] font-mono text-slate-400">
              {tasks.filter((t) => t.completed).length}/{tasks.length}
            </span>
          )}
        </div>
      </div>

      {holiday && (
        <div
          className="px-1 py-0.5 rounded text-[9px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 font-medium truncate"
          title={holiday.name}
        >
          {holiday.name}
        </div>
      )}

      <div className="space-y-0.5 overflow-hidden">
        {events.slice(0, 3).map((ev) => (
          <div
            key={ev.id}
            className={`px-1 py-0.5 rounded text-[10px] font-medium truncate ${
              ev.completed ? 'line-through opacity-55' : ''
            }`}
            style={{
              backgroundColor: `${ev.color}15`,
              color: ev.color,
              borderLeft: `2px solid ${ev.color}`,
            }}
            title={`${ev.startTime ? ev.startTime + ' ' : ''}${ev.title}`}
          >
            {ev.title}
          </div>
        ))}
        {events.length > 3 && (
          <span className="text-[9px] text-slate-400 block px-0.5">+{events.length - 3} mais</span>
        )}
      </div>
    </div>
  );
};
