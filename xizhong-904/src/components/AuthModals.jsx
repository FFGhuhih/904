import React, { useState, useEffect } from 'react';
import { X, Mail, ShieldCheck, UserPlus, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALLOWED_CLASSES, ALLOWED_SEAT_OPTIONS, DEFAULT_CLASS } from '../utils/constants';

export default function AuthModals() {
  const {
    authModalOpen,
    setAuthModalOpen,
    pendingGoogleProfile,
    setPendingGoogleProfile,
    loginWithGoogle,
    loginWithEmailOtp,
    completeRegistration,
  } = useApp();

  const [otpEmail, setOtpEmail] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [className, setClassName] = useState(DEFAULT_CLASS);
  const [seatNumber, setSeatNumber] = useState('1');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (pendingGoogleProfile) {
      setEmail(pendingGoogleProfile.email || '');
      setLastName(pendingGoogleProfile.lastName || '');
      setFirstName(pendingGoogleProfile.firstName || '');
      setClassName(DEFAULT_CLASS);
    }
  }, [pendingGoogleProfile]);

  if (!authModalOpen) return null;

  const handleClose = () => {
    setAuthModalOpen(false);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    await completeRegistration({
      className,
      seatNumber,
      lastName,
      firstName,
      email,
    });
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setOtpSending(true);
    await loginWithEmailOtp(otpEmail);
    setOtpSending(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="glass-panel-strong relative w-full max-w-md overflow-hidden rounded-3xl border border-white/90 animate-fade-in-up dark:border-slate-700">
        <div className="campus-ribbon px-6 py-5 text-white">
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-1.5 text-white transition hover:bg-white/25"
            aria-label="關閉視窗"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 text-campus-100 text-xs font-semibold tracking-wider uppercase">
            {pendingGoogleProfile ? <UserPlus className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            <span>{pendingGoogleProfile ? '首次登入註冊' : 'SUPABASE GOOGLE 驗證'}</span>
          </div>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight">
            {pendingGoogleProfile ? '建立汐中904 成員資料' : '登入汐中904 影像平台'}
          </h2>
          <p className="mt-1 text-xs text-campus-100/90">
            {pendingGoogleProfile
              ? '偵測為首次登入，請完成班級與座號綁定，未來將自動登入。'
              : '上傳照片前必須驗證 Google 帳戶，已連結帳戶將自動登入。'}
          </p>
        </div>

        <div className="p-6">
          {pendingGoogleProfile ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>已驗證信箱：{pendingGoogleProfile.email}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    班級（901-908）
                  </label>
                  <select
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="campus-input"
                  >
                    {ALLOWED_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls} 班
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    座號
                  </label>
                  <select
                    required
                    value={seatNumber}
                    onChange={(e) => setSeatNumber(e.target.value)}
                    className="campus-input"
                  >
                    {ALLOWED_SEAT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === '導師' ? '導師' : `${opt.padStart(2, '0')} 號`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">姓</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="例如：林"
                    className="campus-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">名</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="例如：宥廷"
                    className="campus-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">電子郵件</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    readOnly
                    value={email}
                    className="campus-input cursor-not-allowed bg-slate-100 pl-9 text-slate-600"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingGoogleProfile(null)}
                  className="campus-btn-secondary flex-1"
                >
                  取消
                </button>
                <button type="submit" className="campus-btn-primary flex-[1.6]">
                  完成註冊並進入
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              <button
                type="button"
                onClick={loginWithGoogle}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>使用 Google 帳戶繼續</span>
              </button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-700" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white/90 px-3 text-[11px] font-semibold text-slate-400 dark:bg-slate-900 dark:text-slate-500">
                    或使用電子郵件驗證連結登入
                  </span>
                </div>
              </div>

              <form onSubmit={handleOtpSubmit} className="space-y-3">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    placeholder="輸入 Gmail 或電子郵件"
                    className="campus-input pl-9"
                  />
                </div>
                <button
                  type="submit"
                  disabled={otpSending}
                  className="campus-btn-secondary w-full"
                >
                  {otpSending ? '寄送驗證信中...' : '寄送免密碼登入連結'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
