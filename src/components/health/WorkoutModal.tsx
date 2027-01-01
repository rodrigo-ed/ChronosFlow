import React, { useState } from 'react';
import { X, Activity } from 'lucide-react';
import { Goal, Workout, WorkoutIntensity, WorkoutType } from '../../types';
import { addMinutesToTime, getLocalDateStr } from '../../utils/dateTime';

interface WorkoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (workout: Workout) => void;
  goals: Goal[];
  initialWorkout?: Workout | null;
  initialDate?: string;
}

const WORKOUT_TYPES: { value: WorkoutType; label: string; icon: string }[] = [
  { value: 'corrida', label: 'Corrida', icon: '🏃' },
  { value: 'ciclismo', label: 'Ciclismo', icon: '🚴' },
  { value: 'academia', label: 'Academia', icon: '🏋️' },
  { value: 'funcional', label: 'Funcional', icon: '⚡' },
  { value: 'caminhada', label: 'Caminhada', icon: '🚶' },
  { value: 'outro', label: 'Outro', icon: '🎯' },
];

export const WorkoutModal: React.FC<WorkoutModalProps> = ({
  isOpen,
  onClose,
  onSave,
  goals,
  initialWorkout,
  initialDate,
}) => {
  const [type, setType] = useState<WorkoutType>(initialWorkout?.type || 'corrida');
  const [date, setDate] = useState(initialWorkout?.date || initialDate || getLocalDateStr());
  const [startTime, setStartTime] = useState(initialWorkout?.startTime || '07:00');
  const [durationMinutes, setDurationMinutes] = useState(initialWorkout?.durationMinutes || 45);
  const [distanceKm, setDistanceKm] = useState<number | undefined>(initialWorkout?.distanceKm);
  const [intensity, setIntensity] = useState<WorkoutIntensity>(initialWorkout?.intensity || 'moderada');
  const [calories, setCalories] = useState<number | undefined>(initialWorkout?.calories);
  const [goalId, setGoalId] = useState(initialWorkout?.goalId || '');
  const [notes, setNotes] = useState(initialWorkout?.notes || '');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const duration = Math.max(5, Number(durationMinutes));
    onSave({
      id: initialWorkout?.id || 'workout-' + Date.now(),
      type,
      date,
      startTime,
      endTime: addMinutesToTime(startTime, duration),
      durationMinutes: duration,
      distanceKm: distanceKm ? Number(distanceKm) : undefined,
      intensity,
      calories: calories ? Number(calories) : undefined,
      goalId: goalId || undefined,
      completed: initialWorkout?.completed || false,
      completedAt: initialWorkout?.completedAt,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl my-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {initialWorkout ? 'Editar Atividade Física' : 'Nova Atividade Física'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {WORKOUT_TYPES.map((w) => (
              <button
                key={w.value}
                type="button"
                onClick={() => setType(w.value)}
                className={`p-2 rounded-lg text-xs font-medium border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === w.value
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <span>{w.icon}</span><span className="truncate">{w.label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Data *</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Hora Início *</label>
              <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Duração (min)</label>
              <input type="number" min="5" step="5" value={durationMinutes} onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 30)} className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Distância (km)</label>
              <input type="number" step="0.1" min="0" value={distanceKm ?? ''} onChange={(e) => setDistanceKm(e.target.value ? parseFloat(e.target.value) : undefined)} placeholder="5.2" className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Calorias (kcal)</label>
              <input type="number" min="0" value={calories ?? ''} onChange={(e) => setCalories(e.target.value ? parseInt(e.target.value, 10) : undefined)} placeholder="350" className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Intensidade</label>
              <select value={intensity} onChange={(e) => setIntensity(e.target.value as WorkoutIntensity)} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white capitalize">
                <option value="leve">Leve</option>
                <option value="moderada">Moderada</option>
                <option value="intensa">Intensa</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">Vincular a Meta</label>
              <select value={goalId} onChange={(e) => setGoalId(e.target.value)} className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
                <option value="">Nenhuma meta</option>
                {goals.map((g) => (<option key={g.id} value={g.id}>{g.title}</option>))}
              </select>
            </div>
          </div>

          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anotações / foco do treino..." className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-none" />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-3.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">Cancelar</button>
            <button type="submit" className="px-4 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">
              {initialWorkout ? 'Salvar Treino' : 'Agendar Treino'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
