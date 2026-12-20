import React, { useState } from 'react';
import { Lock, Mail, Phone, Send, User } from 'lucide-react';
import { apiFetch, setInMemoryAuthToken } from '../lib/api.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import type { UserProfile } from '../types/academy.ts';

interface AuthPageProps {
  onAuthComplete: (user: UserProfile) => Promise<void>;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthComplete }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'register') {
        const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password, phone, telegramUsername }),
        });
        setInMemoryAuthToken(res.token);
        await onAuthComplete(res.user);
      } else {
        const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setInMemoryAuthToken(res.token);
        await onAuthComplete(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'احراز هویت ناموفق بود');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      setInMemoryAuthToken(null);
      await signInWithGoogle();
      const me = await apiFetch<{ user: UserProfile }>('/api/auth/me', {}, true);
      await onAuthComplete(me.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود با گوگل انجام نشد');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl px-4 py-12 sm:px-6">
      <div className="glass-surface-strong w-full space-y-6 rounded-3xl p-6 sm:p-10">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-extrabold text-white">
            {mode === 'login' ? 'ورود به آکادمی تکنسین داروخانه' : 'ثبت‌نام دانشجوی جدید'}
          </h1>
          <p className="text-xs text-slate-300">
            برای دسترسی به پنل دانشجو، خرید دوره‌ها از طریق ربات تلگرام و شرکت در آزمون‌ها وارد شوید
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'login' ? 'glass-btn-primary' : 'text-slate-300 hover:text-white'
            }`}
          >
            ورود به حساب
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'register' ? 'glass-btn-primary' : 'text-slate-300 hover:text-white'
            }`}
          >
            ساخت حساب جدید
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs leading-relaxed text-rose-100">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="glass-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
        >
          <span>ورود سریع با حساب گوگل</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-white/10" />
          <span>یا با ایمیل و رمز عبور</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {mode === 'register' && (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">نام و نام خانوادگی</label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="نام کامل شما"
                    className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">شماره تماس (اختیاری)</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912..."
                      className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300">نام کاربری تلگرام (اختیاری)</label>
                  <div className="relative">
                    <Send className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      dir="ltr"
                      value={telegramUsername}
                      onChange={(e) => setTelegramUsername(e.target.value)}
                      placeholder="@username"
                      className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">ایمیل</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-slate-300">رمز عبور (حداقل ۸ کاراکتر)</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="glass-btn-primary w-full rounded-xl px-5 py-3 text-sm font-bold"
          >
            {loading
              ? 'لطفاً صبر کنید...'
              : mode === 'login'
                ? 'ورود به حساب کاربری'
                : 'تکمیل ثبت‌نام'}
          </button>
        </form>
      </div>
    </div>
  );
};
