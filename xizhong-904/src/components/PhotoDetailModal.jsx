import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  Camera,
  SlidersHorizontal,
  FileCode2,
  MapPin,
  ThumbsUp,
  Send,
  Trash2,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PHOTO_STATUS, PHOTO_STATUS_LABELS } from '../utils/constants';
import RichText from './RichText';
import AvatarBadge from './AvatarBadge';

function MetadataRow({ label, value, mono = false }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 text-xs last:border-none dark:border-slate-800">
      <span className="shrink-0 font-medium text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={`break-all text-right font-semibold text-slate-800 dark:text-slate-100 ${mono ? 'font-mono text-[11px]' : ''}`}
      >
        {String(value)}
      </span>
    </div>
  );
}

export default function PhotoDetailModal({ photo, mode = 'gallery', onClose, onHashtagClick }) {
  const {
    resolvePhotoFullUrl,
    currentUser,
    isAdmin,
    directoryProfiles,
    likesByPhoto,
    commentsByPhoto,
    togglePhotoLike,
    addPhotoComment,
    deletePhotoComment,
    openProfile,
  } = useApp();

  const [fullUrl, setFullUrl] = useState(photo?.staticPreviewUrl || photo?.thumbnailUrl || '');
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    let alive = true;
    if (photo) {
      resolvePhotoFullUrl(photo).then((url) => {
        if (alive && url) setFullUrl(url);
      });
    }
    return () => {
      alive = false;
    };
  }, [photo, resolvePhotoFullUrl]);

  if (!photo) return null;

  const isAdminMode = mode === 'admin' && isAdmin;
  const meta = photo.metadata || {};
  const exif = meta.exif || {};
  const analysis = meta.analysis || {};
  const likes = likesByPhoto[photo.id] || [];
  const likedByMe = currentUser && likes.includes(currentUser.id);
  const comments = commentsByPhoto[photo.id] || [];
  const uploaderProfile = directoryProfiles.find((p) => p.id === photo.uploaderId) || {
    lastName: photo.uploaderName?.slice(0, 1) || '成',
    firstName: photo.uploaderName?.slice(1) || '員',
    avatar: { type: 'preset', value: 'preset-campus-teal' },
  };

  const statusStyle = {
    [PHOTO_STATUS.APPROVED]: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800',
    [PHOTO_STATUS.PENDING]: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800',
    [PHOTO_STATUS.REJECTED]: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800',
  }[photo.status] || 'bg-slate-100 text-slate-700 border-slate-200';

  const handleDownload = () => {
    if (!fullUrl) return;
    const a = document.createElement('a');
    a.href = fullUrl;
    a.download = photo.fileName || `${photo.title}.jpg`;
    a.click();
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    const ok = await addPhotoComment(photo.id, commentText);
    if (ok) setCommentText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="glass-panel-strong relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/80 dark:border-slate-700 lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md transition hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          aria-label="關閉視窗"
        >
          <X className="h-4 w-4" />
        </button>

        {/* 左側：高畫質預覽區 */}
        <div className="flex flex-1 flex-col justify-between bg-slate-950 p-3 sm:p-4 lg:w-3/5 lg:p-6">
          <div className="flex min-h-[220px] flex-1 items-center justify-center overflow-hidden rounded-2xl bg-slate-900/90">
            <img
              src={fullUrl}
              alt={photo.title}
              className="max-h-[50vh] w-auto max-w-full rounded-xl object-contain lg:max-h-[70vh]"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-bold sm:text-lg">{photo.title}</h2>
                {(isAdminMode || currentUser?.id === photo.uploaderId) && (
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle}`}>
                    {PHOTO_STATUS_LABELS[photo.status] || photo.status}
                  </span>
                )}
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                  {photo.category} · {photo.groupTag}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-300">
                {photo.uploaderClass}-{photo.uploaderSeat} {photo.uploaderName} ·{' '}
                {new Date(photo.uploadedAt).toLocaleString('zh-TW')}
              </p>
            </div>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-campus-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-campus-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>下載原圖</span>
            </button>
          </div>
        </div>

        {/* 右側：檔案庫模式顯示純留言與互動；管理面板模式顯示全部技術與機制參數 */}
        <div className="flex w-full flex-col overflow-y-auto bg-white p-4 dark:bg-slate-900 sm:p-6 lg:w-2/5">
          {!isAdminMode ? (
            <div className="flex flex-1 flex-col justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (photo.uploaderId) {
                      onClose();
                      openProfile(photo.uploaderId);
                    }
                  }}
                  className="flex items-center gap-3 text-left group"
                >
                  <AvatarBadge user={uploaderProfile} size="sm" />
                  <div>
                    <div className="text-sm font-bold text-slate-900 group-hover:underline dark:text-white">
                      {photo.uploaderName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {photo.uploaderClass} 班 ·{' '}
                      {photo.uploaderSeat === '導師' ? '導師' : `${photo.uploaderSeat} 號`}
                    </div>
                  </div>
                </button>

                {photo.description && (
                  <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <RichText
                      text={photo.description}
                      onHashtagClick={(tag) => {
                        onClose();
                        onHashtagClick?.(tag);
                      }}
                    />
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-y border-slate-100 py-2.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => togglePhotoLike(photo.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      likedByMe
                        ? 'bg-campus-50 text-campus-700 dark:bg-campus-950/70 dark:text-campus-300'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    <span>讚 ({likes.length})</span>
                  </button>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <MessageCircle className="h-4 w-4" />
                    <span>{comments.length} 則留言</span>
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {comments.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                      目前還沒有留言，支援輸入 #標籤 或 @姓名！
                    </p>
                  ) : (
                    comments.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-start justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {c.author_name}
                            </span>
                            <span className="text-[10px] text-slate-400">{c.author_class}</span>
                          </div>
                          <p className="mt-0.5 text-slate-700 dark:text-slate-200">
                            <RichText
                              text={c.content}
                              onHashtagClick={(tag) => {
                                onClose();
                                onHashtagClick?.(tag);
                              }}
                            />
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
              </div>

              {currentUser && (
                <form onSubmit={handleCommentSubmit} className="mt-2 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="寫下留言（可使用 #標籤 或 @姓名）..."
                    className="campus-input py-2 text-xs"
                  />
                  <button type="submit" className="campus-btn-primary px-3.5 py-2">
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {photo.description && (
                <div className="rounded-2xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {photo.description}
                </div>
              )}

              {/* 管理面板專屬：所有機制量測參數（不顯示是否通過） */}
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-campus-800 dark:text-campus-300">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>色彩與檢測機制量測參數</span>
                </h3>
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                  <MetadataRow label="平均亮度 (0-255)" value={analysis.avgBrightness} mono />
                  <MetadataRow label="暗部像素比例" value={analysis.darkPixelRatio !== undefined ? `${(analysis.darkPixelRatio * 100).toFixed(1)}%` : null} mono />
                  <MetadataRow label="高光像素比例" value={analysis.brightPixelRatio !== undefined ? `${(analysis.brightPixelRatio * 100).toFixed(1)}%` : null} mono />
                  <MetadataRow label="對比標準差" value={analysis.contrastStd} mono />
                  <MetadataRow label="清晰度評分" value={analysis.sharpnessScore !== undefined ? `${analysis.sharpnessScore} / 100` : null} mono />
                  <MetadataRow label="平均 RGB 通道" value={analysis.avgR !== undefined ? `R ${analysis.avgR} / G ${analysis.avgG} / B ${analysis.avgB}` : null} mono />
                  <MetadataRow label="色偏偏差指數" value={analysis.colorCastScore} mono />
                  <MetadataRow label="色偏方向" value={analysis.colorCastDirection} />
                  <MetadataRow label="推估色溫" value={analysis.estimatedKelvin ? `${analysis.estimatedKelvin} K` : null} mono />
                  <MetadataRow label="膚色像素佔比" value={analysis.skinToneRatio !== undefined ? `${(analysis.skinToneRatio * 100).toFixed(1)}%` : null} mono />
                </div>

                {analysis.histogram && (
                  <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      RGB 色彩分佈直方圖
                    </div>
                    <div className="flex h-16 items-end gap-0.5">
                      {analysis.histogram.r.map((_, idx) => {
                        const max = Math.max(
                          ...analysis.histogram.r,
                          ...analysis.histogram.g,
                          ...analysis.histogram.b,
                          1
                        );
                        const rH = (analysis.histogram.r[idx] / max) * 100;
                        const gH = (analysis.histogram.g[idx] / max) * 100;
                        const bH = (analysis.histogram.b[idx] / max) * 100;
                        return (
                          <div key={idx} className="relative flex h-full flex-1 items-end justify-center gap-[1px]">
                            <div className="w-1/3 rounded-t-sm bg-rose-400/75" style={{ height: `${Math.max(2, rH)}%` }} />
                            <div className="w-1/3 rounded-t-sm bg-emerald-400/75" style={{ height: `${Math.max(2, gH)}%` }} />
                            <div className="w-1/3 rounded-t-sm bg-sky-400/75" style={{ height: `${Math.max(2, bH)}%` }} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-campus-800 dark:text-campus-300">
                  <FileCode2 className="h-4 w-4" />
                  <span>檔案完整規格</span>
                </h3>
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                  <MetadataRow label="原始檔名" value={meta.fileName || photo.fileName} mono />
                  <MetadataRow label="檔案大小" value={meta.fileSizeKB ? `${meta.fileSizeKB} KB (${meta.fileSizeMB} MB)` : null} mono />
                  <MetadataRow label="MIME 格式" value={meta.mimeType} mono />
                  <MetadataRow label="解析度" value={meta.width && meta.height ? `${meta.width} x ${meta.height} px` : null} mono />
                  <MetadataRow label="百萬像素" value={meta.megapixels ? `${meta.megapixels} MP` : null} mono />
                  <MetadataRow label="長寬比 / 方向" value={`${meta.aspectRatio || '未知'} · ${meta.orientation || ''}`} />
                  <MetadataRow label="審核備註" value={photo.reviewNote} />
                  <MetadataRow label="SHA-256 雜湊" value={meta.sha256 ? `${meta.sha256.slice(0, 20)}...` : null} mono />
                </div>
              </section>

              <section>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-campus-800 dark:text-campus-300">
                  <Camera className="h-4 w-4" />
                  <span>相機 EXIF 與拍攝參數</span>
                </h3>
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                  <MetadataRow label="製造商" value={exif.Make || '未包含 EXIF'} />
                  <MetadataRow label="機種型號" value={exif.Model} />
                  <MetadataRow label="鏡頭型號" value={exif.LensModel} />
                  <MetadataRow label="光圈" value={exif.FNumber} mono />
                  <MetadataRow label="快門速度" value={exif.ExposureTime} mono />
                  <MetadataRow label="ISO 感光度" value={exif.ISO} mono />
                  <MetadataRow label="焦距" value={exif.FocalLength} mono />
                  <MetadataRow label="等效 35mm 焦距" value={exif.FocalLengthIn35mmFormat} mono />
                  <MetadataRow label="色彩空間" value={exif.ColorSpace} mono />
                  <MetadataRow label="拍攝時間" value={exif.DateTimeOriginal ? new Date(exif.DateTimeOriginal).toLocaleString('zh-TW') : null} />
                  <MetadataRow label="處理軟體" value={exif.Software} />
                  {(exif.GPSLatitude || exif.GPSLongitude) && (
                    <MetadataRow label="GPS 座標" value={`${exif.GPSLatitude}, ${exif.GPSLongitude}`} mono />
                  )}
                  {exif.GPSAltitude && <MetadataRow label="海拔高度" value={exif.GPSAltitude} mono />}
                </div>
              </section>

              {(exif.GPSLatitude && exif.GPSLongitude) && (
                <div className="flex items-center gap-2 rounded-xl bg-campus-50 px-3 py-2 text-xs text-campus-800 dark:bg-campus-950/60 dark:text-campus-200">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>此照片包含原始拍攝 GPS 定位資訊。</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
