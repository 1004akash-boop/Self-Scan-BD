import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Contrast,
  Crop,
  Loader2,
  RotateCcw,
  RotateCw,
  ScanLine,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import type { TranslationCopy } from '../i18n';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_CROP,
  renderRotatedPreviewUrl,
  type CropRect,
  type ImageAdjustments,
} from '../utils/documentImage';

interface DocumentEditorProps {
  t: TranslationCopy;
  sourceImage: string;
  fileName: string;
  pageCount: number;
  currentPage: number;
  onChangePage: (page: number) => void;
  adjustments: ImageAdjustments;
  onChangeAdjustments: (next: ImageAdjustments) => void;
  crop: CropRect;
  onChangeCrop: (next: CropRect) => void;
  isExtracting: boolean;
  cooldownSeconds?: number;
  extractionStage: string | null;
  onExtract: () => void;
  onReplaceFile: () => void;
  onResetAll: () => void;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export function DocumentEditor({
  t,
  sourceImage,
  fileName,
  pageCount,
  currentPage,
  onChangePage,
  adjustments,
  onChangeAdjustments,
  crop,
  onChangeCrop,
  isExtracting,
  cooldownSeconds = 0,
  extractionStage,
  onExtract,
  onReplaceFile,
  onResetAll,
}: DocumentEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(sourceImage);
  const [activeHandle, setActiveHandle] = useState<DragHandle>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startCrop: CropRect;
  } | null>(null);

  // Only re-render lightweight preview canvas when rotation or tilt changes (debounced for tilt slider).
  // Brightness, contrast, and grayscale apply instantaneously via GPU CSS filters below.
  useEffect(() => {
    let cancelled = false;
    if (adjustments.rotationDeg === 0 && adjustments.tiltDeg === 0) {
      setPreviewUrl(sourceImage);
      return;
    }

    const delay = adjustments.tiltDeg !== 0 ? 45 : 0;
    const timer = window.setTimeout(() => {
      renderRotatedPreviewUrl(sourceImage, adjustments.rotationDeg, adjustments.tiltDeg)
        .then((url) => {
          if (!cancelled) setPreviewUrl(url);
        })
        .catch(() => {
          if (!cancelled) setPreviewUrl(sourceImage);
        });
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sourceImage, adjustments.rotationDeg, adjustments.tiltDeg]);

  // Pointer drag logic for interactive crop box (supports desktop mouse & mobile touch)
  useEffect(() => {
    if (!activeHandle) return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = containerRef.current;
      const start = dragStartRef.current;
      if (!container || !start) return;

      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - start.clientX) / rect.width;
      const dy = (e.clientY - start.clientY) / rect.height;
      const s = start.startCrop;
      const minSize = 0.12;

      let next: CropRect = { ...s };

      if (activeHandle === 'move') {
        next.x = Math.max(0, Math.min(1 - s.width, s.x + dx));
        next.y = Math.max(0, Math.min(1 - s.height, s.y + dy));
      } else if (activeHandle === 'nw') {
        const newX = Math.max(0, Math.min(s.x + s.width - minSize, s.x + dx));
        const newY = Math.max(0, Math.min(s.y + s.height - minSize, s.y + dy));
        next = {
          x: newX,
          y: newY,
          width: s.x + s.width - newX,
          height: s.y + s.height - newY,
        };
      } else if (activeHandle === 'ne') {
        const right = Math.min(1, Math.max(s.x + minSize, s.x + s.width + dx));
        const newY = Math.max(0, Math.min(s.y + s.height - minSize, s.y + dy));
        next = {
          x: s.x,
          y: newY,
          width: right - s.x,
          height: s.y + s.height - newY,
        };
      } else if (activeHandle === 'sw') {
        const newX = Math.max(0, Math.min(s.x + s.width - minSize, s.x + dx));
        const bottom = Math.min(1, Math.max(s.y + minSize, s.y + s.height + dy));
        next = {
          x: newX,
          y: s.y,
          width: s.x + s.width - newX,
          height: bottom - s.y,
        };
      } else if (activeHandle === 'se') {
        const right = Math.min(1, Math.max(s.x + minSize, s.x + s.width + dx));
        const bottom = Math.min(1, Math.max(s.y + minSize, s.y + s.height + dy));
        next = {
          x: s.x,
          y: s.y,
          width: right - s.x,
          height: bottom - s.y,
        };
      }

      onChangeCrop(next);
    };

    const handlePointerUp = () => {
      setActiveHandle(null);
      dragStartRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [activeHandle, onChangeCrop]);

  const startDrag = (handle: DragHandle) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startCrop: crop,
    };
    setActiveHandle(handle);
  };

  const applyAspectCrop = (ratio: number | null) => {
    if (!ratio) {
      onChangeCrop(DEFAULT_CROP);
      return;
    }
    const container = containerRef.current;
    const imgRatio = container ? container.clientWidth / Math.max(1, container.clientHeight) : 1.33;

    // Fit centered box with target aspect ratio inside 0.88 of frame
    let w = 0.88;
    let h = (w * imgRatio) / ratio;
    if (h > 0.88) {
      h = 0.88;
      w = (h * ratio) / imgRatio;
    }
    onChangeCrop({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      width: w,
      height: h,
    });
  };

  const handleAutoEnhance = () => {
    onChangeAdjustments({
      ...adjustments,
      brightness: 6,
      contrast: 26,
      sharpen: true,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.editor.previewTitle}
          </h3>
          <p className="mt-0.5 truncate text-xs text-slate-500">{fileName}</p>
        </div>

        <div className="flex items-center gap-2">
          {pageCount > 1 && (
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
              <button
                type="button"
                disabled={currentPage <= 1 || isExtracting}
                onClick={() => onChangePage(currentPage - 1)}
                aria-label="Previous PDF page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-1.5 text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                {t.editor.pdfPage} {currentPage} {t.editor.of} {pageCount}
              </span>
              <button
                type="button"
                disabled={currentPage >= pageCount || isExtracting}
                onClick={() => onChangePage(currentPage + 1)}
                aria-label="Next PDF page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={isExtracting}
            onClick={onReplaceFile}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.editor.replaceFile}</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.editor.resetAll}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Preview + Interactive Crop, Right Controls */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12 items-start">
        {/* Preview & Interactive Crop Canvas */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
          <div
            ref={containerRef}
            className="relative inline-block max-h-[440px] overflow-hidden rounded-lg select-none touch-none shadow-sm"
          >
            <img
              src={previewUrl}
              alt="Uploaded document preview"
              referrerPolicy="no-referrer"
              draggable={false}
              style={{
                filter: [
                  adjustments.brightness !== 0 ? `brightness(${100 + adjustments.brightness}%)` : '',
                  adjustments.contrast !== 0 ? `contrast(${100 + adjustments.contrast}%)` : '',
                  adjustments.grayscale ? 'grayscale(100%)' : '',
                ]
                  .filter(Boolean)
                  .join(' ') || undefined,
              }}
              className="block max-h-[440px] w-auto max-w-full object-contain"
            />

            {/* Interactive Crop Selection Box */}
            <div
              onPointerDown={startDrag('move')}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
                height: `${crop.height * 100}%`,
              }}
              className="absolute cursor-move border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]"
            >
              {/* Rule-of-thirds hairline grid */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {/* Corner Drag Handles (44px hit areas for comfortable mobile touch) */}
              <button
                type="button"
                aria-label="Crop top-left corner"
                onPointerDown={startDrag('nw')}
                className="absolute -left-3 -top-3 flex h-7 w-7 cursor-nwse-resize items-center justify-center touch-none"
              >
                <span className="h-3.5 w-3.5 rounded-sm border-2 border-blue-600 bg-white shadow" />
              </button>
              <button
                type="button"
                aria-label="Crop top-right corner"
                onPointerDown={startDrag('ne')}
                className="absolute -right-3 -top-3 flex h-7 w-7 cursor-nesw-resize items-center justify-center touch-none"
              >
                <span className="h-3.5 w-3.5 rounded-sm border-2 border-blue-600 bg-white shadow" />
              </button>
              <button
                type="button"
                aria-label="Crop bottom-left corner"
                onPointerDown={startDrag('sw')}
                className="absolute -bottom-3 -left-3 flex h-7 w-7 cursor-nesw-resize items-center justify-center touch-none"
              >
                <span className="h-3.5 w-3.5 rounded-sm border-2 border-blue-600 bg-white shadow" />
              </button>
              <button
                type="button"
                aria-label="Crop bottom-right corner"
                onPointerDown={startDrag('se')}
                className="absolute -bottom-3 -right-3 flex h-7 w-7 cursor-nwse-resize items-center justify-center touch-none"
              >
                <span className="h-3.5 w-3.5 rounded-sm border-2 border-blue-600 bg-white shadow" />
              </button>
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-slate-500">{t.editor.cropHint}</p>
        </div>

        {/* Preprocessing Controls Panel */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Crop Presets */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Crop className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              <span>{t.editor.cropPresets.full} / Crop</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyAspectCrop(null)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                {t.editor.cropPresets.reset}
              </button>
              <button
                type="button"
                onClick={() => applyAspectCrop(1.586)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                {t.editor.cropPresets.nidCard}
              </button>
              <button
                type="button"
                onClick={() => applyAspectCrop(0.75)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                {t.editor.cropPresets.certificate}
              </button>
              <button
                type="button"
                onClick={handleAutoEnhance}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.editor.autoEnhance}</span>
              </button>
            </div>
          </div>

          {/* Rotate & Straighten */}
          <div className="border-t border-slate-100 pt-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeAdjustments({
                    ...adjustments,
                    rotationDeg: (adjustments.rotationDeg + 270) % 360,
                  })
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.editor.rotateLeft}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeAdjustments({
                    ...adjustments,
                    rotationDeg: (adjustments.rotationDeg + 90) % 360,
                  })
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.editor.rotateRight}</span>
              </button>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                <span>{t.editor.straighten}</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {adjustments.tiltDeg > 0 ? `+${adjustments.tiltDeg}` : adjustments.tiltDeg}°
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={15}
                step={1}
                value={adjustments.tiltDeg}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    tiltDeg: Number(e.target.value),
                  })
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Brightness, Contrast & Grayscale */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Sun className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  {t.editor.brightness}
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {adjustments.brightness > 0
                    ? `+${adjustments.brightness}`
                    : adjustments.brightness}
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={40}
                step={2}
                value={adjustments.brightness}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    brightness: Number(e.target.value),
                  })
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Contrast className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  {t.editor.contrast}
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {adjustments.contrast > 0
                    ? `+${adjustments.contrast}`
                    : adjustments.contrast}
                </span>
              </div>
              <input
                type="range"
                min={-30}
                max={60}
                step={2}
                value={adjustments.contrast}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    contrast: Number(e.target.value),
                  })
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onChangeAdjustments({
                    ...adjustments,
                    grayscale: !adjustments.grayscale,
                  })
                }
                aria-pressed={adjustments.grayscale}
                className={`min-h-[40px] flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  adjustments.grayscale
                    ? 'border-blue-700 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {t.editor.bwFilter}
              </button>

              <button
                type="button"
                onClick={() => onChangeAdjustments(DEFAULT_ADJUSTMENTS)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                {t.editor.resetAdjustments}
              </button>
            </div>
          </div>

          {/* Primary Extract CTA */}
          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={isExtracting || cooldownSeconds > 0}
              onClick={onExtract}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{t.editor.extractingButton}</span>
                </>
              ) : cooldownSeconds > 0 ? (
                <>
                  <ScanLine className="h-4 w-4" aria-hidden="true" />
                  <span>{t.editor.cooldownButton(cooldownSeconds)}</span>
                </>
              ) : (
                <>
                  <ScanLine className="h-4 w-4" aria-hidden="true" />
                  <span>{t.editor.extractButton}</span>
                </>
              )}
            </button>
            {isExtracting && (
              <p className="mt-2.5 text-center text-xs font-medium text-blue-700" role="status">
                {extractionStage || t.editor.extractingHint}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
