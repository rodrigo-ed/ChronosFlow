import React from 'react';
import { Printer, Download, BookOpen, Activity, Calendar, AlertTriangle } from 'lucide-react';
import { Book, CalendarEvent, Goal, Task, Workout } from '../types';
import { calculateWeeklyStats, generateCSVContent, downloadCSV, formatDateBR } from '../utils/reports';
import { getLocalDateStr } from '../utils/dateTime';

interface WeeklyReportViewProps {
  tasks: Task[];
  goals: Goal[];
  events: CalendarEvent[];
  books: Book[];
  workouts: Workout[];
}

export const WeeklyReportView: React.FC<WeeklyReportViewProps> = ({
  tasks,
  goals,
  events,
  books,
  workouts,
}) => {
  const stats = calculateWeeklyStats(tasks, goals, events, books, workouts);

  const handleExportCSV = () => {
    const csv = generateCSVContent(tasks, goals, events, books, workouts);
    downloadCSV(`chronosflow-relatorio-completo-${getLocalDateStr()}`, csv);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Relatório Integrado de Desempenho
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Semana: <span className="font-mono text-slate-700 dark:text-slate-300">{stats.weekRange}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-indigo-500" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir / Salvar PDF</span>
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold mb-1">
              ChronosFlow Analytics
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Balanço Completo & Sincronizado
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-1">
              Período: {stats.weekRange} · Emitido em {formatDateBR(getLocalDateStr())}
            </p>
          </div>
          <div className="text-right">
            <span className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
              {stats.completionRate}%
            </span>
            <div className="text-[11px] text-slate-400 font-medium">Taxa de Conclusão</div>
          </div>
        </div>

        {/* Core KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400 text-xs mb-1">Tarefas Entregues</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {stats.completedTasks} <span className="text-xs font-normal text-slate-400">/ {stats.totalTasks}</span>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400 text-xs mb-1">Atividades Atrasadas</div>
            <div className={`text-xl font-bold font-mono tabular-nums flex items-center gap-1 ${stats.overdueCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {stats.overdueCount > 0 && <AlertTriangle className="w-4 h-4" />}
              {stats.overdueCount}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400 text-xs mb-1">Progresso de Metas</div>
            <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
              {stats.averageGoalProgress}%
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400 text-xs mb-1">Tempo Focado</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {Math.round((stats.totalMinutesSpent / 60) * 10) / 10} <span className="text-xs font-normal text-slate-400">h</span>
            </div>
          </div>
        </div>

        {/* Cross-module Summary (Leitura, Saúde, Calendário) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/60 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <BookOpen className="w-3.5 h-3.5" /> Leitura
            </div>
            <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">{stats.pagesRead} págs</div>
            <div className="text-[11px] text-slate-500 font-mono">{stats.readingMinutes} min · {stats.booksCompleted} concluídos</div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/60 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Activity className="w-3.5 h-3.5" /> Saúde & Treinos
            </div>
            <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
              {stats.workoutsCompleted}/{stats.workoutsCount} treinos
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              {stats.workoutsMinutes} min · {stats.workoutsKm} km · {stats.workoutsCalories} kcal
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" /> Agenda
            </div>
            <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">{stats.eventsCount} eventos</div>
            <div className="text-[11px] text-slate-500 font-mono">Média {stats.averageDailyCompletion} tarefas/dia</div>
          </div>
        </div>

        {/* Priority Bars */}
        <div className="space-y-2.5 pt-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Conclusões por Prioridade</h3>
          {[
            { label: 'Alta Prioridade', count: stats.highPriorityCompleted, color: 'bg-rose-500' },
            { label: 'Média Prioridade', count: stats.mediumPriorityCompleted, color: 'bg-amber-500' },
            { label: 'Baixa Prioridade', count: stats.lowPriorityCompleted, color: 'bg-slate-400' },
          ].map((row) => (
            <div key={row.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-medium">{row.label}</span>
                <span className="font-mono tabular-nums text-slate-500">{row.count} tarefas</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className={`h-full ${row.color} rounded-full`} style={{ width: `${stats.totalTasks > 0 ? (row.count / stats.totalTasks) * 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Goals */}
        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Status das Metas Pessoais</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {goals.map((g) => (
              <div key={g.id} className="py-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                  <span className="font-medium text-slate-900 dark:text-white">{g.title}</span>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span className="text-slate-500">{g.currentValue} / {g.targetValue} {g.unit}</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{g.progress}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Categories */}
        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Distribuição Integrada por Área</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {stats.topCategories.map((c) => (
              <div key={c.category} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs flex justify-between">
                <span className="text-slate-700 dark:text-slate-300 font-medium">{c.category}</span>
                <span className="font-mono tabular-nums text-slate-500">{c.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
