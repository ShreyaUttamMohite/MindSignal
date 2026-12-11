import React from 'react';
import {
  Sparkles,
  Moon,
  Smartphone,
  Activity,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Calendar,
  Flame,
  AlertCircle,
  HelpCircle,
  ChevronRight,
} from 'lucide-react';
import { AssessmentRecord, UserProfile, ActiveDashboard } from '../../types';
import { Gauge } from '../Gauge';

interface HomeDashboardProps {
  currentUser: UserProfile;
  latestAssessment?: AssessmentRecord;
  onOpenAssessment: () => void;
  onOpenMood: () => void;
  onSelectDashboard: (dashboard: ActiveDashboard) => void;
  previousScore?: number;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  currentUser,
  latestAssessment,
  onOpenAssessment,
  onOpenMood,
  onSelectDashboard,
  previousScore,
}) => {
  const score = latestAssessment?.prediction?.predicted_score ?? 0;
  const category = latestAssessment?.prediction?.category ?? 'No assessment yet';
  const recs = latestAssessment?.prediction?.recommendations?.length
    ? latestAssessment.prediction.recommendations
    : ['Complete a wellness assessment to get a prediction from the trained model.'];

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              Active Baseline
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-400">{currentUser.academic_level} · {currentUser.country}</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
            Welcome back, {currentUser.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {currentUser.wellness_goal}
          </p>

          {/* Prominent Hero Score Callout */}
          {score > 0 && (
            <div className="pt-2 flex items-center gap-3">
              <div
                className="px-3.5 py-1.5 rounded-xl flex items-center gap-2.5 border font-mono font-bold text-sm shadow-sm"
                style={{
                  backgroundColor: `${latestAssessment?.prediction?.band_color ?? '#10b981'}20`,
                  color: latestAssessment?.prediction?.band_color ?? '#10b981',
                  borderColor: `${latestAssessment?.prediction?.band_color ?? '#10b981'}40`,
                }}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Wellness Signal Score: {score.toFixed(2)} / 10</span>
                <span className="font-sans text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-900/60">
                  {category}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onOpenMood}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            Log Mood & Energy
          </button>
          <button
            onClick={onOpenAssessment}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Weekly Check-in</span>
          </button>
        </div>
      </div>

      {/* Main Signal Spotlight Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Score Gauge */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="w-full flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-300">Predicted Wellness Score</span>
            {latestAssessment && previousScore !== undefined && (
              <span
                className={`font-mono text-[11px] flex items-center gap-0.5 font-bold ${
                  score - previousScore >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                {score - previousScore >= 0 ? '+' : ''}
                {(score - previousScore).toFixed(2)} vs previous
              </span>
            )}
          </div>

          <div className="py-2">
            <Gauge score={score} size="md" />
          </div>

          {score > 0 ? (
            <div className="space-y-1.5 mt-2 text-center w-full">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold shadow-sm"
                style={{
                  backgroundColor: `${latestAssessment?.prediction?.band_color ?? '#10b981'}25`,
                  color: latestAssessment?.prediction?.band_color ?? '#10b981',
                  border: `1px solid ${latestAssessment?.prediction?.band_color ?? '#10b981'}50`,
                }}
              >
                <span>{category}</span>
                <span>·</span>
                <span className="font-mono font-bold text-white">{score.toFixed(2)} / 10</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Scored by Random Forest pipeline
                {latestAssessment?.timestamp ? ` (${new Date(latestAssessment.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})` : ''}
              </p>
            </div>
          ) : (
            <div className="text-center py-2 space-y-1">
              <p className="text-xs text-slate-400">
                No check-in recorded yet.
              </p>
              <button
                type="button"
                onClick={onOpenAssessment}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 underline"
              >
                Calculate your score now
              </button>
            </div>
          )}

          <button
            onClick={() => onSelectDashboard('personal')}
            className="mt-4 text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 group"
          >
            <span>View Timeline History</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Card 2: Core Lifestyle Indicators */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-white">Daily Lifestyle Indicators</h3>
            <button
              onClick={() => onSelectDashboard('analytics')}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>Deep Analytics</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                <span>Sleep / night</span>
              </div>
              <p className="font-mono font-bold text-lg text-white">
                {latestAssessment ? `${latestAssessment.sleep_hours_per_night}h` : '7.0h'}
              </p>
              <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-medium">
                <ArrowUpRight className="w-3 h-3" />
                {latestAssessment ? (latestAssessment.sleep_hours_per_night >= 7.5 ? 'Target 7.5h met' : 'Target: 7.5h') : 'Target: 7.5h'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                <Smartphone className="w-3.5 h-3.5 text-rose-400" />
                <span>Screen Time</span>
              </div>
              <p className="font-mono font-bold text-lg text-white">
                {latestAssessment ? `${latestAssessment.avg_daily_usage_hours}h` : '4.5h'}
              </p>
              <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-medium">
                <ArrowDownRight className="w-3 h-3" />
                Daily usage
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                <span>Movement</span>
              </div>
              <p className="font-mono font-bold text-lg text-white">
                {latestAssessment ? `${latestAssessment.physical_activity_hours}h` : '1.5h'}
              </p>
              <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-medium">
                Physical activity
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>Study Load</span>
              </div>
              <p className="font-mono font-bold text-lg text-white">
                {latestAssessment ? `${latestAssessment.study_hours}h` : '3.5h'}
              </p>
              <span className="text-[10px] text-slate-400 font-medium">
                {latestAssessment ? `${latestAssessment.stress_level} Stress` : 'Medium Stress'}
              </span>
            </div>
          </div>

          {/* Active Streak Bar */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">6-Day Wellness Tracking Streak</p>
                <p className="text-[11px] text-slate-400">1 day remaining to unlock '7-Day Rest Master' badge</p>
              </div>
            </div>
            <button
              onClick={() => onSelectDashboard('habits')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Habit Tracker
            </button>
          </div>
        </div>
      </div>

      {/* Actionable Recommendations & Quick Guide Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Current Personalized Recommendations</span>
            </h3>
            <button
              onClick={() => onSelectDashboard('insights')}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              AI Insights
            </button>
          </div>
          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
            {recs.map((rec, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Campus Wellness Support
            </span>
            <h4 className="font-display font-bold text-base text-white">
              Need to talk with a supportive counselor?
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              MindSignal complements campus health services. If academic pressure feels heavy, university counselors provide confidential 1-on-1 support.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="tel:988"
              className="px-4 py-2 text-xs font-bold rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 transition-colors flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>Call / Text 988 Crisis Line</span>
            </a>
            <button
              onClick={() => onSelectDashboard('reports')}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            >
              Consultation Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
