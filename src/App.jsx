import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import AuthModals from './components/AuthModals';
import CookieBanner from './components/CookieBanner';
import ToastNotice from './components/ToastNotice';
import HomePage from './pages/HomePage';
import UploadPage from './pages/UploadPage';
import GalleryPage from './pages/GalleryPage';
import ProfilePage from './pages/ProfilePage';
import AdminPanelPage from './pages/AdminPanelPage';
import { APP_TITLE } from './utils/constants';

function AppShell() {
  const { activeTab, isAdmin, currentUser } = useApp();

  const renderPage = () => {
    switch (activeTab) {
      case 'upload':
        return <UploadPage />;
      case 'gallery':
        return <GalleryPage />;
      case 'admin':
        return isAdmin ? <AdminPanelPage /> : <HomePage />;
      case 'profile':
        return currentUser ? <ProfilePage /> : <HomePage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen campus-grid-bg flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 pt-4 pb-20 sm:px-6 sm:pt-6 md:pb-8 lg:px-8">
        <div key={activeTab} className="animate-fade-in-up">
          {renderPage()}
        </div>
      </main>

      <footer className="border-t border-slate-200/70 bg-white/60 py-5 pb-24 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/60 md:pb-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="font-semibold text-slate-700 dark:text-slate-200">
            {APP_TITLE} · 班級影像典藏與社群平台
          </div>
          <div>汐止國中校園影像紀錄系統</div>
        </div>
      </footer>

      <AuthModals />
      <CookieBanner />
      <ToastNotice />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
