import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, X } from 'lucide-react';
import { DownloadQuality, MediaItem } from '../types';

interface DownloadModalProps {
  item: MediaItem | null;
  alreadyDownloaded?: boolean;
  onClose: () => void;
  onComplete: (itemId: string, quality: DownloadQuality, sizeLabel: string) => void;
}

const QUALITY_OPTIONS: { id: DownloadQuality; label: string; detail: string; factor: number }[] = [
  { id: '1080p', label: '1080p Full HD', detail: 'Crisp offline playback', factor: 1.0 },
  { id: '720p', label: '720p HD', detail: 'Balanced quality & size', factor: 0.56 },
  { id: '360p', label: '360p Saver', detail: 'Fastest download', factor: 0.24 },
];

export const DownloadModal: React.FC<DownloadModalProps> = ({
  item,
  alreadyDownloaded,
  onClose,
  onComplete,
}) => {
  const [selected, setSelected] = useState<DownloadQuality>('720p');
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setProgress(null);
    setDone(false);
    setSelected('720p');
  }, [item?.id]);

  useEffect(() => {
    if (progress === null || progress >= 100 || !item) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(100, progress + Math.floor(Math.random() * 20 + 16));
      setProgress(next);
      if (next >= 100) {
        const sizeLabel = calcSize(item, selected);
        setDone(true);
        onComplete(item.id, selected, sizeLabel);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [progress, item, selected, onComplete]);

  if (!item) return null;

  const calcSize = (target: MediaItem, quality: DownloadQuality) => {
    const baseMb = Math.max(8, Math.round((target.durationSec || 60) * 0.28));
    const opt = QUALITY_OPTIONS.find((q) => q.id === quality) || QUALITY_OPTIONS[1];
    return `${Math.max(3, Math.round(baseMb * opt.factor))} MB`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Download video"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[#14141a] border border-white/[0.1] shadow-2xl overflow-hidden animate-modal-in"
      >
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">Download for offline</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08]"
            aria-label="Close download dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-zinc-300 line-clamp-2 font-medium">{item.title}</p>

          {done ? (
            <div className="py-5 text-center space-y-2.5">
              <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
              <p className="font-display text-base font-semibold text-white">Saved to Downloads</p>
              <p className="text-xs text-zinc-400">
                Available offline in your Profile &gt; Downloads tab ({selected} · {calcSize(item, selected)}).
              </p>
              <button
                onClick={onClose}
                className="mt-2 px-5 py-2 rounded-xl bg-white text-[#0a0a0d] text-xs font-semibold hover:bg-zinc-200 transition-colors"
              >
                Done
              </button>
            </div>
          ) : progress !== null ? (
            <div className="py-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 font-medium">Saving {selected} copy...</span>
                <span className="font-mono tabular-nums text-white">{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/[0.1] overflow-hidden">
                <div
                  className="h-full bg-[#ff4747] transition-[width] duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">Preparing offline library package</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {QUALITY_OPTIONS.map((opt) => {
                  const active = selected === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelected(opt.id)}
                      className={`w-full px-3.5 py-3 rounded-xl border flex items-center justify-between text-left transition-colors ${
                        active
                          ? 'bg-white/[0.08] border-[#ff4747] text-white'
                          : 'bg-[#1a1a22] border-white/[0.07] text-zinc-300 hover:bg-[#21212b]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold">{opt.label}</p>
                        <p className="text-[11px] text-zinc-500">{opt.detail}</p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-zinc-300">
                        {calcSize(item, opt.id)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {alreadyDownloaded && (
                <p className="text-xs text-emerald-400">
                  Already in your Downloads — downloading again updates the saved quality.
                </p>
              )}

              <button
                onClick={() => setProgress(8)}
                className="w-full h-10 rounded-xl bg-[#ff4747] hover:bg-[#e63b3b] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download {selected}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
