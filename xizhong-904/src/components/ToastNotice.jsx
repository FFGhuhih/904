import React from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ToastNotice() {
  const { toast } = useApp();
  if (!toast) return null;

  const styles = {
    success: 'border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-200',
    error: 'border-rose-200 bg-rose-50/95 text-rose-900 dark:border-rose-800 dark:bg-rose-950/95 dark:text-rose-200',
    info: 'border-campus-200 bg-white/95 text-slate-800 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100',
  }[toast.type] || 'border-campus-200 bg-white/95 text-slate-800 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100';

  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertTriangle : Info;

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[60] max-w-sm animate-fade-in-up">
      <div
        className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-glass-lg backdrop-blur-xl ${styles}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
