import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eraser,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import type { ExtractedDocumentData } from '../types';
import type { TranslationCopy } from '../i18n';

interface ResultsViewProps {
  t: TranslationCopy;
  processedPreviewUrl: string;
  data: ExtractedDocumentData;
  verificationFields: Set<keyof ExtractedDocumentData>;
  onMarkVerified: (field: keyof ExtractedDocumentData) => void;
  onChangeField: (field: keyof ExtractedDocumentData, value: string) => void;
  onCopyField: (field: keyof ExtractedDocumentData, label: string, value: string) => Promise<boolean>;
  onCopyAll: () => Promise<boolean>;
  onDownloadTxt: () => void;
  onClearAll: () => void;
  onProcessAnother: () => void;
}

const FIELD_ORDER: Array<{
  key: keyof ExtractedDocumentData;
  multiline?: boolean;
  mono?: boolean;
}> = [
  { key: 'fullNameBn' },
  { key: 'fullNameEn' },
  { key: 'fatherNameBn' },
  { key: 'fatherNameEn' },
  { key: 'motherNameBn' },
  { key: 'motherNameEn' },
  { key: 'dateOfBirth', mono: true },
  { key: 'idNumber', mono: true },
  { key: 'gender' },
  { key: 'address', multiline: true },
  { key: 'bloodGroup', mono: true },
  { key: 'documentType' },
];

export function ResultsView({
  t,
  processedPreviewUrl,
  data,
  verificationFields,
  onMarkVerified,
  onChangeField,
  onCopyField,
  onCopyAll,
  onDownloadTxt,
  onClearAll,
  onProcessAnother,
}: ResultsViewProps) {
  const [copiedKey, setCopiedKey] = useState<keyof ExtractedDocumentData | 'all' | null>(null);
  const [zoom, setZoom] = useState<number>(1);

  const filledCount = FIELD_ORDER.reduce((count, item) => {
    return data[item.key].trim().length > 0 ? count + 1 : count;
  }, 0);

  const needsVerificationCount = verificationFields.size;

  const handleSingleCopy = async (key: keyof ExtractedDocumentData) => {
    const ok = await onCopyField(key, t.fieldLabels[key], data[key]);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    }
  };

  const handleCopyAllClick = async () => {
    const ok = await onCopyAll();
    if (ok) {
      setCopiedKey('all');
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === 'all' ? null : prev));
      }, 1800);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700 tabular-nums">
            <span>{data.documentType || t.upload.nidLabel}</span>
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            <span>{t.results.extractedSummary(filledCount, FIELD_ORDER.length)}</span>
            {needsVerificationCount > 0 && (
              <>
                <span aria-hidden="true" className="mx-2 text-slate-300">
                  ·
                </span>
                <span className="font-semibold text-amber-700">
                  {t.results.verificationSummary(needsVerificationCount)}
                </span>
              </>
            )}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t.results.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.results.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyAllClick}
            disabled={filledCount === 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'all' ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copiedKey === 'all' ? t.results.copiedAll : t.results.copyAll}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadTxt}
            disabled={filledCount === 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:border-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.downloadTxt}</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            disabled={filledCount === 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.clearAll}</span>
          </button>

          <button
            type="button"
            onClick={onProcessAnother}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.results.processAnother}</span>
          </button>
        </div>
      </div>

      {/* Low-Confidence Verification Notice */}
      {needsVerificationCount > 0 && (
        <div
          role="note"
          className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="leading-snug">{t.results.verificationNotice}</p>
        </div>
      )}

      {/* Two-Column Results Workspace */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Processed Document Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                {t.results.documentPreview}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  aria-label={t.results.zoomOut}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[48px] text-center font-mono text-xs text-slate-600 tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
                  aria-label={t.results.zoomIn}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  aria-label={t.results.resetZoom}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 max-h-[520px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
              <img
                src={processedPreviewUrl}
                alt={t.results.documentPreview}
                referrerPolicy="no-referrer"
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="max-h-[460px] w-auto rounded-lg object-contain transition-transform duration-150"
              />
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {t.results.manualEditHint}
            </p>
          </div>
        </aside>

        {/* Right: 12 Editable Fields with Individual Copy Buttons */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {FIELD_ORDER.map(({ key, multiline, mono }) => {
              const value = data[key];
              const isCopied = copiedKey === key;
              const needsVerify = verificationFields.has(key);
              const fieldId = `field-${key}`;

              return (
                <div
                  key={key}
                  className="flex flex-col gap-2.5 p-4 sm:p-5 sm:flex-row sm:items-start sm:gap-4"
                >
                  <div className="sm:w-52 shrink-0 sm:pt-2">
                    <label
                      htmlFor={fieldId}
                      className="block text-sm font-semibold text-slate-800"
                    >
                      {t.fieldLabels[key]}
                    </label>
                    {needsVerify && (
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.results.verifyBadge}</span>
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onMarkVerified(key)}
                          className="font-medium text-blue-700 hover:underline cursor-pointer"
                        >
                          {t.results.confirmVerified}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 items-start gap-2.5">
                    {multiline ? (
                      <textarea
                        id={fieldId}
                        rows={3}
                        value={value}
                        onChange={(e) => onChangeField(key, e.target.value)}
                        placeholder={t.results.emptyFieldPlaceholder}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 ${
                          needsVerify
                            ? 'border-amber-400 bg-amber-50/40'
                            : 'border-slate-200 bg-slate-50/70'
                        }`}
                      />
                    ) : (
                      <input
                        id={fieldId}
                        type="text"
                        value={value}
                        onChange={(e) => onChangeField(key, e.target.value)}
                        placeholder={t.results.emptyFieldPlaceholder}
                        className={`min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 ${
                          needsVerify
                            ? 'border-amber-400 bg-amber-50/40'
                            : 'border-slate-200 bg-slate-50/70'
                        } ${mono ? 'font-mono tabular-nums tracking-tight' : ''}`}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => handleSingleCopy(key)}
                      disabled={value.trim().length === 0}
                      aria-label={`${t.results.copyField} ${t.fieldLabels[key]}`}
                      className={`inline-flex min-h-[44px] min-w-[92px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                        isCopied
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-800'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.results.copiedField}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.results.copyField}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
