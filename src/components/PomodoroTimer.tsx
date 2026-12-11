import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Coffee, BookOpen, Volume2, CheckCircle2 } from 'lucide-react';
import { StorageService } from '../services/storage';

export const PomodoroTimer: React.FC = () => {
  const [mode, setMode] = useState<'study' | 'short_break' | 'long_break'>('study');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(3);

  const durations = {
    study: 25 * 60,
    short_break: 5 * 60,
    long_break: 15 * 60,
  };

  useEffect(() => {
    let timer: any = null;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      if (mode === 'study') {
        setCompletedSessions((prev) => prev + 1);
        setMode('short_break');
        setTimeLeft(durations.short_break);
        StorageService.addAuditLog('STUDY_SESSION_COMPLETED', 'Completed 25-minute Pomodoro study sprint.');
      } else {
        setMode('study');
        setTimeLeft(durations.study);
      }
    }
    return () => clearInterval(timer);
  }, [isRunning, timeLeft, mode]);

  const handleSelectMode = (newMode: 'study' | 'short_break' | 'long_break') => {
    setMode(newMode);
    setTimeLeft(durations[newMode]);
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(durations[mode]);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progressPercent = ((durations[mode] - timeLeft) / durations[mode]) * 100;

  return (
    <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Study Break Planner & Pomodoro</span>
          </h3>
          <p className="text-xs text-slate-400">Structured cognitive rest intervals to avert exam burnout</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Completed sprints:</span>
          <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-md">
            {completedSessions}
          </span>
        </div>
      </div>

      {/* Mode Buttons */}
      <div className="flex gap-2 p-1 bg-slate-950/60 rounded-xl border border-slate-800">
        {[
          { id: 'study', label: '25m Focus Sprint', icon: BookOpen },
          { id: 'short_break', label: '5m Quick Rest', icon: Coffee },
          { id: 'long_break', label: '15m Deep Recovery', icon: Coffee },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectMode(item.id as any)}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              mode === item.id
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <item.icon className="w-3.5 h-3.5" />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Timer Display */}
      <div className="text-center py-4 space-y-3">
        <div className="font-mono font-bold text-5xl sm:text-6xl text-white tracking-wider tabular-nums">
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </div>

        <div className="w-full max-w-xs mx-auto bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-emerald-400 h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p className="text-xs text-slate-400">
          {mode === 'study'
            ? 'Deep focus mode: Mute extraneous tabs and silence incoming mobile notifications.'
            : 'Recovery mode: Stand up, stretch shoulders, hydrate, and look at distance.'}
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setIsRunning(!isRunning)}
          className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-lg ${
            isRunning
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
          }`}
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-slate-950" />}
          <span>{isRunning ? 'Pause Timer' : 'Start Interval'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
          title="Reset Interval"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
