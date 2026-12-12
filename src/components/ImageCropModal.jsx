import React, { useState, useEffect, useRef } from 'react';
import { X, ZoomIn, ZoomOut, Check, Move, Crop } from 'lucide-react';

const ASPECT_PRESETS = [
  { id: '16:9', label: '16:9 橫向', ratio: 16 / 9 },
  { id: '4:3', label: '4:3 標準', ratio: 4 / 3 },
  { id: '1:1', label: '1:1 正方', ratio: 1 },
  { id: '3:4', label: '3:4 直向', ratio: 3 / 4 },
  { id: '9:16', label: '9:16 滿版', ratio: 9 / 16 },
];

export default function ImageCropModal({
  imageSrc,
  title = '裁剪照片',
  defaultAspect = '4:3',
  coverMode = false,
  onCancel,
  onConfirm,
}) {
  const [aspectId, setAspectId] = useState(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imgRef = useRef(null);
  const [imgMeta, setImgMeta] = useState({ w: 1, h: 1 });

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgMeta({ w: img.naturalWidth, h: img.naturalHeight });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  if (!imageSrc) return null;

  const activeRatio = coverMode
    ? 2.6
    : (ASPECT_PRESETS.find((p) => p.id === aspectId)?.ratio || 4 / 3);

  // 計算預覽裁剪框寬高（適應手機與桌面）
  const maxBoxW = 340;
  const maxBoxH = 260;
  let boxW = maxBoxW;
  let boxH = Math.round(boxW / activeRatio);
  if (boxH > maxBoxH) {
    boxH = maxBoxH;
    boxW = Math.round(boxH * activeRatio);
  }

  const baseScale = Math.max(boxW / imgMeta.w, boxH / imgMeta.h);
  const effectiveScale = baseScale * zoom;

  const handlePointerDown = (e) => {
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handlePointerUp = () => setDragging(false);

  const handleConfirm = () => {
    if (!imgRef.current) return;
    // 輸出高畫質圖檔（短邊至少 720px 以上，封面 1400px 寬）
    const outW = coverMode ? 1400 : activeRatio >= 1 ? Math.round(960 * activeRatio) : 960;
    const outH = Math.round(outW / activeRatio);
    const ratio = outW / boxW;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, outW, outH);

    const drawW = imgMeta.w * effectiveScale * ratio;
    const drawH = imgMeta.h * effectiveScale * ratio;
    const drawX = (outW - drawW) / 2 + offset.x * ratio;
    const drawY = (outH - drawH) / 2 + offset.y * ratio;

    ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);
    canvas.toBlob(
      (blob) => {
        if (blob) onConfirm(blob);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm">
      <div className="glass-panel-strong w-full max-w-md overflow-hidden rounded-3xl border border-white/80 dark:border-slate-700 animate-fade-in-up">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-campus-700 dark:text-campus-300" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center p-5">
          {!coverMode && (
            <div className="mb-4 flex flex-wrap justify-center gap-1.5">
              {ASPECT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setAspectId(p.id);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    aspectId === p.id
                      ? 'bg-campus-700 text-white dark:bg-campus-600'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* 互動裁剪視窗 */}
          <div
            className="relative overflow-hidden rounded-2xl border-2 border-campus-500/80 bg-slate-950 shadow-lg cursor-grab active:cursor-grabbing select-none touch-none"
            style={{ width: boxW, height: boxH }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <img
              src={imageSrc}
              alt="裁剪預覽"
              draggable={false}
              className="pointer-events-none max-w-none select-none"
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: imgMeta.w * effectiveScale,
                height: imgMeta.h * effectiveScale,
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
              }}
            />
            {/* 九宮格輔助線 */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/15" />
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Move className="h-3.5 w-3.5" />
            <span>拖曳移動畫面，拉桿調整縮放</span>
          </div>

          <div className="mt-3 flex w-full items-center gap-3">
            <ZoomOut className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-campus-600"
            />
            <ZoomIn className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          </div>

          <div className="mt-5 flex w-full gap-2.5">
            <button type="button" onClick={onCancel} className="campus-btn-secondary flex-1">
              取消
            </button>
            <button type="button" onClick={handleConfirm} className="campus-btn-primary flex-1">
              <Check className="h-4 w-4" />
              <span>套用裁剪</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
