import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  Upload,
  Images,
  ShieldCheck,
  LogIn,
  LogOut,
  UserCircle2,
  Camera,
  Sun,
  Moon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APP_TITLE, ROLE_LABELS } from '../utils/constants';
import AvatarBadge from './AvatarBadge';

export default function Navbar() {
  const {
    activeTab,
    setActiveTab,
    openProfile,
    currentUser,
    isAdmin,
    setAuthModalOpen,
    logout,
    theme,
    toggleTheme,
  } = useApp();

  const navItems = [
    { id: 'home', label: '首頁', icon: Home },
    { id: 'upload', label: '上傳', icon: Upload },
    { id: 'gallery', label: '檔案庫', icon: Images },
    ...(isAdmin ? [{ id: 'admin', label: '管理面板', icon: ShieldCheck }] : []),
  ];

  const navRef = useRef(null);
  const btnRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ left: 4, width: 0, opacity: 0 });

  useEffect(() => {
    const activeBtn = btnRefs.current[activeTab];
    if (activeBtn && navRef.current) {
      setPillStyle({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        opacity: 1,
      });
    } else {
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, [activeTab, isAdmin]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl transition-colors dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        {/* 品牌標誌 */}
        <button
          onClick={() => setActiveTab('home')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl campus-ribbon text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
            <Camera className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                {APP_TITLE}
              </span>
              <span className="hidden rounded-full bg-campus-100 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-campus-800 dark:bg-campus-900/80 dark:text-campus-200 sm:inline-block">
                CAMPUS
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              班級影像典藏與社群動態平台
            </p>
          </div>
        </button>

        {/* 主導覽列（滑動膠囊切換） */}
        <nav
          ref={navRef}
          className="relative hidden items-center gap-1 rounded-2xl border border-slate-200/70 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/90 md:flex"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 rounded-xl bg-white shadow-sm transition-all duration-300 ease-out dark:bg-slate-800"
            style={{
              left: `${pillStyle.left}px`,
              width: `${pillStyle.width}px`,
              opacity: pillStyle.opacity,
            }}
          />
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  btnRefs.current[item.id] = el;
                }}
                onClick={() => setActiveTab(item.id)}
                className={`relative z-10 flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
                  active
                    ? 'text-campus-800 dark:text-campus-200'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 2} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 右側夜間模式切換與帳號區 */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-slate-600 transition-colors hover:border-campus-300 hover:bg-campus-50 hover:text-campus-800 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300 dark:hover:border-campus-500 dark:hover:bg-slate-800"
            title={theme === 'dark' ? '切換日間模式' : '切換夜間模式'}
            aria-label={theme === 'dark' ? '切換日間模式' : '切換夜間模式'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {currentUser ? (
            <>
              <button
                onClick={() => openProfile(null)}
                className={`flex items-center gap-2.5 rounded-full border py-1 pl-1 pr-3 text-left transition-all duration-200 ${
                  activeTab === 'profile'
                    ? 'border-campus-300 bg-campus-50 text-campus-900 shadow-sm dark:border-campus-600 dark:bg-campus-950/70 dark:text-campus-100'
                    : 'border-slate-200/80 bg-white/90 text-slate-700 hover:border-campus-200 hover:bg-campus-50/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-campus-600'
                }`}
                title="開啟個人中心"
              >
                <AvatarBadge user={currentUser} size="xs" />
                <div className="hidden sm:block leading-tight">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {currentUser.lastName}
                    {currentUser.firstName}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {currentUser.className}-{currentUser.seatNumber} ·{' '}
                    {ROLE_LABELS[currentUser.role] || '使用者'}
                  </div>
                </div>
                <UserCircle2 className="h-4 w-4 text-slate-400 sm:hidden" />
              </button>

              <button
                onClick={logout}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/90 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                title="登出"
                aria-label="登出"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button onClick={() => setAuthModalOpen(true)} className="campus-btn-primary whitespace-nowrap px-3.5 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm">
              <LogIn className="h-4 w-4 shrink-0" />
              <span>Google 登入</span>
            </button>
          )}
          </div>
        </div>
      </header>

      {/* 手機版固定底部導覽列（原生 App 觸控體驗） */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 py-1.5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition-all ${
                active
                  ? 'bg-campus-50 text-campus-800 dark:bg-campus-950 dark:text-campus-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
