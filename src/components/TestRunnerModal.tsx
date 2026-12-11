import React, { useState } from 'react';
import { X, FlaskConical, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { TestResultItem } from '../types';
import { ApiService } from '../services/api';

interface TestRunnerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TestRunnerModal: React.FC<TestRunnerModalProps> = ({ isOpen, onClose }) => {
  const [tests, setTests] = useState<TestResultItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  React.useEffect(() => {
    if (isOpen && tests.length === 0) void handleRunTests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleRunTests() {
    setIsRunning(true);
    try {
      setTests(await ApiService.runAutomatedTests());
    } finally {
      setIsRunning(false);
    }
  }

  const totalPassed = tests.filter((t) => t.passed).length;
  const passRate = tests.length ? Math.round((totalPassed / tests.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl text-slate-100 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white">Automated System Test Runner</h3>
              <p className="text-xs text-slate-400">Live checks of the Express \u2192 FastAPI Random Forest integration</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Banner */}
        <div className="p-4 bg-slate-950/50 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              <span className="font-medium text-slate-200">
                {totalPassed} of {tests.length} Tests Passed
              </span>
            </div>
            <span className="text-xs text-slate-500">·</span>
            <span className="font-mono text-xs text-emerald-400 font-bold">{passRate}% Score</span>
          </div>

          <button
            onClick={handleRunTests}
            disabled={isRunning}
            className="px-3.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Running...' : 'Re-run All Tests'}</span>
          </button>
        </div>

        {/* Test List */}
        <div className="p-6 overflow-y-auto space-y-3">
          {tests.map((test) => (
            <div
              key={test.id}
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                test.passed
                  ? 'bg-emerald-500/5 border-emerald-500/20'
                  : 'bg-rose-500/5 border-rose-500/20'
              }`}
            >
              <div className="flex items-start gap-3">
                {test.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1.5 py-0.5 rounded bg-slate-800">
                      {test.suite}
                    </span>
                    <h4 className="text-xs font-semibold text-slate-200">{test.test_name}</h4>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{test.details}</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                {test.duration_ms}ms
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
