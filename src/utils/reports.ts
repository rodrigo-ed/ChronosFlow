import { Book, CalendarEvent, Goal, Task, WeeklyProductivityReport, Workout } from '../types';
import { getLocalDateStr, isItemOverdue } from './dateTime';

export function calculateWeeklyStats(
  tasks: Task[],
  goals: Goal[],
  events: CalendarEvent[] = [],
  books: Book[] = [],
  workouts: Workout[] = [],
  now: Date = new Date()
): WeeklyProductivityReport {
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const startStr = getLocalDateStr(startOfWeek);
  const endStr = getLocalDateStr(endOfWeek);
  const weekRange = `${formatDateBR(startStr)} até ${formatDateBR(endStr)}`;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const overdueTasks = tasks.filter((t) => isItemOverdue(t.dueDate, t.startTime || t.dueTime, t.completed, now)).length;
  const overdueWorkouts = workouts.filter((w) => isItemOverdue(w.date, w.startTime, w.completed, now)).length;
  const overdueCount = overdueTasks + overdueWorkouts;

  const highPriorityCompleted = tasks.filter((t) => t.priority === 'high' && t.completed).length;
  const mediumPriorityCompleted = tasks.filter((t) => t.priority === 'medium' && t.completed).length;
  const lowPriorityCompleted = tasks.filter((t) => t.priority === 'low' && t.completed).length;

  const taskMinutesSpent = tasks
    .filter((t) => t.completed)
    .reduce((acc, t) => acc + (t.estimatedMinutes || 30), 0);

  const activeGoalsCount = goals.length;
  const averageGoalProgress =
    activeGoalsCount > 0
      ? Math.round(goals.reduce((acc, g) => acc + Math.min(100, g.progress || 0), 0) / activeGoalsCount)
      : 0;
  const averageDailyCompletion = Math.round((completedTasks / 7) * 10) / 10;

  // Reading stats
  const readingMinutes = books.reduce(
    (acc, b) => acc + (b.sessions || []).reduce((s, x) => s + (x.minutesRead || 0), 0),
    0
  );
  const pagesRead = books.reduce((acc, b) => acc + (b.currentPage || 0), 0);
  const booksCompleted = books.filter((b) => b.status === 'completed').length;
  const activeBooksCount = books.filter((b) => b.status === 'reading').length;

  // Health / Workouts stats
  const workoutsCount = workouts.length;
  const workoutsCompleted = workouts.filter((w) => w.completed).length;
  const workoutsMinutes = workouts.reduce((acc, w) => acc + (w.durationMinutes || 0), 0);
  const workoutsKm = Math.round(workouts.reduce((acc, w) => acc + (w.distanceKm || 0), 0) * 10) / 10;
  const workoutsCalories = workouts.reduce((acc, w) => acc + (w.calories || 0), 0);

  // Category distribution (Tasks + Reading + Health)
  const categoryMap: Record<string, number> = {};
  for (const t of tasks) {
    const cat = t.category || 'Geral';
    categoryMap[cat] = (categoryMap[cat] || 0) + 1;
  }
  if (books.length > 0) {
    categoryMap['Leitura'] = (categoryMap['Leitura'] || 0) + books.length;
  }
  if (workouts.length > 0) {
    categoryMap['Saúde'] = (categoryMap['Saúde'] || 0) + workouts.length;
  }
  const topCategories = Object.entries(categoryMap)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const manualEventsCount = events.filter(
    (e) => e.source !== 'task' && e.source !== 'workout' && e.source !== 'book'
  ).length;

  return {
    weekRange,
    totalTasks,
    completedTasks,
    overdueCount,
    completionRate,
    highPriorityCompleted,
    mediumPriorityCompleted,
    lowPriorityCompleted,
    totalMinutesSpent: taskMinutesSpent,
    activeGoalsCount,
    averageGoalProgress,
    averageDailyCompletion,
    topCategories,
    eventsCount: manualEventsCount,
    readingMinutes,
    pagesRead,
    booksCompleted,
    activeBooksCount,
    workoutsCount,
    workoutsCompleted,
    workoutsMinutes,
    workoutsKm,
    workoutsCalories,
  };
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export function generateCSVContent(
  tasks: Task[],
  goals: Goal[],
  events: CalendarEvent[],
  books: Book[] = [],
  workouts: Workout[] = []
): string {
  let csv = '\uFEFF';

  csv += '--- RELATÓRIO DE METAS PESSOAIS ---\n';
  csv += 'ID,Título,Categoria,Progresso (%),Valor Atual,Valor Alvo,Unidade,Prazo\n';
  for (const g of goals) {
    csv += `"${g.id}","${escapeCSV(g.title)}","${escapeCSV(g.category)}",${g.progress},${g.currentValue},${g.targetValue},"${escapeCSV(g.unit)}","${g.targetDate}"\n`;
  }

  csv += '\n--- RELATÓRIO DE TAREFAS DIÁRIAS ---\n';
  csv += 'ID,Título,Prioridade,Status,Data de Vencimento,Horário,Tempo Estimado (min),Categoria,Meta Vinculada\n';
  for (const t of tasks) {
    const linkedGoal = goals.find((g) => g.id === t.goalId)?.title || 'Nenhuma';
    const timeRange = t.startTime ? `${t.startTime}${t.endTime ? `-${t.endTime}` : ''}` : t.dueTime || '';
    const status = t.completed ? 'CONCLUÍDA' : isItemOverdue(t.dueDate, t.startTime || t.dueTime, false) ? 'ATRASADA' : 'PENDENTE';
    csv += `"${t.id}","${escapeCSV(t.title)}","${t.priority.toUpperCase()}","${status}","${t.dueDate}","${timeRange}",${t.estimatedMinutes || 30},"${escapeCSV(t.category)}","${escapeCSV(linkedGoal)}"\n`;
  }

  csv += '\n--- RELATÓRIO DE LEITURA ---\n';
  csv += 'ID,Título,Autor,Status,Página Atual,Total Páginas,Meta Diária (min),Horário Lembrete,Meta Vinculada\n';
  for (const b of books) {
    const linkedGoal = goals.find((g) => g.id === b.goalId)?.title || 'Nenhuma';
    csv += `"${b.id}","${escapeCSV(b.title)}","${escapeCSV(b.author)}","${b.status}",${b.currentPage},${b.totalPages},${b.dailyGoalMinutes},"${b.reminderTime || ''}","${escapeCSV(linkedGoal)}"\n`;
  }

  csv += '\n--- RELATÓRIO DE SAÚDE E TREINOS ---\n';
  csv += 'ID,Tipo,Data,Início,Fim,Duração (min),Distância (km),Calorias,Intensidade,Status,Meta Vinculada\n';
  for (const w of workouts) {
    const linkedGoal = goals.find((g) => g.id === w.goalId)?.title || 'Nenhuma';
    csv += `"${w.id}","${w.type}","${w.date}","${w.startTime}","${w.endTime || ''}",${w.durationMinutes},${w.distanceKm || 0},${w.calories || 0},"${w.intensity}","${w.completed ? 'CONCLUÍDO' : 'PENDENTE'}","${escapeCSV(linkedGoal)}"\n`;
  }

  csv += '\n--- EVENTOS E COMPROMISSOS DO CALENDÁRIO ---\n';
  csv += 'ID,Título,Início,Fim,Dia Todo,Local,Origem\n';
  for (const e of events) {
    const start = `${e.startDate} ${e.startTime || ''}`.trim();
    const end = `${e.endDate || e.startDate} ${e.endTime || ''}`.trim();
    csv += `"${e.id}","${escapeCSV(e.title)}","${start}","${end}","${e.isAllDay ? 'Sim' : 'Não'}","${escapeCSV(e.location || '')}","${e.source}"\n`;
  }

  return csv;
}

export function downloadCSV(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCSV(str: string): string {
  if (!str) return '';
  return str.replace(/"/g, '""');
}
