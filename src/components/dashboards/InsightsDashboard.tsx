import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  ShieldAlert,
  HelpCircle,
  Heart,
  PhoneCall,
  Clock,
} from 'lucide-react';
import { AssessmentRecord } from '../../types';
import { ApiService } from '../../services/api';

interface InsightsDashboardProps {
  latestAssessment?: AssessmentRecord;
}

export const InsightsDashboard: React.FC<InsightsDashboardProps> = ({ latestAssessment }) => {
  const currentScore = latestAssessment?.prediction?.predicted_score;
  const currentCategory = latestAssessment?.prediction?.category;

  // AI Assistant Chat State
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: `Hello! I am your MindSignal AI Wellness Assistant. I can help interpret your wellness indicators, suggest everyday study-break techniques, or explain healthy sleep and screen habits.
      
*(Safety Notice: I provide educational wellness guidance and not clinical diagnosis or medical treatment. In emergencies or crises, call or text 988).*`,
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || isSending) return;

    const userMsg = { role: 'user' as const, text: textToSend.trim() };
    setChatMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsSending(true);

    try {
      const history = chatMessages.map((m) => ({ role: m.role, content: m.text }));
      const reply = await ApiService.sendChatMessage(userMsg.text, history);
      setChatMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Thank you for your question. Maintaining balanced sleep (7.5-9h) and taking regular 5-minute study breaks are scientifically proven to enhance academic resilience.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const samplePrompts = [
    'How can I reduce Sunday night insomnia before exams?',
    'What is the physiological sigh technique for acute stress?',
    'How does passive social media scrolling affect sleep latency?',
    'What are evidence-backed ways to maintain a 7.5h sleep schedule?',
    'Can you give me a 5-minute desk stretching routine for study sessions?',
    'How can I implement a 25/5 Pomodoro routine without digital distractions?',
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-emerald-400" />
            <span>AI Wellness Assistant</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Consult your interactive assistant for personalized habit suggestions, study break routines, and stress management guidance.
          </p>
        </div>

        {currentScore !== undefined && (
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2.5">
            <span className="text-[11px] text-slate-400">Current Signal:</span>
            <span className="font-mono font-bold text-sm text-emerald-400">{currentScore.toFixed(2)}/10</span>
            <span className="text-[11px] text-slate-400">· {currentCategory}</span>
          </div>
        )}
      </div>

      {/* Conversational AI Wellness Assistant Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-white">
                MindSignal Wellness Dialogue
              </h3>
              <p className="text-[11px] text-slate-400">Private, student-first assistant session</p>
            </div>
          </div>
          <span className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-800/60 px-2.5 py-1 rounded-full border border-slate-700/60">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>Non-clinical educational advice</span>
          </span>
        </div>

        {/* Quick Question Chips */}
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-medium">Suggested wellness topics:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {samplePrompts.map((promptText, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(promptText)}
                className="text-[11px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700/90 border border-slate-700 text-slate-300 hover:text-white transition-colors text-left"
              >
                {promptText}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Stream Window */}
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 min-h-[320px] max-h-[440px] overflow-y-auto space-y-3.5">
          {chatMessages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 text-xs leading-relaxed ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 text-xs font-bold">
                  AI
                </div>
              )}
              <div
                className={`max-w-[85%] p-3.5 rounded-xl ${
                  m.role === 'user'
                    ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-none shadow'
                    : 'bg-slate-800/80 border border-slate-700/60 text-slate-200 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-line">{m.text}</div>
              </div>
            </div>
          ))}
          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-400 italic">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
              <span>AI Assistant is generating suggestions...</span>
            </div>
          )}
        </div>

        {/* Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            placeholder="Ask about sleep routines, digital detox, stress relief, or study break balance..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={isSending || !inputMessage.trim()}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors shadow"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* Safety & Campus Counseling Support Footer */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-400 shrink-0" />
          <span>If you or a peer are experiencing overwhelming distress, reach out immediately:</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="tel:988"
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold flex items-center gap-1 transition-colors"
          >
            <PhoneCall className="w-3 h-3" />
            <span>Call/Text 988</span>
          </a>
          <span className="text-slate-500">· Free & Confidential 24/7</span>
        </div>
      </div>
    </div>
  );
};
