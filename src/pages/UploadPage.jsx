import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Lock,
  Loader2,
  HardDrive,
  AlertTriangle,
  Sparkles,
  Trash2,
  Plus,
  Info,
  Crop,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { inspectImageFile } from '../utils/imageAnalyzer';
import ImageCropModal from '../components/ImageCropModal';
import {
  MIN_RESOLUTION_LABEL,
  MIN_RESOLUTION_SHORT_SIDE,
  SCENE_TAGS,
  GROUP_TAGS,
} from '../utils/constants';

export default function UploadPage() {
  const {
    currentUser,
    isBanned,
    canCurrentUserUpload,
    setAuthModalOpen,
    settings,
    uploadPhotosBatch,
    setActiveTab,
    showToast,
  } = useApp();

  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState([]); // [{ id, file, inspecting, inspection, title, description, category, groupTag }]
  const [defaultCategory, setDefaultCategory] = useState(SCENE_TAGS[0]);
  const [defaultGroupTag, setDefaultGroupTag] = useState(GROUP_TAGS[0]);
  const [sharedDescription, setSharedDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [croppingItem, setCroppingItem] = useState(null); // { id, src, fileName }

  const addFiles = async (fileList) => {
    const validFiles = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      showToast('請選擇圖片檔案（JPG、PNG、WEBP 等）', 'error');
      return;
    }

    const newEntries = validFiles.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      inspecting: true,
      inspection: null,
      title: file.name.replace(/\.[^.]+$/, ''),
      description: sharedDescription,
      category: defaultCategory,
      groupTag: defaultGroupTag,
    }));

    setItems((prev) => [...prev, ...newEntries]);

    // 平行檢測每張照片（未通過僅提示，不阻擋上傳）
    await Promise.all(
      newEntries.map(async (entry) => {
        try {
          const result = await inspectImageFile(entry.file, settings);
          setItems((prev) =>
            prev.map((it) =>
              it.id === entry.id ? { ...it, inspecting: false, inspection: result } : it
            )
          );
        } catch {
          setItems((prev) =>
            prev.map((it) => (it.id === entry.id ? { ...it, inspecting: false } : it))
          );
        }
      })
    );
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleOpenCrop = (item) => {
    if (item.inspection?.dataUrl) {
      setCroppingItem({ id: item.id, src: item.inspection.dataUrl, fileName: item.file.name });
    }
  };

  const handleCropConfirm = async (blob) => {
    if (!croppingItem) return;
    const targetId = croppingItem.id;
    const newName = croppingItem.fileName.replace(/\.[^.]+$/, '') + '.jpg';
    const croppedFile = new File([blob], newName, { type: 'image/jpeg' });
    setCroppingItem(null);

    updateItem(targetId, { file: croppedFile, inspecting: true });
    try {
      const result = await inspectImageFile(croppedFile, settings);
      updateItem(targetId, { inspecting: false, inspection: result });
      showToast('照片已裁剪更新', 'success');
    } catch {
      updateItem(targetId, { inspecting: false });
    }
  };

  const applyTagsToAll = () => {
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        category: defaultCategory,
        groupTag: defaultGroupTag,
        description: sharedDescription || it.description,
      }))
    );
    showToast('已套用標籤與說明至目前所有待傳照片', 'info');
  };

  const anyInspecting = items.some((it) => it.inspecting);
  const readyItems = items.filter((it) => !it.inspecting && it.inspection);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (readyItems.length === 0 || anyInspecting) return;
    setUploading(true);
    try {
      await uploadPhotosBatch(readyItems);
      setItems([]);
      setSharedDescription('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setActiveTab('gallery');
    } catch (err) {
      showToast(err.message || '上傳失敗', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      {/* 標題與雲端狀態 */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-campus-700 dark:text-campus-300">
            UPLOAD STUDIO
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            批次上傳校園照片
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            可一次選取多張照片。上傳後預設為待審核，通過管理員審核後即公開於檔案庫動態牆。
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <HardDrive className="h-4 w-4 text-campus-700 dark:text-campus-300" />
          <span>已連線雲端儲存與資料庫</span>
        </div>
      </div>

      {!currentUser ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-10 text-center sm:p-14">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-campus-100 text-campus-700 dark:bg-campus-900/70 dark:text-campus-200">
            <Lock className="h-8 w-8" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold text-slate-900 dark:text-white">
            上傳前請先登入 Google 帳戶
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            請先完成身分驗證再上傳照片。首次登入會引導填寫班級（901-908）、座號與姓名。
          </p>
          <button onClick={() => setAuthModalOpen(true)} className="campus-btn-primary mt-6 px-6 py-3">
            前往 Google 登入／註冊
          </button>
        </div>
      ) : !canCurrentUserUpload ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50/60 p-10 text-center dark:border-rose-900 dark:bg-rose-950/40">
          <AlertTriangle className="h-10 w-10 text-rose-600 dark:text-rose-400" />
          <h2 className="mt-4 text-lg font-extrabold text-rose-900 dark:text-rose-200">
            {isBanned ? '您的帳戶目前已暫時封禁' : '您的上傳權限已被管理員移除'}
          </h2>
          <p className="mt-2 text-sm text-rose-800/80 dark:text-rose-300">
            {isBanned && currentUser.bannedUntil
              ? `解封時間：${new Date(currentUser.bannedUntil).toLocaleString('zh-TW')}（原因：${currentUser.banReason || '未說明'}）`
              : '如有疑問，請聯繫班級管理員協助確認。'}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 拖曳選擇多張照片區 */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`glass-panel group flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
              dragging
                ? 'border-campus-500 bg-campus-50/70 scale-[1.01] dark:bg-campus-950/60'
                : 'border-campus-200/90 hover:border-campus-400 hover:bg-white/90 dark:border-slate-700 dark:hover:border-campus-500 dark:hover:bg-slate-900/90'
            }`}
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-campus-100 text-campus-700 transition-transform duration-300 group-hover:-translate-y-1 dark:bg-campus-900/80 dark:text-campus-200">
              {items.length > 0 ? <Plus className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              {items.length > 0 ? '點擊或拖曳繼續加入更多照片' : '拖曳多張照片到此處，或點擊選擇檔案'}
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              建議短邊達 {MIN_RESOLUTION_SHORT_SIDE} px（{MIN_RESOLUTION_LABEL}）以上、光線充足且色彩自然；未達建議條件仍可送出，系統僅會顯示提醒。
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
          </div>

          {/* 批次標籤預設工具列 */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-campus-600 dark:text-campus-300" />
                <span>貼文標籤與共同說明</span>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={applyTagsToAll}
                  className="campus-btn-secondary py-1.5 text-xs"
                >
                  套用到全部 {items.length} 張
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  場景標籤
                </label>
                <div className="flex gap-1.5">
                  {SCENE_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setDefaultCategory(tag)}
                      className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                        defaultCategory === tag
                          ? 'bg-campus-700 text-white dark:bg-campus-600'
                          : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  對象標籤
                </label>
                <div className="flex gap-1.5">
                  {GROUP_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setDefaultGroupTag(tag)}
                      className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                        defaultGroupTag === tag
                          ? 'bg-sunlit-600 text-white dark:bg-sunlit-500'
                          : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  貼文動態說明（選填）
                </label>
                <input
                  type="text"
                  value={sharedDescription}
                  onChange={(e) => setSharedDescription(e.target.value)}
                  placeholder="寫下想分享的校園故事..."
                  className="campus-input py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* 待上傳照片列表 */}
          {items.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {items.map((item) => {
                  const failedChecks = (item.inspection?.checks || []).filter((c) => !c.passed);
                  return (
                    <div
                      key={item.id}
                      className="glass-panel overflow-hidden rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex gap-3">
                        <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                          {item.inspection?.thumbnailUrl ? (
                            <img
                              src={item.inspection.thumbnailUrl}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-white">
                              <Loader2 className="h-5 w-5 animate-spin" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              required
                              value={item.title}
                              onChange={(e) => updateItem(item.id, { title: e.target.value })}
                              placeholder="照片標題"
                              className="campus-input py-1.5 text-xs font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => handleOpenCrop(item)}
                              disabled={item.inspecting}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-campus-50 hover:text-campus-700 dark:hover:bg-campus-950/60 dark:hover:text-campus-300"
                              title="裁剪照片"
                            >
                              <Crop className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              title="移除此張"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="flex gap-2">
                            <select
                              value={item.category}
                              onChange={(e) => updateItem(item.id, { category: e.target.value })}
                              className="campus-input py-1 text-[11px] font-semibold"
                            >
                              {SCENE_TAGS.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                            <select
                              value={item.groupTag}
                              onChange={(e) => updateItem(item.id, { groupTag: e.target.value })}
                              className="campus-input py-1 text-[11px] font-semibold"
                            >
                              {GROUP_TAGS.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(item.id, { description: e.target.value })}
                        placeholder="這張照片的補充說明（選填）"
                        className="campus-input py-1.5 text-xs"
                      />

                      {/* 溫馨提醒（未通過僅提醒，不會封鎖上傳） */}
                      {!item.inspecting && failedChecks.length > 0 && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 p-2.5 text-[11px] text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          <div>
                            <span className="font-bold">品質提醒（仍可上傳）：</span>
                            {failedChecks.map((c) => c.label).join('、')}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/80">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  已準備 <span className="font-bold text-slate-900 dark:text-white">{readyItems.length}</span> 張照片（送出後預設為「待審核」，僅自己與管理員可見）
                </div>
                <button
                  type="submit"
                  disabled={readyItems.length === 0 || anyInspecting || uploading}
                  className="campus-btn-primary px-6 py-3"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>批次上傳中...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-4 w-4" />
                      <span>送出全部 {readyItems.length} 張照片</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      <ImageCropModal
        imageSrc={croppingItem?.src}
        title="裁剪上傳照片"
        defaultAspect="4:3"
        onCancel={() => setCroppingItem(null)}
        onConfirm={handleCropConfirm}
      />
    </div>
  );
}
