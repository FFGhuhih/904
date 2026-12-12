import React from 'react';
import {
  Upload,
  ShieldCheck,
  Images,
  CheckCircle2,
  SunMedium,
  Palette,
  HardDrive,
  FileSearch,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MIN_RESOLUTION_LABEL, PHOTO_STATUS, PUBLIC_CAMPUS_HERO_URL } from '../utils/constants';

export default function HomePage() {
  const { setActiveTab, photos, users, currentUser, setAuthModalOpen } = useApp();
  const base = import.meta.env.BASE_URL || './';
  const heroFallback = `${base}images/campus-hero.jpg`;
  const classroomImg = `${base}images/classroom-window.jpg`;

  const approvedCount = photos.filter((p) => p.status === PHOTO_STATUS.APPROVED).length;

  const rules = [
    {
      icon: FileSearch,
      title: `畫質 ${MIN_RESOLUTION_LABEL} 以上`,
      desc: '系統自動檢查影像解析度（短邊至少 720 px），確保每張留存於班級雲端的影像皆清晰細緻。',
      accent: 'bg-campus-50 text-campus-700',
    },
    {
      icon: Palette,
      title: '嚴重色偏自動攔截',
      desc: '以 Canvas 像素統計分析 RGB 通道偏差與色溫偏移，過濾失真或異常濾鏡影像。',
      accent: 'bg-sunlit-100 text-sunlit-700',
    },
    {
      icon: SunMedium,
      title: '夜間與過暗影像篩檢',
      desc: '偵測整體亮度分佈與暗部像素佔比，避免夜間模糊或嚴重欠曝照片進入典藏庫。',
      accent: 'bg-sky-50 text-sky-700',
    },
    {
      icon: ShieldCheck,
      title: '不雅影像初篩與審核',
      desc: '結合前端膚色聚集初篩與管理面板人工覆核雙重把關，守護校園影像品質。',
      accent: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* 校園主視覺 Hero 區 */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/80 shadow-glass-lg">
        <img
          src={PUBLIC_CAMPUS_HERO_URL}
          onError={(e) => {
            if (e.currentTarget.src !== heroFallback) {
              e.currentTarget.src = heroFallback;
            }
          }}
          alt="新北市立汐止國民中學校園實景"
          className="h-[460px] w-full object-cover object-center sm:h-[520px]"
        />
        {/* 層次漸層與校園氛圍光暈 */}
        <div className="absolute inset-0 bg-gradient-to-r from-campus-950/90 via-campus-900/65 to-campus-950/15" />
        <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-sunlit-300/20 blur-3xl animate-float-slow" />
        <div className="pointer-events-none absolute bottom-0 right-10 h-56 w-56 rounded-full bg-campus-300/20 blur-3xl animate-float-slow" />

        <div className="absolute inset-0 flex items-center px-6 py-10 sm:px-12 lg:px-16">
          <div className="max-w-xl animate-fade-in-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-campus-50 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-sunlit-200" />
              <span>汐止國中九年四班 · 影像上傳入口</span>
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              汐中904
              <span className="mt-1 block text-2xl font-semibold text-campus-100 sm:text-3xl">
                把陽光裡的校園時刻，交給雲端妥善收藏
              </span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-200/95 sm:text-base">
              登入 Google 帳戶並通過即時影像品質檢測後，即可將高畫質校園照片上傳至班級專屬雲端硬碟資料夾，並完整保存 EXIF 拍攝參數與色彩統計資料。
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => (currentUser ? setActiveTab('upload') : setAuthModalOpen(true))}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-campus-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-campus-50 active:scale-[0.98]"
              >
                <Upload className="h-4 w-4" />
                <span>{currentUser ? '立即上傳照片' : '登入 Google 並上傳'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setActiveTab('gallery')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <Images className="h-4 w-4" />
                <span>瀏覽檔案庫</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 即時統計膠囊列 */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel flex items-center gap-4 rounded-2xl p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-campus-100 text-campus-700 dark:bg-campus-900/70 dark:text-campus-200">
            <Images className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{approvedCount}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">已核准上架影像</div>
          </div>
        </div>

        <div className="glass-panel flex items-center gap-4 rounded-2xl p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunlit-100 text-sunlit-700 dark:bg-amber-950/70 dark:text-amber-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{users.length}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">已註冊班級成員</div>
          </div>
        </div>

        <div className="glass-panel flex items-center gap-4 rounded-2xl p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
            <HardDrive className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{MIN_RESOLUTION_LABEL}+</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">最低上傳畫質門檻</div>
          </div>
        </div>
      </section>

      {/* 上傳檢測規範 */}
      <section>
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-campus-700 dark:text-campus-300">
              QUALITY GATE
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              四道即時影像把關機制
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">所有檢測皆於瀏覽器端即時完成，未通過項目將清楚標示原因</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {rules.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="glass-panel group rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-glass-lg"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 校園日常氛圍橫幅 */}
      <section className="glass-panel overflow-hidden rounded-[2rem]">
        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          <div className="lg:col-span-7">
            <img
              src={classroomImg}
              alt="汐中904 晨光教室窗邊"
              className="h-72 w-full object-cover lg:h-80"
            />
          </div>
          <div className="p-7 sm:p-10 lg:col-span-5">
            <span className="inline-block rounded-full bg-campus-100 px-3 py-1 text-[11px] font-bold tracking-wider text-campus-800 dark:bg-campus-900/80 dark:text-campus-200">
              上傳流程說明
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">三步驟完成雲端歸檔</h3>
            <ol className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-campus-700 text-[11px] font-bold text-white">
                  1
                </span>
                <span>使用 Google 帳戶登入；首次登入需綁定班級（901-908）、座號與姓名。</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-campus-700 text-[11px] font-bold text-white">
                  2
                </span>
                <span>可一次選取多張照片，系統自動檢測 720p 畫質、亮度、色偏與安全性（未通過僅會提醒）。</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-campus-700 text-[11px] font-bold text-white">
                  3
                </span>
                <span>選擇「學校／外景／其他」與「個人／小團體／全班」標籤送出，預設進入待審核，核准後公開於檔案庫動態牆。</span>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
