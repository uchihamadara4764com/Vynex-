import React, { useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';
import { PosterTheme } from '../types';

interface MediaVisualProps {
  src?: string;
  alt: string;
  posterTheme?: PosterTheme;
  objectPosition?: string;
  className?: string;
  kind?: 'image' | 'video';
}

const EditorialPoster: React.FC<{ theme: PosterTheme; title: string }> = ({ theme, title }) => {
  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-5 overflow-hidden select-none"
      style={{ background: theme.bg }}
    >
      {/* Subtle geometric vector backdrop */}
      <svg
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {theme.motif === 'waves' && (
          <g fill="none" stroke={theme.accent} strokeWidth="1.5">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path
                key={i}
                d={`M -20 ${120 + i * 28} Q 160 ${65 + i * 22}, 320 ${145 + i * 26} T 660 ${120 + i * 28}`}
                opacity={0.3 + i * 0.08}
              />
            ))}
          </g>
        )}
        {theme.motif === 'grid' && (
          <g stroke={theme.accent} strokeWidth="1" opacity="0.45">
            {[80, 160, 240, 320, 400, 480, 560].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="360" strokeDasharray="4 6" />
            ))}
            {[72, 144, 216, 288].map((y) => (
              <line key={y} x1="0" y1={y} x2="640" y2={y} />
            ))}
            <rect x="190" y="96" width="260" height="168" fill={theme.accent} fillOpacity="0.08" />
          </g>
        )}
        {(theme.motif === 'rings' || theme.motif === 'aperture' || theme.motif === 'lines') && (
          <g fill="none" stroke={theme.accent} strokeWidth="1.5">
            {[55, 105, 155, 215].map((r) => (
              <circle key={r} cx="320" cy="180" r={r} opacity="0.35" />
            ))}
          </g>
        )}
      </svg>

      <div className="relative z-10 text-xs font-mono tracking-wide text-white/65">
        {theme.label}
      </div>
      <div className="relative z-10 max-w-md">
        <p className="font-display text-lg sm:text-xl font-semibold text-white/95 leading-snug line-clamp-2">
          {title}
        </p>
      </div>
    </div>
  );
};

export const MediaVisual: React.FC<MediaVisualProps> = ({
  src,
  alt,
  posterTheme,
  objectPosition = 'center',
  className = '',
  kind = 'image',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (posterTheme) {
      return <EditorialPoster theme={posterTheme} title={alt} />;
    }
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1b1b22] to-[#101014] text-zinc-500 p-4 text-center ${className}`}>
        {kind === 'video' ? <Film className="w-7 h-7 opacity-60" /> : <ImageIcon className="w-7 h-7 opacity-60" />}
        <span className="text-xs text-zinc-400 line-clamp-2 max-w-[200px]">{alt}</span>
      </div>
    );
  }

  if (kind === 'video') {
    return (
      <video
        src={src}
        className={`w-full h-full object-cover ${className}`}
        style={{ objectPosition }}
        muted
        playsInline
        preload="metadata"
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
      style={{ objectPosition }}
      loading="lazy"
    />
  );
};
