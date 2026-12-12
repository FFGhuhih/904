import React, { useState, useEffect, useRef } from 'react';
import { X, ZoomIn, ZoomOut, Check, Move } from 'lucide-react';

export default function AvatarCropModal({ imageSrc, onCancel, onConfirm }) {
  const [zoom, setZoom] = useState(1.1);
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

  const boxSize = 260;
  const baseScale = Math.max(boxSize / imgMeta.w, boxSize / imgMeta.h);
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
    const outSize = 320;
    const ratio = outSize / boxSize;
    const canvas = document.createElement('canvas');
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f2321';
    ctx.fillRect(0, 0, outSize, outSize);

    const drawW = imgMeta.w * effectiveScale * ratio;
    const drawH = imgMeta.h * effectiveScale * ratio;
    const drawX = (outSize - drawW) / 2 + offset.x * ratio;
    const drawY = (outSize - drawH) / 2 + offset.y * ratio;

    ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);
    canvas.toBlob(
      (blob) => {
        if (blob) onConfirm(blob);
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="glass-panel-strong w-full max-w-sm overflow-hidden rounded-3xl border border-white/80 dark:border-slate-700 animate-fade-in-up">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">裁剪大頭貼</h3>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center p-6">
          <div
            className="relative overflow-hidden rounded-full border-4 border-campus-500/80 bg-slate-900 shadow-lg cursor-grab active:cursor-grabbing select-none"
            style={{ width: boxSize, height: boxSize }}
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
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Move className="h-3.5 w-3.5" />
            <span>拖曳圖片調整位置，使用下方拉桿縮放</span>
          </div>

          <div className="mt-4 flex w-full items-center gap-3">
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

          <div className="mt-6 flex w-full gap-2.5">
            <button type="button" onClick={onCancel} className="campus-btn-secondary flex-1">
              取消
            </button>
            <button type="button" onClick={handleConfirm} className="campus-btn-primary flex-1">
              <Check className="h-4 w-4" />
              <span>套用頭像</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
