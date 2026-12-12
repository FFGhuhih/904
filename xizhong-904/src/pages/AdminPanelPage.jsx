import React, { useState } from 'react';
import {
  Users,
  Images,
  Settings2,
  ClipboardList,
  ShieldCheck,
  Ban,
  Upload,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  Save,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALLOWED_CLASSES,
  ALLOWED_SEAT_OPTIONS,
  OWNER_EMAIL,
  ROLES,
  ROLE_LABELS,
  PHOTO_STATUS,
  PHOTO_STATUS_LABELS,
} from '../utils/constants';
import AvatarBadge from '../components/AvatarBadge';
import PhotoDetailModal from '../components/PhotoDetailModal';

export default function AdminPanelPage() {
  const {
    currentUser,
    users,
    photos,
    settings,
    auditLogs,
    adminUpdateUserRole,
    adminUpdateUserClassSeat,
    adminToggleUploadPermission,
    adminBanUser,
    adminDeleteUser,
    adminReviewPhoto,
    deletePhoto,
    updateSettings,
  } = useApp();

  const [subTab, setSubTab] = useState('photos');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [reviewNotes, setReviewNotes] = useState({});
  const [editClassSeat, setEditClassSeat] = useState({});
  const [formSettings, setFormSettings] = useState(settings);

  const pendingPhotosCount = photos.filter((p) => p.status === PHOTO_STATUS.PENDING).length;

  const handleSaveSettings = (e) => {
    e.preventDefault();
    updateSettings({
      ...formSettings,
      strictColorCastThreshold: Number(formSettings.strictColorCastThreshold),
      minBrightnessThreshold: Number(formSettings.minBrightnessThreshold),
      maxSkinRatioThreshold: Number(formSettings.maxSkinRatioThreshold),
    });
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-campus-700 dark:text-campus-300">
            ADMIN CONSOLE
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            管理面板
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            審核照片、檢視所有影像機制量測參數與管理成員權限。
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white/80 p-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/90">
          {[
            { id: 'photos', label: `照片審核 (${pendingPhotosCount} 待審)`, icon: Images },
            { id: 'users', label: `成員管理 (${users.length})`, icon: Users },
            { id: 'settings', label: '參數閾值設定', icon: Settings2 },
            { id: 'logs', label: '操作紀錄', icon: ClipboardList },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-campus-700 text-white shadow-sm dark:bg-campus-600'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 照片審核區（顯示所有機制的量測數值參數，不顯示是否通過） */}
      {subTab === 'photos' && (
        <div className="space-y-4">
          {photos.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              目前沒有任何照片紀錄。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {photos.map((photo) => {
                const statusBadge = {
                  [PHOTO_STATUS.APPROVED]: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
                  [PHOTO_STATUS.PENDING]: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
                  [PHOTO_STATUS.REJECTED]: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
                }[photo.status];

                const meta = photo.metadata || {};
                const analysis = meta.analysis || {};

                return (
                  <div
                    key={photo.id}
                    className="glass-panel flex flex-col gap-4 rounded-2xl p-4 sm:flex-row"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(photo)}
                      className="group relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-slate-900 sm:h-auto sm:w-44"
                    >
                      <img
                        src={photo.staticPreviewUrl || photo.thumbnailUrl}
                        alt={photo.title}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                      <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[10px] font-semibold text-white">
                        <Eye className="h-3 w-3" />
                        全部參數
                      </span>
                    </button>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {photo.title}
                          </h3>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadge}`}>
                            {PHOTO_STATUS_LABELS[photo.status]}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {photo.uploaderClass}-{photo.uploaderSeat} {photo.uploaderName} · {photo.category} / {photo.groupTag}
                        </p>

                        {/* 顯示各項機制的實際量測參數 */}
                        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                          <span>解析：{meta.width || '-'}x{meta.height || '-'}</span>
                          <span>亮度：{analysis.avgBrightness ?? '-'}</span>
                          <span>暗部：{analysis.darkPixelRatio !== undefined ? `${(analysis.darkPixelRatio * 100).toFixed(1)}%` : '-'}</span>
                          <span>色偏：{analysis.colorCastScore ?? '-'}</span>
                          <span>膚色：{analysis.skinToneRatio !== undefined ? `${(analysis.skinToneRatio * 100).toFixed(1)}%` : '-'}</span>
                          <span>大小：{meta.fileSizeKB ?? '-'} KB</span>
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="審核備註（選填）"
                        value={reviewNotes[photo.id] ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [photo.id]: e.target.value }))
                        }
                        className="campus-input py-1.5 text-xs"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            adminReviewPhoto(photo.id, PHOTO_STATUS.APPROVED, reviewNotes[photo.id] || '審核通過')
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          核准
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            adminReviewPhoto(photo.id, PHOTO_STATUS.REJECTED, reviewNotes[photo.id] || '未符合班級影像規範')
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          退回
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`確定要刪除「${photo.title}」嗎？`)) {
                              deletePhoto(photo.id);
                            }
                          }}
                          className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          刪除
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 成員管理區（編輯自己可自由輸入，編輯其他人限制在 901-908 與 1-99+導師） */}
      {subTab === 'users' && (
        <div className="glass-panel overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">成員</th>
                  <th className="px-4 py-3.5">班級 / 座號</th>
                  <th className="px-4 py-3.5">權限角色</th>
                  <th className="px-4 py-3.5">上傳狀態</th>
                  <th className="px-4 py-3.5">封禁狀態</th>
                  <th className="px-5 py-3.5 text-right">帳戶操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => {
                  const isOwner = u.email.toLowerCase() === OWNER_EMAIL;
                  const isSelf = u.id === currentUser?.id;
                  const banned = u.bannedUntil && new Date(u.bannedUntil).getTime() > Date.now();
                  const draft = editClassSeat[u.id] || {
                    className: u.className,
                    seatNumber: u.seatNumber,
                  };
                  return (
                    <tr key={u.id} className="transition hover:bg-campus-50/30 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <AvatarBadge user={u} size="sm" />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {u.lastName}
                              {u.firstName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          {isSelf ? (
                            <>
                              <input
                                type="text"
                                value={draft.className}
                                onChange={(e) =>
                                  setEditClassSeat((prev) => ({
                                    ...prev,
                                    [u.id]: { ...draft, className: e.target.value },
                                  }))
                                }
                                className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                              <input
                                type="text"
                                value={draft.seatNumber}
                                onChange={(e) =>
                                  setEditClassSeat((prev) => ({
                                    ...prev,
                                    [u.id]: { ...draft, seatNumber: e.target.value },
                                  }))
                                }
                                className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                            </>
                          ) : (
                            <>
                              <select
                                value={ALLOWED_CLASSES.includes(draft.className) ? draft.className : '904'}
                                onChange={(e) =>
                                  setEditClassSeat((prev) => ({
                                    ...prev,
                                    [u.id]: { ...draft, className: e.target.value },
                                  }))
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                {ALLOWED_CLASSES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={ALLOWED_SEAT_OPTIONS.includes(String(draft.seatNumber)) ? String(draft.seatNumber) : '1'}
                                onChange={(e) =>
                                  setEditClassSeat((prev) => ({
                                    ...prev,
                                    [u.id]: { ...draft, seatNumber: e.target.value },
                                  }))
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                {ALLOWED_SEAT_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              adminUpdateUserClassSeat(u.id, draft.className, draft.seatNumber)
                            }
                            className="rounded-lg bg-campus-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-campus-800"
                          >
                            儲存
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-campus-100 px-2.5 py-1 text-[11px] font-bold text-campus-800 dark:bg-campus-900 dark:text-campus-200">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            擁有者
                          </span>
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => adminUpdateUserRole(u.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <option value={ROLES.USER}>{ROLE_LABELS[ROLES.USER]}</option>
                            <option value={ROLES.ADMIN}>{ROLE_LABELS[ROLES.ADMIN]}</option>
                            <option value={ROLES.CHIEF_ADMIN}>{ROLE_LABELS[ROLES.CHIEF_ADMIN]}</option>
                            <option value={ROLES.DEVELOPER}>{ROLE_LABELS[ROLES.DEVELOPER]}</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {u.canUpload !== false ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            允許上傳
                          </span>
                        ) : (
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            已停用上傳
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {banned ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                            封禁至 {new Date(u.bannedUntil).toLocaleDateString('zh-TW')}
                          </span>
                        ) : (
                          <span className="text-slate-400">正常</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {isOwner ? (
                          <span className="text-[11px] font-medium text-slate-400">最高權限</span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => adminToggleUploadPermission(u.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Upload className="h-3 w-3" />
                              {u.canUpload !== false ? '停用上傳' : '恢復上傳'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                banned ? adminBanUser(u.id, 0) : adminBanUser(u.id, 7, '違反班級影像規範')
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                            >
                              <Ban className="h-3 w-3" />
                              {banned ? '解封' : '封禁7天'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`確定要移除帳戶 ${u.email} 嗎？`)) {
                                  adminDeleteUser(u.id);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" />
                              移除
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 檢測閾值設定 */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="glass-panel max-w-2xl space-y-5 rounded-3xl p-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              影像品質提醒閾值設定
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              調整色偏、夜間亮度與不雅影像初篩的提醒門檻。
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                嚴重色偏上限
              </label>
              <input
                type="number"
                min={15}
                max={80}
                value={formSettings.strictColorCastThreshold}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, strictColorCastThreshold: e.target.value }))
                }
                className="campus-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                夜間最低亮度 (0-255)
              </label>
              <input
                type="number"
                min={20}
                max={130}
                value={formSettings.minBrightnessThreshold}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, minBrightnessThreshold: e.target.value }))
                }
                className="campus-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                不雅膚色閾值 (0-1)
              </label>
              <input
                type="number"
                step="0.02"
                min={0.2}
                max={0.85}
                value={formSettings.maxSkinRatioThreshold}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, maxSkinRatioThreshold: e.target.value }))
                }
                className="campus-input"
              />
            </div>
          </div>

          <button type="submit" className="campus-btn-primary">
            <Save className="h-4 w-4" />
            <span>儲存設定</span>
          </button>
        </form>
      )}

      {/* 操作稽核紀錄 */}
      {subTab === 'logs' && (
        <div className="glass-panel rounded-3xl p-5">
          {auditLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              尚無管理操作紀錄。
            </p>
          ) : (
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-1 rounded-xl border border-slate-100 bg-white/80 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/80 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-campus-50 px-2 py-0.5 font-bold text-campus-800 dark:bg-campus-900 dark:text-campus-200">
                      {log.action}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">{log.detail}</span>
                  </div>
                  <div className="shrink-0 font-mono text-[11px] text-slate-400">
                    {log.actorEmail} · {new Date(log.timestamp).toLocaleString('zh-TW')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedPhoto && (
        <PhotoDetailModal
          photo={selectedPhoto}
          mode="admin"
          onClose={() => setSelectedPhoto(null)}
        />
      )}
    </div>
  );
}
