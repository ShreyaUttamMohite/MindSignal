export type AcademicLevel = 'High School' | 'Undergraduate' | 'Graduate';
export type Gender = 'Male' | 'Female' | 'Other';
export type SocialPlatform =
  | 'Instagram'
  | 'TikTok'
  | 'Facebook'
  | 'LinkedIn'
  | 'YouTube'
  | 'Twitter'
  | 'Snapchat'
  | 'WhatsApp'
  | 'LINE'
  | 'KakaoTalk'
  | 'VKontakte'
  | 'WeChat';

export type PurposeOfUse = 'Networking' | 'Education' | 'Entertainment' | 'News';
export type StressLevel = 'Low' | 'Medium' | 'High' | 'Very High';
export type UserRole = 'STUDENT' | 'ADMIN' | 'student' | 'admin';
export type AccountStatus = 'ACTIVE' | 'INACTIVE';

export interface StudentInput {
  age: number;
  gender: Gender;
  country: string;
  academic_level: AcademicLevel;
  most_used_platform: SocialPlatform;
  purpose_of_use: PurposeOfUse;
  avg_daily_usage_hours: number;
  daily_unlocks: number;
  study_hours: number;
  physical_activity_hours: number;
  sleep_hours_per_night: number;
  stress_level: StressLevel;
}

export interface SHAPContribution {
  feature: string;
  label: string;
  value: string | number;
  impact: number; // positive or negative point delta
  direction: 'positive' | 'negative';
  description: string;
}

export interface PredictionUncertainty {
  low: number;
  high: number;
  level: number; // e.g. 0.9
  halfwidth: number;
  tree_std: number;
}

export interface RecommendationDetail {
  feature: string;
  label: string;
  current_value: number | string;
  suggested_value: number | string;
  predicted_score_after: number;
  expected_gain: number;
  text: string;
}

/** Response of the trained Random Forest (FastAPI) via Express /api/predict */
export interface PredictionResult {
  predicted_score: number;
  category: 'Needs Care' | 'Moderate / Balanced' | 'Healthy / Resilient';
  band_color: string;
  summary_text: string;
  model_version: string;
  uncertainty: PredictionUncertainty;
  is_out_of_distribution: boolean;
  reliability_note: string;
  /** Real SHAP values from the Random Forest (empty when explain=false) */
  shap_contributions: SHAPContribution[];
  /** SHAP expected value: average model prediction over the training data */
  base_value: number | null;
  recommendations: string[];
  recommendation_details: RecommendationDetail[];
}

export interface AssessmentRecord extends StudentInput {
  id: string;
  userId?: string;
  student_id: string;
  student_name: string;
  timestamp: string;
  prediction: PredictionResult;
  notes?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  academic_level: AcademicLevel;
  country: string;
  gender: Gender;
  age: number;
  avatar_initials: string;
  wellness_goal: string;
  consent_research: boolean;
  consent_journal_sharing: boolean;
  notifications_enabled: boolean;
  reminder_time: string;
  data_retention_days: number;
  status?: AccountStatus;
}

export interface DailyMoodEntry {
  id: string;
  date: string;
  mood: 'Great' | 'Good' | 'Neutral' | 'Low' | 'Anxious';
  energy_score: number; // 1-5
  focus_score: number; // 1-5
  tags: string[];
  reflection: string;
  createdAt?: string;
}

export interface HabitItem {
  id: string;
  title: string;
  category: 'sleep' | 'screen' | 'activity' | 'study' | 'mindfulness';
  target_frequency: string;
  completed_today: boolean;
  streak_days: number;
  best_streak: number;
  lastCompletedDate?: string | null;
}

export interface GoalItem {
  id: string;
  title: string;
  metric: string;
  current_val: number;
  target_val: number;
  unit: string;
  deadline: string;
  completed: boolean;
}

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked_at?: string;
  is_unlocked: boolean;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actor_name: string;
  actor_role: string;
  action_type: string;
  details: string;
  ip_address: string;
}

export interface TestResultItem {
  id: string;
  suite: string;
  test_name: string;
  passed: boolean;
  duration_ms: number;
  details: string;
}

export interface RegressionMetrics {
  r2: number;
  mae: number;
  rmse: number;
}

/** Real metrics produced by ml_service/train.py (GET /api/model/info) */
export interface ModelInfo {
  model_version: string;
  algorithm: string;
  trained_at: string;
  sklearn_version: string;
  random_state: number;
  split: { train_rows: number; test_rows: number; test_size: number };
  hyperparameters: Record<string, unknown>;
  tuning: { method: string; n_iter: number; cv_folds: number; scoring: string; cv_r2_mean: number; cv_r2_std: number };
  test_metrics: RegressionMetrics;
  train_metrics: RegressionMetrics;
  baselines_on_test: { mean_predictor: RegressionMetrics; linear_regression: RegressionMetrics };
  error_band: { level: number; halfwidth: number; observed_test_coverage: number; method: string };
  permutation_importance_test: { feature: string; importance_mean: number; importance_std: number }[];
  data_validation: DataValidation;
}

export interface DataValidation {
  file: string;
  rows_raw: number;
  rows_clean: number;
  missing_cells: number;
  rows_dropped_missing: number;
  rows_dropped_duplicate: number;
  rows_dropped_invalid: number;
  issues: string[];
  columns: string[];
  target: string;
}

export interface DatasetSummary {
  total_records: number;
  target: { name: string; mean: number; median: number; std: number; min: number; max: number };
  countries_distinct: number;
  top_countries: Record<string, number>;
  platform_counts: Record<string, number>;
  stress_distribution: Record<string, number>;
  academic_distribution: Record<string, number>;
  gender_distribution: Record<string, number>;
  correlations_with_target: { feature: string; r: number; p_value: number }[];
}

export interface DatasetSummaryResponse {
  validation: DataValidation;
  summary: DatasetSummary;
}

export interface AppFeedback {
  id: string;
  user_name: string;
  role: string;
  rating: number; // 1-5
  category: string;
  feedback_text: string;
  submitted_at: string;
}

export type ActiveDashboard =
  | 'home'
  | 'personal'
  | 'analytics'
  | 'habits'
  | 'insights'
  | 'reports'
  | 'admin';

export interface AdminOverviewStats {
  totalStudents: number;
  activeStudents: number;
  totalAssessments: number;
  assessmentsThisWeek: number;
  averageScore: number;
  categoryDistribution: {
    healthy: number;
    moderate: number;
    needsCare: number;
  };
}

export interface AdminStudentRow {
  id: string;
  name: string;
  email: string;
  status: AccountStatus;
  role: string;
  createdAt: string;
  age?: number;
  gender?: string;
  country?: string;
  academicLevel?: string;
  consentResearch?: boolean;
  assessmentCount: number;
  latestScore: number | null;
  latestCategory: string | null;
  latestAssessmentDate: string | null;
}

export interface CohortGroupItem {
  category: string;
  name: string;
  count: number;
  averageScore: number;
  isSuppressed: boolean; // True if count < 5 (Privacy guarantee)
}

export interface AtRiskStudentItem {
  id: string;
  name: string;
  email: string;
  academicLevel: string;
  country: string;
  latestScore: number;
  assessmentDate: string;
  consentResearch: boolean;
}

export interface AdminStudentDetail {
  student: {
    id: string;
    name: string;
    email: string;
    status: AccountStatus;
    age?: number;
    gender?: string;
    country?: string;
    academicLevel?: string;
    consentResearch: boolean;
    createdAt: string;
  };
  assessments: {
    id: string;
    timestamp: string;
    platform: string;
    purpose: string;
    screenHours: number;
    unlocks: number;
    studyHours: number;
    activityHours: number;
    sleepHours: number;
    stress: string;
    score: number;
    category: string;
  }[];
  consentWithheld: boolean;
}
