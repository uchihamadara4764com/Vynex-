import React, { useId } from 'react';

interface VynexLogoProps {
  size?: number;
  glow?: boolean;
  className?: string;
}

export const VynexLogo: React.FC<VynexLogoProps> = ({
  size = 32,
  glow = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const borderGradId = `vx-border-${uid}`;
  const bgGradId = `vx-bg-${uid}`;
  const markGradId = `vx-mark-${uid}`;
  const sparkGradId = `vx-spark-${uid}`;
  const glossId = `vx-gloss-${uid}`;

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {glow && (
        <span
          aria-hidden="true"
          className="absolute -inset-3 rounded-[34%] blur-2xl opacity-75 animate-splash-glow pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, rgba(99,102,241,0.72), rgba(168,85,247,0.45) 45%, rgba(244,63,94,0.62) 85%, transparent 100%)',
          }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`relative z-10 ${glow ? 'drop-shadow-[0_14px_30px_rgba(99,102,241,0.38)]' : 'drop-shadow-[0_2px_8px_rgba(99,102,241,0.28)]'}`}
        aria-hidden="true"
      >
        <defs>
          {/* Neon squircle border: electric indigo -> violet -> crimson pink */}
          <linearGradient id={borderGradId} x1="8" y1="6" x2="112" y2="114" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="50%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#f43f5e" />
          </linearGradient>

          {/* Rich dark-glass background */}
          <linearGradient id={bgGradId} x1="14" y1="10" x2="106" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1b1830" />
            <stop offset="52%" stopColor="#0f0e17" />
            <stop offset="100%" stopColor="#1b111c" />
          </linearGradient>

          {/* Gloss top reflection */}
          <linearGradient id={glossId} x1="60" y1="8" x2="60" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          {/* Right V wing + chat-spark gradient */}
          <linearGradient id={markGradId} x1="40" y1="30" x2="92" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="52%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#fb7185" />
          </linearGradient>

          {/* Spark node gradient */}
          <linearGradient id={sparkGradId} x1="76" y1="22" x2="96" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#fda4af" />
          </linearGradient>
        </defs>

        {/* Outer Squircle Glow Ring */}
        <rect
          x="4"
          y="4"
          width="112"
          height="112"
          rx="28"
          fill={`url(#${borderGradId})`}
        />

        {/* Inner Dark-Glass Squircle Surface */}
        <rect
          x="8.5"
          y="8.5"
          width="103"
          height="103"
          rx="24.5"
          fill={`url(#${bgGradId})`}
        />

        {/* Subtle Top Glass Sheen */}
        <path
          d="M33 10.5H87C99.5 10.5 109.5 20.5 109.5 33V42C90 52 30 52 10.5 42V33C10.5 20.5 20.5 10.5 33 10.5Z"
          fill={`url(#${glossId})`}
        />

        {/* Subtle interior hairline rim */}
        <rect
          x="9.5"
          y="9.5"
          width="101"
          height="101"
          rx="23.5"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="1"
        />

        {/* Geometric "V" Right Wing — Stylized Video Play Triangle Edge merged with Chat-Spark Curve */}
        <path
          d="M60 91.5L92.2 37.5C94.3 34 91.8 29.5 87.7 29.5H77.4C74.6 29.5 72.1 31 70.7 33.4L56.2 58.6C54.9 60.8 54.6 63.4 55.2 65.9L60 91.5Z"
          fill={`url(#${markGradId})`}
        />

        {/* Geometric "V" Left Wing — Crisp White Play-Triangle Blade */}
        <path
          d="M27.6 33.2C26.1 30.7 27.9 27.5 30.8 27.5H43.6C46.3 27.5 48.8 28.9 50.1 31.3L66.8 60.7C68.2 63.2 67.3 66.3 64.9 67.8L60 91.5C58.1 91.5 56.3 90.4 55.3 88.7L27.6 33.2Z"
          fill="#ffffff"
        />

        {/* Merged Center Play-Triangle Cutout Highlight */}
        <path
          d="M49.5 47.2C49.5 45.1 51.8 43.8 53.6 44.9L69.2 54.5C70.9 55.5 70.9 58 69.2 59.1L53.6 68.7C51.8 69.8 49.5 68.5 49.5 66.4V47.2Z"
          fill="#0f0e17"
          fillOpacity="0.88"
        />
        <path
          d="M52.5 50.8C52.5 49.8 53.6 49.2 54.5 49.7L64.4 55.7C65.2 56.2 65.2 57.4 64.4 57.9L54.5 63.9C53.6 64.4 52.5 63.8 52.5 62.8V50.8Z"
          fill="#ffffff"
        />

        {/* Sleek Chat-Spark Accent Star Curve */}
        <path
          d="M87.5 18.5C88.3 22.7 90.3 24.7 94.5 25.5C90.3 26.3 88.3 28.3 87.5 32.5C86.7 28.3 84.7 26.3 80.5 25.5C84.7 24.7 86.7 22.7 87.5 18.5Z"
          fill={`url(#${sparkGradId})`}
        />
      </svg>
    </span>
  );
};
