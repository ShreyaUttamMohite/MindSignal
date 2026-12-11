import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { HomeDashboard } from './components/dashboards/HomeDashboard';
import { PersonalDashboard } from './components/dashboards/PersonalDashboard';
import { AnalyticsDashboard } from './components/dashboards/AnalyticsDashboard';
import { HabitsDashboard } from './components/dashboards/HabitsDashboard';
import { InsightsDashboard } from './components/dashboards/InsightsDashboard';
import { ReportsDashboard } from './components/dashboards/ReportsDashboard';
import { AdminDashboard } from './components/dashboards/AdminDashboard';
import { AssessmentModal } from './components/AssessmentModal';
import { MoodModal } from './components/MoodModal';
import { HabitModal } from './components/HabitModal';
import { AuthScreen } from './components/AuthScreen';
import { SettingsModal } from './components/SettingsModal';
import { FeedbackModal } from './components/FeedbackModal';
import { TestRunnerModal } from './components/TestRunnerModal';
import { ApiService } from './services/api';
import { StorageService } from './services/storage';
import { ActiveDashboard, AssessmentRecord, UserProfile, DailyMoodEntry, HabitItem, GoalItem } from './types';
import { AlertTriangle, RefreshCw, Terminal } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => StorageService.getCurrentUser());
  const [activeDashboard, setActiveDashboard] = useState<ActiveDashboard>(() => {
    return StorageService.getCurrentUser().role?.toLowerCase() === 'admin' ? 'admin' : 'home';
  });

  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [moods, setMoods] = useState<DailyMoodEntry[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [badges, setBadges] = useState(() => StorageService.getBadges());
  const [mlError, setMlError] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // Modal open states
  const [isAssessmentOpen, setIsAssessmentOpen] = useState(false);
  const [isMoodOpen, setIsMoodOpen] = useState(false);
  const [isHabitOpen, setIsHabitOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isTestRunnerOpen, setIsTestRunnerOpen] = useState(false);

  // Initialize session and hydrate from SQLite DB
  const refreshUserData = async (user?: UserProfile) => {
    setIsLoadingData(true);
    const u = user || currentUser;
    const isAdmin = u.role?.toLowerCase() === 'admin';

    if (isAdmin) {
      setActiveDashboard('admin');
      setIsLoadingData(false);
      return;
    }

    try {
      if (u.id) {
        // Source of truth = the server database. Never invent values and never show another
        // user's cached records.
        let asmts: AssessmentRecord[] | null = await ApiService.getStudentAssessments().catch(() => null);

        // Attach assessments completed as a guest (before signing in) to this account,
        // using exactly the values the person entered.
        const guest = StorageService.getAssessments().filter((a) => a.userId === 'guest');
        if (asmts && guest.length > 0) {
          const unsynced: AssessmentRecord[] = [];
          for (const g of guest) {
            try {
              await ApiService.submitAssessment({
                age: g.age,
                gender: g.gender,
                country: g.country,
                academic_level: g.academic_level,
                most_used_platform: g.most_used_platform,
                purpose_of_use: g.purpose_of_use,
                avg_daily_usage_hours: g.avg_daily_usage_hours,
                daily_unlocks: g.daily_unlocks,
                study_hours: g.study_hours,
                physical_activity_hours: g.physical_activity_hours,
                sleep_hours_per_night: g.sleep_hours_per_night,
                stress_level: g.stress_level,
                notes: g.notes,
              });
            } catch {
              unsynced.push(g); // keep it locally and retry on the next load
              continue;
            }
          }
          asmts = await ApiService.getStudentAssessments().catch(() => asmts);
          StorageService.setAssessments(unsynced); // synced guest records now live on the account
        }

        const [mds, hbts, gls] = await Promise.all([
          ApiService.getStudentMoods().catch(() => []),
          ApiService.getStudentHabits().catch(() => []),
          ApiService.getStudentGoals().catch(() => []),
        ]);

        const finalAssessments =
          asmts ?? StorageService.getAssessments().filter((a) => a.userId === u.id);
        setAssessments(finalAssessments);
        StorageService.setAssessments(finalAssessments);
        setMoods(mds);
        StorageService.setMoods(mds);
        setHabits(hbts);
        StorageService.setHabits(hbts);
        setGoals(gls);
        StorageService.setGoals(gls);
      } else {
        setAssessments(StorageService.getAssessments().filter((a) => a.userId === 'guest'));
        setMoods([]);
        setHabits([]);
        setGoals([]);
      }
      setMlError(null);
    } catch (err: any) {
      setMlError(err.message || 'Failed to sync with database');
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    ApiService.getCurrentUser()
      .then((serverUser) => {
        if (cancelled) return;
        if (serverUser) {
          setCurrentUser(serverUser);
          StorageService.setCurrentUser(serverUser);
          void refreshUserData(serverUser);
        } else {
          StorageService.clearCurrentUser();
          setCurrentUser(StorageService.getCurrentUser());
          setAssessments([]);
          setMoods([]);
          setHabits([]);
          setGoals([]);
        }
      })
      .catch(() => {
        if (!cancelled) {
          StorageService.clearCurrentUser();
          setCurrentUser(StorageService.getCurrentUser());
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUserChanged = (newUser: UserProfile) => {
    setCurrentUser(newUser);
    if (newUser.role?.toLowerCase() === 'admin') {
      setActiveDashboard('admin');
    } else {
      setActiveDashboard('home');
    }
    void refreshUserData(newUser);
  };

  const handleSignOut = async () => {
    try {
      await ApiService.logout();
    } catch {
      // Clear the local session even when the server cannot be reached.
    }
    StorageService.clearCurrentUser();
    handleUserChanged(StorageService.getCurrentUser());
  };

  const handleAssessmentCompleted = (record: AssessmentRecord) => {
    StorageService.saveAssessment(record);
    setAssessments((prev) => {
      const filtered = prev.filter((a) => a.id !== record.id);
      const updated = [...filtered, record];
      StorageService.setAssessments(updated);
      return updated;
    });
    void refreshUserData();
  };

  const handleMoodSaved = (entry: DailyMoodEntry) => {
    setMoods((prev) => [entry, ...prev]);
  };

  const handleRefreshData = () => {
    void refreshUserData();
  };

  const isAdmin = currentUser.role?.toLowerCase() === 'admin';
  const latestAssessment = assessments.length > 0 ? assessments[assessments.length - 1] : undefined;

  if (isCheckingSession) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-950 text-slate-300">
        <p className="text-sm">Checking your MindSignal account...</p>
      </div>
    );
  }

  if (!currentUser.id) {
    return <AuthScreen onUserChanged={handleUserChanged} />;
  }

  // Safeguard: Admins must never see student modules
  const currentView = isAdmin ? 'admin' : activeDashboard === 'admin' ? 'home' : activeDashboard;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        activeDashboard={currentView}
        onSelectDashboard={setActiveDashboard}
        onOpenAssessment={() => setIsAssessmentOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSignOut={() => void handleSignOut()}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
      />

      {/* Main Workspace: Sidebar + Dashboard Viewport */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar
          activeDashboard={currentView}
          onSelectDashboard={setActiveDashboard}
          currentUser={currentUser}
          latestScore={latestAssessment?.prediction?.predicted_score ?? undefined}
        />

        <main className="flex-1 min-w-0 p-4 lg:p-8 overflow-y-auto">
          {mlError && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start justify-between gap-4 text-xs">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-rose-300">Connection Notice</p>
                  <p className="text-slate-300 mt-1 leading-relaxed">{mlError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshUserData()}
                disabled={isLoadingData}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Student Dashboards (Hidden for Admin) */}
          {!isAdmin && currentView === 'home' && (
            <HomeDashboard
              currentUser={currentUser}
              latestAssessment={latestAssessment}
              previousScore={assessments.length > 1 ? assessments[assessments.length - 2]?.prediction?.predicted_score : undefined}
              onOpenAssessment={() => setIsAssessmentOpen(true)}
              onOpenMood={() => setIsMoodOpen(true)}
              onSelectDashboard={setActiveDashboard}
            />
          )}

          {!isAdmin && currentView === 'personal' && (
            <PersonalDashboard
              assessments={assessments}
              currentUser={currentUser}
              onOpenAssessment={() => setIsAssessmentOpen(true)}
            />
          )}

          {!isAdmin && currentView === 'analytics' && (
            <AnalyticsDashboard assessments={assessments} />
          )}

          {!isAdmin && currentView === 'habits' && (
            <HabitsDashboard
              habits={habits}
              goals={goals}
              badges={badges}
              onOpenHabitModal={() => setIsHabitOpen(true)}
              onRefreshData={handleRefreshData}
            />
          )}

          {!isAdmin && currentView === 'insights' && (
            <InsightsDashboard latestAssessment={latestAssessment} />
          )}

          {!isAdmin && currentView === 'reports' && (
            <ReportsDashboard
              assessments={assessments}
              currentUser={currentUser}
            />
          )}

          {/* Admin Dashboard (Exclusive to Admin) */}
          {isAdmin && (
            <AdminDashboard currentUser={currentUser} />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/60 py-4 px-6 text-center text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 MindSignal Platform. Engineered with SQLite, Prisma, Express, and Random Forest ML microservice.</p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsTestRunnerOpen(true)}
              className="text-slate-400 hover:text-emerald-400 flex items-center gap-1.5 transition-colors font-mono text-[11px]"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Run Automated Integration Tests</span>
            </button>
            <p className="font-mono text-[11px] text-slate-400">
              Not a clinical medical diagnosis. Free 24/7 crisis support: 988.
            </p>
          </div>
        </div>
      </footer>

      {/* Modals & Dialogs */}
      <AssessmentModal
        isOpen={isAssessmentOpen}
        onClose={() => setIsAssessmentOpen(false)}
        currentUser={currentUser}
        onAssessmentCompleted={handleAssessmentCompleted}
      />

      <MoodModal
        isOpen={isMoodOpen}
        onClose={() => setIsMoodOpen(false)}
        onMoodSaved={handleMoodSaved}
      />

      <HabitModal
        isOpen={isHabitOpen}
        onClose={() => setIsHabitOpen(false)}
        onItemCreated={handleRefreshData}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentUser={currentUser}
        onUserUpdated={setCurrentUser}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        currentUser={currentUser}
      />

      <TestRunnerModal
        isOpen={isTestRunnerOpen}
        onClose={() => setIsTestRunnerOpen(false)}
      />
    </div>
  );
}
