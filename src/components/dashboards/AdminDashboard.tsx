import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Activity,
  Download,
  Search,
  FileCheck,
  BarChart3,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  EyeOff,
  UserX,
  UserCheck,
  History,
  TrendingUp,
  FileSpreadsheet,
} from 'lucide-react';
import {
  UserProfile,
  AdminOverviewStats,
  AdminStudentRow,
  AtRiskStudentItem,
  AdminStudentDetail,
} from '../../types';
import { ApiService } from '../../services/api';

interface AdminDashboardProps {
  currentUser: UserProfile;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser }) => {
  const [activeSection, setActiveSection] = useState<
    'overview' | 'students' | 'at-risk' | 'reports'
  >('overview');

  const [searchQuery, setSearchQuery] = useState('');
  const [overviewStats, setOverviewStats] = useState<AdminOverviewStats | null>(null);
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [atRiskStudents, setAtRiskStudents] = useState<AtRiskStudentItem[]>([]);

  const [detail, setDetail] = useState<AdminStudentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mlError, setMlError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Load Admin Data from Server SQLite DB
  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [ov, stList, ar] = await Promise.all([
        ApiService.getAdminOverview().catch(() => null),
        ApiService.getAdminStudents(searchQuery).catch(() => []),
        ApiService.getAtRiskStudents().catch(() => ({ atRiskStudents: [], disclaimer: '' })),
      ]);

      if (ov) setOverviewStats(ov);
      setStudents(stList);
      setAtRiskStudents(ar.atRiskStudents || []);
      setMlError(null);
    } catch (err: any) {
      setMlError(err.message || 'Failed to load administrative analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, [searchQuery]);

  // Live sync: pick up newly registered students / new assessments without a manual reload
  useEffect(() => {
    const t = setInterval(() => void loadAdminData(), 20000);
    return () => clearInterval(t);
  }, [searchQuery]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      setDetail(await ApiService.getAdminStudentDetail(id));
    } catch (err: any) {
      alert(`Could not load student record: ${err.message}`);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (studentId: string, currentStatus: string) => {
    try {
      const res = await ApiService.toggleStudentStatus(studentId);
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, status: res.status } : s))
      );
      setActionMessage(`Student status successfully changed to ${res.status}.`);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(`Could not toggle student status: ${err.message}`);
    }
  };

  const handleDownloadCsv = () => {
    window.location.href = '/api/admin/reports/csv';
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800/90 to-slate-900 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <h2 className="font-display font-bold text-xl text-white">
              Institutional Wellness Administration
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Population-level mental health analytics, student roster controls, and at-risk monitoring.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => void loadAdminData()}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
          <button
            onClick={handleDownloadCsv}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex items-center gap-2 shadow-lg shadow-emerald-500/10"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Aggregates (CSV)</span>
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {mlError && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-200">ML Model Connection Notice</p>
            <p className="mt-0.5 text-slate-300">{mlError}</p>
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-800 text-xs font-semibold overflow-x-auto space-x-1 no-scrollbar">
        {[
          { id: 'overview', label: 'Institutional Overview', icon: Activity },
          { id: 'students', label: 'Students Roster', icon: Users },
          { id: 'at-risk', label: 'At-Risk Monitor', icon: AlertCircle },
          { id: 'reports', label: 'Aggregated Reports', icon: FileSpreadsheet },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              className={`py-3 px-4 border-b-2 font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-emerald-500 text-emerald-400 bg-slate-800/40'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW TAB: Aggregates Only */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium block">Total Registered Students</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white tabular-nums">
                  {overviewStats?.totalStudents ?? 0}
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">
                  ({overviewStats?.activeStudents ?? 0} active)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">Active student accounts in SQLite database</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium block">Weekly Assessments</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                  {overviewStats?.assessmentsThisWeek ?? 0}
                </span>
                <span className="text-[11px] text-slate-400">
                  / {overviewStats?.totalAssessments ?? 0} total
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">Completed in past 7 days</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium block">Campus Average Score</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                  {overviewStats?.averageScore ? `${overviewStats.averageScore.toFixed(2)}/10` : '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">Mean Random Forest predicted score</p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 font-medium block">Category Distribution</span>
              <div className="mt-2 flex items-center gap-1.5 text-xs font-mono">
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                  {overviewStats?.categoryDistribution.healthy ?? 0}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                  {overviewStats?.categoryDistribution.moderate ?? 0}
                </span>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">
                  {overviewStats?.categoryDistribution.needsCare ?? 0}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">Healthy / Moderate / Needs Care</p>
            </div>
          </div>

          {/* Aggregate Distribution Bar */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <span>Campus Wellness Distribution Breakdown</span>
            </h3>
            {overviewStats && (overviewStats.categoryDistribution.healthy + overviewStats.categoryDistribution.moderate + overviewStats.categoryDistribution.needsCare) > 0 ? (
              <div className="space-y-3">
                <div className="w-full h-4 bg-slate-800 rounded-full overflow-hidden flex">
                  <div
                    style={{
                      width: `${(overviewStats.categoryDistribution.healthy / overviewStats.totalAssessments) * 100}%`,
                    }}
                    className="bg-emerald-500 h-full"
                    title="Healthy / Resilient"
                  />
                  <div
                    style={{
                      width: `${(overviewStats.categoryDistribution.moderate / overviewStats.totalAssessments) * 100}%`,
                    }}
                    className="bg-amber-500 h-full"
                    title="Moderate / Balanced"
                  />
                  <div
                    style={{
                      width: `${(overviewStats.categoryDistribution.needsCare / overviewStats.totalAssessments) * 100}%`,
                    }}
                    className="bg-rose-500 h-full"
                    title="Needs Care"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Healthy / Resilient (Score ≥ 7.5): {overviewStats.categoryDistribution.healthy}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    Moderate / Balanced (Score 5.0 - 7.4): {overviewStats.categoryDistribution.moderate}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Needs Care (Score &lt; 5.0): {overviewStats.categoryDistribution.needsCare}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs">
                No assessments logged yet. Metrics populate as real students submit their assessments.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. STUDENTS ROSTER TAB (No Private Mood Reflections / Private Notes) */}
      {activeSection === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roster by student name, email, or country..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>Collegiate Student Wellness Records & Real-Time Predictive Signals</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-x-auto">
            <table className="w-full min-w-[340px] md:min-w-[700px] table-fixed text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400">
                  <th className="w-[40%] md:w-[25%] py-3 px-2 font-semibold">Student Name</th>
                  <th className="hidden md:table-cell md:w-[25%] py-3 px-2 font-semibold">Email / Account</th>
                  <th className="w-[24%] md:w-[15%] py-3 px-2 font-semibold">Latest Signal</th>
                  <th className="w-[18%] md:w-[12%] py-3 px-2 font-semibold">Status</th>
                  <th className="w-[18%] md:w-[23%] py-3 px-2 font-semibold text-center md:text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500">
                      No student accounts found. Registered students and their assessments will appear here.
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-3 font-medium text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-xs shrink-0">
                            {s.name ? s.name.slice(0, 2).toUpperCase() : 'ST'}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-100">{s.name}</div>
                            <div className="text-[10px] text-slate-500 font-mono">ID: STU-{s.id.slice(0, 8).toUpperCase()}</div>
                            <div className="text-[10px] text-slate-400">
                              {[s.age ? `${s.age} / ${s.gender || '—'}` : s.gender, s.academicLevel, s.country]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="hidden md:table-cell py-3.5 px-3 font-mono text-slate-300 text-xs break-all">
                        {s.email}
                      </td>
                      <td className="py-3.5 px-2">
                        {s.latestScore !== null ? (
                          <span
                            className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                              s.latestCategory === 'Needs Care'
                                ? 'bg-rose-500/20 text-rose-300'
                                : s.latestCategory === 'Moderate / Balanced'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {s.latestScore.toFixed(2)}/10
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">No assessment</span>
                        )}
                        <div className="mt-1 text-[10px] text-slate-500">
                          {s.assessmentCount} {s.assessmentCount === 1 ? 'assessment' : 'assessments'}
                        </div>
                      </td>
                      <td className="py-3.5 px-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                            s.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-2">
                        <div className="flex flex-col items-center md:items-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(s.id)}
                          title="View student details"
                          aria-label="View student details"
                          className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1"
                        >
                          <History className="w-3 h-3" />
                          <span className="hidden sm:inline">View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(s.id, s.status)}
                          title={s.status === 'ACTIVE' ? 'Deactivate student' : 'Activate student'}
                          aria-label={s.status === 'ACTIVE' ? 'Deactivate student' : 'Activate student'}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors inline-flex items-center gap-1 ${
                            s.status === 'ACTIVE'
                              ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20'
                          }`}
                        >
                          {s.status === 'ACTIVE' ? (
                            <>
                              <UserX className="w-3 h-3" />
                              <span className="hidden sm:inline">Deactivate</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3 h-3" />
                              <span className="hidden sm:inline">Activate</span>
                            </>
                          )}
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}



      {/* 4. AT-RISK MONITOR TAB (Consented Students Only + Non-Diagnosis Notice) */}
      {activeSection === 'at-risk' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Statistical Model Estimate Notice — Not a Medical Diagnosis</span>
            </div>
            <p className="leading-relaxed text-slate-300">
              Students displayed in this monitor have a latest machine learning predicted category of <strong>"Needs Care"</strong> (predicted score &lt; 5.0/10) and have explicitly provided research consent.
              This indicator reflects behavioral correlations (screen time, sleep deficit, and unlock frequency) and must <strong>never be treated as a medical or psychological diagnosis</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400">
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold">Email / Account</th>
                  <th className="py-3 px-4 font-semibold">Academic Level</th>
                  <th className="py-3 px-4 font-semibold">Country</th>
                  <th className="py-3 px-4 font-semibold">Latest Signal</th>
                  <th className="py-3 px-4 font-semibold">Assessment Date</th>
                  <th className="py-3 px-4 font-semibold">Consent Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {atRiskStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No students currently flagged in the "Needs Care" band with active research consent.
                    </td>
                  </tr>
                ) : (
                  atRiskStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center justify-center font-bold text-[10px] shrink-0">
                            {st.name ? st.name.slice(0, 2).toUpperCase() : 'ST'}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-100">{st.name}</div>
                            <div className="text-[10px] text-slate-500 font-mono">ID: STU-{st.id.slice(0, 8).toUpperCase()}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-300 text-xs">
                        {st.email}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{st.academicLevel}</td>
                      <td className="py-3 px-4 text-slate-300">{st.country}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold px-2 py-0.5 rounded text-[11px] bg-rose-500/20 text-rose-300">
                          {st.latestScore.toFixed(2)}/10 (Needs Care)
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {new Date(st.assessmentDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-emerald-400 font-medium">Consented (Yes)</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}



      {/* 6. AGGREGATED REPORTS TAB */}
      {activeSection === 'reports' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>Anonymized Institutional Data Exports</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                Download fully anonymized student assessment aggregates for external institutional research and academic reporting.
              </p>
            </div>
            <button
              onClick={handleDownloadCsv}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors flex items-center gap-2 shadow"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60 text-xs space-y-2">
            <span className="font-semibold text-slate-200">Included Anonymized Fields:</span>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-slate-400 font-mono text-[11px]">
              <li>• Age_Group (Binned)</li>
              <li>• Academic_Level</li>
              <li>• Geographic_Region</li>
              <li>• Screen_Hours</li>
              <li>• Daily_Unlocks</li>
              <li>• Sleep_Hours</li>
              <li>• Predicted_Score</li>
              <li>• Category_Band</li>
              <li>• Assessment_Date</li>
            </ul>
          </div>
        </div>
      )}

      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl my-8 text-slate-100">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-base text-white">Student Record</h3>
              <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-white text-xs">Close ✕</button>
            </div>
            {!detail ? (
              <p className="p-6 text-xs text-slate-400">Loading…</p>
            ) : (
              <div className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    ['Name', detail.student.name],
                    ['Email', detail.student.email],
                    ['Registered', new Date(detail.student.createdAt).toLocaleDateString()],
                    ['Age', detail.student.age ?? '—'],
                    ['Gender', detail.student.gender || '—'],
                    ['Country', detail.student.country || '—'],
                    ['Academic level', detail.student.academicLevel || '—'],
                    ['Research consent', detail.student.consentResearch ? 'Yes' : 'No'],
                    ['Status', detail.student.status],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
                      <div className="text-[10px] uppercase text-slate-500">{k}</div>
                      <div className="font-medium text-slate-100 break-all">{String(v)}</div>
                    </div>
                  ))}
                </div>
                {detail.consentWithheld ? (
                  <p className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
                    This student has not consented to research sharing, so individual assessment inputs are hidden.
                  </p>
                ) : detail.assessments.length === 0 ? (
                  <p className="text-slate-400">No assessments submitted yet.</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-800/40 text-slate-400">
                          {['Date', 'Platform', 'Screen h', 'Unlocks', 'Study h', 'Activity h', 'Sleep h', 'Stress', 'Score'].map((h) => (
                            <th key={h} className="py-2 px-3 font-semibold">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {detail.assessments.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2 px-3">{new Date(a.timestamp).toLocaleDateString()}</td>
                            <td className="py-2 px-3">{a.platform}</td>
                            <td className="py-2 px-3">{a.screenHours}</td>
                            <td className="py-2 px-3">{a.unlocks}</td>
                            <td className="py-2 px-3">{a.studyHours}</td>
                            <td className="py-2 px-3">{a.activityHours}</td>
                            <td className="py-2 px-3">{a.sleepHours}</td>
                            <td className="py-2 px-3">{a.stress}</td>
                            <td className="py-2 px-3 font-mono font-bold">{a.score}/10</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
