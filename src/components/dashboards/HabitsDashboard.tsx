import React, { useState } from 'react';
import {
  CheckSquare,
  Target,
  Flame,
  Award,
  Plus,
  Check,
  Clock,
  Sparkles,
} from 'lucide-react';
import { HabitItem, GoalItem, MilestoneBadge } from '../../types';
import { StorageService } from '../../services/storage';
import { PomodoroTimer } from '../PomodoroTimer';

interface HabitsDashboardProps {
  habits: HabitItem[];
  goals: GoalItem[];
  badges: MilestoneBadge[];
  onOpenHabitModal: () => void;
  onRefreshData: () => void;
}

export const HabitsDashboard: React.FC<HabitsDashboardProps> = ({
  habits,
  goals,
  badges,
  onOpenHabitModal,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'sleep' | 'screen' | 'activity'>('all');

  const handleToggle = (id: string) => {
    StorageService.toggleHabit(id);
    onRefreshData();
  };

  const filteredHabits = habits.filter((h) => {
    if (activeTab === 'all') return true;
    return h.category === activeTab;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
            Habit Routines, Goals & Study Break Planner
          </h1>
          <p className="text-xs text-slate-400">
            Build sustainable daily rhythms with positive reinforcement, milestone achievements, and zero-shame flexibility
          </p>
        </div>

        <button
          onClick={onOpenHabitModal}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Habit / Goal</span>
        </button>
      </div>

      {/* Study Break Planner (Pomodoro) */}
      <PomodoroTimer />

      {/* Habit Tracker Grid */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-emerald-400" />
            <h3 className="font-display font-bold text-base text-white">
              Daily Wellness Routines & Streaks
            </h3>
          </div>

          <div className="flex p-1 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
            {['all', 'sleep', 'screen', 'activity'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveTab(cat as any)}
                className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                  activeTab === cat ? 'bg-slate-800 text-emerald-400 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredHabits.map((habit) => (
            <div
              key={habit.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                habit.completed_today
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                    {habit.category} · {habit.target_frequency}
                  </span>
                  <h4 className="text-xs font-semibold text-white leading-snug">{habit.title}</h4>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggle(habit.id)}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                    habit.completed_today
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-700/80 text-transparent border border-slate-600 hover:border-emerald-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </button>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                <div className="flex items-center gap-1 text-amber-400 font-mono font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{habit.streak_days} days</span>
                </div>
                <span className="text-[11px] text-slate-400">Best: {habit.best_streak} days</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Goal Setting & Milestone Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-cyan-400" />
              <span>Target Goals & Milestones</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Active SMART Targets</span>
          </div>

          <div className="space-y-4">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.current_val / goal.target_val) * 100));
              return (
                <div key={goal.id} className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{goal.title}</span>
                    <span className="font-mono text-cyan-400 font-bold">
                      {goal.current_val} / {goal.target_val} {goal.unit}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pct >= 100 ? 'bg-emerald-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Deadline: {goal.deadline}</span>
                    <span>{pct}% completed</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Progress & Achievement Badges */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Achievement & Milestone Badges</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Positive Reinforcement</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`p-3 rounded-xl border flex items-start gap-3 ${
                  badge.is_unlocked
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-slate-800/30 border-slate-800 opacity-60'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    badge.is_unlocked
                      ? 'bg-amber-400/20 text-amber-400'
                      : 'bg-slate-700/60 text-slate-500'
                  }`}
                >
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white leading-tight">{badge.title}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{badge.description}</p>
                  {badge.unlocked_at && (
                    <span className="text-[10px] text-emerald-400 font-mono block mt-1">
                      Unlocked on {badge.unlocked_at}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
