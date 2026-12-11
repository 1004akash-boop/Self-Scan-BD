import { createWorker, OEM, PSM, type Worker } from 'tesseract.js';
import type { DocumentCategory, ExtractedDocumentData, ExtractionResponsePayload } from '../types';
import { releaseCanvas, renderOcrEnhancedCanvas } from './documentImage';
import { extractLinesFromPage, parseOcrLinesToDocument } from './documentParser';

let workerInstance: Worker | null = null;
let workerInitPromise: Promise<Worker> | null = null;
let activeProgressCallback: ((status: string, progress: number) => void) | null = null;

async function getOrCreateOcrWorker(): Promise<Worker> {
  if (workerInstance) {
    return workerInstance;
  }
  if (workerInitPromise) {
    return workerInitPromise;
  }

  workerInitPromise = (async () => {
    const worker = await createWorker(['eng', 'ben'], OEM.LSTM_ONLY, {
      workerPath: '/ocr/worker.min.js',
      corePath: '/ocr/core',
      langPath: '/ocr/lang',
      cacheMethod: 'none',
      gzip: true,
      workerBlobURL: false,
      logger: (msg) => {
        if (activeProgressCallback && typeof msg.progress === 'number') {
          activeProgressCallback(msg.status || '', msg.progress);
        }
      },
    });

    await worker.setParameters({
      tessedit_pageseg_mode: PSM.AUTO,
      preserve_interword_spaces: '1',
      user_defined_dpi: '240',
      tessedit_do_invert: '0',
    });

    workerInstance = worker;
    return worker;
  })();

  try {
    return await workerInitPromise;
  } catch (err) {
    workerInitPromise = null;
    workerInstance = null;
    throw err;
  }
}

/**
 * Preloads the local Bengali + English OCR worker in browser memory for zero-delay scanning.
 */
export function warmupOcrWorker(): void {
  void getOrCreateOcrWorker().catch(() => {
    // Silent warmup failure will surface clearly if user initiates extraction
  });
}

export async function terminateOcrWorker(): Promise<void> {
  workerInitPromise = null;
  if (workerInstance) {
    const w = workerInstance;
    workerInstance = null;
    await w.terminate().catch(() => {});
  }
}

function countMeaningfulFields(data: ExtractedDocumentData): number {
  let count = 0;
  for (const [key, val] of Object.entries(data)) {
    if (key === 'documentType') continue;
    if (typeof val === 'string' && val.trim().length > 0) count++;
  }
  return count;
}

async function recognizeCanvas(
  worker: Worker,
  canvas: HTMLCanvasElement,
  documentCategory: DocumentCategory,
  angleDeg: number
): Promise<{
  payload: ExtractionResponsePayload;
  pageConfidence: number;
  meaningfulCount: number;
  isPortrait: boolean;
  rotatedDataUrl?: string;
}> {
  const isPortrait = canvas.height > canvas.width * 1.1;
  const result = await worker.recognize(canvas, {}, { text: true, blocks: true });
  const lines = extractLinesFromPage(result.data);
  const rawTextFromLines = lines.map((l) => l.text).join('\n').trim();
  const rawText = rawTextFromLines || (result.data.text || '').trim();
  const payload = parseOcrLinesToDocument(lines, documentCategory, rawText);
  const meaningfulCount = countMeaningfulFields(payload.data);

  let rotatedDataUrl: string | undefined;
  if (angleDeg !== 0 && meaningfulCount > 0) {
    const previewCanvas = document.createElement('canvas');
    previewCanvas.width = canvas.width;
    previewCanvas.height = canvas.height;
    const pCtx = previewCanvas.getContext('2d');
    if (pCtx) {
      pCtx.drawImage(canvas, 0, 0);
      rotatedDataUrl = previewCanvas.toDataURL('image/jpeg', 0.84);
    }
    releaseCanvas(previewCanvas);
  }

  return {
    payload,
    pageConfidence: typeof result.data.confidence === 'number' ? result.data.confidence : 0,
    meaningfulCount,
    isPortrait,
    rotatedDataUrl,
  };
}

export interface LocalOcrResult {
  payload: ExtractionResponsePayload;
  previewUrl: string;
}

/**
 * Runs 100% browser-based Bengali + English OCR using a reusable Tesseract.js worker.
 * Releases all temporary image canvas buffers immediately once recognition completes.
 */
export async function extractDocumentLocally(
  processedDataUrl: string,
  documentCategory: DocumentCategory,
  manualRotationDeg: number,
  onProgress?: (stage: 'model' | 'ocr', percent: number) => void,
  preBuiltOcrCanvas?: HTMLCanvasElement | null
): Promise<LocalOcrResult> {
  activeProgressCallback = (status, progress) => {
    if (!onProgress) return;
    const lower = status.toLowerCase();
    if (lower.includes('recogniz')) {
      onProgress('ocr', Math.round(progress * 100));
    } else {
      onProgress('model', Math.round(progress * 100));
    }
  };

  let primaryCanvas: HTMLCanvasElement | null = preBuiltOcrCanvas ?? null;
  try {
    const worker = await getOrCreateOcrWorker();
    const maxSide = documentCategory === 'birth_registration' ? 1750 : 1500;
    if (!primaryCanvas) {
      primaryCanvas = await renderOcrEnhancedCanvas(processedDataUrl, 0, maxSide);
    }

    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
    let best = await recognizeCanvas(worker, primaryCanvas, documentCategory, 0);

    // If multi-column layout segmentation missed fields, try a single-block pass on the same canvas
    if (best.meaningfulCount < 3) {
      try {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const blockAttempt = await recognizeCanvas(worker, primaryCanvas, documentCategory, 0);
        const attemptScore = blockAttempt.meaningfulCount * 25 + blockAttempt.pageConfidence;
        const bestScore = best.meaningfulCount * 25 + best.pageConfidence;
        if (attemptScore > bestScore) {
          best = blockAttempt;
        }
      } finally {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO }).catch(() => {});
      }
    }

    releaseCanvas(primaryCanvas);
    primaryCanvas = null;

    // Fast orientation recovery only if user didn't rotate manually and initial pass was sparse
    if (manualRotationDeg === 0 && best.meaningfulCount < 2 && best.pageConfidence < 55) {
      const candidateAngles =
        documentCategory === 'nid' && best.isPortrait ? [90, 270] : [180, 90];

      for (const angle of candidateAngles) {
        let rotCanvas: HTMLCanvasElement | null = null;
        try {
          rotCanvas = await renderOcrEnhancedCanvas(processedDataUrl, angle, 1280);
          const attempt = await recognizeCanvas(worker, rotCanvas, documentCategory, angle);
          const attemptScore = attempt.meaningfulCount * 25 + attempt.pageConfidence;
          const bestScore = best.meaningfulCount * 25 + best.pageConfidence;
          if (attemptScore > bestScore) {
            best = attempt;
          }
          if (attempt.meaningfulCount >= 3 && attempt.pageConfidence >= 58) {
            break;
          }
        } finally {
          releaseCanvas(rotCanvas);
        }
      }
    }

    return {
      payload: best.payload,
      previewUrl: best.rotatedDataUrl ?? processedDataUrl,
    };
  } finally {
    releaseCanvas(primaryCanvas);
    activeProgressCallback = null;
  }
}
