import React from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { VynexLogo } from './VynexLogo';

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  isIOS,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Install Vynex App"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[#14141b] border border-white/[0.12] p-6 shadow-2xl space-y-5 animate-modal-in"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <VynexLogo size={42} glow />
            <div>
              <h3 className="font-display text-base font-bold text-white">Install Vynex</h3>
              <p className="text-xs text-zinc-400">Add directly to your home screen</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08]"
            aria-label="Close install guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-3.5 text-sm text-zinc-200">
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-[#6366f1]/20 text-[#818cf8] flex items-center justify-center font-mono text-xs font-bold shrink-0">
              1
            </span>
            <p className="leading-snug pt-0.5">
              {isIOS ? (
                <>
                  Tap the <strong className="text-white inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> Share</strong> button in Safari&apos;s toolbar.
                </>
              ) : (
                <>
                  Open your browser menu (<strong className="text-white">⋮</strong> or <strong className="text-white">Share</strong>) at the top or bottom bar.
                </>
              )}
            </p>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-[#f43f5e]/20 text-[#fb7185] flex items-center justify-center font-mono text-xs font-bold shrink-0">
              2
            </span>
            <p className="leading-snug pt-0.5">
              Select <strong className="text-white inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5" /> Add to Home Screen</strong> (or <strong className="text-white">Install app</strong>) to launch Vynex full-screen.
            </p>
          </li>
        </ol>

        <button
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-white text-[#0a0a0d] text-xs font-semibold hover:bg-zinc-200 transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
};

interface InstallBannerProps {
  onInstall: () => void;
  onDismiss: () => void;
}

export const InstallAppBanner: React.FC<InstallBannerProps> = ({ onInstall, onDismiss }) => {
  return (
    <div className="fixed bottom-[72px] lg:bottom-5 left-3 right-3 sm:left-5 sm:right-auto sm:w-[340px] z-30 rounded-2xl bg-[#14141c]/95 backdrop-blur-lg border border-white/[0.12] px-3.5 py-3 shadow-2xl flex items-center gap-3 animate-fade-slide-up">
      <VynexLogo size={36} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-white truncate">Install Vynex App</p>
        <p className="text-[11px] text-zinc-400 truncate">Faster launch & full-screen mode</p>
      </div>
      <button
        onClick={onInstall}
        className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#f43f5e] text-[11px] font-semibold text-white inline-flex items-center gap-1 shrink-0 hover:opacity-95 transition-opacity"
      >
        <Download className="w-3 h-3" />
        Install
      </button>
      <button
        onClick={onDismiss}
        className="w-6 h-6 rounded-full text-zinc-500 hover:text-white flex items-center justify-center shrink-0"
        aria-label="Dismiss install banner"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const OfflineIndicator: React.FC<{ isOnline: boolean }> = ({ isOnline }) => {
  if (isOnline) return null;
  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-amber-500 text-[#0a0a0d] text-xs font-semibold shadow-lg whitespace-nowrap">
      Offline mode — cached data active
    </div>
  );
};
