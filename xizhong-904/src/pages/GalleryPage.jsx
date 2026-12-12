import React, { useState, useMemo } from 'react';
import {
  Search,
  ThumbsUp,
  MessageCircle,
  Send,
  Trash2,
  Ban,
  Images,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PHOTO_STATUS,
  PHOTO_STATUS_LABELS,
  SCENE_TAGS,
  GROUP_TAGS,
} from '../utils/constants';
import AvatarBadge from '../components/AvatarBadge';
import PhotoDetailModal from '../components/PhotoDetailModal';
import RichText from '../components/RichText';

export default function GalleryPage() {
  const {
    photos,
    directoryProfiles,
    likesByPhoto,
    commentsByPhoto,
    blockedUserIds,
    currentUser,
    isAdmin,
    setActiveTab,
    openProfile,
    togglePhotoLike,
    addPhotoComment,
    deletePhotoComment,
    blockUser,
  } = useApp();

  const [query, setQuery] = useState('');
  const [sceneFilter, setSceneFilter] = useState('全部');
  const [groupFilter, setGroupFilter] = useState('全部');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [openCommentsFor, setOpenCommentsFor] = useState({});
  const [commentInputs, setCommentInputs] = useState({});

  const profileMap = useMemo(() => {
    const map = {};
    for (const p of directoryProfiles) map[p.id] = p;
    return map;
  }, [directoryProfiles]);

  // 隱私與審核可見度規則：
  // 1. 自己可以看到自己的所有狀態（pending/approved/rejected）
  // 2. 其他人僅能看到已核准（approved）的照片
  // 3. 已封鎖對象的貼文不顯示
  const visiblePhotos = useMemo(() => {
    return photos.filter((photo) => {
      if (blockedUserIds.includes(photo.uploaderId)) return false;

      const isMine = currentUser && photo.uploaderId === currentUser.id;
      if (!isMine && photo.status !== PHOTO_STATUS.APPROVED) return false;

      if (sceneFilter !== '全部' && photo.category !== sceneFilter) return false;
      if (groupFilter !== '全部' && photo.groupTag !== groupFilter) return false;

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const commentsText = (commentsByPhoto[photo.id] || []).map((c) => c.content).join(' ');
        const hay = `${photo.title} ${photo.description} ${photo.uploaderName} ${photo.uploaderClass} ${commentsText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [photos, blockedUserIds, currentUser, sceneFilter, groupFilter, query, commentsByPhoto]);

  const handleCommentSubmit = async (e, photoId) => {
    e.preventDefault();
    const text = commentInputs[photoId] || '';
    const ok = await addPhotoComment(photoId, text);
    if (ok) {
      setCommentInputs((prev) => ({ ...prev, [photoId]: '' }));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8 sm:space-y-6">
      {/* 標題與搜尋 */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-campus-700 dark:text-campus-300">
            CAMPUS FEED
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            班級影像動態牆
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            支援 #話題標籤、@提及成員，點擊照片即可進入專屬留言頁。
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋 #標籤、成員、標題..."
            className="campus-input py-2 pl-9 text-xs"
          />
        </div>
      </div>

      {/* FB 式發佈提示條 */}
      <div className="glass-panel flex items-center gap-3 rounded-2xl p-3.5 sm:p-4">
        <AvatarBadge user={currentUser} size="sm" />
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className="flex min-h-[42px] flex-1 items-center justify-between rounded-full border border-slate-200/80 bg-slate-100/80 px-4 py-2 text-left text-xs font-medium text-slate-500 transition hover:bg-slate-200/60 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <span className="truncate">
            {currentUser
              ? `${currentUser.lastName}${currentUser.firstName}，想分享什麼校園時刻嗎？`
              : '登入並上傳照片，分享給全班同學...'}
          </span>
          <Upload className="h-4 w-4 shrink-0 text-campus-600 dark:text-campus-300" />
        </button>
      </div>

      {/* 雙層標籤篩選列 */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['全部', ...SCENE_TAGS].map((tag) => (
            <button
              key={tag}
              onClick={() => setSceneFilter(tag)}
              className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sceneFilter === tag
                  ? 'bg-campus-700 text-white shadow-sm dark:bg-campus-600'
                  : 'border border-slate-200 bg-white/80 text-slate-600 hover:border-campus-200 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['全部', ...GROUP_TAGS].map((tag) => (
            <button
              key={tag}
              onClick={() => setGroupFilter(tag)}
              className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                groupFilter === tag
                  ? 'bg-sunlit-600 text-white shadow-sm dark:bg-sunlit-500'
                  : 'border border-slate-200 bg-white/80 text-slate-600 hover:border-sunlit-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* FB 貼文動態流（不顯示任何品質結果或技術參數） */}
      {visiblePhotos.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl py-16 text-center">
          <Images className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
            目前沒有符合條件的動態貼文
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            可切換標籤或前往「上傳」分頁分享第一張照片。
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visiblePhotos.map((photo) => {
            const uploaderProfile = profileMap[photo.uploaderId] || {
              lastName: photo.uploaderName?.slice(0, 1) || '成',
              firstName: photo.uploaderName?.slice(1) || '員',
              avatar: { type: 'preset', value: 'preset-campus-teal' },
            };
            const likes = likesByPhoto[photo.id] || [];
            const likedByMe = currentUser && likes.includes(currentUser.id);
            const comments = commentsByPhoto[photo.id] || [];
            const commentsOpen = Boolean(openCommentsFor[photo.id]);
            const isMine = currentUser && photo.uploaderId === currentUser.id;

            const statusClass = {
              [PHOTO_STATUS.APPROVED]: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
              [PHOTO_STATUS.PENDING]: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
              [PHOTO_STATUS.REJECTED]: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
            }[photo.status];

            return (
              <article key={photo.id} className="glass-panel overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5">
                  <button
                    type="button"
                    onClick={() => photo.uploaderId && openProfile(photo.uploaderId)}
                    className="flex items-center gap-3 text-left group"
                  >
                    <AvatarBadge user={uploaderProfile} size="sm" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 group-hover:underline dark:text-white">
                          {photo.uploaderName}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {photo.uploaderClass}-{photo.uploaderSeat}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{new Date(photo.uploadedAt).toLocaleString('zh-TW')}</span>
                        <span>·</span>
                        <span className="font-semibold text-campus-700 dark:text-campus-300">
                          {photo.category}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-sunlit-700 dark:text-amber-300">
                          {photo.groupTag}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    {isMine && (
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusClass}`}>
                        {PHOTO_STATUS_LABELS[photo.status]}
                      </span>
                    )}
                    {currentUser && photo.uploaderId && !isMine && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`確定要封鎖 ${photo.uploaderName} 嗎？封鎖後將隱藏對方的所有貼文。`)) {
                            blockUser(photo.uploaderId);
                          }
                        }}
                        className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                        title="封鎖此用戶"
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-3 sm:px-5">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">{photo.title}</h2>
                  {photo.description && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      <RichText text={photo.description} onHashtagClick={(tag) => setQuery(tag)} />
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  className="block w-full bg-slate-950 focus:outline-none"
                >
                  <img
                    src={photo.staticPreviewUrl || photo.thumbnailUrl}
                    alt={photo.title}
                    className="max-h-[480px] w-full object-contain transition duration-300 hover:opacity-95"
                  />
                </button>

                <div className="px-4 py-2.5 sm:px-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span>{likes.length} 人覺得讚</span>
                    <span>{comments.length} 則留言</span>
                  </div>

                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => togglePhotoLike(photo.id)}
                      className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                        likedByMe
                          ? 'bg-campus-50 text-campus-700 dark:bg-campus-950/70 dark:text-campus-300'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      <span>讚</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenCommentsFor((prev) => ({ ...prev, [photo.id]: !prev[photo.id] }))
                      }
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>留言</span>
                    </button>
                  </div>
                </div>

                {commentsOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60 sm:px-5">
                    <div className="space-y-2.5">
                      {comments.length === 0 ? (
                        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                          目前還沒有留言，支援 #標籤 或 @姓名！
                        </p>
                      ) : (
                        comments.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-start justify-between gap-2 rounded-2xl bg-white px-3.5 py-2 text-xs shadow-sm dark:bg-slate-800"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {c.author_name}
                                </span>
                                <span className="text-[10px] text-slate-400">{c.author_class}</span>
                              </div>
                              <p className="mt-0.5 text-slate-700 dark:text-slate-200">
                                <RichText text={c.content} onHashtagClick={(tag) => setQuery(tag)} />
                              </p>
                            </div>
                            {(isAdmin || currentUser?.id === c.user_id) && (
                              <button
                                type="button"
                                onClick={() => deletePhotoComment(photo.id, c.id)}
                                className="p-1 text-slate-400 hover:text-rose-500"
                                title="刪除留言"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {currentUser && (
                      <form
                        onSubmit={(e) => handleCommentSubmit(e, photo.id)}
                        className="mt-3 flex gap-2"
                      >
                        <input
                          type="text"
                          value={commentInputs[photo.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [photo.id]: e.target.value }))
                          }
                          placeholder="寫下留言（支援 #標籤 或 @姓名）..."
                          className="campus-input py-2 text-xs"
                        />
                        <button type="submit" className="campus-btn-primary px-3.5 py-2">
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {selectedPhoto && (
        <PhotoDetailModal
          photo={selectedPhoto}
          mode="gallery"
          onClose={() => setSelectedPhoto(null)}
          onHashtagClick={(tag) => setQuery(tag)}
        />
      )}
    </div>
  );
}
