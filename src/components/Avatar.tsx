import React, { useState } from 'react';

interface AvatarProps {
  initials: string;
  gradient: string;
  src?: string;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-20 h-20 sm:w-24 sm:h-24 text-2xl sm:text-3xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  initials,
  gradient,
  src,
  alt = 'Channel avatar',
  size = 'md',
  online,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(src && !imgFailed);

  return (
    <div className={`relative shrink-0 select-none ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${SIZE_MAP[size]} rounded-full object-cover object-center bg-[#1c1c24] ring-1 ring-white/10`}
          loading="lazy"
        />
      ) : (
        <div
          className={`${SIZE_MAP[size]} rounded-full flex items-center justify-center font-display font-semibold tracking-tight text-white shadow-inner ring-1 ring-white/10`}
          style={{ background: gradient }}
        >
          {initials}
        </div>
      )}
      {online && (
        <span
          aria-label="Online"
          className="absolute bottom-0 right-0 block w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0f0f0f]"
        />
      )}
    </div>
  );
};
