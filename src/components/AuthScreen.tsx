import React, { useState } from 'react';
import { AlertCircle, ArrowRight, ShieldCheck, GraduationCap } from 'lucide-react';
import { UserProfile } from '../types';
import { ApiError, ApiService } from '../services/api';
import { StorageService } from '../services/storage';

interface AuthScreenProps {
  onUserChanged: (user: UserProfile) => void;
}

type AccountRole = 'student' | 'admin';
type AuthMode = 'signup' | 'signin';

export const AuthScreen: React.FC<AuthScreenProps> = ({ onUserChanged }) => {
  const [role, setRole] = useState<AccountRole>('student');
  const [mode, setMode] = useState<AuthMode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [consentResearch, setConsentResearch] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const { user } = mode === 'signin'
        ? await ApiService.login({ email, password })
        : role === 'student'
          ? await ApiService.studentSignup({ name, email, password, consentResearch })
          : await ApiService.adminSignup({
              name,
              email,
              password,
              adminSignupCode: adminCode,
            });

      StorageService.switchUser(user);
      onUserChanged(user);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const details = error.details;
        const detailText = details && typeof details === 'object' && !Array.isArray(details)
          ? Object.values(details as Record<string, unknown>)
              .flatMap((value) => Array.isArray(value) ? value : [value])
              .map(String)
              .join(', ')
          : '';
        setErrorMsg(detailText ? `${error.message}: ${detailText}` : error.message);
      } else {
        setErrorMsg(mode === 'signin'
          ? 'Sign-in failed. Please check your credentials and try again.'
          : 'Account creation failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const roleName = role === 'student' ? 'Student' : 'Administrator';

  return (
    <main
      className="min-h-screen w-full grid place-items-center p-3 sm:p-7 text-slate-100"
      style={{
        background:
          'radial-gradient(ellipse at 15% 15%, #11382f 0, transparent 35%), radial-gradient(ellipse at 85% 90%, #142d43 0, transparent 40%), #07111d',
      }}
    >
      <div className="grid w-full max-w-[980px] min-h-[600px] overflow-hidden rounded-[26px] border border-[#263a48] bg-[#0b1722] shadow-[0_28px_90px_rgba(0,0,0,0.5)] md:grid-cols-2">
        <section className="flex flex-col justify-between bg-gradient-to-br from-[#102b29] to-[#0c1b29] p-7 sm:p-12">
          <div>
            <div className="font-display text-xl font-bold tracking-tight">
              ✳ Mind<span className="text-[#62e1b4]">Signal</span>
            </div>
            <p className="mt-7 text-[11px] font-bold uppercase tracking-[2px] text-[#65ddb5] sm:mt-[76px]">
              A calmer place to check in
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-[38px]">
              Your wellbeing,<br />in your hands.
            </h1>
            <p className="mt-4 max-w-[380px] text-sm leading-relaxed text-[#a7bac3]">
              Private tools to reflect, build healthy habits, and understand your wellbeing over time.
            </p>
          </div>
          <p className="hidden text-xs text-[#79919e] sm:block">
            Your account keeps your personal information and wellbeing records private.
          </p>
        </section>

        <section className="flex flex-col justify-center p-7 sm:p-[50px_52px]">
          <p className="mb-3 text-[11px] uppercase tracking-[1px] text-[#89a09f]">Welcome · 01 / 02</p>
          <h2 className="text-2xl font-bold tracking-tight">
            {mode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h2>
          <p className="mb-5 mt-1.5 text-[13px] text-[#92a5af]">
            {mode === 'signup'
              ? 'First, choose how you’ll use MindSignal.'
              : 'Choose your role, then sign in to your account.'}
          </p>

          <div className="mb-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => { setRole('student'); setErrorMsg(''); }}
              aria-pressed={role === 'student'}
              className={`rounded-[14px] border p-3.5 text-left transition-colors ${
                role === 'student'
                  ? 'border-[#54d7a8] bg-[#102b28] shadow-[0_0_0_1px_#54d7a833]'
                  : 'border-[#263b48] bg-[#101f2a] hover:border-[#54d7a8]'
              }`}
            >
              <GraduationCap className="mb-2 h-5 w-5 text-emerald-300" />
              <span className="block text-sm font-bold">Student</span>
              <span className="mt-1 block text-[11px] text-[#8da2ac]">Personal wellbeing dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => { setRole('admin'); setErrorMsg(''); }}
              aria-pressed={role === 'admin'}
              className={`rounded-[14px] border p-3.5 text-left transition-colors ${
                role === 'admin'
                  ? 'border-[#54d7a8] bg-[#102b28] shadow-[0_0_0_1px_#54d7a833]'
                  : 'border-[#263b48] bg-[#101f2a] hover:border-[#54d7a8]'
              }`}
            >
              <ShieldCheck className="mb-2 h-5 w-5 text-amber-300" />
              <span className="block text-sm font-bold">Administrator</span>
              <span className="mt-1 block text-[11px] text-[#8da2ac]">Institutional overview</span>
            </button>
          </div>

          <div className="mb-4 flex rounded-[10px] border border-[#1e303c] bg-[#0a141e] p-1">
            {(['signup', 'signin'] as const).map((nextMode) => (
              <button
                key={nextMode}
                type="button"
                onClick={() => { setMode(nextMode); setErrorMsg(''); }}
                aria-pressed={mode === nextMode}
                className={`flex-1 rounded-[7px] py-2 text-sm font-semibold transition-colors ${
                  mode === nextMode ? 'bg-[#19352f] text-[#7be5bc]' : 'text-[#91a5af] hover:text-slate-200'
                }`}
              >
                {nextMode === 'signup' ? 'Sign up' : 'Sign in'}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs text-[#b9c9cc]">Your name</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Name"
                  className="w-full rounded-[9px] border border-[#2a3d49] bg-[#0b1722] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#59dcae]"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs text-[#b9c9cc]">Email address</label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-[9px] border border-[#2a3d49] bg-[#0b1722] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#59dcae]"
              />
            </div>
            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs text-[#b9c9cc]">Password</label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                maxLength={8}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter 8 characters"
                aria-describedby="auth-password-help"
                className="w-full rounded-[9px] border border-[#2a3d49] bg-[#0b1722] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#59dcae]"
              />
              <p id="auth-password-help" className="mt-1 text-[11px] text-[#748a95]">
                Password must be exactly 8 characters.
              </p>
            </div>
            {mode === 'signup' && role === 'admin' && (
              <div>
                <label htmlFor="admin-code" className="mb-1.5 block text-xs text-[#b9c9cc]">Administrator access code</label>
                <input
                  id="admin-code"
                  type="password"
                  required
                  autoComplete="off"
                  value={adminCode}
                  onChange={(event) => setAdminCode(event.target.value)}
                  placeholder="Provided by your institution"
                  className="w-full rounded-[9px] border border-[#2a3d49] bg-[#0b1722] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#59dcae]"
                />
              </div>
            )}
            {mode === 'signup' && role === 'student' && (
              <label className="flex items-start gap-2.5 rounded-[9px] border border-[#1e303c] bg-[#0a141e] p-3 text-[11px] leading-relaxed text-[#9fb3bc]">
                <input
                  type="checkbox"
                  checked={consentResearch}
                  onChange={(event) => setConsentResearch(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-emerald-400"
                />
                <span>
                  I agree to share my assessment results with my institution&apos;s wellbeing team for
                  research and support. Optional, and you can change it later in Settings.
                </span>
              </label>
            )}
            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#60ddb1] py-3 text-sm font-bold text-[#062017] transition-colors hover:bg-[#82ecc7] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? (mode === 'signup' ? 'Creating account...' : 'Signing in...')
                : `${mode === 'signup' ? 'Create account' : 'Sign in'} as ${roleName}`}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-[#748a95]">
            You can review privacy details before continuing.
          </p>
        </section>
      </div>
    </main>
  );
};