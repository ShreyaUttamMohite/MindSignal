import {
  UserProfile,
  AssessmentRecord,
  DailyMoodEntry,
  HabitItem,
  GoalItem,
  MilestoneBadge,
  AuditLogItem,
  AppFeedback,
} from '../types';
import { INITIAL_MILESTONE_BADGES } from '../data/dataset';
import { ApiService } from './api';
import JSZip from 'jszip';

const STORAGE_KEYS = {
  CURRENT_USER: 'mindsignal_current_user',
  FEEDBACK: 'mindsignal_feedback',
};

export const DEFAULT_STUDENT: UserProfile = {
  id: '',
  name: 'Guest',
  email: '',
  role: 'student',
  academic_level: 'Undergraduate',
  country: '',
  gender: 'Other',
  age: 20,
  avatar_initials: 'ST',
  wellness_goal: '',
  consent_research: true,
  consent_journal_sharing: false,
  notifications_enabled: true,
  reminder_time: '20:30',
  data_retention_days: 365,
};

export const DEFAULT_ADMIN: UserProfile = {
  id: '',
  name: 'Administrator',
  email: 'admin@mindsignal.edu',
  role: 'admin',
  academic_level: 'Graduate',
  country: 'USA',
  gender: 'Other',
  age: 40,
  avatar_initials: 'AD',
  wellness_goal: 'Institutional student wellness intelligence & safety monitoring',
  consent_research: true,
  consent_journal_sharing: false,
  notifications_enabled: true,
  reminder_time: '09:00',
  data_retention_days: 730,
};

// No fake students or assessments: a new student sees empty states until they submit a real assessment.
export function getSeedAssessmentInputs(): Omit<AssessmentRecord, 'prediction'>[] {
  return [];
}

export function getInitialMoods(): DailyMoodEntry[] {
  return [];
}

export function getInitialHabits(): HabitItem[] {
  return [];
}

export function getInitialGoals(): GoalItem[] {
  return [];
}

export function getInitialAuditLogs(): AuditLogItem[] {
  return [];
}

export class StorageService {
  private static cachedUser: UserProfile | null = null;
  private static cachedAssessments: AssessmentRecord[] = [];
  private static cachedMoods: DailyMoodEntry[] = [];
  private static cachedHabits: HabitItem[] = [];
  private static cachedGoals: GoalItem[] = [];
  private static cachedAuditLogs: AuditLogItem[] = [];

  static getCurrentUser(): UserProfile {
    if (this.cachedUser) return this.cachedUser;
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (raw) {
      try {
        this.cachedUser = JSON.parse(raw);
        return this.cachedUser!;
      } catch {}
    }
    return DEFAULT_STUDENT;
  }

  static setCurrentUser(user: UserProfile): void {
    this.cachedUser = user;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  }

  /** Switch to a freshly authenticated user: drop every cached record belonging to the previous
   *  user so nothing leaks between accounts. Anonymous "guest" results are kept so they can be
   *  attached to the new account. */
  static switchUser(user: UserProfile): void {
    const guestOnly = this.getAssessments().filter((a) => a.userId === 'guest');
    this.cachedMoods = [];
    this.cachedHabits = [];
    this.cachedGoals = [];
    this.cachedAuditLogs = [];
    localStorage.removeItem('mindsignal_latest_assessment');
    this.setAssessments(guestOnly);
    this.setCurrentUser(user);
  }

  static clearCurrentUser(): void {
    this.cachedUser = null;
    this.cachedAssessments = [];
    this.cachedMoods = [];
    this.cachedHabits = [];
    this.cachedGoals = [];
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem('mindsignal_assessments');
    localStorage.removeItem('mindsignal_latest_assessment');
  }

  static getAllUsers(): UserProfile[] {
    const current = this.getCurrentUser();
    return current.id ? [current] : [];
  }

  static getAssessments(): AssessmentRecord[] {
    if (this.cachedAssessments.length > 0) return this.cachedAssessments;
    try {
      const raw = localStorage.getItem('mindsignal_assessments');
      if (raw) {
        this.cachedAssessments = JSON.parse(raw);
        return this.cachedAssessments;
      }
    } catch {}
    return [];
  }

  static getLatestAssessment(): AssessmentRecord | null {
    const list = this.getAssessments();
    return list.length > 0 ? list[list.length - 1] : null;
  }

  static setAssessments(list: AssessmentRecord[]): void {
    this.cachedAssessments = list;
    try {
      localStorage.setItem('mindsignal_assessments', JSON.stringify(list));
      if (list.length > 0) {
        localStorage.setItem('mindsignal_latest_assessment', JSON.stringify(list[list.length - 1]));
      } else {
        localStorage.removeItem('mindsignal_latest_assessment');
      }
    } catch {}
  }

  /** Fetches real assessments from SQLite database via Express */
  static async hydrateAssessments(): Promise<AssessmentRecord[]> {
    try {
      const serverAssessments = await ApiService.getStudentAssessments();
      if (serverAssessments && serverAssessments.length > 0) {
        this.setAssessments(serverAssessments);
        return serverAssessments;
      }
      return this.getAssessments();
    } catch {
      return this.getAssessments();
    }
  }

  static saveAssessment(assessment: AssessmentRecord): void {
    const existing = this.getAssessments();
    const updated = [...existing.filter((a) => a.id !== assessment.id), assessment];
    this.setAssessments(updated);
  }

  static getMoods(): DailyMoodEntry[] {
    return this.cachedMoods;
  }

  static setMoods(list: DailyMoodEntry[]): void {
    this.cachedMoods = list;
  }

  static async hydrateMoods(): Promise<DailyMoodEntry[]> {
    try {
      const serverMoods = await ApiService.getStudentMoods();
      this.cachedMoods = serverMoods;
      return serverMoods;
    } catch {
      return this.cachedMoods;
    }
  }

  static saveMood(entry: DailyMoodEntry): void {
    this.cachedMoods.unshift(entry);
    void ApiService.saveMood({
      date: entry.date,
      mood: entry.mood,
      energyScore: entry.energy_score,
      focusScore: entry.focus_score,
      tags: entry.tags,
      reflection: entry.reflection,
    }).catch(() => {});
  }

  static getHabits(): HabitItem[] {
    return this.cachedHabits;
  }

  static setHabits(list: HabitItem[]): void {
    this.cachedHabits = list;
  }

  static async hydrateHabits(): Promise<HabitItem[]> {
    try {
      const serverHabits = await ApiService.getStudentHabits();
      this.cachedHabits = serverHabits;
      return serverHabits;
    } catch {
      return this.cachedHabits;
    }
  }

  static async createHabit(habit: Pick<HabitItem, 'title' | 'category' | 'target_frequency'>): Promise<HabitItem> {
    const created = await ApiService.createHabit({
      title: habit.title,
      category: habit.category,
      targetFrequency: habit.target_frequency,
    });
    this.cachedHabits = [...this.cachedHabits, created];
    return created;
  }

  static toggleHabit(id: string): HabitItem[] {
    this.cachedHabits = this.cachedHabits.map((h) => {
      if (h.id === id) {
        const nextState = !h.completed_today;
        return {
          ...h,
          completed_today: nextState,
          streak_days: nextState ? h.streak_days + 1 : Math.max(0, h.streak_days - 1),
          best_streak: nextState ? Math.max(h.best_streak, h.streak_days + 1) : h.best_streak,
        };
      }
      return h;
    });
    void ApiService.toggleHabit(id).catch(() => {});
    return this.cachedHabits;
  }

  static getGoals(): GoalItem[] {
    return this.cachedGoals;
  }

  static setGoals(list: GoalItem[]): void {
    this.cachedGoals = list;
  }

  static async hydrateGoals(): Promise<GoalItem[]> {
    try {
      const serverGoals = await ApiService.getStudentGoals();
      this.cachedGoals = serverGoals;
      return serverGoals;
    } catch {
      return this.cachedGoals;
    }
  }

  static async saveGoal(goal: GoalItem): Promise<GoalItem> {
    const created = await ApiService.createGoal({
      title: goal.title,
      metric: goal.metric,
      currentVal: goal.current_val,
      targetVal: goal.target_val,
      unit: goal.unit,
      deadline: goal.deadline,
    });
    this.cachedGoals = [...this.cachedGoals, created];
    return created;
  }

  static getBadges(): MilestoneBadge[] {
    return INITIAL_MILESTONE_BADGES;
  }

  static getAuditLogs(): AuditLogItem[] {
    return this.cachedAuditLogs;
  }

  static setAuditLogs(logs: AuditLogItem[]): void {
    this.cachedAuditLogs = logs;
  }

  static addAuditLog(actionType: string, details: string): void {
    const user = this.getCurrentUser();
    this.cachedAuditLogs.unshift({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor_name: user.name,
      actor_role: user.role,
      action_type: actionType,
      details,
      ip_address: '127.0.0.1',
    });
  }

  static getFeedbackList(): AppFeedback[] {
    const raw = localStorage.getItem(STORAGE_KEYS.FEEDBACK);
    return raw ? JSON.parse(raw) : [];
  }

  static saveFeedback(feedback: AppFeedback): void {
    const list = this.getFeedbackList();
    list.unshift(feedback);
    localStorage.setItem(STORAGE_KEYS.FEEDBACK, JSON.stringify(list));
  }

  static resetAllData(): void {
    localStorage.clear();
    location.reload();
  }

  static exportBackupJSON(): string {
    const data = {
      user: this.getCurrentUser(),
      assessments: this.getAssessments(),
      moods: this.getMoods(),
      habits: this.getHabits(),
      goals: this.getGoals(),
      badges: this.getBadges(),
      exported_at: new Date().toISOString(),
    };
    return JSON.stringify(data, null, 2);
  }

  static async generateProjectZIP(): Promise<Blob> {
    const zip = new JSZip();
    zip.file('backup_data.json', this.exportBackupJSON());
    zip.file(
      'README.txt',
      'MindSignal student wellness data export.\nPredictions were produced by the trained Random Forest (ml_service/).\n'
    );
    return await zip.generateAsync({ type: 'blob' });
  }
}
