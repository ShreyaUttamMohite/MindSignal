import React, { useState } from 'react';
import {
  Calendar,
  Sparkles,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react';
import { AssessmentRecord, UserProfile } from '../../types';
import { Gauge } from '../Gauge';

interface PersonalDashboardProps {
  assessments: AssessmentRecord[];
  currentUser: UserProfile;
  onOpenAssessment: () => void;
}

export const PersonalDashboard: React.FC<PersonalDashboardProps> = ({
  assessments,
  currentUser,
  onOpenAssessment,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    assessments.length > 0 ? assessments[assessments.length - 1].id : ''
  );
  const [searchTerm, setSearchTerm] = useState('');

  const selected = assessments.find((a) => a.id === selectedId) || assessments[assessments.length - 1];

  const filtered = assessments.filter((a) => {
    const text = `${a.timestamp} ${a.prediction.category} ${a.stress_level} ${a.notes || ''}`.toLowerCase();
    return text.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
            Personal Wellness Timeline & History
          </h1>
          <p className="text-xs text-slate-400">
            Review past assessment records, track baseline progression, and inspect local drivers
          </p>
        </div>

        <button
          onClick={onOpenAssessment}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-2 shadow-md shadow-emerald-500/20"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>New Check-in</span>
        </button>
      </div>

      {/* Empty State when 0 assessments exist */}
      {!selected && (
        <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
          <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="font-bold text-white text-base">No Assessment Records Yet</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            You have not submitted any assessments yet. Submit your first assessment to establish your personal wellness baseline.
          </p>
          <button
            onClick={onOpenAssessment}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 inline-flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Take First Assessment</span>
          </button>
        </div>
      )}

      {/* Main Selected Record Card */}
      {selected && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: `${selected.prediction.band_color}20`,
                    color: selected?.prediction?.band_color ?? '#10b981',
                    border: `1px solid ${selected?.prediction?.band_color ?? '#10b981'}40`,
                  }}
                >
                  {selected?.prediction?.category ?? 'Assessment'}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {new Date(selected.timestamp).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <h3 className="font-display font-bold text-xl text-white">
                {selected?.prediction?.summary_text ?? `Score: ${selected?.prediction?.predicted_score ?? 0}/10`}
              </h3>
              {selected.notes && (
                <p className="text-xs text-slate-400 italic bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                  "{selected.notes}"
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 shrink-0">
              <Gauge score={selected?.prediction?.predicted_score ?? 0} size="md" />
            </div>
          </div>

          {/* Metric Snapshot Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-800">
            <div className="p-3 rounded-lg bg-slate-800/40">
              <span className="text-[11px] text-slate-400 block">Sleep Duration</span>
              <span className="font-mono text-sm font-bold text-white">
                {selected.sleep_hours_per_night} hrs/night
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-800/40">
              <span className="text-[11px] text-slate-400 block">Screen Time</span>
              <span className="font-mono text-sm font-bold text-white">
                {selected.avg_daily_usage_hours} hrs/day
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-800/40">
              <span className="text-[11px] text-slate-400 block">Phone Unlocks</span>
              <span className="font-mono text-sm font-bold text-white">
                {selected.daily_unlocks} /day
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-800/40">
              <span className="text-[11px] text-slate-400 block">Physical Activity</span>
              <span className="font-mono text-sm font-bold text-white">
                {selected.physical_activity_hours} hrs/day
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-800/40">
              <span className="text-[11px] text-slate-400 block">Stress Level</span>
              <span className="text-sm font-semibold text-white">{selected.stress_level}</span>
            </div>
          </div>

          {/* Top SHAP Drivers */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
              Feature Attributions (SHAP, Random Forest)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {selected.prediction.shap_contributions.slice(0, 3).map((c, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-medium text-slate-200 block">{c.label}</span>
                    <span className="text-[10px] text-slate-400">{c.value}</span>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                      c.impact >= 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {c.impact >= 0 ? `+${c.impact.toFixed(2)}` : c.impact.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Historical List */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h3 className="font-display font-bold text-base text-white">All Logged Evaluations</h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Filter by date, stress, tag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-2">
          {filtered.map((item) => {
            const isSelected = item.id === selectedId;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left transition-all ${
                  isSelected
                    ? 'bg-slate-800 border-emerald-500/50 shadow-md'
                    : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-sm shrink-0"
                    style={{
                      backgroundColor: `${item?.prediction?.band_color ?? '#10b981'}20`,
                      color: item?.prediction?.band_color ?? '#10b981',
                      border: `1px solid ${item?.prediction?.band_color ?? '#10b981'}40`,
                    }}
                  >
                    {item?.prediction?.predicted_score !== undefined ? item.prediction.predicted_score.toFixed(1) : '\u2014'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        {new Date(item.timestamp).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="text-[11px] text-slate-400">·</span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {item?.prediction?.category ?? 'Assessment'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Sleep: {item.sleep_hours_per_night}h · Screen: {item.avg_daily_usage_hours}h · Stress: {item.stress_level}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <span className="text-xs text-slate-400 font-mono">
                    {item.prediction.uncertainty ? `±${item.prediction.uncertainty.halfwidth.toFixed(2)} band` : ''}
                  </span>
                  <div className="p-1 rounded-md text-slate-400 hover:text-white">
                    <Eye className="w-4 h-4" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
