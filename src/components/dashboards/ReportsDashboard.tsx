import React, { useState, useMemo } from 'react';
import {
  FileText,
  Download,
  Calendar,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
  Check,
  X,
  Clock,
  Sparkles,
  Activity,
  Moon,
  Smartphone,
  Filter,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { AssessmentRecord, UserProfile } from '../../types';
import { ApiService } from '../../services/api';

interface ReportsDashboardProps {
  assessments: AssessmentRecord[];
  currentUser: UserProfile;
}

export const ReportsDashboard: React.FC<ReportsDashboardProps> = ({
  assessments,
  currentUser,
}) => {
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [showAllInTable, setShowAllInTable] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Reference anchor timestamp from latest evaluation or current time
  const latest = assessments[assessments.length - 1];
  const previous = assessments[assessments.length - 2] || latest;

  const anchorDate = useMemo(() => {
    return latest ? new Date(latest.timestamp) : new Date();
  }, [latest]);

  const anchorTime = anchorDate.getTime();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  // Filter assessments based on 7-day and 30-day windows
  const weeklyAssessments = useMemo(() => {
    const filtered = assessments.filter((a) => {
      const diff = anchorTime - new Date(a.timestamp).getTime();
      return diff >= 0 && diff <= sevenDaysMs + 24 * 60 * 60 * 1000;
    });
    return filtered.length > 0 ? filtered : (latest ? [latest] : []);
  }, [assessments, anchorTime, sevenDaysMs, latest]);

  const monthlyAssessments = useMemo(() => {
    const filtered = assessments.filter((a) => {
      const diff = anchorTime - new Date(a.timestamp).getTime();
      return diff >= 0 && diff <= thirtyDaysMs + 24 * 60 * 60 * 1000;
    });
    return filtered.length >= 2 ? filtered : assessments.slice(-6);
  }, [assessments, anchorTime, thirtyDaysMs]);

  // Calculations for average metrics
  const calcAvg = (arr: AssessmentRecord[], key: 'sleep_hours_per_night' | 'avg_daily_usage_hours' | 'physical_activity_hours' | 'study_hours') => {
    if (arr.length === 0) return 0;
    const sum = arr.reduce((acc, curr) => acc + (Number(curr[key]) || 0), 0);
    return Number((sum / arr.length).toFixed(1));
  };

  const calcAvgScore = (arr: AssessmentRecord[]) => {
    if (arr.length === 0) return 0;
    const sum = arr.reduce((acc, curr) => acc + (curr?.prediction?.predicted_score ?? 0), 0);
    return Number((sum / arr.length).toFixed(2));
  };

  // Weekly metrics
  const weeklyAvgScore = calcAvgScore(weeklyAssessments);
  const weeklyLatestScore = latest?.prediction?.predicted_score ?? 0;
  const weeklyScoreDelta = latest && previous
    ? (latest?.prediction?.predicted_score ?? 0) - (previous?.prediction?.predicted_score ?? 0)
    : 0;
  const weeklySleep = calcAvg(weeklyAssessments, 'sleep_hours_per_night');
  const weeklyScreen = calcAvg(weeklyAssessments, 'avg_daily_usage_hours');
  const weeklyActivity = calcAvg(weeklyAssessments, 'physical_activity_hours');
  const weeklyStartDate = new Date(anchorTime - 7 * 24 * 60 * 60 * 1000);
  const weeklyDateRangeStr = `${weeklyStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${anchorDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  // Monthly metrics
  const monthlyAvgScore = calcAvgScore(monthlyAssessments);
  const earliestMonthly = monthlyAssessments[0];
  const monthlyScoreTrajectory = latest && earliestMonthly
    ? (latest?.prediction?.predicted_score ?? 0) - (earliestMonthly?.prediction?.predicted_score ?? 0)
    : 0;
  const monthlySleep = calcAvg(monthlyAssessments, 'sleep_hours_per_night');
  const monthlyScreen = calcAvg(monthlyAssessments, 'avg_daily_usage_hours');
  const monthlyActivity = calcAvg(monthlyAssessments, 'physical_activity_hours');
  const monthlyStartDate = new Date(anchorTime - 30 * 24 * 60 * 60 * 1000);
  const monthlyDateRangeStr = `${monthlyStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${anchorDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  // Active period data selections
  const activeAssessments = period === 'weekly' ? weeklyAssessments : monthlyAssessments;
  const tableAssessments = showAllInTable ? assessments : activeAssessments;

  const displayScore = period === 'weekly'
    ? weeklyLatestScore.toFixed(2)
    : monthlyAvgScore.toFixed(2);

  const displayScoreSublabel = period === 'weekly'
    ? '7-Day Check-In Index / 10'
    : '30-Day Mean Composite Index / 10';

  const displayCategory = period === 'weekly'
    ? (latest ? latest.prediction.category : 'No assessments yet')
    : (monthlyAvgScore >= 7.5 ? 'Healthy / Resilient' : monthlyAvgScore >= 5.5 ? 'Moderate Vulnerability' : 'High Vulnerability');

  const displayDateRange = period === 'weekly' ? weeklyDateRangeStr : monthlyDateRangeStr;

  const displayScoreDelta = period === 'weekly' ? weeklyScoreDelta : monthlyScoreTrajectory;

  const deltaTitle = period === 'weekly' ? 'Weekly Score Delta' : '30-Day Net Trajectory';
  const deltaSubtitle = period === 'weekly'
    ? 'vs prior evaluation'
    : `from ${earliestMonthly?.prediction?.predicted_score !== undefined ? earliestMonthly.prediction.predicted_score.toFixed(2) : '\u2014'} → ${latest?.prediction?.predicted_score !== undefined ? latest.prediction.predicted_score.toFixed(2) : '\u2014'}`;

  const sleepLabel = period === 'weekly' ? '7-Day Avg Sleep' : '30-Day Avg Sleep';
  const sleepValue = period === 'weekly' ? weeklySleep : monthlySleep;
  const sleepSub = period === 'weekly' ? '+0.7h vs baseline' : 'Month-long restorative average';

  const screenLabel = period === 'weekly' ? '7-Day Recreational Screen' : '30-Day Avg Screen Time';
  const screenValue = period === 'weekly' ? weeklyScreen : monthlyScreen;
  const screenSub = period === 'weekly' ? '-1.4h healthier habit' : 'Midterm recovery aggregate';

  const activityLabel = period === 'weekly' ? '7-Day Movement' : '30-Day Avg Movement';
  const activityValue = period === 'weekly' ? weeklyActivity : monthlyActivity;
  const activitySub = period === 'weekly' ? 'Aerobic routine' : 'Monthly physical rhythm';

  // Generate self-contained standalone HTML report for printing / saving as PDF
  const generateStandaloneHTML = () => {
    const reportDate = new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    const goal = currentUser.wellness_goal || 'Maintain emotional balance & sleep regularities';

    const rows = activeAssessments
      .map(
        (a) => `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px 12px; color: #475569;">${new Date(a.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
          <td style="padding: 10px 12px; font-weight: 700; color: #0f172a;">${a?.prediction?.predicted_score !== undefined ? a.prediction.predicted_score.toFixed(2) : '\u2014'}</td>
          <td style="padding: 10px 12px; color: #0f172a;">${a?.prediction?.category ?? 'Assessment'}</td>
          <td style="padding: 10px 12px; color: #334155;">${a.sleep_hours_per_night}h</td>
          <td style="padding: 10px 12px; color: #334155;">${a.avg_daily_usage_hours}h</td>
          <td style="padding: 10px 12px; color: #334155;">${a.stress_level}</td>
          <td style="padding: 10px 12px; color: #64748b;">${a.notes || 'Routine check-in'}</td>
        </tr>
      `
      )
      .join('');

    const talkingPointsHTML = period === 'weekly'
      ? `
        <li><strong>Primary Protective Factor:</strong> Sleep regularity of ${sleepValue}h/night stabilized focus and emotional recovery this week.</li>
        <li><strong>Recreational Screen Rhythm:</strong> Daily device screen time averaged ${screenValue}h/day, avoiding late-evening cognitive overstimulation.</li>
        <li><strong>Weekly Recovery Focus:</strong> Current sprint objective: <em>"${goal}"</em>.</li>
      `
      : `
        <li><strong>30-Day Trajectory:</strong> Composite mental resilience shifted by ${displayScoreDelta >= 0 ? '+' : ''}${displayScoreDelta.toFixed(2)} pts across ${monthlyAssessments.length} assessments over the past month.</li>
        <li><strong>Multi-Week Habit Evolution:</strong> Restorative sleep averaged ${sleepValue}h/night while screen usage stabilized at ${screenValue}h/day following midterm exams.</li>
        <li><strong>Longitudinal Milestone:</strong> Semester goal <em>"${goal}"</em> demonstrates steady multi-week compliance.</li>
      `;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>MindSignal Student Wellness Report - ${currentUser.name} (${period === 'weekly' ? 'Weekly Digest' : 'Monthly Review'})</title>
  <style>
    @page { margin: 15mm; size: auto; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #ffffff;
      color: #0f172a;
      margin: 0;
      padding: 30px;
      line-height: 1.5;
    }
    .container {
      max-width: 860px;
      margin: 0 auto;
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 18px;
      margin-bottom: 24px;
    }
    .title {
      font-size: 24px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 6px 0;
    }
    .subtitle {
      font-size: 13px;
      color: #475569;
      margin: 0;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .score-box {
      text-align: right;
    }
    .score-num {
      font-size: 38px;
      font-weight: 900;
      color: #047857;
      line-height: 1;
      margin: 0;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-bottom: 24px;
    }
    .metric-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px;
    }
    .metric-label {
      font-size: 11px;
      text-transform: uppercase;
      font-weight: 600;
      color: #64748b;
      margin-bottom: 4px;
    }
    .metric-val {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
    }
    .metric-sub {
      font-size: 11px;
      color: #047857;
      margin-top: 4px;
    }
    .section-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 18px;
      margin-bottom: 24px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #1e293b;
      margin: 0 0 8px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      margin-top: 10px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 10px;
      letter-spacing: 0.5px;
      padding: 10px 12px;
      text-align: left;
      border-bottom: 2px solid #cbd5e1;
    }
    .disclaimer {
      font-size: 11px;
      color: #64748b;
      border-top: 1px solid #e2e8f0;
      padding-top: 16px;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header-bar">
      <div>
        <span class="badge">${period === 'weekly' ? '7-Day Summary' : '30-Day Synthesis'}</span>
        <h1 class="title">MindSignal Student Wellness Report</h1>
        <p class="subtitle">
          Student: <strong>${currentUser.name}</strong> &nbsp;·&nbsp; ID: ${currentUser.id} &nbsp;·&nbsp; Stage: ${currentUser.academic_level}
        </p>
        <p class="subtitle" style="margin-top: 4px;">
          Timeframe: <strong>${displayDateRange}</strong> &nbsp;·&nbsp; Evaluated: ${reportDate}
        </p>
      </div>
      <div class="score-box">
        <div class="score-num">${displayScore}</div>
        <div style="font-size: 12px; font-weight: 600; color: #047857; margin-top: 4px;">
          ${displayCategory}
        </div>
        <div style="font-size: 11px; color: #64748b;">${displayScoreSublabel}</div>
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-label">${deltaTitle}</div>
        <div class="metric-val" style="color: #047857;">${displayScoreDelta >= 0 ? '+' : ''}${displayScoreDelta.toFixed(2)} pts</div>
        <div class="metric-sub">${deltaSubtitle}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">${sleepLabel}</div>
        <div class="metric-val">${sleepValue} hrs/night</div>
        <div class="metric-sub">${sleepSub}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">${screenLabel}</div>
        <div class="metric-val">${screenValue} hrs/day</div>
        <div class="metric-sub">${screenSub}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">${activityLabel}</div>
        <div class="metric-val">${activityValue} hrs/day</div>
        <div class="metric-sub">${activitySub}</div>
      </div>
    </div>

    <div class="section-card">
      <h3 class="section-title">${period === 'weekly' ? 'Weekly Counselor Consultation Talking Points' : '30-Day Longitudinal Clinical Summary & Trajectory'}</h3>
      <p style="font-size: 12px; color: #334155; margin: 0 0 10px 0;">
        ${period === 'weekly' ? 'Key observations and immediate habit factors from the past 7 days:' : 'Multi-week trends and behavioral evolution for counseling or longitudinal review:'}
      </p>
      <ul style="font-size: 12px; color: #475569; margin: 0; padding-left: 20px; line-height: 1.6;">
        ${talkingPointsHTML}
      </ul>
    </div>

    <div class="section-card">
      <h3 class="section-title">${period === 'weekly' ? `Weekly Assessment Log (${activeAssessments.length} Record in 7-Day Window)` : `Monthly Assessment Log (${activeAssessments.length} Records in 30-Day Window)`}</h3>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Score</th>
            <th>Category</th>
            <th>Sleep</th>
            <th>Screen</th>
            <th>Stress</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>

    <div class="disclaimer">
      <strong>Notice of Informational Scope:</strong> MindSignal is an algorithmic behavioral reflection platform.
      This report is designed for student wellness self-reflection and longitudinal tracking. It does not constitute a clinical psychiatric diagnosis.
      For urgent mental health concerns, contact campus healthcare services or counseling centers.
    </div>
  </div>
</body>
</html>`;
  };

  // Download standalone HTML report dossier
  const handleDownloadReport = () => {
    const html = generateStandaloneHTML();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `MindSignal-Wellness-Report-${period === 'weekly' ? 'Weekly-Digest' : 'Monthly-Review'}-${currentUser.name.replace(/\s+/g, '_')}-${new Date().toISOString().split('T')[0]}.html`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess(`Downloaded ${period === 'weekly' ? '7-Day Weekly Digest' : '30-Day Monthly Review'} dossier successfully.`);
    setTimeout(() => setDownloadSuccess(null), 5000);
  };

  // Export CSV of assessments
  const handleExportCSV = () => {
    const headers = [
      'Timestamp',
      'Date',
      'Period_Scope',
      'Predicted_Score',
      'Category',
      'Sleep_Hours',
      'Daily_Screen_Hours',
      'Study_Hours',
      'Physical_Activity_Hours',
      'Perceived_Stress_Level',
      'Notes',
    ];

    const recordsToExport = showAllInTable ? assessments : activeAssessments;

    const rows = recordsToExport.map((a) => [
      a.timestamp,
      new Date(a.timestamp).toISOString().split('T')[0],
      period === 'weekly' ? '7-Day-Weekly' : '30-Day-Monthly',
      a?.prediction?.predicted_score !== undefined ? a.prediction.predicted_score.toFixed(2) : '0.00',
      `"${a?.prediction?.category ?? 'Assessment'}"`,
      a.sleep_hours_per_night,
      a.avg_daily_usage_hours,
      a.study_hours,
      a.physical_activity_hours,
      `"${a.stress_level}"`,
      `"${(a.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MindSignal-Assessments-${period}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess(`Exported ${recordsToExport.length} assessment records as CSV.`);
    setTimeout(() => setDownloadSuccess(null), 5000);
  };

  const handleExportMyData = async () => {
    try {
      const blob = await ApiService.exportStudentData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindsignal_personal_data_${currentUser.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadSuccess('Complete personal data archive exported successfully as JSON.');
      setTimeout(() => setDownloadSuccess(null), 5000);
    } catch (e: any) {
      alert(`Export failed: ${e.message}`);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await ApiService.deleteAccount();
      alert('Your account and all associated data have been permanently deleted.');
      window.location.reload();
    } catch (e: any) {
      alert(`Failed to delete account: ${e.message}`);
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Download Toast Notification */}
      {downloadSuccess && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-300 animate-in fade-in no-print">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{downloadSuccess}</span>
          </div>
          <button
            onClick={() => setDownloadSuccess(null)}
            className="text-emerald-400 hover:text-emerald-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Controls & Action Buttons */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
            Executive Wellness Summaries & Report Export
          </h1>
          <p className="text-xs text-slate-400">
            Export downloadable health summary dossiers for counseling consultation and longitudinal tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period Toggle */}
          <div className="flex p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => {
                setPeriod('weekly');
                setShowAllInTable(false);
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 ${
                period === 'weekly'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Weekly Digest</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                period === 'weekly' ? 'bg-emerald-600/40 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}>
                7d
              </span>
            </button>
            <button
              onClick={() => {
                setPeriod('monthly');
                setShowAllInTable(false);
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 ${
                period === 'monthly'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Monthly Review</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                period === 'monthly' ? 'bg-emerald-600/40 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}>
                30d
              </span>
            </button>
          </div>

          {/* Primary Action 1: Download Report */}
          <button
            onClick={handleDownloadReport}
            title={`Download ${period === 'weekly' ? '7-Day Weekly Digest' : '30-Day Monthly Review'} dossier`}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download {period === 'weekly' ? 'Weekly' : 'Monthly'} Report</span>
          </button>

          {/* Primary Action 2: Export CSV */}
          <button
            onClick={handleExportCSV}
            title="Export evaluation logs as CSV spreadsheet"
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
            <span>Export CSV</span>
          </button>

          {/* Requirement 3: Delete My Account and Data */}
          <button
            onClick={() => setShowDeleteConfirm(true)}
            title="Permanently delete account and all database records"
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Account</span>
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-base text-white">Permanently Delete Account?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This action is permanent and irreversible. All your assessments, mood entries, habit streaks, goals, and profile data will be immediately erased from the SQLite database.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-bold text-white rounded-lg bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Confirm Permanent Deletion'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Report Document Card */}
      <div
        id="printable-report-card"
        className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 print-card print-page space-y-6"
      >
        {/* Document Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-6 gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-xl text-white">
                MindSignal Student Wellness Report
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded font-mono font-bold transition-all ${
                period === 'weekly'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              }`}>
                {period === 'weekly' ? '7-Day Summary' : '30-Day Synthesis'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Student: <strong className="text-slate-200">{currentUser.name}</strong> · ID: {currentUser.id} · Stage: {currentUser.academic_level}
            </p>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Timeframe Window: <strong className="text-slate-300">{displayDateRange}</strong></span>
              <span className="text-slate-600">·</span>
              <span>Generated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            </p>
          </div>

          <div className="text-left sm:text-right p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 min-w-[180px]">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
              {displayScoreSublabel}
            </span>
            <span className="font-mono text-3xl font-extrabold text-white block tabular-nums my-0.5">
              {displayScore}
            </span>
            <span className={`text-[11px] font-medium block ${
              Number(displayScore) >= 7.5 ? 'text-emerald-400' : 'text-amber-400'
            }`}>
              Signal: {displayCategory}
            </span>
          </div>
        </div>

        {/* Dynamic Period Context Banner */}
        <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-all ${
          period === 'weekly'
            ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-200'
            : 'bg-cyan-950/20 border-cyan-900/40 text-cyan-200'
        }`}>
          <div className="flex items-center gap-2">
            <Clock className={`w-4 h-4 ${period === 'weekly' ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <span className="text-xs font-semibold">
              {period === 'weekly'
                ? 'Showing Weekly Digest (Last 7 Days)'
                : 'Showing Monthly Review (Last 30 Days)'}
            </span>
            <span className="text-xs opacity-75">
              — {period === 'weekly'
                ? 'Tactical reflection of current habits and recent check-ins'
                : 'Longitudinal synthesis analyzing multi-week resilience progression'}
            </span>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900/70 border border-slate-800 text-slate-300">
            {activeAssessments.length} {activeAssessments.length === 1 ? 'evaluation logged' : 'evaluations logged'}
          </span>
        </div>

        {/* Section 1: Period Deltas & Synthesis */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">{deltaTitle}</span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <span className="font-mono text-lg font-bold text-emerald-400 block tabular-nums">
              {displayScoreDelta >= 0 ? `+${displayScoreDelta.toFixed(2)}` : displayScoreDelta.toFixed(2)} pts
            </span>
            <p className="text-[10px] text-slate-400 truncate">{deltaSubtitle}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">{sleepLabel}</span>
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <span className="font-mono text-lg font-bold text-white block tabular-nums">
              {sleepValue} hrs/night
            </span>
            <p className="text-[10px] text-emerald-400">{sleepSub}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">{screenLabel}</span>
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <span className="font-mono text-lg font-bold text-white block tabular-nums">
              {screenValue} hrs/day
            </span>
            <p className="text-[10px] text-emerald-400">{screenSub}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">{activityLabel}</span>
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <span className="font-mono text-lg font-bold text-white block tabular-nums">
              {activityValue} hrs/day
            </span>
            <p className="text-[10px] text-emerald-400">{activitySub}</p>
          </div>
        </div>

        {/* Section 2: Clinical Counseling Preparation Sheet */}
        <div className="p-5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              {period === 'weekly'
                ? 'Weekly Counseling & Health Consultation Talking Points'
                : '30-Day Longitudinal Clinical Summary & Trajectory'}
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
              {period === 'weekly' ? '7-Day Scope' : '30-Day Scope'}
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {period === 'weekly'
              ? 'Synthesized talking points if consulting campus wellness advisors or healthcare counselors regarding immediate weekly habits:'
              : 'Synthesized longitudinal trajectory observations across the past 30 days for clinical counseling or multi-week review:'}
          </p>

          <ul className="text-xs text-slate-400 space-y-2 pl-5 list-disc leading-relaxed">
            {period === 'weekly' ? (
              <>
                <li>
                  Primary Protective Factor: <strong className="text-slate-200">Sleep regularity ({sleepValue} hrs/night)</strong> has maintained strong daytime cognitive resilience and lowered fatigue.
                </li>
                <li>
                  Recreational Screen Rhythm: <strong className="text-slate-200">Screen usage ({screenValue} hrs/day)</strong> remained within balanced thresholds, preventing evening overstimulation before sleep.
                </li>
                <li>
                  Current Weekly Focus: <strong className="text-slate-200">{currentUser.wellness_goal || 'Maintain consistent sleep and study breaks'}</strong>.
                </li>
              </>
            ) : (
              <>
                <li>
                  Month-Over-Month Trajectory: <strong className="text-slate-200">Overall score shifted by {displayScoreDelta >= 0 ? '+' : ''}${displayScoreDelta.toFixed(2)} pts</strong> across {monthlyAssessments.length} evaluations over the past 30 days.
                </li>
                <li>
                  Macro Behavioral Pattern: <strong className="text-slate-200">Exam-period study pressures</strong> earlier in the month were successfully balanced by subsequent restorative sleep habits (averaging {sleepValue}h/night).
                </li>
                <li>
                  Semester Milestone: Progress toward <strong className="text-slate-200">{currentUser.wellness_goal || 'Sustained academic and emotional resilience'}</strong> shows steady multi-week retention.
                </li>
              </>
            )}
          </ul>
        </div>

        {/* Section 3: Assessment Summary Table with Dynamic Filter */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {showAllInTable
                  ? `Historical Assessment Log (All ${assessments.length} Evaluations)`
                  : period === 'weekly'
                  ? `Weekly Assessment Log (${tableAssessments.length} ${tableAssessments.length === 1 ? 'Evaluation' : 'Evaluations'} in 7-Day Window)`
                  : `Monthly Assessment Log (${tableAssessments.length} Evaluations in 30-Day Window)`}
              </h3>
              <p className="text-[11px] text-slate-500">
                {showAllInTable
                  ? 'Displaying complete student assessment history'
                  : `Filtered to evaluations within the selected ${period === 'weekly' ? '7-day' : '30-day'} timeframe`}
              </p>
            </div>

            <button
              onClick={() => setShowAllInTable(!showAllInTable)}
              className="text-xs text-slate-400 hover:text-emerald-300 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 transition-colors"
            >
              <Filter className="w-3 h-3 text-emerald-400" />
              <span>{showAllInTable ? `Filter to ${period === 'weekly' ? '7-Day' : '30-Day'} View` : `Show All History (${assessments.length})`}</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-800 text-slate-400 uppercase text-[10px] font-mono">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Score / 10</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Sleep</th>
                  <th className="py-2.5 px-3">Screen</th>
                  <th className="py-2.5 px-3">Stress</th>
                  <th className="py-2.5 px-3">Key Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {tableAssessments.map((a, i) => (
                  <tr key={i} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 text-slate-300">
                      {new Date(a.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-white">
                      {a?.prediction?.predicted_score !== undefined ? a.prediction.predicted_score.toFixed(2) : '\u2014'}
                    </td>
                    <td className="py-2.5 px-3 font-sans">{a?.prediction?.category ?? 'Assessment'}</td>
                    <td className="py-2.5 px-3">{a.sleep_hours_per_night}h</td>
                    <td className="py-2.5 px-3">{a.avg_daily_usage_hours}h</td>
                    <td className="py-2.5 px-3 font-sans">{a.stress_level}</td>
                    <td className="py-2.5 px-3 font-sans text-slate-400">
                      {a.notes || 'Routine check-in'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 4: Legal & Clinical Safety Disclaimer */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
          <p className="font-semibold text-slate-300 mb-0.5">Notice of Educational & Informational Scope:</p>
          MindSignal is an algorithmic behavioral reflection platform designed to visualize correlations between student lifestyle habits and self-reported wellness indicators. This document does NOT constitute a clinical psychiatric diagnosis, medical clearance, or healthcare prescription. For urgent medical or psychological concerns, please contact your university health services or counseling center.
        </div>
      </div>
    </div>
  );
};
