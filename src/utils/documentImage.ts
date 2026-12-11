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
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  canvas.width = 0;
  canvas.height = 0;
  return dataUrl;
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

    // Estimate background color from outer border corners and ensure corners are reasonably uniform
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

    for (const off of cornerOffsets) {
      const cornerDrift =
        Math.abs(data[off] - bgR) +
        Math.abs(data[off + 1] - bgG) +
        Math.abs(data[off + 2] - bgB);
      if (cornerDrift > 110) {
        return DEFAULT_CROP;
      }
    }

    const colorDiffThreshold = 14;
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

    // Conservative threshold + 6% padding so thin headers or edge digits are never clipped
    const minFgRatio = 0.008;
    let top = 0;
    while (top < h * 0.28 && rowForegroundRatio(top) < minFgRatio) top++;

    let bottom = h - 1;
    while (bottom > h * 0.72 && rowForegroundRatio(bottom) < minFgRatio) bottom--;

    let left = 0;
    while (left < w * 0.28 && colForegroundRatio(left) < minFgRatio) left++;

    let right = w - 1;
    while (right > w * 0.72 && colForegroundRatio(right) < minFgRatio) right--;

    const normX = Math.max(0, left / w - 0.06);
    const normY = Math.max(0, top / h - 0.06);
    const normMaxX = Math.min(1, (right + 1) / w + 0.06);
    const normMaxY = Math.min(1, (bottom + 1) / h + 0.06);

    const cropW = normMaxX - normX;
    const cropH = normMaxY - normY;

    if (cropW >= 0.45 && cropH >= 0.45 && (cropW < 0.9 || cropH < 0.9)) {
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

  const preview = canvas.toDataURL('image/jpeg', 0.85);
  canvas.width = 0;
  canvas.height = 0;
  return preview;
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
 * Crops first, applies smart resolution scaling (1440px for NID / 1650px for Birth Certificates),
 * runs optional preprocessing filters, and exports a compact 0.84 JPEG ready for fast OCR.
 */
export async function renderProcessedDocumentImage(
  sourceDataUrl: string,
  adjustments: ImageAdjustments,
  crop: CropRect,
  documentCategory: DocumentCategory = 'nid'
): Promise<string> {
  const img = await loadHtmlImage(sourceDataUrl);
  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    throw new Error('Invalid image dimensions.');
  }

  const targetMaxDim = documentCategory === 'birth_registration' ? 1650 : 1440;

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
  if (filters && 'filter' in outCtx) {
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

  const encoded = outCanvas.toDataURL('image/jpeg', 0.84);
  outCanvas.width = 0;
  outCanvas.height = 0;
  if (!encoded || !encoded.startsWith('data:image/') || encoded.length < 100) {
    throw new Error('Failed to encode processed image.');
  }
  return encoded;
}

export function releaseCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

function applyContrastStretchInPlace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const pixelCount = w * h;
  const hist = new Uint32Array(256);

  for (let i = 0; i < data.length; i += 4) {
    const lum = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
    hist[lum]++;
  }

  const lowTarget = Math.floor(pixelCount * 0.03);
  const highTarget = Math.floor(pixelCount * 0.97);
  let sum = 0;
  let low = 0;
  let high = 255;
  for (let v = 0; v < 256; v++) {
    sum += hist[v];
    if (sum >= lowTarget) {
      low = v;
      break;
    }
  }
  sum = 0;
  for (let v = 0; v < 256; v++) {
    sum += hist[v];
    if (sum >= highTarget) {
      high = v;
      break;
    }
  }

  const range = high - low;
  if (range > 32 && range < 210) {
    const scale = 255 / range;
    for (let i = 0; i < data.length; i += 4) {
      const stretched = Math.max(0, Math.min(255, Math.round((data[i] - low) * scale)));
      data[i] = stretched;
      data[i + 1] = stretched;
      data[i + 2] = stretched;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Single-pass crop + preview + sharp OCR canvas renderer (1500px NID / 1750px BDRIS)
 * avoiding duplicate JPEG encode/decode cycles while preserving crisp Bangla diacritics.
 */
export async function renderFastOcrBundle(
  sourceDataUrl: string,
  adjustments: ImageAdjustments,
  crop: CropRect,
  documentCategory: DocumentCategory = 'nid'
): Promise<{ previewUrl: string; ocrCanvas: HTMLCanvasElement }> {
  const img = await loadHtmlImage(sourceDataUrl);
  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    throw new Error('Invalid image dimensions.');
  }

  const targetMaxDim = documentCategory === 'birth_registration' ? 1750 : 1500;
  const totalRad = ((adjustments.rotationDeg + adjustments.tiltDeg) * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(totalRad));
  const absSin = Math.abs(Math.sin(totalRad));

  const natRotW = img.naturalWidth * absCos + img.naturalHeight * absSin;
  const natRotH = img.naturalWidth * absSin + img.naturalHeight * absCos;

  const rawCropW = Math.max(16, crop.width * natRotW);
  const rawCropH = Math.max(16, crop.height * natRotH);
  const cropMaxSide = Math.max(rawCropW, rawCropH);
  const scaleFactor = cropMaxSide > targetMaxDim ? targetMaxDim / cropMaxSide : 1;

  const outW = Math.max(16, Math.round(rawCropW * scaleFactor));
  const outH = Math.max(16, Math.round(rawCropH * scaleFactor));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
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
  if (filters && 'filter' in outCtx) {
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

  const previewUrl = outCanvas.toDataURL('image/jpeg', 0.86);
  if (!previewUrl || !previewUrl.startsWith('data:image/') || previewUrl.length < 100) {
    releaseCanvas(outCanvas);
    throw new Error('Failed to encode processed image.');
  }

  // Apply grayscale + gentle contrast stretch directly on the crisp canvas for Tesseract
  applyContrastStretchInPlace(outCtx, outW, outH);
  return { previewUrl, ocrCanvas: outCanvas };
}

/**
 * Produces a high-contrast grayscale canvas sized for fast Tesseract.js OCR
 * on Android and desktop browsers, supporting optional 90/180/270 rotation checks.
 */
export async function renderOcrEnhancedCanvas(
  processedDataUrl: string,
  extraRotationDeg = 0,
  maxSidePx = 1500
): Promise<HTMLCanvasElement> {
  const img = await loadHtmlImage(processedDataUrl);
  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    throw new Error('Invalid image dimensions.');
  }

  const swap = extraRotationDeg === 90 || extraRotationDeg === 270;
  const baseW = swap ? img.naturalHeight : img.naturalWidth;
  const baseH = swap ? img.naturalWidth : img.naturalHeight;
  const maxSide = Math.max(baseW, baseH);
  const scale = maxSide > maxSidePx ? maxSidePx / maxSide : 1;

  const w = Math.max(16, Math.round(baseW * scale));
  const h = Math.max(16, Math.round(baseH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  if (extraRotationDeg !== 0) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((extraRotationDeg * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }

  applyContrastStretchInPlace(ctx, w, h);
  return canvas;
}

/**
 * Synchronous pre-render key combining source slice + adjustments + crop + document type
 * so identical re-scans skip both Canvas re-encoding and backend OCR requests.
 */
export function buildPreprocessSignature(
  sourceDataUrl: string,
  adjustments: ImageAdjustments,
  crop: CropRect,
  documentCategory: DocumentCategory
): string {
  const srcKey = `${sourceDataUrl.length}:${sourceDataUrl.slice(0, 48)}:${sourceDataUrl.slice(-48)}`;
  const adjKey = `${adjustments.rotationDeg}:${adjustments.tiltDeg}:${adjustments.brightness}:${adjustments.contrast}:${adjustments.grayscale ? 1 : 0}:${adjustments.sharpen ? 1 : 0}`;
  const cropKey = `${crop.x.toFixed(4)},${crop.y.toFixed(4)},${crop.width.toFixed(4)},${crop.height.toFixed(4)}`;
  return `${documentCategory}|${srcKey}|${adjKey}|${cropKey}`;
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
