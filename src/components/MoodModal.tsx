import React, { useState } from 'react';
import { X, Smile, Meh, Frown, Zap, Eye, Check } from 'lucide-react';
import { DailyMoodEntry } from '../types';
import { StorageService } from '../services/storage';

interface MoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMoodSaved: (entry: DailyMoodEntry) => void;
}

export const MoodModal: React.FC<MoodModalProps> = ({ isOpen, onClose, onMoodSaved }) => {
  const [mood, setMood] = useState<DailyMoodEntry['mood']>('Good');
  const [energy, setEnergy] = useState(4);
  const [focus, setFocus] = useState(4);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Hydrated', 'Exercise']);
  const [reflection, setReflection] = useState('');

  if (!isOpen) return null;

  const tagOptions = [
    'Exercise',
    'Hydrated',
    'Early Bedtime',
    'Study Group',
    'Screen Break',
    'Meditation',
    'Outdoor Walk',
    'Healthy Meal',
    'Exam Prep',
    'Low Focus',
  ];

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: DailyMoodEntry = {
      id: `mood-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      mood,
      energy_score: energy,
      focus_score: focus,
      tags: selectedTags,
      reflection: reflection.trim(),
    };
    StorageService.saveMood(entry);
    onMoodSaved(entry);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl text-slate-100">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smile className="w-5 h-5 text-amber-400" />
            <h3 className="font-display font-bold text-base text-white">Daily Mood & Energy Journal</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Mood Selector */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              How are you feeling today?
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { val: 'Great', icon: '😄', color: 'hover:border-emerald-500' },
                { val: 'Good', icon: '🙂', color: 'hover:border-teal-500' },
                { val: 'Neutral', icon: '😐', color: 'hover:border-amber-500' },
                { val: 'Low', icon: '😔', color: 'hover:border-blue-500' },
                { val: 'Anxious', icon: '😰', color: 'hover:border-rose-500' },
              ].map((item) => (
                <button
                  key={item.val}
                  type="button"
                  onClick={() => setMood(item.val as any)}
                  className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                    mood === item.val
                      ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-sm'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>
                  <span className="text-[11px] font-medium">{item.val}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Energy & Focus Sliders */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-300 flex items-center gap-1 font-medium">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  Energy
                </span>
                <span className="font-mono text-emerald-400 font-bold">{energy}/5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={energy}
                onChange={(e) => setEnergy(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-300 flex items-center gap-1 font-medium">
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  Focus
                </span>
                <span className="font-mono text-emerald-400 font-bold">{focus}/5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={focus}
                onChange={(e) => setFocus(Number(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              Context Tags
            </label>
            <div className="flex flex-wrap gap-1.5">
              {tagOptions.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`px-2.5 py-1 text-xs rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-slate-700 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-800/60 text-slate-400 border-slate-700/60 hover:text-slate-200'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reflection */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1">
              Personal Reflection (Private & Confidential)
            </label>
            <textarea
              rows={3}
              placeholder="What contributed to your mental space today? Thoughts, wins, or challenges..."
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
            >
              Save Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
