import { useCallback, useEffect, useRef, useState } from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  Camera,
  CreditCard,
  FileText,
  Lock,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { Header } from './components/Header';
import { DocumentEditor } from './components/DocumentEditor';
import { ResultsView } from './components/ResultsView';
import { CameraModal } from './components/CameraModal';
import { Toast, type ToastState, type ToastVariant } from './components/Toast';
import { TRANSLATIONS } from './i18n';
import {
  EMPTY_EXTRACTED_DATA,
  type DocumentCategory,
  type ExtractedDocumentData,
  type ExtractionResponsePayload,
  type UiLanguage,
} from './types';
import {
  buildPreprocessSignature,
  computeScanFingerprint,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_CROP,
  detectDocumentCropBounds,
  loadImageFromFile,
  releaseCanvas,
  renderFastOcrBundle,
  renderPdfPageToDataUrl,
  renderProcessedDocumentImage,
  type CropRect,
  type ImageAdjustments,
} from './utils/documentImage';
import {
  extractDocumentLocally,
  terminateOcrWorker,
  warmupOcrWorker,
} from './utils/localOcr';

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024;
const ACCEPTED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [language, setLanguage] = useState<UiLanguage>('en');
  const [documentCategory, setDocumentCategory] = useState<DocumentCategory>('nid');
  const [viewMode, setViewMode] = useState<'scanner' | 'results'>('scanner');

  // Active document state (kept strictly in memory, cleared on reset)
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [adjustments, setAdjustments] = useState<ImageAdjustments>(DEFAULT_ADJUSTMENTS);
  const [crop, setCrop] = useState<CropRect>(DEFAULT_CROP);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractionStage, setExtractionStage] = useState<string | null>(null);
  const isExtractingRef = useRef<boolean>(false);

  // Results state & in-memory session deduplication cache (text-only payloads, cleared on Reset All or tab close)
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string>('');
  const [extractedData, setExtractedData] = useState<ExtractedDocumentData>(EMPTY_EXTRACTED_DATA);
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [verificationFields, setVerificationFields] = useState<Set<keyof ExtractedDocumentData>>(
    () => new Set()
  );
  const scanCacheRef = useRef<Map<string, ExtractionResponsePayload>>(new Map());
  const signatureToFingerprintRef = useRef<Map<string, string>>(new Map());

  // Toast notification state
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSectionRef = useRef<HTMLElement | null>(null);

  const t = TRANSLATIONS[language];

  const showToast = useCallback((variant: ToastVariant, message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, variant, message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  }, []);

  useEffect(() => {
    const warmupTimer = window.setTimeout(() => {
      warmupOcrWorker();
    }, 350);

    return () => {
      window.clearTimeout(warmupTimer);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      scanCacheRef.current.clear();
      signatureToFingerprintRef.current.clear();
      void terminateOcrWorker();
    };
  }, []);

  const clearTemporaryState = useCallback(
    (clearCache: boolean) => {
      if (pdfDoc) {
        void pdfDoc.cleanup().catch(() => {});
      }
      isExtractingRef.current = false;
      setIsExtracting(false);
      setExtractionStage(null);
      setSourceImage(null);
      setFileName('');
      setPdfDoc(null);
      setPageCount(1);
      setCurrentPage(1);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setCrop(DEFAULT_CROP);
      setProcessedPreviewUrl('');
      setExtractedData(EMPTY_EXTRACTED_DATA);
      setRawOcrText('');
      setVerificationFields(new Set());
      if (clearCache) {
        scanCacheRef.current.clear();
        signatureToFingerprintRef.current.clear();
      }
      setViewMode('scanner');
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = '';
    },
    [pdfDoc]
  );

  const handleSelectCategory = (category: DocumentCategory) => {
    setDocumentCategory(category);
    if (viewMode === 'results') {
      clearTemporaryState(false);
    }
    uploadSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleFileSelected = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const isAllowedExt =
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png') ||
      lowerName.endsWith('.webp') ||
      lowerName.endsWith('.pdf');

    if (!ACCEPTED_TYPES.has(file.type) && !isAllowedExt) {
      showToast('error', t.notifications.unsupportedFile);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      showToast('error', t.notifications.fileTooLarge);
      return;
    }

    try {
      if (pdfDoc) {
        void pdfDoc.cleanup().catch(() => {});
      }
      const loaded = await loadImageFromFile(file);
      setSourceImage(loaded.imageDataUrl);
      setFileName(file.name);
      setPageCount(loaded.pageCount);
      setCurrentPage(1);
      setPdfDoc(loaded.pdfDoc ?? null);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setCrop(DEFAULT_CROP);
      setViewMode('scanner');

      // Preload Bengali + English browser OCR worker while user reviews/crops
      warmupOcrWorker();

      // Auto-frame document margins asynchronously without blocking instant preview
      detectDocumentCropBounds(loaded.imageDataUrl).then((autoCrop) => {
        setCrop(autoCrop);
      });
    } catch {
      showToast(
        'error',
        file.type === 'application/pdf' || lowerName.endsWith('.pdf')
          ? t.notifications.pdfLoadError
          : t.notifications.unsupportedFile
      );
    }
  };

  const handleChangePdfPage = async (nextPage: number) => {
    if (!pdfDoc || nextPage < 1 || nextPage > pageCount) return;
    try {
      const pageUrl = await renderPdfPageToDataUrl(pdfDoc, nextPage);
      setSourceImage(pageUrl);
      setCurrentPage(nextPage);
      setCrop(DEFAULT_CROP);
      detectDocumentCropBounds(pageUrl).then((autoCrop) => {
        setCrop(autoCrop);
      });
    } catch {
      showToast('error', t.notifications.pdfLoadError);
    }
  };

  const applyExtractionPayload = (
    previewUrl: string,
    payload: ExtractionResponsePayload,
    fromCache: boolean
  ) => {
    const filledCount = Object.values(payload.data).filter(
      (v) => typeof v === 'string' && v.trim().length > 0
    ).length;

    setProcessedPreviewUrl(previewUrl);
    setExtractedData(payload.data);
    setRawOcrText(payload.rawText || '');
    setVerificationFields(new Set(payload.verificationRequired));
    setViewMode('results');
    window.scrollTo({ top: 0 });

    if (filledCount === 0) {
      showToast('info', t.notifications.noFieldsFound);
    } else if (fromCache) {
      showToast('success', t.notifications.extractSuccessCached(filledCount));
    } else {
      showToast('success', t.notifications.extractSuccess(filledCount));
    }
  };

  const handleExtract = async () => {
    // Synchronous guard prevents concurrent OCR runs from rapid double-clicks
    if (!sourceImage || isExtractingRef.current) return;
    isExtractingRef.current = true;
    setIsExtracting(true);
    setExtractionStage(t.editor.stagePreparing);

    let processedUrl = '';
    let ocrCanvas: HTMLCanvasElement | null = null;
    try {
      const preprocessSignature = buildPreprocessSignature(
        sourceImage,
        adjustments,
        crop,
        documentCategory
      );

      // Instant fast-path when identical document settings were already recognized in this session
      const cachedFingerprint = signatureToFingerprintRef.current.get(preprocessSignature);
      const fastCached = cachedFingerprint ? scanCacheRef.current.get(cachedFingerprint) : undefined;
      if (fastCached) {
        try {
          processedUrl = await renderProcessedDocumentImage(
            sourceImage,
            adjustments,
            crop,
            documentCategory
          );
        } catch {
          showToast('error', t.notifications.errors.INVALID_FORMAT);
          return;
        }
        applyExtractionPayload(processedUrl, fastCached, true);
        return;
      }

      try {
        const bundle = await renderFastOcrBundle(
          sourceImage,
          adjustments,
          crop,
          documentCategory
        );
        processedUrl = bundle.previewUrl;
        ocrCanvas = bundle.ocrCanvas;
      } catch {
        showToast('error', t.notifications.errors.INVALID_FORMAT);
        return;
      }

      const fingerprint = await computeScanFingerprint(processedUrl, documentCategory);
      const cached = scanCacheRef.current.get(fingerprint);
      if (cached) {
        releaseCanvas(ocrCanvas);
        ocrCanvas = null;
        signatureToFingerprintRef.current.set(preprocessSignature, fingerprint);
        applyExtractionPayload(processedUrl, cached, true);
        return;
      }

      setExtractionStage(t.editor.stageOcr);
      const ocrResult = await extractDocumentLocally(
        processedUrl,
        documentCategory,
        adjustments.rotationDeg,
        (stage, percent) => {
          if (stage === 'model') {
            setExtractionStage(t.editor.stageModelLoading(percent));
          } else {
            setExtractionStage(
              percent > 0 ? t.editor.stageOcrProgress(percent) : t.editor.stageOcr
            );
          }
        },
        ocrCanvas
      );
      ocrCanvas = null;

      setExtractionStage(t.editor.stageValidating);

      // Cache only lightweight extracted text payload (never store extra image buffers)
      if (scanCacheRef.current.size >= 8) {
        const oldestKey = scanCacheRef.current.keys().next().value;
        if (oldestKey) scanCacheRef.current.delete(oldestKey);
      }
      scanCacheRef.current.set(fingerprint, ocrResult.payload);
      if (signatureToFingerprintRef.current.size >= 16) {
        const oldestSig = signatureToFingerprintRef.current.keys().next().value;
        if (oldestSig) signatureToFingerprintRef.current.delete(oldestSig);
      }
      signatureToFingerprintRef.current.set(preprocessSignature, fingerprint);

      applyExtractionPayload(ocrResult.previewUrl, ocrResult.payload, false);
    } catch {
      showToast('error', t.notifications.errors.UNCLEAR_DOCUMENT);
    } finally {
      releaseCanvas(ocrCanvas);
      isExtractingRef.current = false;
      setIsExtracting(false);
      setExtractionStage(null);
    }
  };

  const handleProcessAnother = () => {
    clearTemporaryState(false);
    window.scrollTo({ top: 0 });
  };

  const handleResetAll = () => {
    clearTemporaryState(true);
    window.scrollTo({ top: 0 });
    showToast('info', t.notifications.resetAllSuccess);
  };

  const handleCopyField = async (
    _field: keyof ExtractedDocumentData,
    label: string,
    value: string
  ): Promise<boolean> => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      showToast('success', t.notifications.copiedField(label));
    } else {
      showToast('error', t.notifications.copyFailed);
    }
    return ok;
  };

  const buildPlainTextSummary = (): string => {
    const keys: Array<keyof ExtractedDocumentData> = [
      'documentType',
      'fullNameBn',
      'fullNameEn',
      'fatherNameBn',
      'fatherNameEn',
      'motherNameBn',
      'motherNameEn',
      'dateOfBirth',
      'nidNumber',
      'birthCertificateNumber',
      'gender',
      'bloodGroup',
      'address',
    ];
    return keys
      .map((key) => {
        const val = extractedData[key].trim();
        return val ? `${t.fieldLabels[key]}: ${val}` : null;
      })
      .filter((line): line is string => line !== null)
      .join('\n');
  };

  const handleCopyAll = async (): Promise<boolean> => {
    const text = buildPlainTextSummary();
    if (!text) return false;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast('success', t.notifications.copiedAll);
    } else {
      showToast('error', t.notifications.copyFailed);
    }
    return ok;
  };

  const handleCopyRawText = async (): Promise<boolean> => {
    const text = rawOcrText.trim();
    if (!text) return false;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast('success', t.notifications.copiedField(t.results.rawOcrTitle));
    } else {
      showToast('error', t.notifications.copyFailed);
    }
    return ok;
  };

  const handleDownloadTxt = () => {
    const text = buildPlainTextSummary();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${documentCategory === 'nid' ? 'nid' : 'birth-registration'}-extracted.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', t.notifications.downloadedTxt);
  };

  const handleClearAll = () => {
    setExtractedData(EMPTY_EXTRACTED_DATA);
    setVerificationFields(new Set());
    showToast('info', t.notifications.clearedAll);
  };

  const handleMarkVerified = (field: keyof ExtractedDocumentData) => {
    setVerificationFields((prev) => {
      if (!prev.has(field)) return prev;
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
  };

  const handleNavigateSection = (sectionId: string) => {
    if (viewMode === 'results') {
      setViewMode('scanner');
      window.requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        t={t}
        onToggleLanguage={() => setLanguage((prev) => (prev === 'en' ? 'bn' : 'en'))}
        onNavigateSection={handleNavigateSection}
      />

      {/* Hidden inputs for file picker & native mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = '';
        }}
      />
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = '';
        }}
      />

      <main className="flex-1">
        {viewMode === 'results' ? (
          <ResultsView
            t={t}
            documentCategory={documentCategory}
            processedPreviewUrl={processedPreviewUrl}
            data={extractedData}
            rawText={rawOcrText}
            verificationFields={verificationFields}
            onMarkVerified={handleMarkVerified}
            onChangeField={(field, val) => {
              setExtractedData((prev) => ({ ...prev, [field]: val }));
              handleMarkVerified(field);
            }}
            onCopyField={handleCopyField}
            onCopyAll={handleCopyAll}
            onCopyRawText={handleCopyRawText}
            onDownloadTxt={handleDownloadTxt}
            onClearAll={handleClearAll}
            onResetAll={handleResetAll}
            onProcessAnother={handleProcessAnother}
          />
        ) : (
          <>
            {/* Hero & Document Scanner Selector */}
            <section id="scanner" className="border-b border-slate-100 bg-slate-50/60">
              <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold text-blue-700">{t.hero.kicker}</p>
                  <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15] [text-wrap:balance]">
                    {t.hero.title}
                  </h1>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
                    {t.hero.subtitle}
                  </p>
                </div>

                {/* Primary Document Type Selection Buttons */}
                <div className="mt-8 grid gap-4 sm:grid-cols-2 max-w-3xl">
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('nid')}
                    aria-pressed={documentCategory === 'nid'}
                    className={`flex min-h-[76px] items-center gap-4 rounded-2xl border p-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      documentCategory === 'nid'
                        ? 'border-blue-700 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-blue-600'
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        documentCategory === 'nid'
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      <CreditCard className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="block font-display text-base font-semibold truncate">
                        {t.hero.nidButton}
                      </span>
                      <span
                        className={`mt-0.5 block text-xs truncate ${
                          documentCategory === 'nid' ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {t.hero.nidSubtitle}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectCategory('birth_registration')}
                    aria-pressed={documentCategory === 'birth_registration'}
                    className={`flex min-h-[76px] items-center gap-4 rounded-2xl border p-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      documentCategory === 'birth_registration'
                        ? 'border-blue-700 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-blue-600'
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        documentCategory === 'birth_registration'
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      <FileText className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="block font-display text-base font-semibold truncate">
                        {t.hero.birthButton}
                      </span>
                      <span
                        className={`mt-0.5 block text-xs truncate ${
                          documentCategory === 'birth_registration'
                            ? 'text-slate-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {t.hero.birthSubtitle}
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </section>

            {/* Upload & Preprocessing Workspace */}
            <section
              ref={uploadSectionRef}
              className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {t.upload.sectionTitle}
                </h2>
                <p className="text-sm font-medium text-slate-600">
                  {t.upload.selectedPrefix}:{' '}
                  <span className="font-semibold text-blue-700">
                    {documentCategory === 'nid' ? t.upload.nidLabel : t.upload.birthLabel}
                  </span>
                </p>
              </div>

              {!sourceImage ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileSelected(file);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-colors duration-150 ${
                    isDraggingOver
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-300 bg-white hover:border-blue-500'
                  }`}
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                    <Upload className="h-7 w-7" aria-hidden="true" />
                  </div>

                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                    {t.upload.dropTitle}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                    {t.upload.dropHint}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>{t.upload.browseFiles}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-blue-700 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-800 transition-colors duration-150 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      <span>{t.upload.captureCamera}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => nativeCameraInputRef.current?.click()}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 sm:hidden cursor-pointer"
                    >
                      <Smartphone className="h-4 w-4" aria-hidden="true" />
                      <span>{t.upload.nativeCamera}</span>
                    </button>
                  </div>

                  <p className="mt-5 text-xs font-medium text-slate-500">
                    {t.upload.supportedFormats}
                  </p>
                  <p className="mt-2 inline-flex items-center justify-center gap-1.5 text-xs text-slate-500">
                    <Lock className="h-3.5 w-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                    <span>{t.upload.privacyNoticeInline}</span>
                  </p>
                </div>
              ) : (
                <DocumentEditor
                  t={t}
                  sourceImage={sourceImage}
                  fileName={fileName}
                  pageCount={pageCount}
                  currentPage={currentPage}
                  onChangePage={handleChangePdfPage}
                  adjustments={adjustments}
                  onChangeAdjustments={setAdjustments}
                  crop={crop}
                  onChangeCrop={setCrop}
                  isExtracting={isExtracting}
                  extractionStage={extractionStage}
                  onExtract={handleExtract}
                  onReplaceFile={() => fileInputRef.current?.click()}
                  onResetAll={handleResetAll}
                />
              )}
            </section>

            {/* How It Works Section */}
            <section id="workflow" className="border-t border-slate-100 bg-slate-50/50 py-14">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    {t.workflow.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {t.workflow.subtitle}
                  </p>
                </div>

                <div className="mt-8 grid gap-6 md:grid-cols-3">
                  {t.workflow.steps.map((step) => (
                    <div
                      key={step.number}
                      className="rounded-2xl border border-slate-200 bg-white p-6"
                    >
                      <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                        {step.number}
                      </span>
                      <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Supported Fields Overview */}
            <section id="fields" className="border-t border-slate-100 py-14">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    {t.supportedFieldsSection.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {t.supportedFieldsSection.subtitle}
                  </p>
                </div>

                <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
                  {t.supportedFieldsSection.items.map((item) => (
                    <div key={item.title} className="bg-white p-6">
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Privacy & Security Section */}
            <section id="privacy" className="border-t border-slate-100 bg-slate-900 py-14 text-white">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex items-start gap-3 max-w-2xl">
                  <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-blue-400" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                      {t.privacySection.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {t.privacySection.subtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {t.privacySection.guarantees.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-slate-800 bg-slate-800/50 p-5"
                    >
                      <h3 className="font-display text-sm font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-300">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="font-medium text-slate-700">{t.footer.copyright}</p>
          <p>{t.footer.note}</p>
        </div>
      </footer>

      <CameraModal
        isOpen={isCameraOpen}
        documentCategory={documentCategory}
        t={t}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(file) => {
          setIsCameraOpen(false);
          handleFileSelected(file);
        }}
        onTriggerNativeCamera={() => nativeCameraInputRef.current?.click()}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
