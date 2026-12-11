import React from 'react';
import {
  Home,
  HeartPulse,
  LineChart,
  CheckSquare,
  BrainCircuit,
  FileText,
  ShieldCheck,
  Clock,
  Sparkles,
  Lock,
} from 'lucide-react';
import { ActiveDashboard, UserProfile } from '../types';

interface SidebarProps {
  activeDashboard: ActiveDashboard;
  onSelectDashboard: (dashboard: ActiveDashboard) => void;
  currentUser: UserProfile;
  latestScore?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeDashboard,
  onSelectDashboard,
  currentUser,
  latestScore,
}) => {
  const isAdmin = currentUser.role?.toLowerCase() === 'admin';

  const studentDashboards = [
    {
      id: 'home',
      label: 'Home Dashboard',
      shortLabel: 'Home',
      icon: Home,
      desc: 'Overview, latest signal & quick actions',
    },
    {
      id: 'personal',
      label: 'Personal Wellness',
      shortLabel: 'Wellness',
      icon: HeartPulse,
      desc: 'Assessment history & timeline',
    },
    {
      id: 'analytics',
      label: 'Lifestyle Analytics',
      shortLabel: 'Analytics',
      icon: LineChart,
      desc: 'Sleep, screen, activity & daily routines',
    },
    {
      id: 'habits',
      label: 'Habits & Goals',
      shortLabel: 'Habits',
      icon: CheckSquare,
      desc: 'Streaks, routines & Pomodoro planner',
    },
    {
      id: 'insights',
      label: 'AI Wellness Assistant',
      shortLabel: 'AI Assistant',
      icon: Sparkles,
      desc: 'Ask questions & study break guidance',
    },
    {
      id: 'reports',
      label: 'Reports & Data Export',
      shortLabel: 'Reports',
      icon: FileText,
      desc: 'Personal wellness summary & GDPR download',
    },
  ];

  const adminDashboards = [
    {
      id: 'admin',
      label: 'Admin Control Hub',
      shortLabel: 'Admin Hub',
      icon: ShieldCheck,
      desc: 'Aggregates, roster, at-risk monitor & audit logs',
    },
  ];

  const activeItems = isAdmin ? adminDashboards : studentDashboards;

  return (
    <aside className={`${isAdmin ? 'hidden lg:flex' : 'flex'} w-64 bg-slate-900 border-r border-slate-800 p-4 flex-col justify-between shrink-0 no-print`}>
      <div className="space-y-6">
        {/* Quick Signal Pill for Students / Admin Role Pill for Admins */}
        {isAdmin ? (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Admin View</span>
              </span>
              <span className="font-mono text-amber-400 font-bold text-[10px] uppercase">Authorized</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Institutional mode active. Personal student modules are suppressed for privacy.
            </p>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">Latest Signal</span>
              <span className="font-mono text-emerald-400 font-bold tabular-nums">
                {latestScore !== undefined ? `${latestScore.toFixed(2)}/10` : '—'}
              </span>
            </div>
            <div className="w-full bg-slate-700/60 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${((latestScore ?? 0) / 10) * 100}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-500" />
              <span>{latestScore !== undefined ? 'Latest model prediction' : 'No assessment yet'}</span>
            </p>
          </div>
        )}

        {/* Dashboards List */}
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            {isAdmin ? 'Administrative Modules' : 'Student Dashboards'}
          </p>
          {activeItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeDashboard === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectDashboard(item.id as ActiveDashboard)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all group ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-300 font-semibold border border-emerald-500/20 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-300'
                    }`}
                  />
                  <div>
                    <span className="text-xs block leading-tight">{item.label}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Safety Reminder */}
      <div className="mt-6 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Informational Tool</span>
        </div>
        <p className="leading-relaxed">
          MindSignal assesses daily collegiate lifestyle patterns. Not a clinical diagnosis.
        </p>
      </div>
    </aside>
  );
};
