import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X, AlertCircle } from 'lucide-react';
import type { DocumentCategory } from '../types';
import type { TranslationCopy } from '../i18n';

interface CameraModalProps {
  isOpen: boolean;
  documentCategory: DocumentCategory;
  t: TranslationCopy;
  onClose: () => void;
  onCapture: (file: File) => void;
  onTriggerNativeCamera: () => void;
}

export function CameraModal({
  isOpen,
  documentCategory,
  t,
  onClose,
  onCapture,
  onTriggerNativeCamera,
}: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(t.camera.permissionError);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsReady(true);
        }
      } catch {
        setCameraError(t.camera.permissionError);
      }
    },
    [stopStream, t.camera.permissionError]
  );

  useEffect(() => {
    if (isOpen) {
      startCamera(facingMode);
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, startCamera, stopStream]);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !isReady || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `document-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopStream();
        onCapture(file);
      },
      'image/jpeg',
      0.95
    );
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.camera.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <h3 className="font-display text-base font-semibold text-white">{t.camera.title}</h3>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label={t.camera.close}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Viewfinder */}
        <div className="relative aspect-[4/3] w-full bg-black flex items-center justify-center overflow-hidden">
          {cameraError ? (
            <div className="flex max-w-md flex-col items-center gap-4 px-6 text-center">
              <AlertCircle className="h-10 w-10 text-amber-400" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-slate-200">{cameraError}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerNativeCamera();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 cursor-pointer"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{t.camera.useDeviceCamera}</span>
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {/* Document alignment guide */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
                <div
                  className={`rounded-xl border-2 border-dashed border-blue-400/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)] ${
                    documentCategory === 'nid'
                      ? 'aspect-[1.586/1] w-[86%] max-w-md'
                      : 'aspect-[3/4] h-[82%] max-h-96'
                  }`}
                />
                <p className="mt-3 rounded-lg bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-slate-100">
                  {documentCategory === 'nid' ? t.camera.nidGuide : t.camera.birthGuide}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer Controls */}
        {!cameraError && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-800 px-5 py-4">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t.camera.switchCamera}</span>
            </button>

            <button
              type="button"
              disabled={!isReady}
              onClick={handleCapturePhoto}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{t.camera.capture}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
