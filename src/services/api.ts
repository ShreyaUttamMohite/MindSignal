import {
  StudentInput,
  PredictionResult,
  TestResultItem,
  ModelInfo,
  DatasetSummaryResponse,
  UserProfile,
  AssessmentRecord,
  DailyMoodEntry,
  HabitItem,
  GoalItem,
  AuditLogItem,
  AdminOverviewStats,
  AdminStudentRow,
  CohortGroupItem,
  AtRiskStudentItem,
  AdminStudentDetail,
} from '../types';

const STUDENT_FIELDS: (keyof StudentInput)[] = [
  'age', 'gender', 'country', 'academic_level', 'most_used_platform', 'purpose_of_use',
  'avg_daily_usage_hours', 'daily_unlocks', 'study_hours', 'physical_activity_hours',
  'sleep_hours_per_night', 'stress_level',
];

export function toStudentInput(source: StudentInput): StudentInput {
  const out: Record<string, unknown> = {};
  for (const k of STUDENT_FIELDS) out[k] = source[k];
  return out as unknown as StudentInput;
}

const AUTH_TOKEN_KEY = 'mindsignal_auth_token';

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {}
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Identity comes ONLY from the signed session (cookie / Bearer JWT). The client never
  // sends a self-asserted user id, so one user can never act as another.
  const token = getStoredAuthToken();
  const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  let resp: Response;
  try {
    resp = await fetch(path, {
      ...init,
      headers: {
        ...authHeaders,
        ...(init?.headers || {}),
      },
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the MindSignal server. Is the application running?');
  }

  let data: any = null;
  try {
    data = await resp.json();
  } catch {
    /* non-JSON response */
  }

  if (!resp.ok) {
    throw new ApiError(resp.status, data?.error || `Request failed (${resp.status})`, data?.details);
  }
  return data as T;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export class ApiService {
  // -------------------------------------------------------------------------
  // Auth API
  // -------------------------------------------------------------------------
  static async login(credentials: { email: string; password: string }): Promise<{ user: UserProfile; token?: string }> {
    const data = await request<{ user: UserProfile; token?: string }>('/api/auth/login', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(credentials),
    });
    if (data.token) setStoredAuthToken(data.token);
    return data;
  }

  static async studentSignup(payload: {
    name: string;
    email: string;
    password: string;
    consentResearch?: boolean;
  }): Promise<{ user: UserProfile; token?: string }> {
    const data = await request<{ user: UserProfile; token?: string }>('/api/auth/student-signup', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    });
    if (data.token) setStoredAuthToken(data.token);
    return data;
  }

  static async adminSignup(payload: {
    name: string;
    email: string;
    password: string;
    adminSignupCode?: string;
  }): Promise<{ user: UserProfile; token?: string }> {
    const data = await request<{ user: UserProfile; token?: string }>('/api/auth/admin-signup', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    });
    if (data.token) setStoredAuthToken(data.token);
    return data;
  }

  static async logout(): Promise<{ message: string }> {
    setStoredAuthToken(null);
    return request<{ message: string }>('/api/auth/logout', { method: 'POST' });
  }

  static async getCurrentUser(): Promise<UserProfile | null> {
    try {
      const data = await request<{ user: UserProfile }>('/api/auth/me');
      return data.user;
    } catch {
      return null;
    }
  }

  static async deleteAccount(): Promise<{ message: string }> {
    setStoredAuthToken(null);
    return request<{ message: string }>('/api/auth/me', { method: 'DELETE' });
  }

  // -------------------------------------------------------------------------
  // Student Data (SQLite via Express)
  // -------------------------------------------------------------------------
  static async getStudentAssessments(): Promise<AssessmentRecord[]> {
    const data = await request<{ assessments: AssessmentRecord[] }>('/api/student/assessments');
    return data.assessments;
  }

  static async submitAssessment(input: StudentInput & { notes?: string }): Promise<AssessmentRecord> {
    const data = await request<{ assessment: AssessmentRecord }>('/api/student/assessments', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(input),
    });
    return data.assessment;
  }

  static async getStudentMoods(): Promise<DailyMoodEntry[]> {
    const data = await request<{ moods: DailyMoodEntry[] }>('/api/student/moods');
    return data.moods;
  }

  static async saveMood(entry: {
    date: string;
    mood: string;
    energyScore: number;
    focusScore: number;
    tags: string[];
    reflection: string;
  }): Promise<DailyMoodEntry> {
    const data = await request<{ mood: DailyMoodEntry }>('/api/student/moods', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(entry),
    });
    return data.mood;
  }

  static async getStudentHabits(): Promise<HabitItem[]> {
    const data = await request<{ habits: HabitItem[] }>('/api/student/habits');
    return data.habits;
  }

  static async createHabit(habit: { title: string; category: string; targetFrequency: string }): Promise<HabitItem> {
    const data = await request<{ habit: HabitItem }>('/api/student/habits', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(habit),
    });
    return data.habit;
  }

  static async toggleHabit(id: string): Promise<HabitItem> {
    const data = await request<{ habit: HabitItem }>(`/api/student/habits/${id}/toggle`, {
      method: 'PATCH',
    });
    return data.habit;
  }

  static async getStudentGoals(): Promise<GoalItem[]> {
    const data = await request<{ goals: GoalItem[] }>('/api/student/goals');
    return data.goals;
  }

  static async createGoal(goal: { title: string; metric: string; currentVal: number; targetVal: number; unit: string; deadline: string }): Promise<GoalItem> {
    const data = await request<{ goal: GoalItem }>('/api/student/goals', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(goal),
    });
    return data.goal;
  }

  static async exportStudentData(): Promise<Blob> {
    const token = getStoredAuthToken();
    const resp = await fetch('/api/student/export', {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!resp.ok) throw new ApiError(resp.status, 'Failed to download data export');
    return resp.blob();
  }

  // -------------------------------------------------------------------------
  // Admin Data (Aggregate & Protected)
  // -------------------------------------------------------------------------
  static async getAdminOverview(): Promise<AdminOverviewStats> {
    return request<AdminOverviewStats>('/api/admin/overview');
  }

  static async getAdminStudents(query = ''): Promise<AdminStudentRow[]> {
    const data = await request<{ students: AdminStudentRow[] }>(`/api/admin/students?q=${encodeURIComponent(query)}`);
    return data.students;
  }

  static async getAdminStudentDetail(id: string): Promise<AdminStudentDetail> {
    return request<AdminStudentDetail>(`/api/admin/students/${id}`);
  }

  static async toggleStudentStatus(id: string): Promise<{ id: string; status: 'ACTIVE' | 'INACTIVE' }> {
    return request<{ id: string; status: 'ACTIVE' | 'INACTIVE' }>(`/api/admin/students/${id}/status`, {
      method: 'PATCH',
    });
  }

  static async getCohortAnalytics(): Promise<{
    cohorts: {
      byAcademicLevel: CohortGroupItem[];
      byPlatform: CohortGroupItem[];
      byCountry: CohortGroupItem[];
    };
    privacyRule: string;
  }> {
    return request('/api/admin/cohort-analytics');
  }

  static async getAtRiskStudents(): Promise<{ atRiskStudents: AtRiskStudentItem[]; disclaimer: string }> {
    return request('/api/admin/at-risk');
  }

  static async getAdminAuditLogs(): Promise<AuditLogItem[]> {
    const data = await request<{ logs: AuditLogItem[] }>('/api/admin/audit-logs');
    return data.logs || [];
  }

  static async clearAdminAuditLogs(): Promise<{ message: string }> {
    return request('/api/admin/audit-logs/clear', { method: 'POST' });
  }

  // -------------------------------------------------------------------------
  // ML Service & Live What-If
  // -------------------------------------------------------------------------
  static predict(input: StudentInput, explain = true): Promise<PredictionResult> {
    return request<PredictionResult>(`/api/predict?explain=${explain}`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(toStudentInput(input)),
    });
  }

  static getModelInfo(): Promise<ModelInfo> {
    return request<ModelInfo>('/api/model/info');
  }

  static getDatasetSummary(): Promise<DatasetSummaryResponse> {
    return request<DatasetSummaryResponse>('/api/dataset/summary');
  }

  static async sendChatMessage(prompt: string, history: { role: string; content: string }[]): Promise<string> {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ prompt, history }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.reply) return data.reply;
      }
    } catch {}

    return `Thank you for checking in. Based on collegiate behavioral health research, stabilizing circadian rhythm (7.5-8.5h sleep), managing screen exposure after 9 PM, and scheduling daily physical movement are the highest-impact factors.

*(Reminder: MindSignal provides evidence-based educational insights and is not a clinical medical diagnosis. Free confidential crisis support is available 24/7: Call/text 988).*`;
  }

  // -------------------------------------------------------------------------
  // Automated Test Suite Runner
  // -------------------------------------------------------------------------
  static async runAutomatedTests(): Promise<TestResultItem[]> {
    try {
      const data = await request<{ tests: any[] }>('/api/tests/run', { method: 'POST' });
      return data.tests.map((t, idx) => ({
        id: `test-${idx + 1}`,
        suite: t.suite,
        test_name: t.test_name,
        passed: t.passed,
        duration_ms: t.duration_ms,
        details: t.details,
      }));
    } catch (e: any) {
      return [
        {
          id: 'test-err',
          suite: 'Test Runner',
          test_name: 'Server Test Suite Connection',
          passed: false,
          duration_ms: 0,
          details: e.message || 'Could not run automated test suite.',
        },
      ];
    }
  }
}