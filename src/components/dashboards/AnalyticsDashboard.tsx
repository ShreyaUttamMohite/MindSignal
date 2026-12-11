import React, { useState } from 'react';
import {
  TrendingUp,
  Moon,
  Smartphone,
  Activity,
  BookOpen,
  Info,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Zap,
  Lightbulb,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { AssessmentRecord } from '../../types';

interface AnalyticsDashboardProps {
  assessments: AssessmentRecord[];
}

type TimeRangeOption = '1w' | '6w' | 'semester' | 'all';

interface TrendDataPoint {
  id: string;
  label: string;
  date: string;
  score: number;
  sleep: number;
  screen: number;
  unlocks: number;
  activity: number;
  study: number;
  stress: 'Low' | 'Medium' | 'High' | 'Very High';
  category: 'Needs Care' | 'Moderate / Balanced' | 'Healthy / Resilient';
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ assessments }) => {
  const [timeRange, setTimeRange] = useState<TimeRangeOption>('6w');
  const [hoveredPoint, setHoveredPoint] = useState<TrendDataPoint | null>(null);
  const [activeTooltipIdx, setActiveTooltipIdx] = useState<number | null>(null);
  const [showHabitInsights, setShowHabitInsights] = useState(true);

  // Easy-to-understand habit relationships for students
  const habitConnections = [
    {
      title: 'Sleep Duration & Wellness',
      category: 'Sleep Impact',
      strength: 'Strongest Positive Booster',
      takeaway: 'Getting 7.5 to 9 hours of sleep is the single most effective habit to raise your wellness score and mental clarity.',
      badge: 'Strong Positive Boost',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      icon: Moon,
      iconColor: 'text-indigo-400',
    },
    {
      title: 'Perceived Stress & Wellness',
      category: 'Stress Impact',
      strength: 'Heaviest Negative Drag',
      takeaway: 'High exam and academic stress is the #1 factor lowering wellness scores. Breaking study into 25/5 intervals prevents burnout.',
      badge: 'High Negative Drag',
      badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      icon: Zap,
      iconColor: 'text-rose-400',
    },
    {
      title: 'Screen Time & Sleep Loss',
      category: 'Digital Habit',
      strength: 'Bedtime Disrupter',
      takeaway: 'Long recreational screen time directly delays bedtime and cuts deep REM sleep. A phone curfew 45m before bed helps.',
      badge: 'Disrupts Sleep Quality',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      icon: Smartphone,
      iconColor: 'text-amber-400',
    },
    {
      title: 'Phone Unlocks & Screen Time',
      category: 'Focus Distraction',
      strength: 'Closely Linked Habits',
      takeaway: 'High screen time is usually driven by compulsive phone unlocks (>140 checks/day). Batching notifications restores focus.',
      badge: 'Closely Connected',
      badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      icon: Smartphone,
      iconColor: 'text-cyan-400',
    },
    {
      title: 'Daily Movement & Stress',
      category: 'Exercise Shield',
      strength: 'Natural Stress Buffer',
      takeaway: 'Just 30 minutes of daily walking or exercise acts as a proven biological buffer against stressful academic weeks.',
      badge: 'Buffers Stress',
      badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
      icon: Activity,
      iconColor: 'text-emerald-400',
    },
    {
      title: 'Study Hours & Energy',
      category: 'Study Load',
      strength: 'Balanced Sweet Spot',
      takeaway: 'Studying 3.5 to 5 hours/day supports confidence. Overstudy (>7 hours) without breaks produces diminishing returns and fatigue.',
      badge: 'Balance is Optimal',
      badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      icon: BookOpen,
      iconColor: 'text-blue-400',
    },
  ];

  // 1. Build the series from the user's real assessments (scores predicted by the Random Forest).
  //    Windows are measured back from the most recent assessment.
  const getDatasetForRange = (range: TimeRangeOption): TrendDataPoint[] => {
    if (!assessments || assessments.length === 0) return [];
    const sorted = [...assessments].sort(
      (x, y) => new Date(x.timestamp).getTime() - new Date(y.timestamp).getTime()
    );
    const anchor = new Date(sorted[sorted.length - 1].timestamp).getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    const windowDays: Record<TimeRangeOption, number> = { '1w': 7, '6w': 42, semester: 120, all: Infinity };
    const inWindow = sorted.filter((a) => anchor - new Date(a.timestamp).getTime() <= windowDays[range] * dayMs);
    return inWindow.map((a) => {
      const d = new Date(a.timestamp);
      const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        id: a.id,
        label: range === '1w' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : date,
        date,
        score: a?.prediction?.predicted_score ?? (a as any)?.predictedScore ?? 0,
        sleep: a.sleep_hours_per_night,
        screen: a.avg_daily_usage_hours,
        unlocks: a.daily_unlocks,
        activity: a.physical_activity_hours,
        study: a.study_hours,
        stress: a.stress_level,
        category: a?.prediction?.category ?? (a as any)?.category ?? 'Moderate / Balanced',
      };
    });
  };

  const currentPoints = getDatasetForRange(timeRange);

  if (!assessments || assessments.length === 0 || currentPoints.length === 0) {
    return (
      <div className="space-y-6">
        <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
          <TrendingUp className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="font-bold text-white text-base">No Longitudinal Data Available</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Longitudinal trend analytics and multi-week habit correlations require at least one assessment submission.
          </p>
        </div>
      </div>
    );
  }

  // Compute Period Aggregates
  const avgScore = currentPoints.reduce((acc, p) => acc + p.score, 0) / Math.max(1, currentPoints.length);
  const avgSleep = currentPoints.reduce((acc, p) => acc + p.sleep, 0) / Math.max(1, currentPoints.length);
  const avgScreen = currentPoints.reduce((acc, p) => acc + p.screen, 0) / Math.max(1, currentPoints.length);
  const firstScore = currentPoints[0]?.score ?? 0;
  const lastScore = currentPoints[currentPoints.length - 1]?.score ?? 0;
  const netDelta = lastScore - firstScore;

  // Chart Coordinate Geometry
  const width = 800;
  const height = 220;
  const padLeft = 50;
  const padRight = 40;
  const padTop = 30;
  const padBottom = 35;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const minScore = 2; // Min scale
  const maxScore = 10; // Max scale

  const getX = (idx: number): number => {
    if (currentPoints.length <= 1) return padLeft + plotWidth / 2;
    return padLeft + (idx / (currentPoints.length - 1)) * plotWidth;
  };

  const getY = (scoreVal: number): number => {
    const clamped = Math.max(minScore, Math.min(maxScore, scoreVal));
    return padTop + (1 - (clamped - minScore) / (maxScore - minScore)) * plotHeight;
  };

  const pointsCoordinates = currentPoints.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.score),
    point: p,
    idx,
  }));

  const polylinePoints = pointsCoordinates.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPolygonPoints = `${getX(0)},${height - padBottom} ${polylinePoints} ${getX(currentPoints.length - 1)},${height - padBottom}`;

  // Y-coordinate benchmark lines
  const y10 = getY(10.0);
  const y75 = getY(7.5); // Healthy threshold
  const y50 = getY(5.0); // Moderate threshold

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
            Lifestyle & Habit Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Interactive visualization of sleep, screen habits, daily routines, and wellness trajectory trends
          </p>
        </div>

        {/* Time range interactive selector */}
        <div className="flex p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs shadow-inner">
          {[
            { id: '1w', label: 'Past Week' },
            { id: '6w', label: 'Past 6 Weeks' },
            { id: 'semester', label: 'Semester' },
            { id: 'all', label: 'All History' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTimeRange(t.id as TimeRangeOption);
                setHoveredPoint(null);
                setActiveTooltipIdx(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                timeRange === t.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Cards for Selected Time Range */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[11px] text-slate-400 uppercase font-semibold block">Period Mean Signal</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {avgScore.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">/10 pts</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {`${currentPoints.length} model-scored assessment${currentPoints.length === 1 ? '' : 's'}`}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[11px] text-slate-400 uppercase font-semibold block">Trajectory Net Shift</span>
          <div className="flex items-center gap-1 mt-1">
            {netDelta >= 0 ? (
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-rose-400" />
            )}
            <span
              className={`font-mono text-xl font-bold tabular-nums ${
                netDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {netDelta >= 0 ? `+${netDelta.toFixed(2)}` : netDelta.toFixed(2)} pts
            </span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {netDelta >= 0 ? 'Positive resilience gain' : 'Period strain increase'}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[11px] text-slate-400 uppercase font-semibold block">Avg Sleep Duration</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="font-mono text-xl font-bold text-indigo-300 tabular-nums">
              {avgSleep.toFixed(1)}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">hrs/night</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {avgSleep >= 7.5 ? 'Target 7.5h achieved' : 'Below 7.5h target'}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[11px] text-slate-400 uppercase font-semibold block">Avg Screen Time</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {avgScreen.toFixed(1)}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">hrs/day</span>
          </div>
          <span className="text-[10px] text-slate-400 block mt-0.5">
            {avgScreen <= 3.5 ? 'Healthy digital balance' : 'Moderate digital load'}
          </span>
        </div>
      </div>

      {/* Wellness Trend Analysis Chart */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <h3 className="font-display font-bold text-base text-white">
              Wellness Signal Trajectory Over Time
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              Healthy &ge; 7.5
            </span>
            <span className="flex items-center gap-1 text-amber-400">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
              Balanced 5.0 - 7.5
            </span>
            <span className="flex items-center gap-1 text-rose-400">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
              Needs Care &lt; 5.0
            </span>
          </div>
        </div>

        {/* Floating Tooltip Indicator Banner */}
        {hoveredPoint && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-700/80 flex flex-wrap items-center justify-between gap-4 text-xs animate-fadeIn">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs"
                style={{
                  backgroundColor: hoveredPoint.score >= 7.5 ? '#10b98125' : hoveredPoint.score >= 5.0 ? '#e3b34125' : '#ef444425',
                  color: hoveredPoint.score >= 7.5 ? '#10b981' : hoveredPoint.score >= 5.0 ? '#e3b341' : '#ef4444',
                  border: `1px solid ${hoveredPoint.score >= 7.5 ? '#10b98140' : hoveredPoint.score >= 5.0 ? '#e3b34140' : '#ef444440'}`,
                }}
              >
                {hoveredPoint.score.toFixed(1)}
              </div>
              <div>
                <span className="font-semibold text-white block">
                  {hoveredPoint.date} ({hoveredPoint.label})
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  {hoveredPoint.category} · Stress: {hoveredPoint.stress}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-300">
              <span>Sleep: <strong className="text-white">{hoveredPoint.sleep}h</strong></span>
              <span>Screen: <strong className="text-white">{hoveredPoint.screen}h</strong></span>
              <span>Unlocks: <strong className="text-white">{hoveredPoint.unlocks}</strong></span>
              <span>Exercise: <strong className="text-white">{hoveredPoint.activity}h</strong></span>
            </div>
          </div>
        )}

        {/* Responsive Interactive SVG Line Chart */}
        <div className="w-full relative overflow-x-auto rounded-xl bg-slate-950/60 p-2 border border-slate-800">
          {currentPoints.length === 0 && (
            <p className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 text-center px-6 z-10">
              No assessments in this period yet. Complete an assessment to see model-predicted scores here.
            </p>
          )}
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 sm:h-64 block overflow-visible select-none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="trendGradientFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                <stop offset="60%" stopColor="#10B981" stopOpacity="0.10" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid & Reference Benchmark Bands */}
            {[2, 4, 6, 8, 10].map((val) => {
              const yVal = getY(val);
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    y1={yVal}
                    x2={width - padRight}
                    y2={yVal}
                    stroke="rgba(255, 255, 255, 0.08)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={yVal + 3.5}
                    fill="#64748b"
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    {val}.0
                  </text>
                </g>
              );
            })}

            {/* Healthy threshold line at 7.5 */}
            <line
              x1={padLeft}
              y1={y75}
              x2={width - padRight}
              y2={y75}
              stroke="rgba(16, 185, 129, 0.4)"
              strokeWidth="1.5"
              strokeDasharray="5 3"
            />

            {/* Moderate threshold line at 5.0 */}
            <line
              x1={padLeft}
              y1={y50}
              x2={width - padRight}
              y2={y50}
              stroke="rgba(227, 179, 65, 0.35)"
              strokeWidth="1.5"
              strokeDasharray="5 3"
            />

            {/* Shaded Area Below Line */}
            {currentPoints.length > 1 && (
              <polygon
                points={areaPolygonPoints}
                fill="url(#trendGradientFill)"
              />
            )}

            {/* Main Connecting Trend Polyline */}
            {currentPoints.length > 1 && (
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            )}

            {/* Plotted Interactive Node Circles */}
            {pointsCoordinates.map(({ x, y, point, idx }) => {
              const isHovered = activeTooltipIdx === idx;
              return (
                <g
                  key={point.id}
                  className="cursor-pointer transition-transform"
                  onMouseEnter={() => {
                    setHoveredPoint(point);
                    setActiveTooltipIdx(idx);
                  }}
                  onMouseLeave={() => {
                    setHoveredPoint(null);
                    setActiveTooltipIdx(null);
                  }}
                  onClick={() => {
                    setHoveredPoint(point);
                    setActiveTooltipIdx(idx);
                  }}
                >
                  {/* Outer glow ring on hover */}
                  {isHovered && (
                    <circle cx={x} cy={y} r="12" fill="#10B981" opacity="0.25" />
                  )}

                  {/* Outer circle */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isHovered ? '7' : '5'}
                    fill="#0f172a"
                    stroke={point.score >= 7.5 ? '#10B981' : point.score >= 5.0 ? '#E3B341' : '#EF4444'}
                    strokeWidth="3"
                  />

                  {/* Score text directly above node */}
                  <text
                    x={x}
                    y={y - 10}
                    fill={isHovered ? '#ffffff' : '#cbd5e1'}
                    fontSize={isHovered ? '12' : '10.5'}
                    textAnchor="middle"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {point.score.toFixed(1)}
                  </text>

                  {/* Date label directly below x-axis */}
                  <text
                    x={x}
                    y={height - 12}
                    fill={isHovered ? '#38bdf8' : '#94a3b8'}
                    fontSize="10"
                    textAnchor="middle"
                    fontFamily="sans-serif"
                    fontWeight={isHovered ? 'bold' : 'normal'}
                  >
                    {point.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Comparative Lifestyle Grid for Selected Period */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sleep Analytics */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <Moon className="w-4 h-4 text-indigo-400" />
              <span>Sleep Duration & Deficit Analysis</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Target: 7.5 - 9.0 hrs</span>
          </div>

          <div className="space-y-3">
            {currentPoints.map((p) => (
              <div key={p.id} className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span className="font-medium">
                    {p.date} <span className="text-slate-500 font-normal">({p.label})</span>
                  </span>
                  <span className="font-mono text-white font-bold">{p.sleep} hrs</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      p.sleep >= 7.5 ? 'bg-indigo-400' : p.sleep >= 6.0 ? 'bg-amber-400' : 'bg-rose-400'
                    }`}
                    style={{ width: `${Math.min(100, (p.sleep / 10) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Screen Time & Unlock Analytics */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-rose-400" />
              <span>Screen Time & Unlock Frequency</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Curfew: &lt; 4.0h</span>
          </div>

          <div className="space-y-3">
            {currentPoints.map((p) => (
              <div key={p.id} className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span className="font-medium">
                    {p.date} <span className="text-slate-500 font-normal">({p.label})</span>
                  </span>
                  <span className="font-mono text-white font-bold">
                    {p.screen}h <span className="text-slate-500 font-normal">({p.unlocks} unlocks)</span>
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      p.screen <= 3.5 ? 'bg-emerald-400' : p.screen <= 5.5 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.min(100, (p.screen / 10) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Habit Connections & Relationship Insights */}
      {!showHabitInsights ? (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <EyeOff className="w-4 h-4 text-slate-500" />
            <span>Habit Connection Insights are currently hidden</span>
          </div>
          <button
            type="button"
            onClick={() => setShowHabitInsights(true)}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700/80 text-xs font-semibold text-emerald-300 border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span>Show Habit Insights</span>
          </button>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  How Your Daily Habits Connect
                </h3>
                <p className="text-xs text-slate-400">
                  Plain-English insights on how sleep, screen time, exercise, and stress impact your wellness
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowHabitInsights(false)}
              title="Hide this section"
              className="px-3 py-1.5 rounded-lg bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-rose-400 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide Section</span>
            </button>
          </div>

          {/* Easy, Student-Friendly Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
            {habitConnections.map((item, idx) => {
              const IconComponent = item.icon;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-800/40 border border-slate-800/80 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <IconComponent className={`w-4 h-4 ${item.iconColor}`} />
                        <h4 className="text-xs font-bold text-white">{item.title}</h4>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {item.takeaway}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">{item.strength}</span>
                    <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border ${item.badgeClass}`}>
                      {item.badge}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
