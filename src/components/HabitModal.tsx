import React, { useState } from 'react';
import { X, CheckSquare, Target } from 'lucide-react';
import { HabitItem, GoalItem } from '../types';
import { StorageService } from '../services/storage';

interface HabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onItemCreated: () => void;
  initialMode?: 'habit' | 'goal';
}

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  onClose,
  onItemCreated,
  initialMode = 'habit',
}) => {
  const [mode, setMode] = useState<'habit' | 'goal'>(initialMode);

  // Habit form
  const [habitTitle, setHabitTitle] = useState('');
  const [habitCategory, setHabitCategory] = useState<HabitItem['category']>('sleep');
  const [habitFrequency, setHabitFrequency] = useState('Daily');

  // Goal form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalMetric, setGoalMetric] = useState('Wellness Signal Score');
  const [goalTarget, setGoalTarget] = useState(8.0);
  const [goalCurrent, setGoalCurrent] = useState(6.5);
  const [goalUnit, setGoalUnit] = useState('pts');
  const [goalDeadline, setGoalDeadline] = useState('2026-11-30');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      if (mode === 'habit') {
        if (!habitTitle.trim()) return;
        const newHabit = await StorageService.createHabit({
          title: habitTitle.trim(),
          category: habitCategory,
          target_frequency: habitFrequency,
        });
        StorageService.addAuditLog('HABIT_CREATED', `New habit created: ${newHabit.title}`);
      } else {
        if (!goalTitle.trim()) return;
        const newGoal: GoalItem = {
          id: '',
          title: goalTitle.trim(),
          metric: goalMetric,
          current_val: goalCurrent,
          target_val: goalTarget,
          unit: goalUnit,
          deadline: goalDeadline,
          completed: goalCurrent >= goalTarget,
        };
        const createdGoal = await StorageService.saveGoal(newGoal);
        StorageService.addAuditLog('GOAL_CREATED', `New wellness goal: ${createdGoal.title}`);
      }

      onItemCreated();
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Unable to save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl text-slate-100">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === 'habit' ? (
              <CheckSquare className="w-5 h-5 text-emerald-400" />
            ) : (
              <Target className="w-5 h-5 text-cyan-400" />
            )}
            <h3 className="font-display font-bold text-base text-white">
              {mode === 'habit' ? 'Create Daily Routine / Habit' : 'Set Wellness Target Goal'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="p-4 bg-slate-950/40 border-b border-slate-800/80 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('habit')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              mode === 'habit'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Habit Routine
          </button>
          <button
            type="button"
            onClick={() => setMode('goal')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              mode === 'goal'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Target Milestone
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {mode === 'habit' ? (
            <>
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Habit Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 7.5h Sleep Routine, 30m Run, Screen Sunset..."
                  value={habitTitle}
                  onChange={(e) => setHabitTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Category</label>
                <select
                  value={habitCategory}
                  onChange={(e) => setHabitCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="sleep">Sleep Hygiene</option>
                  <option value="screen">Digital Well-being</option>
                  <option value="activity">Physical Movement</option>
                  <option value="study">Study Focus</option>
                  <option value="mindfulness">Mindfulness & Relaxation</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Frequency</label>
                <select
                  value={habitFrequency}
                  onChange={(e) => setHabitFrequency(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekdays">Weekdays</option>
                  <option value="5 days/week">5 days a week</option>
                  <option value="Weekly">Weekly Check-in</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Goal Objective</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Reach 8.0 Wellness Score, Limit Screen to 3h..."
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Current Value</label>
                  <input
                    type="number"
                    step={0.1}
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Target Value</label>
                  <input
                    type="number"
                    step={0.1}
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Unit Label</label>
                  <input
                    type="text"
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Target Date</label>
                  <input
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </>
          )}

          {saveError && <p role="alert" className="text-xs text-rose-400">{saveError}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
