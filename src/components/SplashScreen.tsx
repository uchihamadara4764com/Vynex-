import React, { useEffect, useRef, useState } from 'react';
import { VynexLogo } from './VynexLogo';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [fading, setFading] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 3150);

    const doneTimer = window.setTimeout(() => {
      onFinishRef.current();
    }, 3500);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#07070b] flex flex-col items-center justify-between py-14 px-6 transition-opacity duration-400 ease-out select-none ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-label="Loading Vynex"
    >
      {/* Subtle top spacer to keep logo optically centered */}
      <div className="h-10" aria-hidden="true" />

      {/* Center Logo & Wordmark */}
      <div className="flex flex-col items-center gap-6 animate-splash-zoom">
        <VynexLogo size={108} glow />
        <div className="text-center">
          <h1 className="font-display text-4xl sm:text-[42px] font-extrabold tracking-tight text-white">
            Vynex
          </h1>
        </div>
      </div>

      {/* Bottom Loader Bar + "from Vynex" */}
      <div className="w-full max-w-[180px] flex flex-col items-center gap-4">
        <div className="w-full h-[2.5px] rounded-full bg-white/[0.1] overflow-hidden">
          <div
            className="h-full w-full rounded-full animate-splash-progress"
            style={{
              background: 'linear-gradient(90deg, #6366f1 0%, #a855f7 50%, #f43f5e 100%)',
            }}
          />
        </div>

        <div className="flex flex-col items-center gap-0.5 text-center">
          <span className="text-[11px] font-medium tracking-wider text-zinc-500">
            from
          </span>
          <span
            className="font-display text-sm font-bold tracking-wide bg-clip-text text-transparent"
            style={{
              backgroundImage: 'linear-gradient(90deg, #818cf8 0%, #c084fc 50%, #fb7185 100%)',
            }}
          >
            Vynex
          </span>
        </div>
      </div>
    </div>
  );
};
