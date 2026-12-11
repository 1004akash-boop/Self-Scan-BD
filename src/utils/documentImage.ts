import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { DocumentCategory } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface CropRect {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  width: number; // 0..1 normalized
  height: number; // 0..1 normalized
}

export interface ImageAdjustments {
  rotationDeg: number; // 0, 90, 180, 270
  tiltDeg: number; // -15..15 fine straighten
  brightness: number; // -40..40
  contrast: number; // -30..60
  grayscale: boolean;
  sharpen: boolean;
}

export const DEFAULT_CROP: CropRect = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
};

export const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  rotationDeg: 0,
  tiltDeg: 0,
  brightness: 0,
  contrast: 0,
  grayscale: false,
  sharpen: false,
};

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load document image.'));
    el.src = src;
  });
}

export async function loadImageFromFile(file: File): Promise<{
  imageDataUrl: string;
  pageCount: number;
  pdfDoc?: pdfjsLib.PDFDocumentProxy;
}> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdfDoc = await loadingTask.promise;
    const dataUrl = await renderPdfPageToDataUrl(pdfDoc, 1);
    return {
      imageDataUrl: dataUrl,
      pageCount: pdfDoc.numPages,
      pdfDoc,
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  return {
    imageDataUrl: dataUrl,
    pageCount: 1,
  };
}

export async function renderPdfPageToDataUrl(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number
): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const targetMaxDim = 1800;
  const maxSide = Math.max(baseViewport.width, baseViewport.height);
  const scale = Math.min(2.6, Math.max(1.5, targetMaxDim / maxSide));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  }).promise;

  // JPEG 0.92 encodes significantly faster than full PNG while preserving crisp Bangla diacritics
  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Automatically detects uniform outer margins around a card or certificate on a tiny downsampled buffer
 * so only the document area is framed for OCR. Falls back safely to full-frame when edge-to-edge.
 */
export async function detectDocumentCropBounds(sourceDataUrl: string): Promise<CropRect> {
  try {
    const img = await loadHtmlImage(sourceDataUrl);
    const sampleSize = 144;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const w = aspect >= 1 ? sampleSize : Math.max(32, Math.round(sampleSize * aspect));
    const h = aspect >= 1 ? Math.max(32, Math.round(sampleSize / aspect)) : sampleSize;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return DEFAULT_CROP;

    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);

    // Estimate background color from outer border corners
    const cornerOffsets = [
      0,
      (w - 1) * 4,
      (h - 1) * w * 4,
      ((h - 1) * w + (w - 1)) * 4,
    ];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const off of cornerOffsets) {
      bgR += data[off];
      bgG += data[off + 1];
      bgB += data[off + 2];
    }
    bgR /= 4;
    bgG /= 4;
    bgB /= 4;

    const colorDiffThreshold = 26;
    const rowForegroundRatio = (y: number): number => {
      let fg = 0;
      const rowStart = y * w * 4;
      for (let x = 0; x < w; x++) {
        const idx = rowStart + x * 4;
        const diff =
          Math.abs(data[idx] - bgR) +
          Math.abs(data[idx + 1] - bgG) +
          Math.abs(data[idx + 2] - bgB);
        if (diff > colorDiffThreshold * 3) fg++;
      }
      return fg / w;
    };

    const colForegroundRatio = (x: number): number => {
      let fg = 0;
      for (let y = 0; y < h; y++) {
        const idx = (y * w + x) * 4;
        const diff =
          Math.abs(data[idx] - bgR) +
          Math.abs(data[idx + 1] - bgG) +
          Math.abs(data[idx + 2] - bgB);
        if (diff > colorDiffThreshold * 3) fg++;
      }
      return fg / h;
    };

    const minFgRatio = 0.08;
    let top = 0;
    while (top < h * 0.35 && rowForegroundRatio(top) < minFgRatio) top++;

    let bottom = h - 1;
    while (bottom > h * 0.65 && rowForegroundRatio(bottom) < minFgRatio) bottom--;

    let left = 0;
    while (left < w * 0.35 && colForegroundRatio(left) < minFgRatio) left++;

    let right = w - 1;
    while (right > w * 0.65 && colForegroundRatio(right) < minFgRatio) right--;

    const normX = Math.max(0, left / w - 0.02);
    const normY = Math.max(0, top / h - 0.02);
    const normMaxX = Math.min(1, (right + 1) / w + 0.02);
    const normMaxY = Math.min(1, (bottom + 1) / h + 0.02);

    const cropW = normMaxX - normX;
    const cropH = normMaxY - normY;

    // Only apply auto-trim if meaningful margins (>8%) were found and box stays valid
    if (cropW >= 0.35 && cropH >= 0.35 && (cropW < 0.94 || cropH < 0.94)) {
      return {
        x: Number(normX.toFixed(4)),
        y: Number(normY.toFixed(4)),
        width: Number(cropW.toFixed(4)),
        height: Number(cropH.toFixed(4)),
      };
    }

    return DEFAULT_CROP;
  } catch {
    return DEFAULT_CROP;
  }
}

/**
 * Lightweight preview renderer (max 960px) used ONLY when rotation or tilt changes.
 * Brightness, contrast, and grayscale are rendered at 0ms GPU speed via CSS filters in the editor.
 */
export async function renderRotatedPreviewUrl(
  sourceDataUrl: string,
  rotationDeg: number,
  tiltDeg: number
): Promise<string> {
  if (rotationDeg === 0 && tiltDeg === 0) {
    return sourceDataUrl;
  }

  const img = await loadHtmlImage(sourceDataUrl);
  const totalRad = ((rotationDeg + tiltDeg) * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(totalRad));
  const absSin = Math.abs(Math.sin(totalRad));

  const rawMax = Math.max(img.naturalWidth, img.naturalHeight);
  const scaleFactor = rawMax > 960 ? 960 / rawMax : 1;
  const srcW = Math.round(img.naturalWidth * scaleFactor);
  const srcH = Math.round(img.naturalHeight * scaleFactor);

  const rotW = Math.max(1, Math.round(srcW * absCos + srcH * absSin));
  const rotH = Math.max(1, Math.round(srcW * absSin + srcH * absCos));

  const canvas = document.createElement('canvas');
  canvas.width = rotW;
  canvas.height = rotH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return sourceDataUrl;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, rotW, rotH);
  ctx.translate(rotW / 2, rotH / 2);
  ctx.rotate(totalRad);
  ctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);

  return canvas.toDataURL('image/jpeg', 0.85);
}

function applyFastUnsharpMask(imageData: ImageData): ImageData {
  const { width, height, data } = imageData;
  const output = new Uint8ClampedArray(data);
  const stride = width * 4;

  // Interior pixels only (skipping 1px border avoids branch checks inside tight loop)
  for (let y = 1; y < height - 1; y++) {
    const row = y * stride;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x * 4;
      for (let c = 0; c < 3; c++) {
        const p = idx + c;
        const center = data[p];
        const avg = (data[p - stride] + data[p + stride] + data[p - 4] + data[p + 4]) >> 2;
        const val = center + ((center - avg) * 45) / 100;
        output[p] = val < 0 ? 0 : val > 255 ? 255 : val | 0;
      }
    }
  }

  return new ImageData(output, width, height);
}

/**
 * Crops first, applies smart resolution scaling (1560px for NID / 1800px for Birth Certificates),
 * runs optional preprocessing filters, and exports a compact 0.86 JPEG ready for fast OCR.
 */
export async function renderProcessedDocumentImage(
  sourceDataUrl: string,
  adjustments: ImageAdjustments,
  crop: CropRect,
  documentCategory: DocumentCategory = 'nid'
): Promise<string> {
  const img = await loadHtmlImage(sourceDataUrl);
  const targetMaxDim = documentCategory === 'birth_registration' ? 1800 : 1560;

  const totalRad = ((adjustments.rotationDeg + adjustments.tiltDeg) * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(totalRad));
  const absSin = Math.abs(Math.sin(totalRad));

  // Virtual rotated dimensions at natural resolution
  const natRotW = img.naturalWidth * absCos + img.naturalHeight * absSin;
  const natRotH = img.naturalWidth * absSin + img.naturalHeight * absCos;

  // Compute cropped output dimensions scaled cleanly to targetMaxDim
  const rawCropW = Math.max(16, crop.width * natRotW);
  const rawCropH = Math.max(16, crop.height * natRotH);
  const cropMaxSide = Math.max(rawCropW, rawCropH);
  const scaleFactor = cropMaxSide > targetMaxDim ? targetMaxDim / cropMaxSide : 1;

  const outW = Math.max(16, Math.round(rawCropW * scaleFactor));
  const outH = Math.max(16, Math.round(rawCropH * scaleFactor));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, outW, outH);

  const brightnessPct = 100 + adjustments.brightness;
  const contrastPct = 100 + adjustments.contrast;
  const filters = [
    brightnessPct !== 100 ? `brightness(${brightnessPct}%)` : '',
    contrastPct !== 100 ? `contrast(${contrastPct}%)` : '',
    adjustments.grayscale ? 'grayscale(100%)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const cropOffsetX = crop.x * natRotW * scaleFactor;
  const cropOffsetY = crop.y * natRotH * scaleFactor;
  const scaledCenterX = (natRotW * scaleFactor) / 2;
  const scaledCenterY = (natRotH * scaleFactor) / 2;
  const drawW = img.naturalWidth * scaleFactor;
  const drawH = img.naturalHeight * scaleFactor;

  outCtx.save();
  if (filters) {
    outCtx.filter = filters;
  }
  outCtx.translate(scaledCenterX - cropOffsetX, scaledCenterY - cropOffsetY);
  outCtx.rotate(totalRad);
  outCtx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  outCtx.restore();

  if (adjustments.sharpen) {
    const imgData = outCtx.getImageData(0, 0, outW, outH);
    const sharpened = applyFastUnsharpMask(imgData);
    outCtx.putImageData(sharpened, 0, 0);
  }

  return outCanvas.toDataURL('image/jpeg', 0.86);
}

/**
 * Generates an in-memory SHA-256 fingerprint for deduplicating identical document scans.
 */
export async function computeScanFingerprint(
  processedDataUrl: string,
  documentCategory: DocumentCategory
): Promise<string> {
  const input = `${documentCategory}:${processedDataUrl}`;
  if (window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    const bytes = new Uint8Array(hashBuffer);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }
  return `${documentCategory}:${processedDataUrl.length}:${processedDataUrl.slice(-64)}`;
}
