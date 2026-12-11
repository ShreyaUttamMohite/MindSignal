import React, { useState } from 'react';
import { X, Settings, ShieldCheck, Download, Trash2, Check, Bell } from 'lucide-react';
import { UserProfile } from '../types';
import { StorageService } from '../services/storage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onUserUpdated: (u: UserProfile) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated,
}) => {
  const [profile, setProfile] = useState<UserProfile>(currentUser);
  const [saveNote, setSaveNote] = useState('');

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    StorageService.setCurrentUser(profile);
    onUserUpdated(profile);
    setSaveNote('Preferences saved successfully.');
    setTimeout(() => {
      setSaveNote('');
      onClose();
    }, 1200);
  };

  const handleExportJSON = () => {
    const json = StorageService.exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindsignal_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    StorageService.addAuditLog('BACKUP_EXPORTED', 'Full JSON backup archive generated and downloaded.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl text-slate-100">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <h3 className="font-display font-bold text-base text-white">Settings, Privacy & Data Choices</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Wellness Target Statement */}
          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1">
              Personal Wellness Objective Statement
            </label>
            <input
              type="text"
              value={profile.wellness_goal}
              onChange={(e) => setProfile({ ...profile, wellness_goal: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Notifications */}
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-200">Scheduled Check-in Reminders</p>
                <p className="text-[11px] text-slate-400">Receive gentle prompts for weekly wellness evaluations</p>
              </div>
              <input
                type="checkbox"
                checked={profile.notifications_enabled}
                onChange={(e) => setProfile({ ...profile, notifications_enabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </div>
            {profile.notifications_enabled && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                <span className="text-[11px] text-slate-400">Daily reminder time:</span>
                <input
                  type="time"
                  value={profile.reminder_time}
                  onChange={(e) => setProfile({ ...profile, reminder_time: e.target.value })}
                  className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono text-white"
                />
              </div>
            )}
          </div>

          {/* Privacy & Research Consent */}
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-200">Privacy & Consent Controls</span>
            </div>
            
            <div className="flex items-center justify-between pt-1">
              <div className="pr-4">
                <p className="text-xs font-medium text-slate-300">De-identified Research Aggregation</p>
                <p className="text-[11px] text-slate-400">Allow your assessment scores to be anonymously pooled for campus health research</p>
              </div>
              <input
                type="checkbox"
                checked={profile.consent_research}
                onChange={(e) => setProfile({ ...profile, consent_research: e.target.checked })}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div className="pr-4">
                <p className="text-xs font-medium text-slate-300">Journal Confidentiality Lock</p>
                <p className="text-[11px] text-slate-400">Strictly block administrative access to daily reflections and journal entries</p>
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                ALWAYS ENFORCED
              </span>
            </div>
          </div>

          {/* Data Backup & Export */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Data Management & Portability
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJSON}
                className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export Data Backup (JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm('Reset application data and revert to default demo baseline?')) {
                    StorageService.resetAllData();
                  }
                }}
                className="py-2 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {saveNote && (
            <p className="text-xs text-emerald-400 text-center">{saveNote}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white">
              Close
            </button>
            <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors">
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
