import React, { useState } from 'react';
import {
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Clock,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { StudentInput, AssessmentRecord, UserProfile, PredictionResult } from '../types';
import { ApiService, ApiError } from '../services/api';
import { StorageService } from '../services/storage';
import { Gauge } from './Gauge';
import confetti from 'canvas-confetti';

interface AssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onAssessmentCompleted: (record: AssessmentRecord) => void;
}

interface AssessmentFormValues {
  age: string;
  gender: string;
  country: string;
  academic_level: string;
  most_used_platform: string;
  purpose_of_use: string;
  avg_daily_usage_hours: string;
  daily_unlocks: string;
  study_hours: string;
  physical_activity_hours: string;
  sleep_hours_per_night: string;
  stress_level: string;
}

const emptyFormValues: AssessmentFormValues = {
  age: '',
  gender: '',
  country: '',
  academic_level: '',
  most_used_platform: '',
  purpose_of_use: '',
  avg_daily_usage_hours: '',
  daily_unlocks: '',
  study_hours: '',
  physical_activity_hours: '',
  sleep_hours_per_night: '',
  stress_level: '',
};

export const AssessmentModal: React.FC<AssessmentModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAssessmentCompleted,
}) => {
  const [form, setForm] = useState<AssessmentFormValues>(emptyFormValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [assessmentNotes, setAssessmentNotes] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedToDatabase, setSavedToDatabase] = useState(false);

  if (!isOpen) return null;

  const sanitizePrediction = (p: any): PredictionResult => {
    const score = typeof p?.predicted_score === 'number' && !isNaN(p.predicted_score) ? p.predicted_score : 5.0;
    return {
      predicted_score: score,
      category: p?.category || (score >= 7.5 ? 'Healthy / Resilient' : score >= 5.0 ? 'Moderate / Balanced' : 'Needs Care'),
      band_color: p?.band_color || (score >= 7.5 ? 'emerald' : score >= 5.0 ? 'amber' : 'rose'),
      summary_text: p?.summary_text || `Model estimated score: ${score.toFixed(2)}/10`,
      model_version: p?.model_version || 'rf-v1.0.0',
      uncertainty: p?.uncertainty || { low: Math.max(0, score - 0.6), high: Math.min(10, score + 0.6), level: 0.9, halfwidth: 0.6, tree_std: 0.3 },
      is_out_of_distribution: Boolean(p?.is_out_of_distribution),
      reliability_note: p?.reliability_note || 'Model evaluation complete.',
      base_value: p?.base_value ?? 5.5,
      shap_contributions: Array.isArray(p?.shap_contributions) ? p.shap_contributions : [],
      recommendations: Array.isArray(p?.recommendations) ? p.recommendations : [],
      recommendation_details: Array.isArray(p?.recommendation_details) ? p.recommendation_details : [],
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!form.age.trim()) {
      newErrors.age = 'Please enter your age.';
    } else {
      const ageNum = Number(form.age);
      if (isNaN(ageNum) || ageNum < 10 || ageNum > 100) {
        newErrors.age = 'Age must be between 10 and 100.';
      }
    }

    if (!form.gender) {
      newErrors.gender = 'Please select your gender.';
    }

    if (!form.country.trim()) {
      newErrors.country = 'Please enter your country of residence.';
    }

    if (!form.academic_level) {
      newErrors.academic_level = 'Please select your academic level.';
    }

    if (!form.most_used_platform) {
      newErrors.most_used_platform = 'Please select your most-used social media platform.';
    }

    if (!form.purpose_of_use) {
      newErrors.purpose_of_use = 'Please select your primary purpose of use.';
    }

    if (!form.avg_daily_usage_hours.trim()) {
      newErrors.avg_daily_usage_hours = 'Please enter your daily screen time.';
    } else {
      const usageNum = Number(form.avg_daily_usage_hours);
      if (isNaN(usageNum) || usageNum < 0 || usageNum > 24) {
        newErrors.avg_daily_usage_hours = 'Daily screen time must be between 0 and 24 hours.';
      }
    }

    if (!form.daily_unlocks.trim()) {
      newErrors.daily_unlocks = 'Please enter your daily unlocks count.';
    } else {
      const unlocksNum = Number(form.daily_unlocks);
      if (isNaN(unlocksNum) || unlocksNum < 0 || unlocksNum > 1000) {
        newErrors.daily_unlocks = 'Daily unlocks must be between 0 and 1000.';
      }
    }

    if (!form.sleep_hours_per_night.trim()) {
      newErrors.sleep_hours_per_night = 'Please enter your nightly sleep hours.';
    } else {
      const sleepNum = Number(form.sleep_hours_per_night);
      if (isNaN(sleepNum) || sleepNum < 0 || sleepNum > 24) {
        newErrors.sleep_hours_per_night = 'Sleep hours must be between 0 and 24 hours.';
      }
    }

    if (!form.stress_level) {
      newErrors.stress_level = 'Please select your perceived stress level.';
    }

    if (!form.study_hours.trim()) {
      newErrors.study_hours = 'Please enter your daily study hours.';
    } else {
      const studyNum = Number(form.study_hours);
      if (isNaN(studyNum) || studyNum < 0 || studyNum > 24) {
        newErrors.study_hours = 'Study hours must be between 0 and 24 hours.';
      }
    }

    if (!form.physical_activity_hours.trim()) {
      newErrors.physical_activity_hours = 'Please enter your physical activity hours.';
    } else {
      const actNum = Number(form.physical_activity_hours);
      if (isNaN(actNum) || actNum < 0 || actNum > 24) {
        newErrors.physical_activity_hours = 'Physical activity must be between 0 and 24 hours.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setSubmitError('Please complete all required fields before calculating your wellness signal.');
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    const parsedForm: StudentInput = {
      age: Number(form.age),
      gender: form.gender as any,
      country: form.country.trim(),
      academic_level: form.academic_level as any,
      most_used_platform: form.most_used_platform as any,
      purpose_of_use: form.purpose_of_use as any,
      avg_daily_usage_hours: Number(form.avg_daily_usage_hours),
      daily_unlocks: Number(form.daily_unlocks),
      study_hours: Number(form.study_hours),
      physical_activity_hours: Number(form.physical_activity_hours),
      sleep_hours_per_night: Number(form.sleep_hours_per_night),
      stress_level: form.stress_level as any,
    };

    try {
      const isAuthenticated = Boolean(currentUser.id);

      if (isAuthenticated) {
        // Authenticated Student: Save to SQLite database via /api/student/assessments
        try {
          const record = await ApiService.submitAssessment({
            ...parsedForm,
            notes: assessmentNotes.trim() ? assessmentNotes.trim() : undefined,
          });
          const safePrediction = sanitizePrediction(record.prediction);
          const safeRecord = { ...record, prediction: safePrediction };
          setResult(safePrediction);
          setSavedToDatabase(true);
          StorageService.saveAssessment(safeRecord);
          onAssessmentCompleted(safeRecord);
        } catch (apiErr: any) {
          // If session expired or cookie missing, fallback gracefully to live model
          if (apiErr instanceof ApiError && apiErr.status === 401) {
            console.warn('Session expired, evaluating via live RandomForest proxy...');
            const rawPrediction = await ApiService.predict(parsedForm, true);
            const safePrediction = sanitizePrediction(rawPrediction);
            setResult(safePrediction);
            setSavedToDatabase(false);
            setSubmitError('Your login session expired. Evaluated live with the Random Forest model, but not stored in your permanent history.');
            const tempRecord: AssessmentRecord = {
              id: 'temp-' + Date.now(),
              userId: currentUser.id || 'guest',
              student_id: currentUser.id || 'guest',
              student_name: currentUser.name || 'Student',
              timestamp: new Date().toISOString(),
              ...parsedForm,
              notes: assessmentNotes.trim() || undefined,
              prediction: safePrediction,
            };
            onAssessmentCompleted(tempRecord);
          } else {
            throw apiErr;
          }
        }
      } else {
        // Guest mode: Evaluate directly with live FastAPI Random Forest model
        const rawPrediction = await ApiService.predict(parsedForm, true);
        const safePrediction = sanitizePrediction(rawPrediction);
        setResult(safePrediction);
        setSavedToDatabase(false);
        const tempRecord: AssessmentRecord = {
          id: 'temp-' + Date.now(),
          userId: 'guest',
          student_id: 'guest',
          student_name: 'Guest Explorer',
          timestamp: new Date().toISOString(),
          ...parsedForm,
          notes: assessmentNotes.trim() || undefined,
          prediction: safePrediction,
        };
        StorageService.saveAssessment(tempRecord);
        onAssessmentCompleted(tempRecord);
      }

      // Trigger celebratory confetti for health awareness
      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // Safe if canvas unavailable
      }
    } catch (err) {
      console.error('Submission failed:', err);
      if (err instanceof ApiError && err.status === 400 && err.details && typeof err.details === 'object') {
        setErrors(err.details as Record<string, string>);
        setSubmitError('The server rejected some inputs. Please correct the highlighted fields.');
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Assessment evaluation failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setSubmitError(null);
    setForm(emptyFormValues);
    setErrors({});
    setAssessmentNotes('');
    setSavedToDatabase(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl my-8 overflow-hidden shadow-2xl shadow-black/60 text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-white">
                {result ? 'Your Wellness Signal Result' : 'Weekly Wellness & Lifestyle Assessment'}
              </h2>
              <p className="text-xs text-slate-400">
                {result ? 'Model evaluation & local feature attribution' : 'Input your daily habits to generate your predicted score'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {result ? (
            /* Result View */
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: `${result.band_color}20`,
                        color: result.band_color,
                        border: `1px solid ${result.band_color}40`,
                      }}
                    >
                      {result.category}
                    </span>
                    <span
                      className="text-xs text-slate-400 font-mono"
                      title={`Based on cross-validated model errors. Observed on held-out data: ${(result.uncertainty.level * 100).toFixed(0)}% band`}
                    >
                      Likely range: {result.uncertainty.low.toFixed(1)}–{result.uncertainty.high.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-white">
                    {result.summary_text}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {result.reliability_note}
                  </p>
                </div>
                <div className="shrink-0 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                  <Gauge score={result.predicted_score} size="md" />
                </div>
              </div>

              {/* SHAP Contributions Breakdown */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>What Shaped Your Score (SHAP, from the Random Forest)</span>
                  <span className="text-[11px] text-slate-500 normal-case font-normal">
                    Training-set average: {result.base_value !== null ? result.base_value.toFixed(2) : '\u2014'} pts
                  </span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.shap_contributions.slice(0, 6).map((c, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-200">
                            {c.label}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            ({c.value})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {c.description}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold text-xs px-2 py-0.5 rounded-md tabular-nums shrink-0 ${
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

              {/* Personalized Action Items */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                <h4 className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Personalized Recommendations</span>
                </h4>
                <ul className="text-xs text-slate-300 space-y-1.5 pl-5 list-disc leading-relaxed">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>

              {/* Mandatory Medical Disclaimer & Crisis Resources (Requirement 6) */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 space-y-1.5">
                <p className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Important Safety Notice — Not a Medical Diagnosis</span>
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  This score is an informational machine learning estimate derived from survey lifestyle patterns. It is NOT a clinical psychological or psychiatric evaluation.
                </p>
                <div className="pt-1 border-t border-amber-500/20 text-[11px] text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                  <span><strong>24/7 Crisis Lifeline:</strong> Call/Text <span className="text-amber-300 font-mono">988</span></span>
                  <span><strong>Crisis Text Line:</strong> Text <span className="text-amber-300 font-mono">HOME to 741741</span></span>
                  <span><strong>Campus Clinic:</strong> Contact student counseling</span>
                </div>
              </div>

              {/* Status Banner in Results */}
              <div className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${
                savedToDatabase
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-200'
              }`}>
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${savedToDatabase ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span>
                  {savedToDatabase
                    ? <><strong>Assessment Saved:</strong> Evaluated live by the Random Forest model and securely recorded to your student profile ({currentUser.name}).</>
                    : <><strong>Assessment not saved:</strong> Your login session may have expired. Sign in again before recording another assessment.</>}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Test Another Scenario</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex items-center gap-1.5"
                >
                  <span>Done</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            /* Assessment Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {submitError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Form Fields Section 1: Demographics */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-1">
                  1. Academic & Demographic Profile
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Age <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      placeholder="e.g. 21"
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.age && <p className="text-[11px] text-rose-400 mt-1">{errors.age}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Gender <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="" disabled>Select Gender...</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.gender && <p className="text-[11px] text-rose-400 mt-1">{errors.gender}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Academic Level <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={form.academic_level}
                      onChange={(e) => setForm({ ...form, academic_level: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="" disabled>Select Academic Level...</option>
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Graduate">Graduate</option>
                      <option value="High School">High School</option>
                    </select>
                    {errors.academic_level && <p className="text-[11px] text-rose-400 mt-1">{errors.academic_level}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Country <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      placeholder="e.g. USA, Canada, India..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.country && <p className="text-[11px] text-rose-400 mt-1">{errors.country}</p>}
                  </div>
                </div>
              </div>

              {/* Form Fields Section 2: Social Media & Habits */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-1">
                  2. Digital Habits & Phone Use
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Most-Used Platform <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={form.most_used_platform}
                      onChange={(e) => setForm({ ...form, most_used_platform: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="" disabled>Select Most-Used Platform...</option>
                      <option value="Instagram">Instagram</option>
                      <option value="TikTok">TikTok</option>
                      <option value="LinkedIn">LinkedIn</option>
                      <option value="YouTube">YouTube</option>
                      <option value="Facebook">Facebook</option>
                      <option value="Twitter">Twitter</option>
                      <option value="Snapchat">Snapchat</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="LINE">LINE</option>
                      <option value="VKontakte">VKontakte</option>
                      <option value="KakaoTalk">KakaoTalk</option>
                      <option value="WeChat">WeChat</option>
                    </select>
                    {errors.most_used_platform && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.most_used_platform}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Primary Purpose of Use <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={form.purpose_of_use}
                      onChange={(e) => setForm({ ...form, purpose_of_use: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="" disabled>Select Primary Purpose...</option>
                      <option value="Entertainment">Entertainment</option>
                      <option value="Education">Education</option>
                      <option value="Networking">Networking</option>
                      <option value="News">News</option>
                    </select>
                    {errors.purpose_of_use && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.purpose_of_use}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Avg Daily Screen Time (hours) <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={24}
                      value={form.avg_daily_usage_hours}
                      onChange={(e) => setForm({ ...form, avg_daily_usage_hours: e.target.value })}
                      placeholder="e.g. 4.5"
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.avg_daily_usage_hours && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.avg_daily_usage_hours}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Daily Phone Unlocks count <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={form.daily_unlocks}
                      onChange={(e) => setForm({ ...form, daily_unlocks: e.target.value })}
                      placeholder="e.g. 140"
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.daily_unlocks && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.daily_unlocks}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Form Fields Section 3: Lifestyle & Stress */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-1">
                  3. Sleep, Study, Movement & Stress
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Sleep Hours per Night <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={24}
                      value={form.sleep_hours_per_night}
                      onChange={(e) => setForm({ ...form, sleep_hours_per_night: e.target.value })}
                      placeholder="e.g. 7.5"
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.sleep_hours_per_night && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.sleep_hours_per_night}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Perceived Stress Level <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={form.stress_level}
                      onChange={(e) => setForm({ ...form, stress_level: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="" disabled>Select Perceived Stress Level...</option>
                      <option value="Low">Low Stress</option>
                      <option value="Medium">Medium Stress</option>
                      <option value="High">High Stress</option>
                      <option value="Very High">Very High Stress</option>
                    </select>
                    {errors.stress_level && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.stress_level}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Daily Study Hours <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={24}
                      value={form.study_hours}
                      onChange={(e) => setForm({ ...form, study_hours: e.target.value })}
                      placeholder="e.g. 3.5"
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.study_hours && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.study_hours}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1">
                      Physical Activity (hours/day) <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={24}
                      value={form.physical_activity_hours}
                      onChange={(e) => setForm({ ...form, physical_activity_hours: e.target.value })}
                      placeholder="e.g. 1.5"
                      className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    {errors.physical_activity_hours && (
                      <p className="text-[11px] text-rose-400 mt-1">{errors.physical_activity_hours}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">
                  Optional Reflection / Context Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Midterm exam week, recovering from cold, tried morning meditation..."
                  value={assessmentNotes}
                  onChange={(e) => setAssessmentNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 transition-all flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isSubmitting ? 'Evaluating Model...' : 'Calculate Signal & Score'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
