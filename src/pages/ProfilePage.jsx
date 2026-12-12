import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Camera,
  Save,
  Cookie,
  Shield,
  Mail,
  Search,
  Ban,
  ArrowLeft,
  Lock,
  Image as ImageIcon,
  Users,
  Grid,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALLOWED_CLASSES,
  ALLOWED_SEAT_OPTIONS,
  AVATAR_PRESETS,
  PHOTO_STATUS,
  PHOTO_STATUS_LABELS,
  PRIVACY_OPTIONS,
  ROLE_LABELS,
} from '../utils/constants';
import AvatarBadge from '../components/AvatarBadge';
import AvatarCropModal from '../components/AvatarCropModal';
import ImageCropModal from '../components/ImageCropModal';
import PhotoDetailModal from '../components/PhotoDetailModal';

export default function ProfilePage() {
  const {
    currentUser,
    isAdmin,
    viewingProfileId,
    openProfile,
    directoryProfiles,
    blockedUserIds,
    blockUser,
    unblockUser,
    updateProfile,
    photos,
    cookiesSnapshot,
    showToast,
  } = useApp();

  const avatarFileRef = useRef(null);
  const coverFileRef = useRef(null);

  const isOwnProfile = !viewingProfileId || viewingProfileId === currentUser?.id;
  const targetUser = useMemo(() => {
    if (isOwnProfile) return currentUser;
    return directoryProfiles.find((p) => p.id === viewingProfileId) || null;
  }, [isOwnProfile, currentUser, directoryProfiles, viewingProfileId]);

  const [subTab, setSubTab] = useState('posts'); // 'posts' | 'about' | 'directory' | 'blocks'
  const [cropSrc, setCropSrc] = useState(null);
  const [coverCropSrc, setCoverCropSrc] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [memberQuery, setMemberQuery] = useState('');

  const [className, setClassName] = useState(currentUser?.className || '904');
  const [seatNumber, setSeatNumber] = useState(currentUser?.seatNumber || '1');
  const [lastName, setLastName] = useState(currentUser?.lastName || '');
  const [firstName, setFirstName] = useState(currentUser?.firstName || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [privacyLevel, setPrivacyLevel] = useState(currentUser?.privacyLevel || 'public');

  useEffect(() => {
    if (currentUser) {
      setClassName(currentUser.className || '904');
      setSeatNumber(String(currentUser.seatNumber || '1'));
      setLastName(currentUser.lastName || '');
      setFirstName(currentUser.firstName || '');
      setBio(currentUser.bio || '');
      setPrivacyLevel(currentUser.privacyLevel || 'public');
    }
  }, [currentUser]);

  useEffect(() => {
    setSubTab('posts');
  }, [viewingProfileId]);

  if (!currentUser) return null;

  if (!targetUser) {
    return (
      <div className="mx-auto max-w-3xl pb-16">
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Lock className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
            無法檢視此個人檔案
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            該成員可能設定了隱私權限（僅自己或僅同班可見），或帳戶不存在。
          </p>
          <button
            type="button"
            onClick={() => openProfile(null)}
            className="campus-btn-primary mt-5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回我的個人中心</span>
          </button>
        </div>
      </div>
    );
  }

  // 相簿照片：自己的看全部狀態；他人的僅看已核准
  const profilePhotos = photos.filter((p) => {
    if (p.uploaderId !== targetUser.id) return false;
    if (isOwnProfile || isAdmin) return true;
    return p.status === PHOTO_STATUS.APPROVED;
  });

  const isBlockedTarget = blockedUserIds.includes(targetUser.id);

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('請選擇圖片檔案作為頭像', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('請選擇圖片檔案作為封面', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCoverCropSrc(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile({
      className,
      seatNumber,
      lastName,
      firstName,
      bio,
      privacyLevel,
    });
  };

  const filteredDirectory = directoryProfiles.filter((m) => {
    if (!memberQuery.trim()) return true;
    const q = memberQuery.trim().toLowerCase();
    return `${m.lastName}${m.firstName} ${m.className} ${m.seatNumber}`.toLowerCase().includes(q);
  });

  const blockedUsersList = directoryProfiles.filter((m) => blockedUserIds.includes(m.id));

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      {!isOwnProfile && (
        <button
          type="button"
          onClick={() => openProfile(null)}
          className="campus-btn-secondary py-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>返回我的個人中心</span>
        </button>
      )}

      {/* FB 式封面與大頭貼標頭 */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        <div className="relative h-48 w-full bg-gradient-to-r from-campus-900 via-campus-700 to-sunlit-600 sm:h-64">
          {targetUser.coverUrl && (
            <img
              src={targetUser.coverUrl}
              alt="個人封面"
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

          {isOwnProfile && (
            <>
              <button
                type="button"
                onClick={() => coverFileRef.current?.click()}
                className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 text-xs font-bold text-slate-800 shadow-md transition hover:bg-white dark:bg-slate-900/90 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>更換封面照片</span>
              </button>
              <input
                ref={coverFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverUpload}
              />
            </>
          )}
        </div>

        <div className="px-6 pb-5">
          <div className="relative -mt-12 flex flex-col items-start justify-between gap-4 sm:-mt-14 sm:flex-row sm:items-end">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
              <div className="relative">
                <AvatarBadge user={targetUser} size="xl" className="ring-4 ring-white dark:ring-slate-900" />
                {isOwnProfile && (
                  <>
                    <button
                      type="button"
                      onClick={() => avatarFileRef.current?.click()}
                      className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-campus-700 text-white shadow-md transition hover:bg-campus-800"
                      title="上傳並裁剪頭像"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                    <input
                      ref={avatarFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                  </>
                )}
              </div>

              <div className="pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {targetUser.lastName}
                    {targetUser.firstName}
                  </h1>
                  <span className="rounded-full bg-campus-100 px-3 py-0.5 text-xs font-bold text-campus-800 dark:bg-campus-900/80 dark:text-campus-200">
                    {targetUser.className} 班 ·{' '}
                    {targetUser.seatNumber === '導師' ? '導師' : `${targetUser.seatNumber} 號`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Shield className="h-3 w-3" />
                    {ROLE_LABELS[targetUser.role] || '使用者'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {targetUser.bio || '尚未填寫個人簡介'}
                </p>
              </div>
            </div>

            {!isOwnProfile && (
              <button
                type="button"
                onClick={() =>
                  isBlockedTarget ? unblockUser(targetUser.id) : blockUser(targetUser.id)
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  isBlockedTarget
                    ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                <Ban className="h-3.5 w-3.5" />
                <span>{isBlockedTarget ? '已封鎖（點擊解除）' : '封鎖此用戶'}</span>
              </button>
            )}
          </div>

          {/* FB 式個人頁籤列 */}
          <div className="mt-5 flex flex-wrap gap-1 border-t border-slate-200/70 pt-3 dark:border-slate-800">
            {[
              { id: 'posts', label: `相簿貼文 (${profilePhotos.length})`, icon: Grid },
              ...(isOwnProfile
                ? [
                    { id: 'about', label: '資料與隱私設定', icon: UserCheck },
                    { id: 'directory', label: '查詢他人中心', icon: Users },
                    { id: 'blocks', label: `封鎖名單 (${blockedUserIds.length})`, icon: Ban },
                  ]
                : []),
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-campus-700 text-white shadow-sm dark:bg-campus-600'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 分頁內容 1：相簿貼文 */}
      {subTab === 'posts' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profilePhotos.length === 0 ? (
            <div className="glass-panel col-span-full rounded-3xl py-12 text-center text-xs text-slate-400 dark:text-slate-500">
              目前沒有可顯示的照片貼文。
            </div>
          ) : (
            profilePhotos.map((p) => {
              const statusBadge = {
                [PHOTO_STATUS.APPROVED]: 'bg-emerald-500/90 text-white',
                [PHOTO_STATUS.PENDING]: 'bg-amber-500/90 text-white',
                [PHOTO_STATUS.REJECTED]: 'bg-rose-500/90 text-white',
              }[p.status];
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPhoto(p)}
                  className="glass-panel group overflow-hidden rounded-2xl text-left transition hover:-translate-y-1"
                >
                  <div className="relative aspect-[16/10] bg-slate-900">
                    <img
                      src={p.staticPreviewUrl || p.thumbnailUrl}
                      alt={p.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {(isOwnProfile || isAdmin) && (
                      <span
                        className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadge}`}
                      >
                        {PHOTO_STATUS_LABELS[p.status]}
                      </span>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {p.title}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {p.category} · {p.groupTag} · {new Date(p.uploadedAt).toLocaleDateString('zh-TW')}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* 分頁內容 2：個人資料、裁剪頭像預設與隱私設定 */}
      {subTab === 'about' && isOwnProfile && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="glass-panel rounded-3xl p-5">
              <div className="mb-3 text-xs font-bold text-slate-700 dark:text-slate-200">
                主題幾何頭像快速切換
              </div>
              <div className="grid grid-cols-2 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected =
                    currentUser.avatar?.type === 'preset' &&
                    currentUser.avatar?.value === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateProfile({ avatar: { type: 'preset', value: preset.id } })}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left text-[11px] font-semibold transition ${
                        selected
                          ? 'border-campus-500 bg-campus-50 text-campus-900 dark:bg-campus-950 dark:text-campus-100'
                          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="h-5 w-5 shrink-0 rounded-full" style={{ background: preset.bg }} />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Cookie className="h-4 w-4 text-sunlit-600 dark:text-amber-400" />
                <span>已記錄網站 Cookie</span>
              </h3>
              <div className="mt-3 max-h-44 space-y-1.5 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/70">
                {cookiesSnapshot.map((c) => (
                  <div
                    key={c.key}
                    className="flex items-center justify-between gap-2 border-b border-slate-200/50 pb-1 text-[11px] last:border-none dark:border-slate-700"
                  >
                    <span className="font-mono font-semibold text-campus-800 dark:text-campus-300">
                      {c.key}
                    </span>
                    <span className="truncate font-mono text-slate-500 dark:text-slate-400">
                      {c.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="glass-panel space-y-4 rounded-3xl p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                編輯個人資料與隱私權
              </h3>
              <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Mail className="h-3.5 w-3.5" />
                {currentUser.email}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  班級 {isAdmin ? '（管理員可自由輸入）' : '（限 901-908）'}
                </label>
                {isAdmin ? (
                  <input
                    type="text"
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="campus-input"
                  />
                ) : (
                  <select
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
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  座號 {isAdmin ? '（管理員可自由輸入）' : ''}
                </label>
                {isAdmin ? (
                  <input
                    type="text"
                    required
                    value={seatNumber}
                    onChange={(e) => setSeatNumber(e.target.value)}
                    className="campus-input"
                  />
                ) : (
                  <select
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
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">姓</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="campus-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">名</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="campus-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                個人檔案隱私權限
              </label>
              <select
                value={privacyLevel}
                onChange={(e) => setPrivacyLevel(e.target.value)}
                className="campus-input"
              >
                {PRIVACY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                個人簡介
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="介紹自己、社團或攝影興趣..."
                className="campus-input resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" className="campus-btn-primary">
                <Save className="h-4 w-4" />
                <span>儲存個人設定</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 分頁內容 3：查詢他人個人中心 */}
      {subTab === 'directory' && isOwnProfile && (
        <div className="glass-panel space-y-4 rounded-3xl p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                查詢全校成員個人中心
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                依對方設定的隱私權限顯示可查詢成員。
              </p>
            </div>
            <div className="relative min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="搜尋姓名、班級、座號..."
                className="campus-input py-2 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDirectory.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openProfile(m.id)}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/80 p-3.5 text-left transition hover:border-campus-400 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-campus-500"
              >
                <AvatarBadge user={m} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {m.lastName}
                    {m.firstName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {m.className} 班 · {m.seatNumber === '導師' ? '導師' : `${m.seatNumber} 號`}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 分頁內容 4：封鎖名單 */}
      {subTab === 'blocks' && isOwnProfile && (
        <div className="glass-panel rounded-3xl p-6">
          <h3 className="mb-4 text-base font-extrabold text-slate-900 dark:text-white">
            個人封鎖名單
          </h3>
          {blockedUserIds.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
              您目前沒有封鎖任何成員。
            </p>
          ) : (
            <div className="space-y-2.5">
              {blockedUserIds.map((id) => {
                const u = blockedUsersList.find((m) => m.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-800/80"
                  >
                    <div className="flex items-center gap-3">
                      <AvatarBadge user={u} size="sm" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {u ? `${u.lastName}${u.firstName}` : '已封鎖成員'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {u ? `${u.className}-${u.seatNumber}` : id}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => unblockUser(id)}
                      className="campus-btn-secondary py-1.5 text-xs"
                    >
                      解除封鎖
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <AvatarCropModal
        imageSrc={cropSrc}
        onCancel={() => setCropSrc(null)}
        onConfirm={(blob) => {
          setCropSrc(null);
          updateProfile({ avatarFile: blob });
        }}
      />

      <ImageCropModal
        imageSrc={coverCropSrc}
        title="裁剪封面照片"
        coverMode
        onCancel={() => setCoverCropSrc(null)}
        onConfirm={(blob) => {
          setCoverCropSrc(null);
          updateProfile({ coverFile: blob });
        }}
      />

      {selectedPhoto && (
        <PhotoDetailModal
          photo={selectedPhoto}
          mode="gallery"
          onClose={() => setSelectedPhoto(null)}
        />
      )}
    </div>
  );
}
