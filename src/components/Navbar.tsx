import React from 'react';
import {
  Settings,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  User,
  LogOut,
} from 'lucide-react';
import { UserProfile, ActiveDashboard } from '../types';

interface NavbarProps {
  currentUser: UserProfile;
  activeDashboard: ActiveDashboard;
  onSelectDashboard: (dashboard: ActiveDashboard) => void;
  onOpenAssessment: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  onOpenFeedback: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeDashboard,
  onSelectDashboard,
  onOpenAssessment,
  onOpenSettings,
  onSignOut,
  onOpenFeedback,
}) => {
  const isAdmin = currentUser.role?.toLowerCase() === 'admin';

  const studentTabs = [
    { id: 'home', label: 'Home' },
    { id: 'personal', label: 'Wellness' },
    { id: 'analytics', label: 'Lifestyle' },
    { id: 'habits', label: 'Habits & Goals' },
    { id: 'insights', label: 'AI Assistant' },
    { id: 'reports', label: 'Reports' },
  ];

  const adminTabs = [
    { id: 'admin', label: 'Admin Hub' },
  ];

  const visibleTabs = isAdmin ? adminTabs : studentTabs;

  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3 transition-colors no-print">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            onClick={() => onSelectDashboard(isAdmin ? 'admin' : 'home')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-105 ${
              isAdmin
                ? 'bg-gradient-to-tr from-amber-600 to-amber-400 shadow-amber-500/20'
                : 'bg-gradient-to-tr from-emerald-600 to-teal-400 shadow-emerald-500/20'
            }`}>
              {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white group-hover:text-emerald-400 transition-colors whitespace-nowrap">
                MindSignal
              </span>
              <span className="hidden sm:block text-[11px] text-slate-400 font-medium tracking-normal -mt-0.5 whitespace-nowrap">
                {isAdmin ? 'Institutional Admin Console' : 'Student Wellness Analytics'}
              </span>
            </div>
          </button>
        </div>

        {/* Desktop Dashboards Tabs */}
        <nav className="hidden xl:flex items-center gap-1.5 p-1 bg-slate-800/60 rounded-xl border border-slate-700/60">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onSelectDashboard(tab.id as ActiveDashboard)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeDashboard === tab.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Actions & Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Quick Check-in CTA Button (Students Only) */}
          {!isAdmin && (
            <button
              onClick={onOpenAssessment}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>New Assessment</span>
            </button>
          )}

          {/* Feedback */}
          <button
            onClick={onOpenFeedback}
            title="Leave Feedback"
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-slate-800 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            title="Settings & Preferences"
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-slate-800 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User Profile / Auth Pill */}
          <>
            <div
              className={`flex items-center gap-2 p-1 pl-2 border rounded-lg text-left ${
                isAdmin
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-slate-800/80 border-slate-700/60'
              }`}
            >
              <div className="hidden md:block">
                <p className="text-xs font-medium text-slate-200 leading-none">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-slate-400 capitalize mt-0.5 leading-none font-mono">
                  {currentUser.role}
                </p>
              </div>
              <div className={`w-7 h-7 rounded-md font-bold text-xs flex items-center justify-center border ${
                isAdmin
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              }`}>
                {currentUser.avatar_initials || <User className="w-4 h-4" />}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="p-2 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg border border-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </>
        </div>
      </div>
    </header>
  );
};
