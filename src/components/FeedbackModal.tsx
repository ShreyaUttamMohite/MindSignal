import React, { useState } from 'react';
import { X, MessageSquare, Star } from 'lucide-react';
import { UserProfile, AppFeedback } from '../types';
import { StorageService } from '../services/storage';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('Recommendations & Insights');
  const [feedbackText, setFeedbackText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const entry: AppFeedback = {
      id: `fb-${Date.now()}`,
      user_name: currentUser.name,
      role: currentUser.role,
      rating,
      category,
      feedback_text: feedbackText.trim(),
      submitted_at: new Date().toISOString(),
    };
    StorageService.saveFeedback(entry);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl text-slate-100">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-400" />
            <h3 className="font-display font-bold text-base text-white">Share Platform Feedback</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-emerald-400">Thank you for your feedback!</p>
            <p className="text-xs text-slate-400">Your comments help enhance student mental health support.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-300 block mb-2">Overall Experience Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 text-slate-500 hover:text-amber-400 transition-colors"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs text-slate-400 ml-2 font-mono">({rating}/5 stars)</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Focus Area</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Recommendations & Insights">Recommendations & Insights</option>
                <option value="Dashboard Usability">Dashboard Usability</option>
                <option value="ML Predictions Accuracy">ML Predictions & Accuracy</option>
                <option value="Habits & Pomodoro Tools">Habits & Pomodoro Tools</option>
                <option value="Feature Request">Feature Request</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Detailed Remarks</label>
              <textarea
                required
                rows={3}
                placeholder="What did you like? What would make your daily wellness routine smoother?"
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors">
                Submit Feedback
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
