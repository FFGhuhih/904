import React from 'react';
import { Cookie, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function CookieBanner() {
  const { cookieAccepted, acceptCookies } = useApp();

  if (cookieAccepted) return null;

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-2xl animate-fade-in-up md:bottom-4 md:left-4 md:right-4">
      <div className="glass-panel-strong flex flex-col items-start justify-between gap-4 rounded-2xl border border-campus-100/90 p-4 dark:border-slate-700 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunlit-100 text-sunlit-700 dark:bg-amber-950/70 dark:text-amber-300">
            <Cookie className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">網站 Cookie 自動紀錄</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              汐中904 會自動記錄 Cookie 以維持 Google 帳戶自動登入狀態、瀏覽分頁記憶與夜間模式偏好，僅保存於您的瀏覽器端。
            </p>
          </div>
        </div>
        <button onClick={acceptCookies} className="campus-btn-primary shrink-0 whitespace-nowrap">
          <Check className="h-4 w-4" />
          <span>同意並記住</span>
        </button>
      </div>
    </div>
  );
}
